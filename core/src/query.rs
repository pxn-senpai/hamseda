//! TeamSpeak ServerQuery: the plain-text admin protocol (port 10011 by default), plus the
//! HTTP WebQuery interface that TeamSpeak 6 servers use (port 10080 by default).
//!
//! Each call opens its own connection, logs in, runs one command and closes. ServerQuery
//! is not encrypted: the login and password go over the network as plain text, so only use
//! it on a network you trust.

use std::collections::HashMap;
use std::time::Duration;

use anyhow::{anyhow, bail, Context, Result};
use base64::Engine as _;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;

const TIMEOUT: Duration = Duration::from_secs(10);
/// How long auto-detection waits for the old raw ServerQuery port before trying WebQuery.
const DETECT_TIMEOUT: Duration = Duration::from_secs(4);

/// One row of a ServerQuery answer: key to value.
pub type Row = HashMap<String, String>;

/// Escapes a value for a ServerQuery command (spaces, slashes and pipes need it).
pub fn escape(value: &str) -> String {
	let mut out = String::with_capacity(value.len());
	for c in value.chars() {
		match c {
			'\\' => out.push_str("\\\\"),
			' ' => out.push_str("\\s"),
			'/' => out.push_str("\\/"),
			'|' => out.push_str("\\p"),
			'\n' => out.push_str("\\n"),
			'\r' => out.push_str("\\r"),
			'\t' => out.push_str("\\t"),
			'\u{7}' => out.push_str("\\a"),
			'\u{8}' => out.push_str("\\b"),
			'\u{b}' => out.push_str("\\v"),
			'\u{c}' => out.push_str("\\f"),
			other => out.push(other),
		}
	}
	out
}

/// Reverses `escape` for a value read from an answer.
pub fn unescape(value: &str) -> String {
	let mut out = String::with_capacity(value.len());
	let mut chars = value.chars();
	while let Some(c) = chars.next() {
		if c != '\\' {
			out.push(c);
			continue;
		}
		match chars.next() {
			Some('s') => out.push(' '),
			Some('/') => out.push('/'),
			Some('p') => out.push('|'),
			Some('n') => out.push('\n'),
			Some('r') => out.push('\r'),
			Some('t') => out.push('\t'),
			Some('a') => out.push('\u{7}'),
			Some('b') => out.push('\u{8}'),
			Some('v') => out.push('\u{b}'),
			Some('f') => out.push('\u{c}'),
			Some('\\') => out.push('\\'),
			Some(other) => {
				out.push('\\');
				out.push(other);
			}
			None => out.push('\\'),
		}
	}
	out
}

/// Parses a data line such as `cid=1 name=Hello\sWorld|cid=2 name=Other` into rows.
pub fn parse_rows(line: &str) -> Vec<Row> {
	line.split('|')
		.filter(|part| !part.trim().is_empty())
		.map(|part| {
			part.split(' ')
				.filter(|pair| !pair.is_empty())
				.map(|pair| match pair.split_once('=') {
					Some((k, v)) => (k.to_owned(), unescape(v)),
					None => (pair.to_owned(), String::new()),
				})
				.collect()
		})
		.collect()
}

/// Reads the `error id=N msg=...` line and returns the message when it is not `ok`.
fn check_error(line: &str) -> Result<()> {
	let rest = line.strip_prefix("error ").ok_or_else(|| anyhow!("unexpected answer: {line}"))?;
	let row = parse_rows(rest).into_iter().next().unwrap_or_default();
	match row.get("id").map(String::as_str) {
		Some("0") => Ok(()),
		_ => bail!("{}", row.get("msg").cloned().unwrap_or_else(|| "the server refused the command".into())),
	}
}

