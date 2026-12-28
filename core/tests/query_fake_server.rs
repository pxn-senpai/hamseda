//! Runs the ServerQuery client against a small fake server that speaks the same text protocol
//! as a real TeamSpeak 3 server (including its strict argument and option rules), plus a fake
//! TeamSpeak 6 WebQuery HTTP server.

use hamseda_core::query;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpListener;

async fn spawn_fake() -> u16 {
	let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
	let port = listener.local_addr().unwrap().port();
	tokio::spawn(async move {
		// Each query call opens its own connection, so keep accepting.
		loop {
			let (stream, _) = listener.accept().await.unwrap();
			tokio::spawn(serve(stream));
		}
	});
	port
}

#[tokio::test]
async fn lists_clients_and_reports_errors() {
	let port = spawn_fake().await;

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

	// Without `-permsid` a real TS3 server only returns `permid`; the panel must ask for names.
	let perms = query::run("127.0.0.1", port, "admin", "secret", 1, "servergrouppermlist", &[("sgid".into(), "6".into())])
		.await
		.unwrap();
	assert_eq!(perms[0]["permid"], "1");
	assert!(perms[0].get("permsid").is_none(), "TS3 omits permsid without -permsid");

	let perms = query::run(
		"127.0.0.1",
		port,
		"admin",
		"secret",
		1,
		"servergrouppermlist",
		&[("sgid".into(), "6".into()), ("-permsid".into(), String::new())],
	)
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
	let port = spawn_fake().await;

	let run = |command: &'static str, args: Vec<(&str, &str)>| {
		let args: Vec<(String, String)> = args.into_iter().map(|(k, v)| (k.to_owned(), v.to_owned())).collect();
		async move { query::run("127.0.0.1", port, "admin", "secret", 1, command, &args).await }
	};

	let rows = run("serverinfo", vec![]).await.unwrap();
	assert_eq!(rows[0]["virtualserver_name"], "Demo Server");

	let rows = run("channellist", vec![]).await.unwrap();
	assert_eq!(rows[0]["channel_name"], "Lobby");

	// `names=1` is not a real TS3 argument; the real option is `-names`. The client refuses
	// it before it reaches the server (the fake server also answers 1538 for it).
	let err = run("servergroupclientlist", vec![("sgid", "6"), ("names", "1")]).await.unwrap_err();
	assert!(err.to_string().contains("not allowed"), "{err}");
	let rows = run("servergroupclientlist", vec![("sgid", "6"), ("-names", "")]).await.unwrap();
	assert_eq!(rows[0]["client_nickname"], "Hello World");
	let rows = run("servergroupclientlist", vec![("sgid", "6")]).await.unwrap();
	assert_eq!(rows[0]["cldbid"], "3");
	assert!(rows[0].get("client_nickname").is_none());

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

	let rows = run("servergrouprename", vec![("sgid", "7"), ("name", "Helpers 2")]).await.unwrap();
	assert!(rows.is_empty());

	let rows = run("servergroupcopy", vec![("ssgid", "7"), ("tsgid", "0"), ("name", "Copy"), ("type", "1")]).await.unwrap();
	assert_eq!(rows[0]["sgid"], "8");

	let rows = run("servergroupdel", vec![("sgid", "7"), ("force", "1")]).await.unwrap();
	assert!(rows.is_empty());

	// Channel groups and their permissions.
	let rows = run("channelgrouplist", vec![]).await.unwrap();
	assert_eq!(rows[0]["name"], "Channel Admin");
	let rows = run("channelgroupadd", vec![("name", "VIP"), ("type", "1")]).await.unwrap();
	assert_eq!(rows[0]["cgid"], "9");
	let rows = run("channelgrouprename", vec![("cgid", "9"), ("name", "VIP 2")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("channelgroupcopy", vec![("scgid", "9"), ("tcgid", "0"), ("name", "VIP 3"), ("type", "1")]).await.unwrap();
	assert_eq!(rows[0]["cgid"], "10");
	let rows = run("channelgroupclientlist", vec![("cid", "1"), ("cldbid", "3")]).await.unwrap();
	assert_eq!(rows[0]["cgid"], "5");
	let rows = run("setclientchannelgroup", vec![("cgid", "5"), ("cid", "1"), ("cldbid", "3")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("channelgrouppermlist", vec![("cgid", "5"), ("-permsid", "")]).await.unwrap();
	assert_eq!(rows[0]["permsid"], "b_channel_modify_name");
	let rows = run("channelgroupaddperm", vec![("cgid", "5"), ("permsid", "b_channel_modify_topic"), ("permvalue", "1")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("channelgroupdelperm", vec![("cgid", "5"), ("permsid", "b_channel_modify_topic")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("channelgroupdel", vec![("cgid", "9"), ("force", "1")]).await.unwrap();
	assert!(rows.is_empty());

	// Channel, client and instance permissions.
	let rows = run("channelpermlist", vec![("cid", "1"), ("-permsid", "")]).await.unwrap();
	assert_eq!(rows[0]["permsid"], "b_channel_join_permanent");
	let rows = run("channeladdperm", vec![("cid", "1"), ("permsid", "b_channel_join_permanent"), ("permvalue", "1")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("channeldelperm", vec![("cid", "1"), ("permsid", "b_channel_join_permanent")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("clientpermlist", vec![("cldbid", "3"), ("-permsid", "")]).await.unwrap();
	assert_eq!(rows[0]["permsid"], "b_client_info_view");
	let rows = run("clientaddperm", vec![("cldbid", "3"), ("permsid", "b_client_info_view"), ("permvalue", "1")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("clientdelperm", vec![("cldbid", "3"), ("permsid", "b_client_info_view")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("permissionlist", vec![]).await.unwrap();
	assert_eq!(rows[0]["permsid"], "b_client_poke");

	let rows = run("channeledit", vec![("cid", "1"), ("channel_needed_talk_power", "50")]).await.unwrap();
	assert!(rows.is_empty());
	let rows = run("serveredit", vec![("virtualserver_default_server_group", "8")]).await.unwrap();
	assert!(rows.is_empty());

	let err = run("clientkick", vec![("clid", "2")]).await.unwrap_err();
	assert!(err.to_string().contains("missing argument reasonid"), "{err}");
	let err = run("banadd", vec![("time", "0")]).await.unwrap_err();
	assert!(err.to_string().contains("a ban needs an ip, name or uid"), "{err}");
}

#[tokio::test]
async fn webquery_runs_commands_over_http() {
	let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
	let port = listener.local_addr().unwrap().port();
	tokio::spawn(async move {
		loop {
			let (stream, _) = listener.accept().await.unwrap();
			tokio::spawn(serve_http(stream));
		}
	});

	let rows = query::run_with_protocol(
		"127.0.0.1",
		port,
		"admin",
		"secret",
		1,
		"servergrouppermlist",
		&[("sgid".into(), "6".into()), ("-permsid".into(), String::new())],
		"http",
	)
	.await
	.unwrap();
	assert_eq!(rows.len(), 1);
	assert_eq!(rows[0]["permsid"], "b_client_kick_from_server");
	assert_eq!(rows[0]["permvalue"], "1");

	let err = query::run_with_protocol("127.0.0.1", port, "admin", "secret", 1, "bandel", &[("banid".into(), "9".into())], "http")
		.await
		.unwrap_err();
	assert!(err.to_string().contains("database empty result set"), "{err}");
}

#[tokio::test]
async fn auto_detection_falls_back_to_webquery_on_10080() {
	// Auto mode tries the old raw port (10011) first; when nothing listens there it tries
	// WebQuery on 10080. Skip when the port is already taken on this machine.
	let Ok(listener) = TcpListener::bind("127.0.0.1:10080").await else { return };
	tokio::spawn(async move {
		loop {
			let (stream, _) = listener.accept().await.unwrap();
			tokio::spawn(serve_http(stream));
		}
	});
	let rows = query::run(
		"127.0.0.1",
		10011,
		"admin",
		"secret",
		1,
		"servergrouppermlist",
		&[("sgid".into(), "6".into()), ("-permsid".into(), String::new())],
	)
	.await
	.unwrap();
	assert_eq!(rows[0]["permsid"], "b_client_kick_from_server");
}

async fn serve(stream: tokio::net::TcpStream) {
	let (read, mut write) = stream.into_split();
	write.write_all(b"TS3\nWelcome to the TeamSpeak ServerQuery interface\n").await.unwrap();
	let mut lines = BufReader::new(read).lines();
	while let Ok(Some(line)) = lines.next_line().await {
		let reply = if line.starts_with("login ") || line.starts_with("use ") {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "serverinfo" {
			"virtualserver_id=1 virtualserver_name=Demo\\sServer virtualserver_clientsonline=2\nerror id=0 msg=ok\n".to_owned()
		} else if line == "clientlist" {
			"clid=1 client_nickname=Hello\\sWorld|clid=2 client_nickname=Other\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channellist" {
			"cid=1 channel_name=Lobby total_clients=2\nerror id=0 msg=ok\n".to_owned()
		} else if line == "servergroupclientlist sgid=6 -names" {
			"cldbid=3 client_nickname=Hello\\sWorld client_unique_identifier=abc\nerror id=0 msg=ok\n".to_owned()
		} else if line == "servergroupclientlist sgid=6" {
			"cldbid=3\nerror id=0 msg=ok\n".to_owned()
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
		} else if line == "servergrouprename sgid=7 name=Helpers\\s2" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "servergroupcopy ssgid=7 tsgid=0 name=Copy type=1" {
			"sgid=8\nerror id=0 msg=ok\n".to_owned()
		} else if line == "servergroupdel sgid=7 force=1" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "bandel banid=9" {
			"error id=1281 msg=database\\sempty\\sresult\\sset\n".to_owned()
		} else if line == "servergroupaddclient sgid=6 cldbid=3" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "servergrouppermlist sgid=6" {
			"permid=1 permvalue=1 permnegated=0 permskip=0\nerror id=0 msg=ok\n".to_owned()
		} else if line == "servergrouppermlist sgid=6 -permsid" {
			"permid=1 permsid=b_client_kick_from_server permvalue=1 permnegated=0 permskip=0\nerror id=0 msg=ok\n".to_owned()
		} else if line == "servergroupaddperm sgid=6 permsid=b_client_poke permvalue=1 permnegated=0 permskip=0" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channelgrouplist" {
			"cgid=5 name=Channel\\sAdmin type=1 iconid=0 savedb=1 sortid=0 namemode=0 n_modifyp=75 n_member_addp=50 n_member_removep=50\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channelgroupadd name=VIP type=1" {
			"cgid=9\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channelgrouprename cgid=9 name=VIP\\s2" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channelgroupcopy scgid=9 tcgid=0 name=VIP\\s3 type=1" {
			"cgid=10\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channelgroupclientlist cid=1 cldbid=3" {
			"cid=1 cldbid=3 cgid=5\nerror id=0 msg=ok\n".to_owned()
		} else if line == "setclientchannelgroup cgid=5 cid=1 cldbid=3" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channelgrouppermlist cgid=5 -permsid" {
			"permid=2 permsid=b_channel_modify_name permvalue=1 permnegated=0 permskip=0\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channelgroupaddperm cgid=5 permsid=b_channel_modify_topic permvalue=1" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channelgroupdelperm cgid=5 permsid=b_channel_modify_topic" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channelgroupdel cgid=9 force=1" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channelpermlist cid=1 -permsid" {
			"permid=3 permsid=b_channel_join_permanent permvalue=1 permnegated=0 permskip=0\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channeladdperm cid=1 permsid=b_channel_join_permanent permvalue=1" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "channeldelperm cid=1 permsid=b_channel_join_permanent" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "clientpermlist cldbid=3 -permsid" {
			"permid=4 permsid=b_client_info_view permvalue=1 permnegated=0 permskip=0\nerror id=0 msg=ok\n".to_owned()
		} else if line == "clientaddperm cldbid=3 permsid=b_client_info_view permvalue=1" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "clientdelperm cldbid=3 permsid=b_client_info_view" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "permissionlist" {
			"permid=1 permsid=b_client_poke permdesc=Poke\\sa\\sclient\nerror id=0 msg=ok\n".to_owned()
		} else if line == "channeledit cid=1 channel_needed_talk_power=50" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "serveredit virtualserver_default_server_group=8" {
			"error id=0 msg=ok\n".to_owned()
		} else if line == "quit" {
			break;
		} else if line.starts_with("servergroupclientlist ") && line.contains("names=1") {
			// Real TS3 rejects unknown parameters with 1538.
			"error id=1538 msg=invalid\\sparameter\n".to_owned()
		} else {
			"error id=256 msg=command\\snot\\sfound\n".to_owned()
		};
		write.write_all(reply.as_bytes()).await.unwrap();
	}
}

async fn serve_http(stream: tokio::net::TcpStream) {
	let (mut read, mut write) = stream.into_split();
	let mut buf = vec![0u8; 4096];
	let n = read.read(&mut buf).await.unwrap_or(0);
	let request = String::from_utf8_lossy(&buf[..n]).to_string();
	let first = request.lines().next().unwrap_or_default();
	let authorized = request.contains("Authorization: Basic YWRtaW46c2VjcmV0");
	let (status, body) = if !authorized {
		(401, r#"{"status":{"code":2568,"message":"invalid loginname or password"}}"#.to_owned())
	} else if first.starts_with("GET /1/servergrouppermlist?sgid=6&-permsid ") {
		(
			200,
			r#"{"body":[{"permid":"1","permsid":"b_client_kick_from_server","permvalue":"1","permnegated":"0","permskip":"0"}],"status":{"code":0,"message":"ok"}}"#
				.to_owned(),
		)
	} else if first.starts_with("GET /1/bandel?banid=9 ") {
		(200, r#"{"status":{"code":1281,"message":"database empty result set"}}"#.to_owned())
	} else {
		(200, r#"{"status":{"code":256,"message":"command not found"}}"#.to_owned())
	};
	let response = format!(
		"HTTP/1.1 {status} OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
		body.len()
	);
	let _ = write.write_all(response.as_bytes()).await;
}
