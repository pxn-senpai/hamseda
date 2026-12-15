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

	let err = query::run("127.0.0.1", port, "admin", "secret", 1, "bandel", &[("banid".into(), "9".into())])
		.await
		.unwrap_err();
	assert!(err.to_string().contains("database empty result set"), "{err}");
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
			} else if line == "clientlist" {
				"clid=1 client_nickname=Hello\\sWorld|clid=2 client_nickname=Other\nerror id=0 msg=ok\n".to_owned()
			} else if line == "bandel banid=9" {
				"error id=1281 msg=database\\sempty\\sresult\\sset\n".to_owned()
			} else if line == "servergroupaddclient sgid=6 cldbid=3" {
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
