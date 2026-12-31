// Unit checks for the pure rank/role helpers (no browser needed).
// Run with: node e2e/rank-unit.mjs
import assert from 'node:assert/strict';
import { clientChannelRole, clientRoles, cleanRoleName, groupIconSrc, rankGroups, rankInitial, ROLE_COLOR_TOKENS, roleColor, sortClientsByTalkPower, sortGroupsByRank } from '../src/lib/util.ts';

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

// roleColor: stable per group (hash of id+name), not by list index, from the six role tokens.
const adminColor = roleColor(groups[1], sortGroupsByRank(groups));
const reordered = sortGroupsByRank([...groups].reverse());
assert.equal(roleColor(groups[1], reordered), adminColor, 'colour must not depend on list order');
assert.notEqual(roleColor(groups[1], reordered), roleColor(groups[2], reordered));
assert.equal(roleColor({ id: 1, name: 'X', sortId: 1, color: '#123456' }, []), '#123456');
assert.ok(ROLE_COLOR_TOKENS.includes(roleColor(groups[1])), 'generated colours come from the role tokens');
assert.equal(ROLE_COLOR_TOKENS.length, 6);

// cleanRoleName strips decorative symbols from both edges, keeping the raw name untouched.
assert.equal(cleanRoleName('┃● FOUNDER'), 'FOUNDER');
assert.equal(cleanRoleName('┃● MANAGEMENT'), 'MANAGEMENT');
assert.equal(cleanRoleName(' ━ MANAGMENT━'), 'MANAGMENT');
assert.equal(cleanRoleName('┃● New Member'), 'New Member');
assert.equal(cleanRoleName('Member'), 'Member');
assert.equal(cleanRoleName('  ━━━━━━━━━ '), '━━━━━━━━━', 'a decorative-only name falls back to its raw trimmed form');
assert.equal(cleanRoleName('  '), '');

// groupIconSrc reads downloaded icons for signed and unsigned icon ids.
const iconMap = { 3505838841: 'data:image/png;base64,AAA', 1899213550: 'data:image/png;base64,BBB' };
assert.equal(groupIconSrc(iconMap, 3505838841), 'data:image/png;base64,AAA');
assert.equal(groupIconSrc(iconMap, -789128455), 'data:image/png;base64,AAA', 'signed TeaSpeak icon id maps to its unsigned key');
assert.equal(groupIconSrc(iconMap, 1899213550), 'data:image/png;base64,BBB');
assert.equal(groupIconSrc(iconMap, 0), undefined);
assert.equal(groupIconSrc(iconMap, undefined), undefined);
assert.equal(groupIconSrc(undefined, 3505838841), undefined);
assert.equal(groupIconSrc(iconMap, '586481388'), undefined, 'unknown icon id has no image');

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
let notified = 0;
const unsubscribe = tags.subscribeRoleColorChanges(() => notified++);
const revBefore = tags.roleColorRevisionSnapshot();
tags.setRoleColorOverride('srv-a', 7, '#ff0000');
assert.equal(tags.getRoleColorOverride('srv-a', 7), '#ff0000');
assert.equal(tags.getRoleColorOverride('srv-b', 7), undefined, 'same group id on another server is separate');
assert.ok(tags.roleColorRevisionSnapshot() > revBefore, 'colour change bumps the revision');
assert.equal(notified, 1, 'listeners are told about a colour change');
unsubscribe();
tags.setRoleColorOverride('srv-a', 7, null);
assert.equal(tags.getRoleColorOverride('srv-a', 7), undefined);
assert.equal(notified, 1, 'unsubscribed listeners are not called');
const shownColor = (serverId, group) => tags.getRoleColorOverride(serverId, group.id, group.name) ?? roleColor(group, groups);
assert.equal(shownColor('srv-a', groups[1]), roleColor(groups[1], groups));
tags.setRoleColorOverride('srv-a', 7, '#abcdef');
assert.equal(shownColor('srv-a', groups[1]), '#abcdef', 'an override wins over the generated colour');
assert.equal(shownColor('srv-b', groups[1]), roleColor(groups[1], groups), 'overrides stay per server');
tags.setRoleColorOverride('srv-a', 7, null);
store.set('hamseda.roleColors', JSON.stringify({ Admin: '#00ff00' }));
assert.equal(tags.getRoleColorOverride('srv-a', 7, 'Admin'), '#00ff00', 'legacy name override still works');
tags.setRoleColorOverride('srv-a', 7, '#0000ff', 'Admin');
assert.equal(tags.getRoleColorOverride('srv-a', 7), '#0000ff');
assert.equal(JSON.parse(store.get('hamseda.roleColors')).Admin, undefined, 'legacy key is migrated');

console.log('RESULT: PASS (rank unit checks)');
