// In-memory ServerQuery for the browser demo (VITE_STATIC_DEMO). No network is touched.
// It answers the same commands as core/src/query.rs and keeps changes for the page session.

export interface QueryRequest {
  host: string;
  port: number;
  login: string;
  password: string;
  serverId: number;
  command: string;
  args: Record<string, string>;
}

export type QueryRow = Record<string, string>;

interface DemoClient {
  clid: number;
  cid: number;
  cldbid: number;
  nickname: string;
  uid: string;
  type: 0 | 1;
  away: boolean;
  awayMessage: string;
  version: string;
  platform: string;
  ip: string;
  lastconnected: number;
  totalconnections: number;
  inputMuted: boolean;
  outputMuted: boolean;
  channelGroupId: number;
  iconId: number;
  country: string;
  created: number;
  talkPower: number;
  groups: number[];
}

interface DemoChannel {
  cid: number;
  pid: number;
  order: number;
  name: string;
  topic: string;
  description: string;
  codec: number;
  quality: number;
  maxclients: number;
  flagDefault: boolean;
  flagPassword: boolean;
  flagPermanent: boolean;
  flagSemiPermanent: boolean;
  flagTemporary: boolean;
}

interface DemoGroup {
  sgid: number;
  name: string;
  type: number;
  iconid: number;
  savedb: number;
  sortid: number;
  namemode: number;
  n_member_addp: number;
  n_member_removep: number;
  n_modifyp: number;
}

interface DemoBan {
  banid: number;
  ip: string;
  name: string;
  uid: string;
  created: number;
  duration: number;
  reason: string;
  invokerid: number;
  invokername: string;
  invokeruid: string;
  enforcements: number;
}

interface DemoPerm {
  permid: number;
  permsid: string;
  permvalue: number;
  permnegated: number;
  permskip: number;
}

const NOW = 1_767_000_000;

const serverInfo: QueryRow = {
  virtualserver_unique_identifier: 'demo-server-uid',
  virtualserver_name: 'جغدهای شب (دمو)',
  virtualserver_welcomemessage: 'به سرور دمو خوش آمدید. هیچ‌چیز اینجا واقعی نیست.',
  virtualserver_platform: 'Linux',
  virtualserver_version: '3.13.7 [Build: 1690193193]',
  virtualserver_maxclients: '32',
  virtualserver_password: '0',
  virtualserver_clientsonline: '9',
  virtualserver_channelsonline: '10',
  virtualserver_created: String(NOW - 86_400 * 42),
  virtualserver_uptime: '93784',
  virtualserver_codec_encryption_mode: '0',
  virtualserver_hostmessage: '',
  virtualserver_hostmessage_mode: '0',
  virtualserver_filebase: 'files',
  virtualserver_default_server_group: '8',
  virtualserver_default_channel_group: '8',
  virtualserver_default_channel_admin_group: '5',
  virtualserver_hostbanner_url: '',
  virtualserver_hostbanner_gfx_url: '',
  virtualserver_hostbanner_gfx_interval: '0',
  virtualserver_complain_autoban_count: '3',
  virtualserver_complain_autoban_time: '1200',
  virtualserver_complain_remove_time: '3600',
  virtualserver_min_clients_in_channel_before_forced_silence: '2',
  virtualserver_priority_speaker_dimm_modificator: '-18.0000',
  virtualserver_id: '1',
  virtualserver_port: '9987',
  virtualserver_autostart: '1',
  virtualserver_machine_id: 'demo-machine',
  virtualserver_needed_identity_security_level: '1',
  virtualserver_log_client: '0',
  virtualserver_log_query: '0',
  virtualserver_log_channel: '0',
  virtualserver_log_permissions: '0',
  virtualserver_log_server: '0',
  virtualserver_log_filetransfer: '0',
  virtualserver_min_client_version: '1445517837',
  virtualserver_reserved_slots: '0',
  virtualserver_weblist_enabled: '1',
  virtualserver_hostbanner_mode: '0',
  virtualserver_hostbutton_tooltip: '',
  virtualserver_hostbutton_url: '',
  virtualserver_hostbutton_gfx_url: '',
  virtualserver_hostbutton_gfx_interval: '0',
  virtualserver_ask_for_privilegekey: '0',
  virtualserver_max_download_total_bandwidth: '18446744073709551615',
  virtualserver_max_upload_total_bandwidth: '18446744073709551615',
  virtualserver_download_quota: '18446744073709551615',
  virtualserver_upload_quota: '18446744073709551615',
  virtualserver_month_bytes_downloaded: '0',
  virtualserver_month_bytes_uploaded: '0',
  virtualserver_total_bytes_downloaded: '0',
  virtualserver_total_bytes_uploaded: '0',
  virtualserver_icon_id: '0',
  virtualserver_web_host: '',
  virtualserver_web_port: '0',
  virtualserver_web_ssl_port: '0',
};

