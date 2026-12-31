// Unit checks for the pure rank/role helpers (no browser needed).
// Run with: node e2e/rank-unit.mjs
import assert from 'node:assert/strict';
import { clientChannelRole, clientRoles, rankGroups, rankInitial, roleColor, sortClientsByTalkPower, sortGroupsByRank } from '../src/lib/util.ts';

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

// The server's default group (Guest) has the lowest sortId on real servers, but it is a
// fallback: it never outranks explicit roles and is hidden when the person has another role.
const serverGroups = [
  { id: 8, name: 'Guest', sortId: 0, iconId: 0 },
  { id: 1, name: 'Admin', sortId: 1, iconId: 0 },
  { id: 9, name: 'VIP', sortId: 4, iconId: 0 },
];
assert.deepEqual(rankGroups(serverGroups, 8).map((g) => g.id), [1, 9, 8], 'default group sorts after explicit roles');
assert.deepEqual(clientRoles([8, 1, 9], serverGroups, 8).map((g) => g.id), [1, 9], 'Guest is hidden when the person has explicit roles');
assert.deepEqual(clientRoles([8, 1], serverGroups, 8).map((g) => g.id), [1]);
assert.deepEqual(clientRoles([8], serverGroups, 8).map((g) => g.id), [8], 'a person with only the default group still shows Guest');
assert.deepEqual(clientRoles([], serverGroups, 8).map((g) => g.id), []);
assert.deepEqual(clientRoles([8, 1], serverGroups).map((g) => g.id), [8, 1], 'without a known default group nothing is hidden');

// The default channel group is what everyone gets automatically, so it is not shown as a role.
const channelGroups = [
  { id: 5, name: 'Channel Admin', sortId: 0, iconId: 0 },
  { id: 8, name: 'Guest', sortId: 3, iconId: 0 },
];
assert.equal(clientChannelRole(5, channelGroups, 8)?.id, 5);
assert.equal(clientChannelRole(8, channelGroups, 8), undefined, 'default channel group is hidden');
assert.equal(clientChannelRole(8, channelGroups)?.id, 8, 'without a known default nothing is hidden');
assert.equal(clientChannelRole(0, channelGroups, 8), undefined);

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

// Real TeaSpeak server shape (observed on a live TeaSpeak 1.5.6 server): many groups with
// decorative names, the default group is not the lowest sort id, and clients carry many ids.
const teaSpeakGroups = [
  { id: 15, name: ' ━ MANAGMENT━', sortId: 10, iconId: 0 },
  { id: 316, name: '┃● ꜰᴏᴜɴᴅᴇʀ', sortId: 10, iconId: 586481388 },
  { id: 341, name: '┃● ʜᴇʟᴘᴇʀ', sortId: 15, iconId: 3505838841 },
  { id: 29, name: '┃● Mαʟe Memвer', sortId: 38, iconId: 3485613277 },
  { id: 20, name: '┃● New Memвer', sortId: 38, iconId: 1899213550 },
];
assert.deepEqual(rankGroups(teaSpeakGroups, 20).map((g) => g.id), [15, 316, 341, 29, 20], 'default group is last whatever its sort id');
assert.deepEqual(clientRoles([51, 54, 29, 315, 53, 341], teaSpeakGroups, 20).map((g) => g.id), [341, 29], 'known explicit roles win, highest first');
assert.deepEqual(clientRoles([20], teaSpeakGroups, 20).map((g) => g.id), [20], 'default-only guest still shows the server default group');
assert.deepEqual(clientRoles([999, 1000], teaSpeakGroups, 20).map((g) => g.id), [], 'group ids missing from the group list are ignored');
assert.deepEqual(clientRoles([341, 20], [], 20).map((g) => g.id), [], 'an empty group list leaves every member without roles');
assert.equal(rankInitial(' ━━━━━━━━━ '), '?', 'decorative-only group names fall back to ?');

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
