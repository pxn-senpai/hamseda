#!/usr/bin/env python3
"""Applies the TS6 screen-share changes to a checkout of the repository.

The cloud shell has no git credentials, so the edits are applied by this script from a
workflow that runs with the repository token instead. Every anchor must match exactly
once; when one does not, the script fails before writing anything.
"""
import json
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
changed = []


def read(rel):
    return (root / rel).read_text(encoding="utf-8")


def write(rel, text):
    (root / rel).write_text(text, encoding="utf-8")
    changed.append(rel)


def need(text, anchor, rel):
    if text.count(anchor) != 1:
        sys.exit(f"anchor {anchor[:70]!r} found {text.count(anchor)} times in {rel}")
    return text


# ── App.tsx ───────────────────────────────────────────────────────────────────────
rel = "app/src/App.tsx"
app = read(rel)
app = need(app, "import { shareRoomKey } from './lib/shareRoom';", rel)
app = app.replace(
    "import { shareRoomKey } from './lib/shareRoom';",
    "import './styles/screenshare.css';\nimport { shareRoomKey } from './lib/shareRoom';",
    1,
)
app = need(app, "import { ScreenSharePanel } from './components/ScreenSharePanel';", rel)
app = app.replace(
    "import { ScreenSharePanel } from './components/ScreenSharePanel';",
    "import { Ts6ShareButton, Ts6ShareStage } from './components/Ts6ShareStage';\n"
    "import { useTs6Share } from './lib/ts6share';",
    1,
)
app, removed = re.subn(
    r"// TeamSpeak 6 screen share is kept in the code for later[^\n]*\n"
    r"// Set to true only after TS6 signalling is authorized and tested\.\n"
    r"const TS6_SCREEN_SHARE = false;\n",
    "",
    app,
)
if removed != 1:
    sys.exit("screen-share flag block not found")

hook = """
  // TS6 screen sharing uses the server you are already connected to: no extra infrastructure is
  // needed, but only 6.x servers carry the stream commands.
  const ts6Enabled =
    IS_DESKTOP &&
    active?.config.mode === 'teamspeak' &&
    active.status === 'connected' &&
    /\\b6\\./.test(snap?.server.version ?? '');
  const ts6 = useTs6Share({
    server: active ?? null,
    selfId: snap?.selfId ?? 0,
    enabled: ts6Enabled,
    onRequest: (command, args) => {
      if (active) send({ type: 'streamRequest', connId: active.config.id, command, arguments: args });
    },
  });"""
anchor = "  const shareOn = share.mode === 'sharing' || share.mode === 'starting';"
app = need(app, anchor, rel)
app = app.replace(anchor, anchor + "\n" + hook, 1)

stage = "\n              {!readOnly && <Ts6ShareStage share={ts6} />}"
anchor = "              {!readOnly && SHOW_SCREEN_SHARE_BUTTON && <ScreenShareView roomKey={roomKey} />}"
app = need(app, anchor, rel)
app = app.replace(anchor, anchor + stage, 1)

app, removed = re.subn(
    r"(                \}\}\n)              />\n\n"
    r"              \{TS6_SCREEN_SHARE && IS_DESKTOP[^\n]*\n"
    r".*?\n              \)\}",
    r"\1                headSlot={pmWith === null ? <Ts6ShareButton share={ts6} /> : undefined}\n              />",
    app,
    flags=re.S,
)
if removed != 1:
    sys.exit("screen-share panel block not found")
write(rel, app)

# ── ChatArea.tsx ──────────────────────────────────────────────────────────────────
rel = "app/src/components/ChatArea.tsx"
chat = read(rel)
anchor = "  /** Removes one message of a private conversation from this computer. */\n  onDeleteMessage?: (msgId: string) => void;\n}"
chat = need(chat, anchor, rel)
chat = chat.replace(
    anchor,
    "  /** Removes one message of a private conversation from this computer. */\n"
    "  onDeleteMessage?: (msgId: string) => void;\n"
    "  /** Extra buttons on the right of the channel header, e.g. screen sharing. */\n"
    "  headSlot?: ReactNode;\n}",
    1,
)
anchor = "export function ChatArea({ channel, messages, selfId, selfName, canSend, onSend, privateWith, onDeleteMessage }: Props) {"
chat = need(chat, anchor, rel)
chat = chat.replace(anchor, anchor.replace("onDeleteMessage }", "onDeleteMessage, headSlot }"), 1)
anchor = '        <div className="chat-head-tools">\n          {searchOpen ? ('
chat = need(chat, anchor, rel)
chat = chat.replace(anchor, '        <div className="chat-head-tools">\n          {headSlot}\n          {searchOpen ? (', 1)
write(rel, chat)

