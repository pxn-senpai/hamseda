//! Diagnostic: registers each notification variant and prints the server's answer.
use std::collections::VecDeque;
use std::time::Duration;

use futures::StreamExt;
use tsclientlib::{ChannelId, Connection, Identity, StreamItem};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
	let address = std::env::args().nth(1).unwrap_or_else(|| "127.0.0.1:9987".to_owned());
	let mut con = Connection::build(address)
		.identity(Identity::create())
		.name("NotifyDiag".to_owned())
		.connect()?;

	let variants: Vec<(&str, Option<u64>)> = vec![
		("server", None),
		("channel", Some(0)),
		("textserver", None),
		("textchannel", None),
		("textchannel", Some(0)),
		("textprivate", None),
	];
	let mut sent = false;
	let mut pending: VecDeque<String> = VecDeque::new();
	let deadline = tokio::time::Instant::now() + Duration::from_secs(40);
	loop {
		let next = tokio::time::timeout_at(deadline, con.events().next()).await;
		let item = match next {
			Err(_) | Ok(None) => break,
			Ok(Some(Err(e))) => {
				eprintln!("[diag] stream error: {e}");
				break;
			}
			Ok(Some(Ok(item))) => item,
		};
		match item {
			StreamItem::BookEvents(_) if !sent => {
				sent = true;
				for (event, id) in &variants {
					let label = format!("{event} id={id:?}");
					match con.register_notify(event, id.map(ChannelId)) {
						Ok(_) => pending.push_back(label),
						Err(e) => eprintln!("[diag] {label} could not be sent: {e}"),
					}
				}
			}
			StreamItem::MessageResult(_, res) => {
				let label = pending.pop_front().unwrap_or_else(|| "?".to_owned());
				eprintln!("[diag] {label} -> {res:?}");
			}
			_ => {}
		}
	}
	eprintln!("[diag] finished, {} answers still missing", pending.len());
	Ok(())
}
