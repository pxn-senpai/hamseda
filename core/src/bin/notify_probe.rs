//! Diagnostic: for several client versions, connects and registers each notification
//! variant, then prints the server's answer.
use std::collections::VecDeque;
use std::time::Duration;

use futures::StreamExt;
use tsclientlib::{ChannelId, Connection, Identity, StreamItem, Version};

async fn run(address: &str, version: Version, label: &str) -> anyhow::Result<()> {
	let mut con = Connection::build(address.to_owned())
		.identity(Identity::create())
		.name("NotifyDiag".to_owned())
		.version(version)
		.connect()?;

	let variants: Vec<(&str, Option<u64>)> = vec![
		("server", None),
		("textserver", None),
		("textchannel", None),
		("textprivate", None),
	];
	let mut sent = false;
	let mut pending: VecDeque<String> = VecDeque::new();
	let deadline = tokio::time::Instant::now() + Duration::from_secs(25);
	loop {
		let next = tokio::time::timeout_at(deadline, con.events().next()).await;
		let item = match next {
			Err(_) | Ok(None) => break,
			Ok(Some(Err(e))) => {
				eprintln!("[diag {label}] stream error: {e}");
				break;
			}
			Ok(Some(Ok(item))) => item,
		};
		match item {
			StreamItem::BookEvents(_) if !sent => {
				sent = true;
				if let Ok(_) = con.diag_rename("NotifyDiag2") { pending.push_back("clientupdate-rename".to_owned()); }
				for (event, id) in &variants {
					let name = format!("{label} {event} id={id:?}");
					match con.register_notify(event, id.map(ChannelId)) {
						Ok(_) => pending.push_back(name),
						Err(e) => eprintln!("[diag] {name} could not be sent: {e}"),
					}
				}
			}
			StreamItem::MessageResult(_, res) => {
				let name = pending.pop_front().unwrap_or_else(|| "?".to_owned());
				eprintln!("[diag] {name} -> {res:?}");
			}
			_ => {}
		}
	}
	Ok(())
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
	let address = std::env::args().nth(1).unwrap_or_else(|| "127.0.0.1:9987".to_owned());
	let versions = [
		(Version::Windows_3_X_X__1, "default-3.X"),
		(Version::Windows_3_5_7__3, "win-3.5.7"),
		(Version::Linux_3_5_7__1, "linux-3.5.7"),
		(Version::Windows_5_0_0_beta_21__1, "win-5.0.0-beta21"),
	];
	for (version, label) in versions {
		if let Err(e) = run(&address, version, label).await {
			eprintln!("[diag {label}] could not connect: {e}");
		}
	}
	Ok(())
}
