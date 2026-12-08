"""One-off patch for 0.2.58. Runs once on main, verifies every anchor, then removes itself."""

import os
import pathlib
import sys


def sub(path, old, new):
    p = pathlib.Path(path)
    s = p.read_text(encoding='utf-8')
    if s.count(old) != 1:
        sys.exit(f'{path}: expected exactly one match, found {s.count(old)}: {old!r}')
    p.write_text(s.replace(old, new, 1), encoding='utf-8')
    print(f'patched {path}')


# --- version 0.2.58 -------------------------------------------------------------------------
sub('app/package.json', '"version": "0.2.57"', '"version": "0.2.58"')
sub('src-tauri/Cargo.toml', 'version = "0.2.57"', 'version = "0.2.58"')
sub('src-tauri/tauri.conf.json', '"version": "0.2.57"', '"version": "0.2.58"')

# --- what's new -----------------------------------------------------------------------------
ENTRY = """  '0.2.58': {
    fa: [
      'دکمهٔ اشتراک صفحه از سربرگ کانال به پنل کاربری منتقل شد: کنار میکروفن و هدفون، همان‌جا که در کانال صوتی هستید',
      'وقتی پخش زنده است همان دکمه قرمز می‌شود و با یک کلیک پخش قطع می‌شود؛ تعداد بیننده‌ها روی گوشهٔ دکمه نشان داده می‌شود',
    ],
    en: [
      'The screen share button moved from the channel header to the user panel: next to the microphone and headphones, where you are while in a voice channel',
      'While live the same button turns red and one click stops the stream; the viewer count sits on its corner',
    ],
  },
"""
ANCHOR = "export const CHANGELOG: Record<string, { fa: string[]; en: string[] }> = {\n"
sub('app/src/lib/changelog.ts', ANCHOR, ANCHOR + ENTRY)

# --- the button moves from the chat header into the user panel -------------------------------
sub(
    'app/src/App.tsx',
    "                onSettings={() => setDialog({ kind: 'settings' })}\n                onLeave={",
    "                onSettings={() => setDialog({ kind: 'settings' })}\n"
    "                shareSlot={<Ts6ShareButton share={ts6} />}\n"
    "                onLeave={",
)
sub(
    'app/src/App.tsx',
    "                headSlot={pmWith === null ? <Ts6ShareButton share={ts6} /> : undefined}\n",
    '',
)

sub(
    'app/src/components/ChatArea.tsx',
    "  /** Extra buttons on the right of the channel header, e.g. screen sharing. */\n  headSlot?: ReactNode;\n",
    '',
)
sub(
    'app/src/components/ChatArea.tsx',
    'onDeleteMessage, headSlot }: Props)',
    'onDeleteMessage }: Props)',
)
sub(
    'app/src/components/ChatArea.tsx',
    '        <div className="chat-head-tools">\n          {headSlot}\n',
    '        <div className="chat-head-tools">\n',
)

# --- remove the one-off workflow and this script ---------------------------------------------
os.remove('.github/workflows/tmp-patch.yml')
os.remove('.github/tmp_patch.py')
print('done')
