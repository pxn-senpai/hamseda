#!/usr/bin/env python3
"""Profile page fixes for 0.2.60: wire the new module, translate, fix layout."""
import pathlib

ROOT = pathlib.Path(".")


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def write(rel, text):
    (ROOT / rel).write_text(text, encoding="utf-8")


def swap(rel, pairs):
    s = read(rel)
    for old, new in pairs:
        assert s.count(old) == 1, (rel, old[:50], s.count(old))
        s = s.replace(old, new, 1)
    write(rel, s)


IMPORTS = """import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, MessageCircle, MoreVertical, Plus, Search, Settings, Sparkles } from 'lucide-react';
import { getVersion } from '@tauri-apps/api/app';
import { useSettings } from '../settings';
import type { ServerConfig, ServerState } from '../types';
import { Avatar } from './Avatar';
import { CHANGELOG } from '../lib/changelog';
import { useWhatsNew } from '../lib/whatsNew';
import { WhatsNewDialog } from './WhatsNewDialog';
import { ProfilePage } from './ProfilePage';
import { loadProfile } from '../lib/profile';
import { initial } from '../lib/util';

"""

EN_ANCHOR = "  profRenamed: 'Name saved. It will be used on your next connection.',\n"
EN_KEYS = """  profTabProfile: 'Profile',
  profAbout: 'About me',
  profNoBio: 'No bio yet. You can write one in Settings.',
  profId: 'User ID',
  profCopy: 'Copy',
  profCopied: 'Copied',
  statusDescOnline: 'Others see you as available.',
  statusDescIdle: 'You have not been active for a while.',
  statusDescDnd: 'Notifications stay silent.',
  statusDescInvisible: 'Others see you as offline.',
"""
FA_ANCHOR = "  addServer: 'افزودن سرور',\n"
FA_KEYS = """  profTabProfile: 'پروفایل',
  profAbout: 'دربارهٔ من',
  profNoBio: 'هنوز بیویی نداری. می‌توانی در تنظیمات بنویسی.',
  profId: 'شناسهٔ کاربر',
  profCopy: 'کپی',
  profCopied: 'کپی شد',
  statusDescOnline: 'دیگران می‌بینند که حاضرید.',
  statusDescIdle: 'مدتی است فعالیت نداشته‌اید.',
  statusDescDnd: 'اعلان‌ها بی‌صدا می‌شوند.',
  statusDescInvisible: 'برای دیگران آفلاین نشان داده می‌شوید.',
"""

CHANGELOG_ANCHOR = "export const CHANGELOG: Record<string, { fa: string[]; en: string[] }> = {\n"
CHANGELOG_ENTRY = """  '0.2.60': {
    fa: [
      'صفحهٔ پروفایل درست شد: اطلاعات ساختگی حذف شد و همهٔ متن‌ها به زبان برنامه درآمدند',
      'چیدمان دسکتاپ و موبایل اصلاح شد و آواتار و بنر با یک ورودی فایل کار می‌کنند',
      'نام جدید بلافاصله نمایش داده می‌شود و انتخاب وضعیت و حذف عکس درست کار می‌کند',
    ],
    en: [
      'Profile page fixed: made-up information is gone and every text follows the app language',
      'Desktop and phone layouts corrected; the avatar and the banner use one file input each',
      'A new name shows at once, and the status picker and picture removal work as expected',
    ],
  },
"""