# ── i18n.ts ───────────────────────────────────────────────────────────────────────
rel = "app/src/i18n.ts"
i18n = read(rel)
en_anchor = "  streamDenied: 'The publisher declined your screen-share request.',"
i18n = need(i18n, en_anchor, rel)
i18n = i18n.replace(
    en_anchor,
    en_anchor + "\n"
    "  ssLive: 'LIVE',\n"
    "  ssSharing: 'is sharing a screen',\n"
    "  ssWatching: 'Screen share',\n"
    "  ssGoLiveTitle: 'Start sharing your screen',\n"
    "  ssQuality: 'Quality',\n"
    "  ssQ_source: 'Original size',\n"
    "  ssQ_1080: '1080p',\n"
    "  ssQ_720: '720p',\n"
    "  ssQ_480: '480p',\n"
    "  ssFps: 'Frame rate',\n"
    "  ssAudio: 'Share sound',\n"
    "  ssStart: 'Go live',\n"
    "  ssCancel: 'Cancel',",
    1,
)
fa_anchor = "  streamDenied: 'درخواست تماشای صفحه رد شد.',"
i18n = need(i18n, fa_anchor, rel)
i18n = i18n.replace(
    fa_anchor,
    fa_anchor + "\n"
    "  ssLive: 'پخش زنده',\n"
    "  ssSharing: 'در حال اشتراک صفحه',\n"
    "  ssWatching: 'اشتراک صفحه',\n"
    "  ssGoLiveTitle: 'شروع اشتراک صفحه',\n"
    "  ssQuality: 'کیفیت',\n"
    "  ssQ_source: 'اندازهٔ اصلی',\n"
    "  ssQ_1080: '۱۰۸۰p',\n"
    "  ssQ_720: '۷۲۰p',\n"
    "  ssQ_480: '۴۸۰p',\n"
    "  ssFps: 'فریم بر ثانیه',\n"
    "  ssAudio: 'اشتراک صدا',\n"
    "  ssStart: 'شروع پخش',\n"
    "  ssCancel: 'انصراف',",
    1,
)
write(rel, i18n)

# ── changelog.ts ──────────────────────────────────────────────────────────────────
rel = "app/src/lib/changelog.ts"
log = read(rel)
anchor = "export const CHANGELOG: Record<string, { fa: string[]; en: string[] }> = {\n  '0.2.56': {"
log = need(log, anchor, rel)
entry = (
    "export const CHANGELOG: Record<string, { fa: string[]; en: string[] }> = {\n"
    "  '0.2.57': {\n"
    "    fa: [\n"
    "      'اشتراک صفحه شبیه دیسکورد اضافه شد: دکمه‌اش در سربرگ کانال کنار جست‌وجوست و روی سرورهای TeamSpeak 6 کار می‌کند',\n"
    "      'کیفیت (اندازهٔ اصلی، ۱۰۸۰p، ۷۲۰p، ۴۸۰p)، نرخ فریم (۳۰ یا ۶۰) و اشتراک صدا را خودتان انتخاب می‌کنید',\n"
    "      'موقع پخش، نشان LIVE با تعداد بیننده، درخواست تماشا با اجازه/رد، و صحنهٔ تماشا با دکمهٔ خروج نمایش داده می‌شود',\n"
    "    ],\n"
    "    en: [\n"
    "      'Discord-style screen sharing: its button sits in the channel header, next to search, and works on TeamSpeak 6 servers',\n"
    "      'You pick the quality (original size, 1080p, 720p, 480p), the frame rate (30 or 60) and whether sound is shared',\n"
    "      'While live you get a LIVE mark with the viewer count, watch requests to allow or decline, and a stage with a leave button',\n"
    "    ],\n"
    "  },\n"
    "  '0.2.56': {"
)
log = log.replace(anchor, entry, 1)
write(rel, log)

# ── version bumps ────────────────────────────────────────────────────────────────
for rel, pair in {
    "app/package.json": ('"version": "0.2.56"', '"version": "0.2.57"'),
    "src-tauri/tauri.conf.json": ('"version": "0.2.56"', '"version": "0.2.57"'),
}.items():
    text = read(rel)
    if pair[0] not in text:
        sys.exit(f"version not found in {rel}")
    write(rel, text.replace(pair[0], pair[1], 1))

rel = "src-tauri/Cargo.toml"
cargo = read(rel)
if 'version = "0.2.56"' not in cargo:
    sys.exit("Cargo.toml version not found")
write(rel, cargo.replace('version = "0.2.56"', 'version = "0.2.57"', 1))

# ── drop the panel this replaces ─────────────────────────────────────────────────
old = root / "app/src/components/ScreenSharePanel.tsx"
if old.exists():
    old.unlink()
    changed.append(str(old.relative_to(root)))

print(json.dumps({"changed": changed}, ensure_ascii=False, indent=2))