/// Commands the admin panel may run. Anything else is refused before it reaches the server.
pub const ALLOWED: &[&str] = &[
	"serverinfo",
	"clientlist",
	"channellist",
	"servergrouplist",
	"banlist",
	"bandel",
	"bandelall",
	"banadd",
	"banclient",
	"clientkick",
	"servergroupadd",
	"servergroupdel",
	"servergrouprename",
	"servergroupcopy",
	"servergroupaddclient",
	"servergroupdelclient",
	"servergroupclientlist",
	"servergrouppermlist",
	"servergroupaddperm",
	"servergroupdelperm",
	"channelgrouplist",
	"channelgroupadd",
	"channelgroupdel",
	"channelgroupcopy",
	"channelgrouprename",
	"channelgroupclientlist",
	"channelgrouppermlist",
	"channelgroupaddperm",
	"channelgroupdelperm",
	"setclientchannelgroup",
	"channelpermlist",
	"channeladdperm",
	"channeldelperm",
	"clientpermlist",
	"clientaddperm",
	"clientdelperm",
	"permissionlist",
	"channeledit",
	"serveredit",
];

/// Which arguments each allowed command accepts and which ones it needs.
/// `options` are the dash-prefixed switches such as `-permsid` and `-names`.
struct ArgRule {
	command: &'static str,
	allowed: &'static [&'static str],
	required: &'static [&'static str],
	options: &'static [&'static str],
}

const fn rule(
	command: &'static str,
	allowed: &'static [&'static str],
	required: &'static [&'static str],
) -> ArgRule {
	ArgRule { command, allowed, required, options: &[] }
}

const fn rule_with_options(
	command: &'static str,
	allowed: &'static [&'static str],
	required: &'static [&'static str],
	options: &'static [&'static str],
) -> ArgRule {
	ArgRule { command, allowed, required, options }
}

const ARG_RULES: &[ArgRule] = &[
	rule("serverinfo", &[], &[]),
	rule("clientlist", &[], &[]),
	rule("channellist", &[], &[]),
	rule("servergrouplist", &[], &[]),
	rule("banlist", &[], &[]),
	rule("bandel", &["banid"], &["banid"]),
	rule("bandelall", &[], &[]),
	rule("banadd", &["ip", "name", "uid", "time", "banreason"], &[]),
	rule("banclient", &["clid", "time", "banreason"], &["clid"]),
	rule("clientkick", &["clid", "reasonid", "reasonmsg"], &["clid", "reasonid"]),
	rule("servergroupadd", &["name", "type"], &["name"]),
	rule("servergroupdel", &["sgid", "force"], &["sgid"]),
	rule("servergrouprename", &["sgid", "name"], &["sgid", "name"]),
	rule("servergroupcopy", &["ssgid", "tsgid", "name", "type"], &["ssgid", "tsgid", "name"]),
	rule("servergroupaddclient", &["sgid", "cldbid"], &["sgid", "cldbid"]),
	rule("servergroupdelclient", &["sgid", "cldbid"], &["sgid", "cldbid"]),
	rule_with_options("servergroupclientlist", &["sgid"], &["sgid"], &["-names"]),
	rule_with_options("servergrouppermlist", &["sgid"], &["sgid"], &["-permsid"]),
	rule(
		"servergroupaddperm",
		&["sgid", "permsid", "permvalue", "permnegated", "permskip"],
		&["sgid", "permsid", "permvalue"],
	),
	rule("servergroupdelperm", &["sgid", "permsid"], &["sgid", "permsid"]),
	rule("channelgrouplist", &[], &[]),
	rule("channelgroupadd", &["name", "type"], &["name"]),
	rule("channelgroupdel", &["cgid", "force"], &["cgid"]),
	rule("channelgrouprename", &["cgid", "name"], &["cgid", "name"]),
	rule("channelgroupcopy", &["scgid", "tcgid", "name", "type"], &["scgid", "tcgid", "name"]),
	rule("channelgroupclientlist", &["cid", "cldbid", "cgid"], &[]),
	rule_with_options("channelgrouppermlist", &["cgid"], &["cgid"], &["-permsid"]),
	rule(
		"channelgroupaddperm",
		&["cgid", "permsid", "permvalue", "permnegated", "permskip"],
		&["cgid", "permsid", "permvalue"],
	),
	rule("channelgroupdelperm", &["cgid", "permsid"], &["cgid", "permsid"]),
	rule("setclientchannelgroup", &["cgid", "cid", "cldbid"], &["cgid", "cid", "cldbid"]),
	rule_with_options("channelpermlist", &["cid"], &["cid"], &["-permsid"]),
	rule(
		"channeladdperm",
		&["cid", "permsid", "permvalue", "permnegated", "permskip"],
		&["cid", "permsid", "permvalue"],
	),
	rule("channeldelperm", &["cid", "permsid"], &["cid", "permsid"]),
	rule_with_options("clientpermlist", &["cldbid"], &["cldbid"], &["-permsid"]),
	rule(
		"clientaddperm",
		&["cldbid", "permsid", "permvalue", "permnegated", "permskip"],
		&["cldbid", "permsid", "permvalue"],
	),
	rule("clientdelperm", &["cldbid", "permsid"], &["cldbid", "permsid"]),
	rule("permissionlist", &[], &[]),
	rule(
		"channeledit",
		&[
			"cid",
			"channel_name",
			"channel_topic",
			"channel_description",
			"channel_password",
			"channel_needed_talk_power",
			"channel_maxclients",
			"channel_flag_password",
			"channel_flag_permanent",
			"channel_flag_semi_permanent",
			"channel_flag_temporary",
			"channel_flag_default",
			"channel_order",
			"channel_codec",
			"channel_codec_quality",
		],
		&["cid"],
	),
	rule(
		"serveredit",
		&[
			"virtualserver_name",
			"virtualserver_welcomemessage",
			"virtualserver_maxclients",
			"virtualserver_password",
			"virtualserver_default_server_group",
			"virtualserver_default_channel_group",
			"virtualserver_default_channel_admin_group",
		],
		&[],
	),
];

