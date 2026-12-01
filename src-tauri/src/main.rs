//! Hamseda desktop shell.
//!
//! The React UI calls two commands (`connect_server`, `send_action`). Events from the
//! Rust core are forwarded to the window as `hamseda://event`, with the JSON shapes in
//! `core/src/protocol.rs` (the same shapes the UI already uses from the Node bridge).

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;

use hamseda_core::protocol::{Action, Event};
use hamseda_core::session::{spawn_session, SessionHandle};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tauri_plugin_autostart::{ManagerExt, MacosLauncher};
use tokio::sync::mpsc;

mod logs;

/// Name of the event the UI listens to.
const EVENT_NAME: &str = "hamseda://event";

#[derive(Default)]
struct AppState {
	/// Running sessions, by the connection id the UI chose (the bookmark id).
	sessions: Mutex<HashMap<String, ActiveSession>>,
	next_generation: AtomicU64,
	/// Closing the window hides it in the tray instead of quitting. Set by the UI.
	close_to_tray: AtomicBool,
}

struct ActiveSession {
	generation: u64,
	handle: SessionHandle,
}

/// Opens a connection to a TeamSpeak 3 server. Replacing a session with the same id
/// sends a disconnect action to the old session before storing the new one.
#[tauri::command]
async fn connect_server(
	app: AppHandle,
	state: State<'_, AppState>,
	conn_id: String,
	address: String,
	port: u16,
	nickname: String,
	password: Option<String>,
) -> Result<(), String> {
	// One identity per server, kept in the app's data folder, so the server knows this user again.
	let data_dir = app.path().app_data_dir().map_err(|e| format!("no app data folder: {e}"))?;
	let file_name: String = format!("{address}_{port}")
		.chars()
		.map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' { c } else { '_' })
		.collect();
	let identity_path = data_dir.join("identities").join(format!("{file_name}.json"));
	let identity = hamseda_core::identity::load_or_create(&identity_path)
		.map_err(|e| format!("{e:#}"))?;

	let (tx, mut rx) = mpsc::unbounded_channel::<Event>();
	let generation = state.next_generation.fetch_add(1, Ordering::Relaxed);
	let mut sessions = state
		.sessions
		.lock()
		.map_err(|_| "internal lock error".to_string())?;
	let handle = spawn_session(conn_id.clone(), address, port, nickname, password, identity, tx);
	if let Some(old) = sessions.insert(conn_id.clone(), ActiveSession { generation, handle }) {
		// Dropping the sender alone does not stop a connected session; request a clean exit.
		let _ = old.handle.actions.send(Action::Disconnect);
	}
	drop(sessions);

	// Ignore queued events from replaced sessions that reuse the same bookmark id.
	let forward_app = app.clone();
	tokio::spawn(async move {
		while let Some(event) = rx.recv().await {
			let current = forward_app
				.state::<AppState>()
				.sessions
				.lock()
				.ok()
				.and_then(|sessions| sessions.get(&conn_id).map(|s| s.generation));
			if current == Some(generation) {
				let _ = forward_app.emit(EVENT_NAME, event);
			}
		}
	});
	Ok(())
}

/// Lists microphones and speakers for the settings screen.
#[tauri::command]
fn list_audio_devices() -> hamseda_core::audio::AudioDevices {
	hamseda_core::audio::list_devices()
}

/// Sends a UI action (join, chat, mute/deafen, disconnect) to a running session.
#[tauri::command]
fn send_action(state: State<'_, AppState>, conn_id: String, action: Action) -> Result<(), String> {
	let sessions = state
		.sessions
		.lock()
		.map_err(|_| "internal lock error".to_string())?;
	let handle = sessions
		.get(&conn_id)
		.ok_or_else(|| "this server is not connected".to_string())?;
	handle
		.handle
		.actions
		.send(action)
		.map_err(|_| "the connection has already closed".to_string())
}

/// Appends one line to the chat or debug log in the app's logs folder.
#[tauri::command]
fn append_log(app: AppHandle, file: String, line: String, max_bytes: u64) -> Result<(), String> {
	let dir = logs_dir(&app)?;
	logs::append_line(&dir, &file, &line, max_bytes).map_err(|e| e.to_string())
}

/// Opens the logs folder in the system file manager.
#[tauri::command]
fn open_logs_dir(app: AppHandle) -> Result<(), String> {
	let dir = logs_dir(&app)?;
	let opener = if cfg!(target_os = "windows") { "explorer" } else { "xdg-open" };
	std::process::Command::new(opener)
		.arg(&dir)
		.spawn()
		.map(|_| ())
		.map_err(|e| e.to_string())
}

/// Turns starting with Windows on or off.
#[tauri::command]
fn set_autostart(app: AppHandle, on: bool) -> Result<(), String> {
	let manager = app.autolaunch();
	let result = if on { manager.enable() } else { manager.disable() };
	result.map_err(|e| e.to_string())
}

/// Chooses whether closing the window keeps ava in the tray.
#[tauri::command]
fn set_close_to_tray(state: State<'_, AppState>, on: bool) {
	state.close_to_tray.store(on, Ordering::Relaxed);
}

fn logs_dir(app: &AppHandle) -> Result<std::path::PathBuf, String> {
	Ok(app
		.path()
		.app_data_dir()
		.map_err(|e| format!("no app data folder: {e}"))?
		.join("logs"))
}

fn show_main_window(app: &AppHandle) {
	if let Some(window) = app.get_webview_window("main") {
		let _ = window.show();
		let _ = window.unminimize();
		let _ = window.set_focus();
	}
}

/// The icon next to the clock: a left click opens the window, the menu shows or quits.
fn build_tray(app: &tauri::App) -> tauri::Result<()> {
	let show = MenuItem::with_id(app, "show", "نمایش ava", true, None::<&str>)?;
	let quit = MenuItem::with_id(app, "quit", "خروج", true, None::<&str>)?;
	let menu = Menu::with_items(app, &[&show, &quit])?;
	let mut builder = TrayIconBuilder::with_id("main-tray")
		.menu(&menu)
		.tooltip("ava")
		.on_menu_event(|app, event| match event.id().as_ref() {
			"show" => show_main_window(app),
			"quit" => app.exit(0),
			_ => {}
		})
		.on_tray_icon_event(|tray, event| {
			if let TrayIconEvent::Click {
				button: MouseButton::Left,
				button_state: MouseButtonState::Up,
				..
			} = event
			{
				show_main_window(tray.app_handle());
			}
		});
	if let Some(icon) = app.default_window_icon() {
		builder = builder.icon(icon.clone());
	}
	builder.build(app)?;
	Ok(())
}

fn main() {
	tauri::Builder::default()
		.plugin(tauri_plugin_updater::Builder::new().build())
		.plugin(tauri_plugin_process::init())
		.plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
		.manage(AppState::default())
		.setup(|app| {
			// A missing tray must not stop the app from starting, so a failure is only logged.
			if let Err(e) = build_tray(app) {
				eprintln!("tray icon unavailable: {e}");
			}
			Ok(())
		})
		.on_window_event(|window, event| {
			if let WindowEvent::CloseRequested { api, .. } = event {
				let to_tray = window
					.app_handle()
					.state::<AppState>()
					.close_to_tray
					.load(Ordering::Relaxed);
				if to_tray {
					api.prevent_close();
					let _ = window.hide();
				}
			}
		})
		.invoke_handler(tauri::generate_handler![
			connect_server,
			send_action,
			list_audio_devices,
			append_log,
			open_logs_dir,
			set_autostart,
			set_close_to_tray
		])
		.run(tauri::generate_context!())
		.expect("error while running Hamseda");
}