const initialGroups = (): DemoGroup[] => [
  { sgid: 1, name: 'مدیر', type: 1, iconid: 3001, savedb: 1, sortid: 1, namemode: 0, n_member_addp: 75, n_member_removep: 75, n_modifyp: 75 },
  { sgid: 2, name: 'ناظر', type: 1, iconid: 3002, savedb: 1, sortid: 2, namemode: 0, n_member_addp: 60, n_member_removep: 60, n_modifyp: 60 },
  { sgid: 3, name: 'عضو', type: 1, iconid: 0, savedb: 1, sortid: 3, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
  { sgid: 4, name: 'مهمان', type: 1, iconid: 0, savedb: 1, sortid: 4, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
  { sgid: 5, name: 'Channel Admin', type: 1, iconid: 0, savedb: 1, sortid: 5, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
  { sgid: 6, name: 'Operator', type: 1, iconid: 0, savedb: 1, sortid: 6, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
];

const initialChannels = (): DemoChannel[] => [
  { cid: 1, pid: 0, order: 0, name: '[cspacer]خوش‌آمد', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 2, pid: 0, order: 1, name: 'لابی', topic: 'سلام کن و یک اتاق انتخاب کن', description: 'کانال عمومی سرور', codec: 5, quality: 5, maxclients: -1, flagDefault: true, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 3, pid: 0, order: 2, name: 'گوشه‌ی آرام', topic: 'موسیقی و گپ راحت', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 4, pid: 0, order: 3, name: '[cspacer]بازی‌ها', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 5, pid: 0, order: 4, name: 'اتاق استراتژی', topic: '', description: '', codec: 5, quality: 5, maxclients: 6, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 6, pid: 0, order: 5, name: 'پایگاه حمله', topic: 'یکی از اتاق‌های حمله را پایین انتخاب کن', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 7, pid: 6, order: 0, name: 'حمله ۱', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 8, pid: 6, order: 1, name: 'حمله ۲', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: true, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 9, pid: 0, order: 6, name: '[cspacer]Away', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 10, pid: 0, order: 7, name: 'AFK', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
];

const initialClients = (): DemoClient[] => [
  { clid: 11, cid: 2, cldbid: 101, nickname: 'Mira', uid: 'demo-Mira', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Linux', ip: '10.0.0.11', lastconnected: NOW - 1800, totalconnections: 42, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 30, talkPower: 75, groups: [1] },
  { clid: 12, cid: 2, cldbid: 102, nickname: 'Kian', uid: 'demo-Kian', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Windows', ip: '10.0.0.12', lastconnected: NOW - 900, totalconnections: 18, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 21, talkPower: 60, groups: [2] },
  { clid: 13, cid: 3, cldbid: 103, nickname: 'Sara', uid: 'demo-Sara', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Linux', ip: '10.0.0.13', lastconnected: NOW - 3600, totalconnections: 31, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 14, talkPower: 50, groups: [3] },
  { clid: 14, cid: 3, cldbid: 104, nickname: 'Dariush', uid: 'demo-Dariush', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'macOS', ip: '10.0.0.14', lastconnected: NOW - 2400, totalconnections: 9, inputMuted: true, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 7, talkPower: 50, groups: [3] },
  { clid: 15, cid: 5, cldbid: 105, nickname: 'Nika', uid: 'demo-Nika', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Windows', ip: '10.0.0.15', lastconnected: NOW - 600, totalconnections: 12, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 5, talkPower: 50, groups: [3] },
  { clid: 16, cid: 5, cldbid: 106, nickname: 'Arman', uid: 'demo-Arman', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Linux', ip: '10.0.0.16', lastconnected: NOW - 4200, totalconnections: 27, inputMuted: false, outputMuted: true, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 11, talkPower: 60, groups: [2] },
  { clid: 17, cid: 7, cldbid: 107, nickname: 'Leila', uid: 'demo-Leila', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Windows', ip: '10.0.0.17', lastconnected: NOW - 300, totalconnections: 6, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 3, talkPower: 50, groups: [3] },
  { clid: 18, cid: 10, cldbid: 108, nickname: 'Bardia', uid: 'demo-Bardia', type: 0, away: true, awayMessage: 'brb', version: '3.6.2 [Build: 1690193193]', platform: 'Android', ip: '10.0.0.18', lastconnected: NOW - 7200, totalconnections: 15, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 2, talkPower: 50, groups: [3] },
  { clid: 19, cid: 2, cldbid: 109, nickname: 'ServerQuery', uid: '', type: 1, away: false, awayMessage: '', version: '3.13.7 [Build: 1690193193]', platform: 'Linux', ip: '127.0.0.1', lastconnected: NOW - 60, totalconnections: 3, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: '', created: NOW - 86_400, talkPower: 75, groups: [6] },
];

const initialBans = (): DemoBan[] => [
  { banid: 1, ip: '', name: 'Troll_1', uid: 'troll-uid-1', created: NOW - 7200, duration: 3600, reason: 'اسپم در چت', invokerid: 11, invokername: 'Mira', invokeruid: 'demo-Mira', enforcements: 1 },
  { banid: 2, ip: '10.0.0.99', name: '', uid: '', created: NOW - 86_400, duration: 0, reason: 'توهین', invokerid: 12, invokername: 'Kian', invokeruid: 'demo-Kian', enforcements: 1 },
  { banid: 3, ip: '', name: 'Spammer', uid: 'spam-uid', created: NOW - 172_800, duration: 86_400, reason: 'تبلیغات', invokerid: 11, invokername: 'Mira', invokeruid: 'demo-Mira', enforcements: 1 },
];

const initialPerms = (): Record<number, DemoPerm[]> => {
  const make = (sgid: number, ids: string[]): DemoPerm[] =>
    ids.map((permsid, i) => ({ permid: sgid * 100 + i + 1, permsid, permvalue: 1, permnegated: 0, permskip: 0 }));
  return {
    1: make(1, [
      'b_serveradmin',
      'b_client_kick',
      'b_client_ban',
      'b_client_poke',
      'b_virtualserver_info_view',
      'b_virtualserver_client_list',
      'b_virtualserver_channel_list',
      'b_group_create',
      'b_group_delete',
      'b_group_permission_manage',
      'b_channel_create_child',
      'b_channel_modify_name',
      'b_channel_delete_permanent',
      'b_ft_upload',
      'b_ft_download',
      'b_text_channel_send',
      'b_text_private_send',
    ]),
    2: make(2, [
      'b_client_kick',
      'b_client_ban',
      'b_client_poke',
      'b_virtualserver_info_view',
      'b_virtualserver_client_list',
      'b_virtualserver_channel_list',
      'b_channel_create_child',
      'b_channel_modify_name',
      'b_text_channel_send',
      'b_text_private_send',
    ]),
    3: make(3, [
      'b_client_poke',
      'b_virtualserver_info_view',
      'b_virtualserver_client_list',
      'b_virtualserver_channel_list',
      'b_text_channel_send',
      'b_text_private_send',
    ]),
    4: make(4, ['b_virtualserver_info_view', 'b_virtualserver_channel_list', 'b_virtualserver_client_list', 'b_text_channel_send']),
    5: make(5, [
      'b_channel_modify_name',
      'b_channel_modify_topic',
      'b_channel_modify_password',
      'b_channel_create_child',
      'b_channel_delete_permanent',
      'b_client_kick',
    ]),
    6: make(6, [
      'b_client_kick',
      'b_client_ban',
      'b_client_poke',
      'b_virtualserver_info_view',
      'b_virtualserver_client_list',
      'b_virtualserver_channel_list',
    ]),
  };
};

interface DemoState {
  groups: DemoGroup[];
  channels: DemoChannel[];
  clients: DemoClient[];
  bans: DemoBan[];
  perms: Record<number, DemoPerm[]>;
  nextGroupId: number;
  nextBanId: number;
  nextPermId: number;
}

function freshState(): DemoState {
  return {
    groups: initialGroups(),
    channels: initialChannels(),
    clients: initialClients(),
    bans: initialBans(),
    perms: initialPerms(),
    nextGroupId: 7,
    nextBanId: 4,
    nextPermId: 900,
  };
}

let state = freshState();

/** Resets the demo data (used by tests). */
export function resetDemoQuery() {
  state = freshState();
}

const bool = (value: boolean) => (value ? '1' : '0');

function requireArg(args: Record<string, string>, name: string): string {
  const value = (args[name] ?? '').trim();
  if (!value) throw new Error(`missing argument ${name}`);
  return value;
}

function numberArg(args: Record<string, string>, name: string, fallback?: number): number {
  const raw = (args[name] ?? '').trim();
  if (!raw) {
    if (fallback !== undefined) return fallback;
    throw new Error(`missing argument ${name}`);
  }
  if (!/^-?\d+$/.test(raw)) throw new Error('invalid argument value');
  return Number(raw);
}

function clientRow(client: DemoClient): QueryRow {
  return {
    clid: String(client.clid),
    cid: String(client.cid),
    client_database_id: String(client.cldbid),
    client_nickname: client.nickname,
    client_type: String(client.type),
    client_unique_identifier: client.uid,
    client_away: bool(client.away),
    client_away_message: client.awayMessage,
    client_flag_talking: '0',
    client_input_muted: bool(client.inputMuted),
    client_output_muted: bool(client.outputMuted),
    client_input_hardware: '1',
    client_output_hardware: '1',
    client_talk_power: String(client.talkPower),
    client_is_talker: '0',
    client_is_priority_speaker: '0',
    client_is_recording: '0',
    client_is_channel_commander: '0',
    client_version: client.version,
    client_platform: client.platform,
    client_ip: client.ip,
    client_lastconnected: String(client.lastconnected),
    client_totalconnections: String(client.totalconnections),
    client_created: String(client.created),
    client_lastactivity: String(NOW - 120),
    client_servergroups: client.groups.join(','),
    client_channel_group_id: String(client.channelGroupId),
    client_icon_id: String(client.iconId),
    client_country: client.country,
    client_idle_time: '0',
  };
}

function channelRow(channel: DemoChannel): QueryRow {
  const clients = state.clients.filter((c) => c.cid === channel.cid).length;
  return {
    cid: String(channel.cid),
    pid: String(channel.pid),
    channel_order: String(channel.order),
    channel_name: channel.name,
    channel_topic: channel.topic,
    channel_description: channel.description,
    channel_codec: String(channel.codec),
    channel_codec_quality: String(channel.quality),
    channel_codec_latency_factor: '1',
    channel_codec_is_unencrypted: '1',
    channel_maxclients: String(channel.maxclients),
    channel_maxfamilyclients: '-1',
    channel_flag_default: bool(channel.flagDefault),
    channel_flag_password: bool(channel.flagPassword),
    channel_flag_permanent: bool(channel.flagPermanent),
    channel_flag_semi_permanent: bool(channel.flagSemiPermanent),
    channel_flag_temporary: bool(channel.flagTemporary),
    channel_flag_maxclients_unlimited: bool(channel.maxclients < 0),
    channel_flag_maxfamilyclients_unlimited: '1',
    channel_flag_maxfamilyclients_inherited: '0',
    channel_needed_talk_power: '0',
    channel_forced_silence: '0',
    channel_icon_id: '0',
    channel_delete_delay: '0',
    channel_priority: '0',
    total_clients: String(clients),
    total_clients_family: String(clients),
  };
}

function groupRow(group: DemoGroup): QueryRow {
  return {
    sgid: String(group.sgid),
    name: group.name,
    type: String(group.type),
    iconid: String(group.iconid),
    savedb: String(group.savedb),
    sortid: String(group.sortid),
    namemode: String(group.namemode),
    n_member_addp: String(group.n_member_addp),
    n_member_removep: String(group.n_member_removep),
    n_modifyp: String(group.n_modifyp),
  };
}

function banRow(ban: DemoBan): QueryRow {
  return {
    banid: String(ban.banid),
    ip: ban.ip,
    name: ban.name,
    uid: ban.uid,
    created: String(ban.created),
    duration: String(ban.duration),
    reason: ban.reason,
    invokerid: String(ban.invokerid),
    invokername: ban.invokername,
    invokeruid: ban.invokeruid,
    enforcements: String(ban.enforcements),
  };
}

function permRow(perm: DemoPerm): QueryRow {
  return {
    permid: String(perm.permid),
    permsid: perm.permsid,
    permvalue: String(perm.permvalue),
    permnegated: String(perm.permnegated),
    permskip: String(perm.permskip),
  };
}

function findGroup(sgid: number): DemoGroup {
  const group = state.groups.find((g) => g.sgid === sgid);
  if (!group) throw new Error('group not found');
  return group;
}

function findClient(clid: number): DemoClient {
  const client = state.clients.find((c) => c.clid === clid);
  if (!client) throw new Error('client not found');
  return client;
}

function addBan(target: { ip?: string; name?: string; uid?: string }, time: number, reason: string) {
  state.bans.push({
    banid: state.nextBanId++,
    ip: target.ip ?? '',
    name: target.name ?? '',
    uid: target.uid ?? '',
    created: NOW,
    duration: time,
    reason,
    invokerid: 11,
    invokername: 'Mira',
    invokeruid: 'demo-Mira',
    enforcements: 1,
  });
}

/** Runs one command against the in-memory demo server. */
export async function demoQuery(req: QueryRequest): Promise<QueryRow[]> {
  if (req.login !== 'admin' || req.password !== 'demo') throw new Error('invalid loginname or password');
  if (req.serverId !== 1) throw new Error('invalid serverID');
  const args = req.args ?? {};
  switch (req.command) {
    case 'serverinfo':
      return [{ ...serverInfo, virtualserver_clientsonline: String(state.clients.length), virtualserver_channelsonline: String(state.channels.length) }];
    case 'clientlist':
      return state.clients.map(clientRow);
    case 'channellist':
      return state.channels.map(channelRow);
    case 'servergrouplist':
      return state.groups.map(groupRow);
    case 'banlist':
      return state.bans.map(banRow);
    case 'servergrouppermlist': {
      const sgid = numberArg(args, 'sgid');
      findGroup(sgid);
      return [...(state.perms[sgid] ?? [])].sort((a, b) => a.permsid.localeCompare(b.permsid)).map(permRow);
    }
    case 'servergroupclientlist': {
      const sgid = numberArg(args, 'sgid');
      findGroup(sgid);
      return state.clients
        .filter((c) => c.groups.includes(sgid))
        .map((c) => ({ cldbid: String(c.cldbid), client_nickname: c.nickname, client_unique_identifier: c.uid }));
    }
    case 'servergroupaddclient': {
      const sgid = numberArg(args, 'sgid');
      const cldbid = numberArg(args, 'cldbid');
      findGroup(sgid);
      const client = state.clients.find((c) => c.cldbid === cldbid);
      if (!client) throw new Error('client not found');
      if (client.groups.includes(sgid)) throw new Error('client is already in the group');
      client.groups.push(sgid);
      return [];
    }
    case 'servergroupdelclient': {
      const sgid = numberArg(args, 'sgid');
      const cldbid = numberArg(args, 'cldbid');
      findGroup(sgid);
      const client = state.clients.find((c) => c.cldbid === cldbid);
      if (!client) throw new Error('client not found');
      if (!client.groups.includes(sgid)) throw new Error('client is not in the group');
      client.groups = client.groups.filter((id) => id !== sgid);
      return [];
    }
    case 'servergroupaddperm': {
      const sgid = numberArg(args, 'sgid');
      const permsid = requireArg(args, 'permsid');
      const permvalue = numberArg(args, 'permvalue');
      const permnegated = numberArg(args, 'permnegated', 0);
      const permskip = numberArg(args, 'permskip', 0);
      findGroup(sgid);
      const list = (state.perms[sgid] ??= []);
      if (list.some((p) => p.permsid === permsid)) throw new Error('permission is already set');
      list.push({ permid: state.nextPermId++, permsid, permvalue, permnegated, permskip });
      return [];
    }
    case 'servergroupdelperm': {
      const sgid = numberArg(args, 'sgid');
      const permsid = requireArg(args, 'permsid');
      findGroup(sgid);
      const list = state.perms[sgid] ?? [];
      const index = list.findIndex((p) => p.permsid === permsid);
      if (index < 0) throw new Error('permission not found');
      list.splice(index, 1);
      return [];
    }
    case 'servergroupadd': {
      const name = requireArg(args, 'name');
      if (state.groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) throw new Error('group name already exists');
      const sgid = state.nextGroupId++;
      state.groups.push({
        sgid,
        name,
        type: numberArg(args, 'type', 1),
        iconid: 0,
        savedb: 1,
        sortid: state.groups.length + 1,
        namemode: 0,
        n_member_addp: 50,
        n_member_removep: 50,
        n_modifyp: 50,
      });
      state.perms[sgid] = [];
      return [{ sgid: String(sgid) }];
    }
    case 'servergroupdel': {
      const sgid = numberArg(args, 'sgid');
      findGroup(sgid);
      state.groups = state.groups.filter((g) => g.sgid !== sgid);
      delete state.perms[sgid];
      for (const client of state.clients) client.groups = client.groups.filter((id) => id !== sgid);
      return [];
    }
    case 'bandel': {
      const banid = numberArg(args, 'banid');
      const index = state.bans.findIndex((b) => b.banid === banid);
      if (index < 0) throw new Error('database empty result set');
      state.bans.splice(index, 1);
      return [];
    }
    case 'bandelall':
      state.bans = [];
      return [];
    case 'banadd': {
      const ip = (args.ip ?? '').trim();
      const name = (args.name ?? '').trim();
      const uid = (args.uid ?? '').trim();
      if (!ip && !name && !uid) throw new Error('a ban needs an ip, name or uid');
      addBan({ ip, name, uid }, numberArg(args, 'time', 0), args.banreason ?? '');
      return [];
    }
    case 'banclient': {
      const clid = numberArg(args, 'clid');
      const client = findClient(clid);
      addBan({ ip: client.ip, name: client.nickname, uid: client.uid }, numberArg(args, 'time', 0), args.banreason ?? '');
      state.clients = state.clients.filter((c) => c.clid !== clid);
      return [];
    }
    case 'clientkick': {
      const clid = numberArg(args, 'clid');
      numberArg(args, 'reasonid');
      findClient(clid);
      state.clients = state.clients.filter((c) => c.clid !== clid);
      return [];
    }
    default:
      throw new Error('command not found');
  }
}