/// Checks a command's arguments against its rule: known names only, required ones present.
fn validate_args(command: &str, args: &[(String, String)]) -> Result<()> {
	let rule = ARG_RULES
		.iter()
		.find(|rule| rule.command == command)
		.ok_or_else(|| anyhow!("this command is not allowed from the panel"))?;
	for (name, value) in args {
		if name.starts_with('-') {
			if !rule.options.contains(&name.as_str()) {
				bail!("option {name} is not allowed for this command");
			}
			if !value.is_empty() {
				bail!("option {name} takes no value");
			}
			continue;
		}
		if name.is_empty() || !name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_') {
			bail!("invalid argument name");
		}
		if !rule.allowed.contains(&name.as_str()) {
			bail!("argument {name} is not allowed for this command");
		}
		if value.contains('\0') {
			bail!("invalid argument value");
		}
	}
	for required in rule.required {
		match args.iter().find(|(name, _)| name == required) {
			Some((_, value)) if !value.is_empty() => {}
			_ => bail!("missing argument {required}"),
		}
	}
	if command == "banadd" {
		let has_target = ["ip", "name", "uid"]
			.iter()
			.any(|key| args.iter().any(|(name, value)| name == key && !value.is_empty()));
		if !has_target {
			bail!("a ban needs an ip, name or uid");
		}
	}
	Ok(())
}

/// Builds the raw ServerQuery command line (without the trailing newline).
/// Options (`-permsid`, `-names`) go after the `name=value` arguments, like the manual shows.
pub fn build_command_line(command: &str, args: &[(String, String)]) -> String {
	let mut line = command.to_owned();
	for (name, value) in args.iter().filter(|(name, _)| !name.starts_with('-')) {
		line.push(' ');
		line.push_str(name);
		line.push('=');
		line.push_str(&escape(value));
	}
	for (name, _) in args.iter().filter(|(name, _)| name.starts_with('-')) {
		line.push(' ');
		line.push_str(name);
	}
	line
}

/// Percent-encodes a value for a WebQuery URL.
fn url_encode(value: &str) -> String {
	let mut out = String::with_capacity(value.len());
	for b in value.bytes() {
		match b {
			b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
			_ => out.push_str(&format!("%{b:02X}")),
		}
	}
	out
}

/// Builds the WebQuery path such as `/1/servergrouppermlist?sgid=6&-permsid`.
pub fn build_http_path(server_id: u32, command: &str, args: &[(String, String)]) -> String {
	let mut path = format!("/{server_id}/{command}");
	let mut sep = '?';
	for (name, value) in args.iter().filter(|(name, _)| !name.starts_with('-')) {
		path.push(sep);
		sep = '&';
		path.push_str(name);
		path.push('=');
		path.push_str(&url_encode(value));
	}
	for (name, _) in args.iter().filter(|(name, _)| name.starts_with('-')) {
		path.push(sep);
		sep = '&';
		path.push_str(name);
	}
	path
}

