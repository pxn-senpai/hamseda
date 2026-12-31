import type { Client, Group } from '../types';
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

// Box drawing, block elements, geometric shapes and a few ASCII ornaments that servers put
// around group names, e.g. "┃● MANAGEMENT" or " ━ MANAGMENT━".
const ROLE_EDGE_DECOR =
  /^[\s\u2500-\u259f\u25a0-\u25ff\u2022\u00b7\u2013\u2014~*|_\-]+|[\s\u2500-\u259f\u25a0-\u25ff\u2022\u00b7\u2013\u2014~*|_\-]+$/gu;

/** The readable part of a group name, without the server's decorative symbols. Display only:
 *  the raw name stays untouched for the admin panel and edits. */
export function cleanRoleName(raw: string): string {
  const cleaned = raw.replace(ROLE_EDGE_DECOR, '').trim();
  return cleaned || raw.trim();
}

/** Downloaded server group icon for an icon id. TeaSpeak may send it signed; ids are unsigned. */
export function groupIconSrc(groupIcons: Record<number, string> | undefined, iconId?: number | string): string | undefined {
  if (!groupIcons || iconId === undefined || iconId === '') return undefined;
  const n = Number(iconId);
  if (!Number.isFinite(n) || n === 0) return undefined;
  return groupIcons[n] ?? groupIcons[n >>> 0];
}

/** Sorts server groups from the highest rank down.
 *  TeamSpeak's `i_group_sort_id` puts lower values first, so a smaller number is a higher rank. */
export function sortGroupsByRank(groups: Group[]): Group[] {
  return [...groups].sort((a, b) => a.sortId - b.sortId || a.id - b.id);
}

/** Every server group is a role. The icon is optional decoration, so nothing is filtered out;
 *  the list is only ordered from the highest rank down. The server's default group (usually
 *  Guest) is a fallback, so it always sorts after explicit roles whatever its sort id is. */
export function rankGroups(groups: Group[], defaultGroupId?: number): Group[] {
  const sorted = sortGroupsByRank(groups);
  if (!defaultGroupId) return sorted;
  return [...sorted.filter((g) => g.id !== defaultGroupId), ...sorted.filter((g) => g.id === defaultGroupId)];
}

/** A client's server roles, highest rank first. TeamSpeak puts every client in the server's
 *  default group (usually Guest). It is a fallback, not a rank, so it is hidden as soon as the
 *  client has any other role and never outranks them; a client with no other role still shows it. */
export function clientRoles(groupIds: number[], groups: Group[], defaultGroupId?: number): Group[] {
  const sorted = rankGroups(groups, defaultGroupId);
  const explicit = sorted.filter((g) => g.id !== defaultGroupId && groupIds.includes(g.id));
  if (explicit.length > 0) return explicit;
  if (!defaultGroupId) return [];
  return sorted.filter((g) => g.id === defaultGroupId && groupIds.includes(g.id));
}

/** A client's channel role. The default channel group is what everyone gets automatically,
 *  so it is not shown as a role; only an explicitly set channel group is. */
export function clientChannelRole(channelGroupId: number | undefined, channelGroups: Group[], defaultGroupId?: number): Group | undefined {
  if (!channelGroupId) return undefined;
  if (defaultGroupId && channelGroupId === defaultGroupId) return undefined;
  return sortGroupsByRank(channelGroups).find((g) => g.id === channelGroupId);
}

// TeamSpeak groups have no color, so Hamseda picks one locally from the group itself.
// Hashing the id and name keeps a role's color stable when the group list changes.
export const ROLE_COLOR_TOKENS = ['var(--role-1)', 'var(--role-2)', 'var(--role-3)', 'var(--role-4)', 'var(--role-5)', 'var(--role-6)'];

export function roleColor(group: Group | undefined, _sortedGroups?: Group[]): string | undefined {
  if (!group) return undefined;
  if (group.color) return group.color;
  return ROLE_COLOR_TOKENS[hash(`${group.id}:${group.name}`) % ROLE_COLOR_TOKENS.length];
}

/** TeamSpeak's channel member order: talk power (high first), then talker flag, then name. */
export function sortClientsByTalkPower(clients: Client[]): Client[] {
  return [...clients].sort(
    (a, b) =>
      (b.talkPower ?? 0) - (a.talkPower ?? 0) ||
      Number(Boolean(b.isTalker)) - Number(Boolean(a.isTalker)) ||
      a.nickname.localeCompare(b.nickname),
  );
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
