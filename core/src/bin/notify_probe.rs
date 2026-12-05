//! Diagnostic: connects to the server and tries notification registration in two ways:
//! immediately after the book, and again after a 3 second pause. Also tries unregister.
use std::collections::VecDeque;
use std::time::{Duration, Instant};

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
		("textserver", None),
		("textchannel", None),
		("textprivate", None),
	];
	let mut book_at: Option<Instant> = None;
	let mut delayed_done = false;
	let mut pending: VecDeque<String> = VecDeque::new();
	let deadline = Instant::now() + Duration::from_secs(40);
	loop {
		if Instant::now() > deadline {
			break;
		}
		// Second round, three seconds after the book: does waiting change the answer?
		if let Some(t) = book_at {
			if !delayed_done && t.elapsed() >= Duration::from_secs(3) {
				delayed_done = true;
				for (event, id) in &variants {
					let name = format!("delayed {event} id={id:?}");
					match con.register_notify(event, id.map(ChannelId)) {
						Ok(_) => pending.push_back(name),
						Err(e) => eprintln!("[diag] {name} could not be sent: {e}"),
					}
				}
			}
		}
		let next = tokio::time::timeout(Duration::from_millis(500), con.events().next()).await;
		let item = match next {
			Err(_) => continue,
			Ok(None) => break,
			Ok(Some(Err(e))) => {
				eprintln!("[diag] stream error: {e}");
				break;
			}
			Ok(Some(Ok(item))) => item,
		};
		match item {
			StreamItem::BookEvents(_) if book_at.is_none() => {
				book_at = Some(Instant::now());
				match con.diag_unregister() {
					Ok(_) => pending.push_back("servernotifyunregister".to_owned()),
					Err(e) => eprintln!("[diag] unregister could not be sent: {e}"),
				}
				for (event, id) in &variants {
					let name = format!("immediate {event} id={id:?}");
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