/// Runs one command with its arguments (`(name, value)` pairs) on the given virtual server.
/// Auto-detects the old raw ServerQuery port and the TeamSpeak 6 HTTP WebQuery port.
pub async fn run(
	host: &str,
	port: u16,
	login: &str,
	password: &str,
	server_id: u32,
	command: &str,
	args: &[(String, String)],
) -> Result<Vec<Row>> {
	run_with_protocol(host, port, login, password, server_id, command, args, "auto").await
}

/// Like `run`, with an explicit protocol: `auto`, `raw` (port 10011) or `http` (WebQuery, 10080).
pub async fn run_with_protocol(
	host: &str,
	port: u16,
	login: &str,
	password: &str,
	server_id: u32,
	command: &str,
	args: &[(String, String)],
	protocol: &str,
) -> Result<Vec<Row>> {
	if !ALLOWED.contains(&command) {
		bail!("this command is not allowed from the panel");
	}
	validate_args(command, args)?;
	match protocol {
		"http" => run_http(host, port, login, password, server_id, command, args).await,
		"raw" => {
			let stream = tokio::time::timeout(TIMEOUT, TcpStream::connect((host, port)))
				.await
				.context("the ServerQuery port did not answer in time")?
				.context("could not connect to the ServerQuery port")?;
			run_raw(stream, login, password, server_id, command, args).await
		}
		_ => {
			// Auto: try the raw port first. Only a connection failure falls back to WebQuery;
			// a login or command error from a reachable raw port is returned as it is.
			let raw = tokio::time::timeout(DETECT_TIMEOUT, TcpStream::connect((host, port))).await;
			if let Ok(Ok(stream)) = raw {
				return run_raw(stream, login, password, server_id, command, args).await;
			}
			let http_port = if port == 10011 { 10080 } else { port };
			match run_http(host, http_port, login, password, server_id, command, args).await {
				Ok(rows) => Ok(rows),
				Err(http_err) => {
					let lower = format!("{http_err:#}").to_ascii_lowercase();
					if lower.contains("could not connect") || lower.contains("did not answer") {
						bail!(
							"could not connect to the ServerQuery port ({port}) or the WebQuery port ({http_port}). TeamSpeak 6 removed the old ServerQuery port (10011): enable WebQuery (--query-http-enable, port 10080) or SSH (port 10022) on the server, or enter the WebQuery port and choose HTTP."
						)
					} else {
						Err(http_err)
					}
				}
			}
		}
	}
}

async fn run_raw(
	stream: TcpStream,
	login: &str,
	password: &str,
	server_id: u32,
	command: &str,
	args: &[(String, String)],
) -> Result<Vec<Row>> {
	let (read, mut write) = stream.into_split();
	let mut lines = BufReader::new(read).lines();

	// The greeting ("TS3" and a welcome text) comes before the first answer; `read_answer`
	// skips it, because it only stops at the `error` line.
	let send = |line: String| {
		let mut out = line.into_bytes();
		out.push(b'\n');
		out
	};
	let login_line = format!("login {} {}", escape_arg("client_login_name", login), escape_arg("client_login_password", password));
	write.write_all(&send(login_line)).await?;
	read_answer(&mut lines).await?;
	write.write_all(&send(format!("use sid={server_id}"))).await?;
	read_answer(&mut lines).await?;

	let line = build_command_line(command, args);
	write.write_all(&send(line)).await?;
	let rows = read_answer_rows(&mut lines).await?;
	let _ = write.write_all(&send("quit".to_owned())).await;
	Ok(rows)
}

