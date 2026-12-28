// Unit checks for the pure rank/role helpers (no browser needed).
// Run with: node e2e/rank-unit.mjs
import assert from 'node:assert/strict';
import { rankGroups, rankInitial, roleColor, sortClientsByTalkPower, sortGroupsByRank } from '../src/lib/util.ts';

const groups = [
  { id: 9, name: 'Guest', sortId: 70, iconId: 0 },
  { id: 7, name: 'Admin', sortId: 1, iconId: 0 },
  { id: 4, name: 'Moderator', sortId: 20, iconId: 42 },
];

// sortGroupsByRank: lower sortId first, id breaks ties.
assert.deepEqual(sortGroupsByRank(groups).map((g) => g.id), [7, 4, 9]);
assert.deepEqual(
  sortGroupsByRank([
    { id: 5, name: 'B', sortId: 1 },
    { id: 2, name: 'A', sortId: 1 },
  ]).map((g) => g.id),
  [2, 5],
);

// rankGroups: every server group is a role; icons are optional decoration.
assert.deepEqual(rankGroups(groups).map((g) => g.id), [7, 4, 9]);
assert.deepEqual(rankGroups(groups.filter((g) => g.iconId === 0)).map((g) => g.id), [7, 9]);
assert.equal(rankGroups(groups).length, 3);

// roleColor: stable per group (hash of id+name), not by list index.
const adminColor = roleColor(groups[1], sortGroupsByRank(groups));
const reordered = sortGroupsByRank([...groups].reverse());
assert.equal(roleColor(groups[1], reordered), adminColor, 'colour must not depend on list order');
assert.notEqual(roleColor(groups[1], reordered), roleColor(groups[2], reordered));
assert.equal(roleColor({ id: 1, name: 'X', sortId: 1, color: '#123456' }, []), '#123456');

// rankInitial skips decorative symbols.
assert.equal(rankInitial('┃● Admin'), 'A');
assert.equal(rankInitial('مدیر'), 'م');
assert.equal(rankInitial('  '), '?');

// sortClientsByTalkPower: talk power desc, then talker flag, then name.
const clients = [
  { id: 1, channelId: 1, nickname: 'Zed', groupIds: [], talkPower: 50 },
  { id: 2, channelId: 1, nickname: 'Amy', groupIds: [], talkPower: 50, isTalker: true },
  { id: 3, channelId: 1, nickname: 'Bob', groupIds: [], talkPower: 75 },
  { id: 4, channelId: 1, nickname: 'Cat', groupIds: [], talkPower: 50 },
];
assert.deepEqual(sortClientsByTalkPower(clients).map((c) => c.nickname), ['Bob', 'Amy', 'Cat', 'Zed']);

// Role colour overrides are keyed by server id + group id, with legacy name fallback.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const tags = await import('../src/lib/tags.ts');
tags.setRoleColorOverride('srv-a', 7, '#ff0000');
assert.equal(tags.getRoleColorOverride('srv-a', 7), '#ff0000');
assert.equal(tags.getRoleColorOverride('srv-b', 7), undefined, 'same group id on another server is separate');
tags.setRoleColorOverride('srv-a', 7, null);
assert.equal(tags.getRoleColorOverride('srv-a', 7), undefined);
store.set('hamseda.roleColors', JSON.stringify({ Admin: '#00ff00' }));
assert.equal(tags.getRoleColorOverride('srv-a', 7, 'Admin'), '#00ff00', 'legacy name override still works');
tags.setRoleColorOverride('srv-a', 7, '#0000ff', 'Admin');
assert.equal(tags.getRoleColorOverride('srv-a', 7), '#0000ff');
assert.equal(JSON.parse(store.get('hamseda.roleColors')).Admin, undefined, 'legacy key is migrated');

console.log('RESULT: PASS (rank unit checks)');
