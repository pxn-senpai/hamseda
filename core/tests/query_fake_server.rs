//! Runs the ServerQuery client against a small fake server that speaks the same text protocol.

use hamseda_core::query;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpListener;

#[tokio::test]
async fn lists_clients_and_reports_errors() {
	let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
	let port = listener.local_addr().unwrap().port();
	tokio::spawn(async move {
		// Each query call opens its own connection, so keep accepting.
		loop {
			let (stream, _) = listener.accept().await.unwrap();
			tokio::spawn(serve(stream));
		}
	});

	let rows = query::run("127.0.0.1", port, "admin", "secret", 1, "clientlist", &[]).await.unwrap();
	assert_eq!(rows.len(), 2);
	assert_eq!(rows[0]["client_nickname"], "Hello World");
	assert_eq!(rows[1]["clid"], "2");

	let rows = query::run(
		"127.0.0.1",
		port,
		"admin",
		"secret",
		1,
		"servergroupaddclient",
		&[("sgid".into(), "6".into()), ("cldbid".into(), "3".into())],
	)
	.await
	.unwrap();
	assert!(rows.is_empty());

	let perms = query::run("127.0.0.1", port, "admin", "secret", 1, "servergrouppermlist", &[("sgid".into(), "6".into())])
		.await
		.unwrap();
	assert_eq!(perms[0]["permsid"], "b_client_kick_from_server");
	query::run(
		"127.0.0.1",
		port,
		"admin",
		"secret",
		1,
		"servergroupaddperm",
		&[
			("sgid".into(), "6".into()),
			("permsid".into(), "b_client_poke".into()),
			("permvalue".into(), "1".into()),
			("permnegated".into(), "0".into()),
			("permskip".into(), "0".into()),
		],
	)
	.await
	.unwrap();

	let err = query::run("127.0.0.1", port, "admin", "secret", 1, "bandel", &[("banid".into(), "9".into())])
		.await
		.unwrap_err();
	assert!(err.to_string().contains("database empty result set"), "{err}");
}

#[tokio::test]
async fn admin_commands_reach_the_server_with_escaped_arguments() {
	let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
	let port = listener.local_addr().unwrap().port();
	tokio::spawn(async move {
		loop {
			let (stream, _) = listener.accept().await.unwrap();
			tokio::spawn(serve(stream));
		}
	});

	let run = |command: &'static str, args: Vec<(&str, &str)>| {
		let args: Vec<(String, String)> = args.into_iter().map(|(k, v)| (k.to_owned(), v.to_owned())).collect();
		async move { query::run("127.0.0.1", port, "admin", "secret", 1, command, &args).await }
	};

	let rows = run("serverinfo", vec![]).await.unwrap();
	assert_eq!(rows[0]["virtualserver_name"], "Demo Server");

	let rows = run("channellist", vec![]).await.unwrap();
	assert_eq!(rows[0]["channel_name"], "Lobby");

	let rows = run("servergroupclientlist", vec![("sgid", "6"), ("names", "1")]).await.unwrap();
	assert_eq!(rows[0]["client_nickname"], "Hello World");

	let rows = run("clientkick", vec![("clid", "2"), ("reasonid", "5"), ("reasonmsg", "bye now")]).await.unwrap();
	assert!(rows.is_empty());

	let rows = run("banclient", vec![("clid", "2"), ("time", "3600"), ("banreason", "spam")]).await.unwrap();
	assert!(rows.is_empty());

	let rows = run("banadd", vec![("name", "Bad Guy"), ("time", "0"), ("banreason", "rules")]).await.unwrap();
	assert!(rows.is_empty());

	let rows = run("bandelall", vec![]).await.unwrap();
	assert!(rows.is_empty());

	let rows = run("servergroupadd", vec![("name", "Helpers"), ("type", "1")]).await.unwrap();
	assert_eq!(rows[0]["sgid"], "7");

	let rows = run("servergroupdel", vec![("sgid", "7"), ("force", "1")]).await.unwrap();
	assert!(rows.is_empty());

	let err = run("clientkick", vec![("clid", "2")]).await.unwrap_err();
	assert!(err.to_string().contains("missing argument reasonid"), "{err}");
	let err = run("banadd", vec![("time", "0")]).await.unwrap_err();
	assert!(err.to_string().contains("a ban needs an ip, name or uid"), "{err}");
}

async fn serve(stream: tokio::net::TcpStream) {
	{
		let (read, mut write) = stream.into_split();
		write.write_all(b"TS3\nWelcome to the TeamSpeak ServerQuery interface\n").await.unwrap();
		let mut lines = BufReader::new(read).lines();
		while let Ok(Some(line)) = lines.next_line().await {
			let reply = if line.starts_with("login ") {
				"error id=0 msg=ok\n".to_owned()
			} else if line.starts_with("use ") {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "serverinfo" {
				"virtualserver_id=1 virtualserver_name=Demo\\sServer virtualserver_clientsonline=2\nerror id=0 msg=ok\n".to_owned()
			} else if line == "clientlist" {
				"clid=1 client_nickname=Hello\\sWorld|clid=2 client_nickname=Other\nerror id=0 msg=ok\n".to_owned()
			} else if line == "channellist" {
				"cid=1 channel_name=Lobby total_clients=2\nerror id=0 msg=ok\n".to_owned()
			} else if line == "servergroupclientlist sgid=6 names=1" {
				"cldbid=3 client_nickname=Hello\\sWorld client_unique_identifier=abc\nerror id=0 msg=ok\n".to_owned()
			} else if line == "clientkick clid=2 reasonid=5 reasonmsg=bye\\snow" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "banclient clid=2 time=3600 banreason=spam" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "banadd name=Bad\\sGuy time=0 banreason=rules" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "bandelall" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "servergroupadd name=Helpers type=1" {
				"sgid=7\nerror id=0 msg=ok\n".to_owned()
			} else if line == "servergroupdel sgid=7 force=1" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "bandel banid=9" {
				"error id=1281 msg=database\\sempty\\sresult\\sset\n".to_owned()
			} else if line == "servergroupaddclient sgid=6 cldbid=3" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "servergrouppermlist sgid=6" {
				"permid=1 permsid=b_client_kick_from_server permvalue=1 permnegated=0 permskip=0\nerror id=0 msg=ok\n".to_owned()
			} else if line == "servergroupaddperm sgid=6 permsid=b_client_poke permvalue=1 permnegated=0 permskip=0" {
				"error id=0 msg=ok\n".to_owned()
			} else if line == "quit" {
				break;
			} else {
				"error id=256 msg=command\\snot\\sfound\n".to_owned()
			};
			write.write_all(reply.as_bytes()).await.unwrap();
		}
	}
}