async fn run_http(
	host: &str,
	port: u16,
	login: &str,
	password: &str,
	server_id: u32,
	command: &str,
	args: &[(String, String)],
) -> Result<Vec<Row>> {
	let stream = tokio::time::timeout(TIMEOUT, TcpStream::connect((host, port)))
		.await
		.context("the WebQuery port did not answer in time")?
		.context("could not connect to the WebQuery port")?;
	let path = build_http_path(server_id, command, args);
	let mut request = format!(
		"GET {path} HTTP/1.1\r\nHost: {host}:{port}\r\nAccept: application/json\r\nConnection: close\r\n"
	);
	if login.is_empty() || login.eq_ignore_ascii_case("apikey") {
		request.push_str(&format!("x-api-key: {password}\r\n"));
	} else {
		let token = base64::engine::general_purpose::STANDARD.encode(format!("{login}:{password}"));
		request.push_str(&format!("Authorization: Basic {token}\r\n"));
	}
	request.push_str("\r\n");

	let (mut read, mut write) = stream.into_split();
	write.write_all(request.as_bytes()).await?;
	let mut response = Vec::new();
	tokio::time::timeout(TIMEOUT, read.read_to_end(&mut response))
		.await
		.context("the WebQuery port did not answer in time")?
		.context("the WebQuery connection was closed")?;
	let body = http_body(&response)?;
	parse_http_answer(&body)
}

/// Extracts the body from an HTTP response (handles Content-Length and chunked encoding).
fn http_body(response: &[u8]) -> Result<String> {
	let split = response
		.windows(4)
		.position(|w| w == b"\r\n\r\n")
		.ok_or_else(|| anyhow!("the WebQuery answer is not valid HTTP"))?;
	let head = String::from_utf8_lossy(&response[..split]);
	let raw_body = &response[split + 4..];
	let status = head.lines().next().unwrap_or_default();
	if !status.contains(" 200") {
		bail!("the WebQuery server answered: {}", status.trim());
	}
	let chunked = head.lines().any(|l| {
		let l = l.to_ascii_lowercase();
		l.starts_with("transfer-encoding:") && l.contains("chunked")
	});
	let body: Vec<u8> = if chunked {
		let mut out = Vec::new();
		let mut rest = raw_body;
		loop {
			let Some(pos) = rest.windows(2).position(|w| w == b"\r\n") else { break };
			let size_line = String::from_utf8_lossy(&rest[..pos]);
			let size = usize::from_str_radix(size_line.trim().split(';').next().unwrap_or("0"), 16).unwrap_or(0);
			if size == 0 {
				break;
			}
			let start = pos + 2;
			let end = (start + size).min(rest.len());
			out.extend_from_slice(&rest[start..end]);
			rest = if end + 2 <= rest.len() { &rest[end + 2..] } else { &[] };
		}
		out
	} else {
		raw_body.to_vec()
	};
	Ok(String::from_utf8_lossy(&body).into_owned())
}

/// Parses a WebQuery JSON answer (`{"body":[...],"status":{"code":0,"message":"ok"}}`).
fn parse_http_answer(body: &str) -> Result<Vec<Row>> {
	let json: serde_json::Value = serde_json::from_str(body).map_err(|e| anyhow!("the WebQuery answer is not valid JSON: {e}"))?;
	let status = json.get("status");
	let code = status.and_then(|s| s.get("code")).and_then(|c| c.as_i64()).unwrap_or(0);
	if code != 0 {
		let message = status
			.and_then(|s| s.get("message"))
			.and_then(|m| m.as_str())
			.unwrap_or("the server refused the command");
		bail!("{message}");
	}
	let mut rows = Vec::new();
	match json.get("body") {
		Some(serde_json::Value::Array(items)) => {
			for item in items {
				if let Some(obj) = item.as_object() {
					rows.push(obj.iter().map(|(k, v)| (k.clone(), json_value_string(v))).collect());
				}
			}
		}
		Some(serde_json::Value::Object(obj)) => {
			rows.push(obj.iter().map(|(k, v)| (k.clone(), json_value_string(v))).collect());
		}
		_ => {}
	}
	Ok(rows)
}

fn json_value_string(value: &serde_json::Value) -> String {
	match value {
		serde_json::Value::String(s) => s.clone(),
		serde_json::Value::Number(n) => n.to_string(),
		serde_json::Value::Bool(b) => if *b { "1".to_owned() } else { "0".to_owned() },
		serde_json::Value::Null => String::new(),
		other => other.to_string(),
	}
}

fn escape_arg(name: &str, value: &str) -> String {
	format!("{name}={}", escape(value))
}

async fn read_answer<R>(lines: &mut tokio::io::Lines<BufReader<R>>) -> Result<()>
where
	R: tokio::io::AsyncRead + Unpin,
{
	read_answer_rows(lines).await.map(|_| ())
}

