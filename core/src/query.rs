//! TeamSpeak ServerQuery: the plain-text admin protocol (port 10011 by default).
//!
//! Each call opens its own connection, logs in, runs one command and closes. ServerQuery
//! is not encrypted: the login and password go over the network as plain text, so only use
//! it on a network you trust.

use std::collections::HashMap;
use std::time::Duration;

use anyhow::{anyhow, bail, Context, Result};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;

const TIMEOUT: Duration = Duration::from_secs(10);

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
	"servergroupaddclient",
	"servergroupdelclient",
	"servergrouppermlist",
	"servergroupaddperm",
	"servergroupdelperm",
];

/// Runs one command with its arguments (`(name, value)` pairs) on the given virtual server.
pub async fn run(
	host: &str,
	port: u16,
	login: &str,
	password: &str,
	server_id: u32,
	command: &str,
	args: &[(String, String)],
) -> Result<Vec<Row>> {
	if !ALLOWED.contains(&command) {
		bail!("this command is not allowed from the panel");
	}
	for (name, _) in args {
		if name.is_empty() || !name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_') {
			bail!("invalid argument name");
		}
	}
	let stream = tokio::time::timeout(TIMEOUT, TcpStream::connect((host, port)))
		.await
		.context("the ServerQuery port did not answer in time")?
		.context("could not connect to the ServerQuery port")?;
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

	let mut line = command.to_owned();
	for (name, value) in args {
		line.push(' ');
		line.push_str(name);
		line.push('=');
		line.push_str(&escape(value));
	}
	write.write_all(&send(line)).await?;
	let rows = read_answer_rows(&mut lines).await?;
	let _ = write.write_all(&send("quit".to_owned())).await;
	Ok(rows)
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
}
