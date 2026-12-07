#!/usr/bin/env python3
"""Move the push-to-talk key off the system-wide registration while the app window has focus."""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
MAIN = ROOT / "src-tauri" / "src" / "main.rs"
text = MAIN.read_text(encoding="utf-8")


def swap(old: str, new: str) -> None:
    global text
    count = text.count(old)
    if count != 1:
        sys.exit(f"patch: expected 1 match, found {count} for {old.splitlines()[0]!r}")
    text = text.replace(old, new)


swap(
    "\t/// The push-to-talk key registered for the whole system, if any.\n"
    "\tptt_key: Mutex<Option<Shortcut>>,\n",
    "\t/// The push-to-talk key the user chose, if any.\n"
    "\tptt_key: Mutex<Option<Shortcut>>,\n"
    "\t/// Whether the app window has the focus. The talk key is only taken from other\n"
    "\t/// programs while the window does not have it, so it still types here.\n"
    "\twindow_focused: AtomicBool,\n",
)

OLD_PTT = """\
/// Registers the push-to-talk key for the whole system (`None` removes it).
/// The key works while another program has the focus. The code is a key name such as "KeyV" or "F13".
#[tauri::command]
fn ptt_set_key(app: AppHandle, state: State<'_, AppState>, code: Option<String>) -> Result<(), String> {
\tlet next = match code.as_deref() {
\t\tSome(text) => Some(text.parse::<Shortcut>().map_err(|e| e.to_string())?),
\t\tNone => None,
\t};
\tlet mut current = state.ptt_key.lock().map_err(|_| "push-to-talk key is busy".to_string())?;
\tlet shortcuts = app.global_shortcut();
\tif let Some(key) = next {
\t\tlet previous = current.take();
\t\tif let Some(old) = previous.as_ref() {
\t\t\tlet _ = shortcuts.unregister(old.clone());
\t\t}
\t\tif let Err(e) = shortcuts.register(key.clone()) {
\t\t\t// A refused key must not leave push-to-talk without a key: put the old one back.
\t\t\tif let Some(old) = previous {
\t\t\t\tif shortcuts.register(old.clone()).is_ok() {
\t\t\t\t\t*current = Some(old);
\t\t\t\t}
\t\t\t}
\t\t\treturn Err(e.to_string());
\t\t}
\t\t*current = Some(key);
\t} else if let Some(old) = current.take() {
\t\tlet _ = shortcuts.unregister(old);
\t}
\tOk(())
}

"""

NEW_PTT = """\
/// Adds or removes the push-to-talk key for the whole system.
///
/// The key is only taken from other programs while this window does not have the focus,
/// so the same key still types normally in the chat and in the settings here.
fn apply_global_ptt(app: &AppHandle, key: &Shortcut, register: bool) -> Result<(), String> {
\tlet shortcuts = app.global_shortcut();
\tif register {
\t\tshortcuts.register(key.clone()).map_err(|e| e.to_string())
\t} else {
\t\tshortcuts.unregister(key.clone()).map_err(|e| e.to_string())
\t}
}

/// Registers the push-to-talk key chosen by the user (`None` removes it).
/// The key works while another program has the focus. The code is a key name such as "KeyV" or "F13".
#[tauri::command]
fn ptt_set_key(app: AppHandle, state: State<'_, AppState>, code: Option<String>) -> Result<(), String> {
\tlet next = match code.as_deref() {
\t\tSome(text) => Some(text.parse::<Shortcut>().map_err(|e| e.to_string())?),
\t\tNone => None,
\t};
\tlet focused = state.window_focused.load(Ordering::Relaxed);
\tlet mut current = state.ptt_key.lock().map_err(|_| "push-to-talk key is busy".to_string())?;
\tlet previous = current.take();
\tif let Some(old) = previous.as_ref() {
\t\tlet _ = apply_global_ptt(&app, old, false);
\t}
\tlet Some(key) = next else {
\t\treturn Ok(());
\t};
\t// While the window has the focus the UI reads the key itself, so it is left alone
\t// and the letter is typed as usual. It is taken system-wide again when focus leaves.
\tif !focused {
\t\tif let Err(e) = apply_global_ptt(&app, &key, true) {
\t\t\t// A refused key must not leave push-to-talk without a key: put the old one back.
\t\t\t*current = previous;
\t\t\tif let Some(old) = current.as_ref() {
\t\t\t\tlet _ = apply_global_ptt(&app, old, true);
\t\t\t}
\t\t\treturn Err(e);
\t\t}
\t}
\t*current = Some(key);
\tOk(())
}

"""

swap(OLD_PTT, NEW_PTT)

OLD_EVENT = """\
\t\t\tif let Err(e) = build_tray(app) {
\t\t\t\teprintln!("tray icon unavailable: {e}");
\t\t\t}
\t\t\tOk(())
\t\t})
\t\t.on_window_event(|window, event| {
\t\t\tif let WindowEvent::CloseRequested { api, .. } = event {
"""

NEW_EVENT = """\
\t\t\tif let Err(e) = build_tray(app) {
\t\t\t\teprintln!("tray icon unavailable: {e}");
\t\t\t}
\t\t\tlet focused = app
\t\t\t\t.get_webview_window("main")
\t\t\t\t.and_then(|w| w.is_focused().ok())
\t\t\t\t.unwrap_or(true);
\t\t\tapp.state::<AppState>().window_focused.store(focused, Ordering::Relaxed);
\t\t\tOk(())
\t\t})
\t\t.on_window_event(|window, event| {
\t\t\t// The talk key is registered system-wide only while this window is in the
\t\t\t// background; with the focus the page reads the key, so it still types.
\t\t\tif let WindowEvent::Focused(focused) = event {
\t\t\t\tlet app = window.app_handle();
\t\t\t\tlet state = app.state::<AppState>();
\t\t\t\tstate.window_focused.store(*focused, Ordering::Relaxed);
\t\t\t\tlet key = state.ptt_key.lock().ok().and_then(|k| k.clone());
\t\t\t\tif let Some(key) = key {
\t\t\t\t\tlet _ = apply_global_ptt(app, &key, !*focused);
\t\t\t\t}
\t\t\t}
\t\t\tif let WindowEvent::CloseRequested { api, .. } = event {
"""

swap(OLD_EVENT, NEW_EVENT)

MAIN.write_text(text, encoding="utf-8")
print("patched", MAIN)

# The patch is one-time: leave no trace of the workflow and this script.
for temp in (ROOT / "ptt_fix.py", ROOT / ".github" / "workflows" / "apply-ptt-fix.yml"):
    temp.unlink(missing_ok=True)
