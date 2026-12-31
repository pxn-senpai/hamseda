// Local labels for channels (tags) and local colour overrides for roles.
// TeamSpeak keeps neither colours nor tags, so they live on this device only.
// Role colours are keyed by server id + group id, so two servers with the same role name
// do not share a colour and a renamed group keeps its colour.

const TAGS_KEY = 'hamseda.channelTags';
const ROLE_COLORS_KEY = 'hamseda.roleColors';

const TAG_PALETTE = ['#60a5fa', '#34d399', '#f59e0b', '#f472b6', '#a78bfa', '#22d3ee', '#f87171', '#84cc16'];

function readMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeMap<T>(key: string, value: Record<string, T>) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the labels then simply do not persist.
  }
}

export function getChannelTags(channelName: string): string[] {
  return readMap<string[]>(TAGS_KEY)[channelName] ?? [];
}

export function setChannelTags(channelName: string, tags: string[]) {
  const map = readMap<string[]>(TAGS_KEY);
  const clean = [...new Set(tags.map((t) => t.trim()).filter(Boolean))].slice(0, 6);
  if (clean.length) map[channelName] = clean;
  else delete map[channelName];
  writeMap(TAGS_KEY, map);
}

/** Same tag always gets the same colour, on every channel. */
export function tagColor(tag: string): string {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return TAG_PALETTE[h % TAG_PALETTE.length];
}

function roleKey(serverId: string, groupId: number): string {
  return `${serverId}:${groupId}`;
}

// Components that show role colours listen here, so a colour picked in one view (profile,
// admin panel, section heading) updates every other view on this device right away.
const roleColorListeners = new Set<() => void>();
let roleColorRevision = 0;

export function subscribeRoleColorChanges(listener: () => void): () => void {
  roleColorListeners.add(listener);
  return () => {
    roleColorListeners.delete(listener);
  };
}

export function roleColorRevisionSnapshot(): number {
  return roleColorRevision;
}

export function getRoleColorOverride(serverId: string, groupId: number, legacyName?: string): string | undefined {
  const map = readMap<string>(ROLE_COLORS_KEY);
  const key = roleKey(serverId, groupId);
  if (map[key]) return map[key];
  // Older versions stored the colour by role name; keep those choices working.
  return legacyName ? map[legacyName] : undefined;
}

export function setRoleColorOverride(serverId: string, groupId: number, color: string | null, legacyName?: string) {
  const map = readMap<string>(ROLE_COLORS_KEY);
  const key = roleKey(serverId, groupId);
  if (color) map[key] = color;
  else delete map[key];
  if (legacyName && legacyName in map) delete map[legacyName];
  writeMap(ROLE_COLORS_KEY, map);
  roleColorRevision++;
  for (const listener of roleColorListeners) listener();
}