CSS_APPEND = """
/* ---- Profile page: real data only, form sections, focus ring ---- */
.srv-profile-avatar {
  padding: 0;
  background: none;
  font: inherit;
  color: inherit;
}
.srv-profile-avatar:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.srv-profile-hero .srv-profile-tools {
  margin-inline-start: auto;
}
.srv-dot-sm {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.srv-profile-form {
  display: grid;
  gap: 16px;
}
.srv-profile-form .srv-banner-preview {
  margin-bottom: 10px;
}
.srv-profile-form .srv-banner-hint {
  display: block;
  margin-top: 8px;
}
.srv-profile-form .srv-tool {
  margin-top: 10px;
}
.srv-profile-status-sec {
  margin-top: 18px;
}
.srv-status-note {
  display: block;
  margin-top: 10px;
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.6;
}
@media (max-width: 640px) {
  .srv-profile-hero {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .srv-profile-identity {
    text-align: center;
  }
  .srv-profile-hero .srv-profile-tools {
    margin-inline-start: 0;
    width: 100%;
    justify-content: center;
  }
}
"""

# 1. ServerHome.tsx: the page now lives in ProfilePage.tsx
p = "app/src/components/ServerHome.tsx"
s = read(p)
start = s.index("/** Full profile page:")
end = s.index("/** Home screen: the update notice")
s = s[:start] + s[end:]
head_end = s.index("type Filter = 'all'")
write(p, IMPORTS + s[head_end:])

# 2. i18n.ts: keys for the new texts
p = "app/src/i18n.ts"
s = read(p)
assert s.count(EN_ANCHOR) == 1, "en anchor"
assert s.count(FA_ANCHOR) == 1, "fa anchor"
s = s.replace(EN_ANCHOR, EN_ANCHOR + EN_KEYS, 1)
s = s.replace(FA_ANCHOR, FA_KEYS + FA_ANCHOR, 1)
write(p, s)

# 3. layout.css: side-by-side hero, avatar that overlaps the banner, form blocks
swap(
    "app/src/styles/layout.css",
    [
        (
            ".srv-profile-hero {\n  display: flex; gap: 20px; align-items: flex-end; flex-wrap: wrap;\n  padding: 0 24px 18px; margin-top: -54px; position: relative; z-index: 2;\n}",
            ".srv-profile-hero {\n  display: flex; flex-direction: row; text-align: start;\n  gap: 20px; align-items: center; flex-wrap: wrap;\n  padding: 18px 24px; position: relative; z-index: 2;\n}",
        ),
        (
            ".srv-profile-identity { flex: 1; min-width: 220px; padding-bottom: 4px; }",
            ".srv-profile-identity { flex: 1; min-width: 220px; padding-bottom: 4px; text-align: start; }",
        ),
        (
            ".srv-profile-avatar {\n  position: relative; width: 104px; height: 104px; border-radius: 22px; overflow: hidden;\n  border: 4px solid var(--bg-chat, #0b1220); box-shadow: 0 12px 30px rgba(0,0,0,.5);\n  cursor: pointer; flex-shrink: 0;\n}",
            ".srv-profile-hero .srv-profile-avatar {\n  position: relative; width: 104px; height: 104px; border-radius: 22px; overflow: hidden;\n  border: 4px solid var(--bg-chat, #0b1220); box-shadow: 0 12px 30px rgba(0,0,0,.5);\n  cursor: pointer; flex-shrink: 0; margin-top: -71px;\n}",
        ),
    ],
)
s = read("app/src/styles/layout.css")
if "srv-dot-sm" not in s:
    write("app/src/styles/layout.css", s + CSS_APPEND)

# 4. changelog.ts
p = "app/src/lib/changelog.ts"
s = read(p)
assert s.count(CHANGELOG_ANCHOR) == 1, "changelog anchor"
write(p, s.replace(CHANGELOG_ANCHOR, CHANGELOG_ANCHOR + CHANGELOG_ENTRY, 1))

# 5. version 0.2.59 -> 0.2.60
for rel, old, new in [
    ("app/package.json", '"version": "0.2.59"', '"version": "0.2.60"'),
    ("src-tauri/Cargo.toml", 'version = "0.2.59"', 'version = "0.2.60"'),
    ("src-tauri/tauri.conf.json", '"version": "0.2.59"', '"version": "0.2.60"'),
]:
    swap(rel, [(old, new)])

print("patched")