async fn read_answer_rows<R>(lines: &mut tokio::io::Lines<BufReader<R>>) -> Result<Vec<Row>>
where
	R: tokio::io::AsyncRead + Unpin,
{
	let mut rows = Vec::new();
	loop {
		let line = tokio::time::timeout(TIMEOUT, lines.next_line())
			.await
			.context("the server did not answer in time")?
			.context("the connection was closed")?
			.ok_or_else(|| anyhow!("the connection was closed"))?;
		let line = line.trim_end();
		if line.starts_with("error ") {
			check_error(line)?;
			return Ok(rows);
		}
		if !line.is_empty() {
			rows.extend(parse_rows(line));
		}
	}
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn escape_and_unescape_round_trip() {
		for text in ["plain", "with space", "a/b|c", "back\\slash", "line\nbreak\ttab"] {
			assert_eq!(unescape(&escape(text)), text);
		}
		assert_eq!(escape("a b"), "a\\sb");
	}

	#[test]
	fn parses_rows_and_values() {
		let rows = parse_rows("cid=1 client_nickname=Hello\\sWorld|cid=2 client_nickname=Other");
		assert_eq!(rows.len(), 2);
		assert_eq!(rows[0]["client_nickname"], "Hello World");
		assert_eq!(rows[1]["cid"], "2");
	}

	#[test]
	fn error_line_decides_success() {
		assert!(check_error("error id=0 msg=ok").is_ok());
		let err = check_error("error id=1024 msg=invalid\\sclientID").unwrap_err();
		assert!(err.to_string().contains("invalid clientID"));
	}

	#[test]
	fn commands_outside_the_allowlist_are_refused() {
		let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
		let result = rt.block_on(run("127.0.0.1", 1, "u", "p", 1, "serverstop", &[]));
		assert!(result.is_err());
	}

	#[test]
	fn every_allowed_command_has_an_argument_rule() {
		for command in ALLOWED {
			assert!(ARG_RULES.iter().any(|rule| rule.command == *command), "missing rule for {command}");
		}
		for rule in ARG_RULES {
			assert!(ALLOWED.contains(&rule.command), "rule for a command that is not allowed: {}", rule.command);
		}
	}

	#[test]
	fn admin_commands_are_allowed() {
		for command in [
			"serverinfo",
			"channellist",
			"clientkick",
			"banclient",
			"banadd",
			"bandelall",
			"servergroupadd",
			"servergroupdel",
			"servergrouprename",
			"servergroupcopy",
			"servergroupclientlist",
			"channelgrouplist",
			"channelgroupadd",
			"channelgroupdel",
			"channelgroupcopy",
			"channelgrouprename",
			"channelgroupclientlist",
			"channelgrouppermlist",
			"channelgroupaddperm",
			"channelgroupdelperm",
			"setclientchannelgroup",
			"channelpermlist",
			"channeladdperm",
			"channeldelperm",
			"clientpermlist",
			"clientaddperm",
			"clientdelperm",
			"permissionlist",
			"channeledit",
			"serveredit",
		] {
			assert!(ALLOWED.contains(&command), "{command} should be allowed");
		}
	}

	#[test]
	fn arguments_are_checked_against_the_rule() {
		let args = |pairs: &[(&str, &str)]| pairs.iter().map(|(k, v)| ((*k).to_owned(), (*v).to_owned())).collect::<Vec<_>>();
		assert!(validate_args("clientkick", &args(&[("clid", "1"), ("reasonid", "5")])).is_ok());
		assert!(validate_args("clientkick", &args(&[("clid", "1"), ("reasonid", "5"), ("reasonmsg", "bye")])).is_ok());
		assert!(validate_args("clientkick", &args(&[("clid", "1")])).is_err());
		assert!(validate_args("clientkick", &args(&[("clid", "1"), ("reasonid", "5"), ("evil", "1")])).is_err());
		assert!(validate_args("clientkick", &args(&[("clid", ""), ("reasonid", "5")])).is_err());
		assert!(validate_args("servergroupaddperm", &args(&[("sgid", "6"), ("permsid", "b_client_poke")])).is_err());
		assert!(validate_args("servergroupaddperm", &args(&[("sgid", "6"), ("permsid", "b_client_poke"), ("permvalue", "1")])).is_ok());
		assert!(validate_args("banadd", &args(&[("time", "0")])).is_err());
		assert!(validate_args("banadd", &args(&[("name", "Troll"), ("time", "0")])).is_ok());
		assert!(validate_args("banadd", &args(&[("uid", "abc"), ("banreason", "spam")])).is_ok());
		assert!(validate_args("bandel", &args(&[("banid", "")])).is_err());
		assert!(validate_args("serverinfo", &args(&[("foo", "bar")])).is_err());
		assert!(validate_args("serverstop", &[]).is_err());
		// Options are dash-prefixed and take no value; `names=1` is not a real TS3 argument.
		assert!(validate_args("servergrouppermlist", &args(&[("sgid", "6"), ("-permsid", "")])).is_ok());
		assert!(validate_args("servergrouppermlist", &args(&[("sgid", "6"), ("-permsid", "1")])).is_err());
		assert!(validate_args("servergrouppermlist", &args(&[("sgid", "6"), ("-names", "")])).is_err());
		assert!(validate_args("servergroupclientlist", &args(&[("sgid", "6"), ("-names", "")])).is_ok());
		assert!(validate_args("servergroupclientlist", &args(&[("sgid", "6"), ("names", "1")])).is_err());
	}

	#[test]
	fn command_lines_put_options_without_values() {
		let args = vec![("sgid".to_owned(), "6".to_owned()), ("-permsid".to_owned(), String::new())];
		assert_eq!(build_command_line("servergrouppermlist", &args), "servergrouppermlist sgid=6 -permsid");
		let args = vec![("sgid".to_owned(), "6".to_owned()), ("-names".to_owned(), String::new())];
		assert_eq!(build_command_line("servergroupclientlist", &args), "servergroupclientlist sgid=6 -names");
	}

	#[test]
	fn http_paths_encode_values_and_keep_options() {
		let args = vec![
			("sgid".to_owned(), "6".to_owned()),
			("-permsid".to_owned(), String::new()),
			("name".to_owned(), "Hello World".to_owned()),
		];
		assert_eq!(
			build_http_path(1, "servergrouppermlist", &args),
			"/1/servergrouppermlist?sgid=6&name=Hello%20World&-permsid"
		);
	}

	#[test]
	fn webquery_json_answers_become_rows() {
		let rows = parse_http_answer(r#"{"body":[{"sgid":"6","name":"Guest","sortid":70}],"status":{"code":0,"message":"ok"}}"#).unwrap();
		assert_eq!(rows.len(), 1);
		assert_eq!(rows[0]["name"], "Guest");
		assert_eq!(rows[0]["sortid"], "70");
		let rows = parse_http_answer(r#"{"status":{"code":0,"message":"ok"}}"#).unwrap();
		assert!(rows.is_empty());
		let err = parse_http_answer(r#"{"status":{"code":1281,"message":"database empty result set"}}"#).unwrap_err();
		assert!(err.to_string().contains("database empty result set"));
	}

	#[test]
	fn http_body_handles_chunked_answers() {
		let response = b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n5\r\n{\"a\":\r\n3\r\n1}\n\r\n0\r\n\r\n";
		assert_eq!(http_body(response).unwrap(), "{\"a\":1}\n");
		let response = b"HTTP/1.1 200 OK\r\nContent-Length: 7\r\n\r\n{\"a\":1}";
		assert_eq!(http_body(response).unwrap(), "{\"a\":1}");
	}

	#[test]
	fn bad_arguments_are_refused_before_connecting() {
		let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
		let err = rt
			.block_on(run("127.0.0.1", 1, "u", "p", 1, "clientkick", &[("clid".into(), "1".into())]))
			.unwrap_err();
		assert!(err.to_string().contains("missing argument reasonid"), "{err}");
		let err = rt
			.block_on(run("127.0.0.1", 1, "u", "p", 1, "servergroupadd", &[("name".into(), "x".into()), ("bad name".into(), "1".into())]))
			.unwrap_err();
		assert!(err.to_string().contains("invalid argument name"), "{err}");
	}
}
