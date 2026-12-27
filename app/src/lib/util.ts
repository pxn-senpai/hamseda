import type { Group } from '../types';
import type { Key } from '../i18n';

/** Small stable number from a string, used to pick colors. */
export function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** First visible letter of a name (works for Persian too). */
export function initial(name: string): string {
  const ch = Array.from(name.trim())[0];
  return ch ? ch.toUpperCase() : '?';
}

export function avatarColor(name: string): string {
  // 38% lightness keeps white initials at AA contrast on every hue.
  return `hsl(${hash(name) % 360} 55% 38%)`;
}

/** First letter or digit of a rank name, skipping decorative symbols like "┃● ". */
export function rankInitial(name: string): string {
  const ch = Array.from(name).find((c) => /[\p{L}\p{N}]/u.test(c));
  return ch ? ch.toUpperCase() : '?';
}

/** Sorts server groups from the highest rank down.
 *  TeamSpeak's `i_group_sort_id` puts lower values first, so a smaller number is a higher rank. */
export function sortGroupsByRank(groups: Group[]): Group[] {
  return [...groups].sort((a, b) => a.sortId - b.sortId || a.id - b.id);
}

/** Groups TeamSpeak shows as rank badges: those with an icon. Servers without any icons keep all groups. */
export function rankGroups(groups: Group[]): Group[] {
  const withIcon = groups.filter((g) => g.iconId !== 0);
  return withIcon.length > 0 ? withIcon : groups;
}

// TeamSpeak groups have no color, so Hamseda picks one locally by importance.
// (A backend could store real colors later; see the capability table.)
const ROLE_COLORS = ['var(--role-1)', 'var(--role-2)', 'var(--role-3)', 'var(--role-4)', 'var(--role-5)', 'var(--role-6)'];

export function roleColor(group: Group | undefined, sortedGroups: Group[]): string | undefined {
  if (!group) return undefined;
  if (group.color) return group.color;
  const i = sortedGroups.findIndex((g) => g.id === group.id);
  return ROLE_COLORS[(i < 0 ? 0 : i) % ROLE_COLORS.length];
}

/** TeamSpeak spacer names look like "[cspacer]Title". Returns the visible title ('' for pure lines). */
const SPACER_PREFIX = /^\[(?:c|l|r|\*)?spacer\d*\]/i;
export function spacerLabel(name: string): string {
  const label = name.replace(SPACER_PREFIX, '').trim();
  return /^[\s\-_=.~*#\u2014\u2013]*$/.test(label) ? '' : label;
}

/** Where a spacer's text sits: [cspacer] centre, [rspacer] right, [lspacer] and plain [spacer] left. */
export function spacerAlign(name: string): 'center' | 'left' | 'right' {
  const m = /^\[(c|l|r|\*)?spacer\d*\]/i.exec(name);
  const k = m?.[1]?.toLowerCase();
  return k === 'c' ? 'center' : k === 'r' ? 'right' : 'left';
}

/** "[*spacer]abc" means: repeat "abc" across the whole line. */
export function spacerRepeats(name: string): boolean {
  return /^\[\*spacer\d*\]/i.test(name);
}

/** Decorative text (box lines, symbols, emoji) has no letters or digits: it needs symbol fonts and no letter-spacing. */
export function isArtLabel(label: string): boolean {
  return label.length > 0 && !/[\p{L}\p{N}]/u.test(label);
}

export function formatTime(ts: number, lang: string): string {
  return new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' }).format(ts);
}

export function formatDay(ts: number, lang: string): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(ts);
}

/** Counts and numbers in the digits of the interface language. */
export function formatNumber(n: number, lang: string): string {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(n);
}

/** Error codes from the bridge/core mapped to readable text keys; unknown text falls back to a generic message. */
const ERROR_KEYS: Record<string, Key> = {
  'desktop-unsupported': 'errDesktopUnsupported',
  'bridge-down': 'bridgeDown',
  'Invalid server address': 'errBadAddress',
  'Invalid port': 'errBadPort',
  'Invalid nickname': 'errBadNickname',
  'Invalid query port': 'errBadQueryPort',
  'Unknown mode': 'errUnknownMode',
};

export function errorKey(message?: string): Key {
  return (message && ERROR_KEYS[message]) || 'errConnectFailed';
}
