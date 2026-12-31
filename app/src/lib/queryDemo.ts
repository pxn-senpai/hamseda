// In-memory ServerQuery for the browser demo (VITE_STATIC_DEMO). No network is touched.
// It answers the same commands as core/src/query.rs and keeps changes for the page session.
// Options follow the real TeamSpeak rules: `-permsid` adds permission names, `-names` adds
// client names, and `names=1` is rejected like TS3 does.

export interface QueryRequest {
  host: string;
  port: number;
  login: string;
  password: string;
  serverId: number;
  command: string;
  args: Record<string, string>;
  protocol?: string;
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
  isTalker: boolean;
  talkPowerRequest: boolean;
  talkPowerRequestMessage: string;
  isPrioritySpeaker: boolean;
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
  neededTalkPower: number;
  forcedSilence: boolean;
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

interface DemoChannelGroup {
  cgid: number;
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
  virtualserver_default_server_group: '20',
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

// Modeled on the user's TeaSpeak server: decorative group names, the default server group
// (New Member, sort id 38) is not the lowest sort id, and every client also has it.
const initialGroups = (): DemoGroup[] => [
  { sgid: 316, name: '┃● FOUNDER', type: 1, iconid: 3505838841, savedb: 1, sortid: 9, namemode: 0, n_member_addp: 75, n_member_removep: 75, n_modifyp: 75 },
  { sgid: 15, name: '┃● MANAGEMENT', type: 1, iconid: 586481388, savedb: 1, sortid: 10, namemode: 0, n_member_addp: 60, n_member_removep: 60, n_modifyp: 60 },
  { sgid: 341, name: '┃● MANAGER', type: 1, iconid: 1899213550, savedb: 1, sortid: 15, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
  { sgid: 29, name: '┃● Member', type: 1, iconid: 0, savedb: 1, sortid: 38, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
  { sgid: 20, name: '┃● New Member', type: 1, iconid: 0, savedb: 1, sortid: 38, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
];

const initialChannelGroups = (): DemoChannelGroup[] => [
  { cgid: 5, name: 'Channel Admin', type: 1, iconid: 0, savedb: 1, sortid: 0, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 75 },
  { cgid: 6, name: 'Operator', type: 1, iconid: 0, savedb: 1, sortid: 1, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 60 },
  { cgid: 7, name: 'Voice', type: 1, iconid: 0, savedb: 1, sortid: 2, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
  { cgid: 8, name: 'Guest', type: 1, iconid: 0, savedb: 1, sortid: 3, namemode: 0, n_member_addp: 50, n_member_removep: 50, n_modifyp: 50 },
];

const initialChannels = (): DemoChannel[] => [
  { cid: 1, pid: 0, order: 0, name: '[cspacer]خوش‌آمد', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 2, pid: 0, order: 1, name: 'لابی', topic: 'سلام کن و یک اتاق انتخاب کن', description: 'کانال عمومی سرور', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: true, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 3, pid: 0, order: 2, name: 'گوشه‌ی آرام', topic: 'موسیقی و گپ راحت', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 4, pid: 0, order: 3, name: '[cspacer]بازی‌ها', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 5, pid: 0, order: 4, name: 'اتاق استراتژی', topic: '', description: '', codec: 5, quality: 5, maxclients: 6, neededTalkPower: 50, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 6, pid: 0, order: 5, name: 'پایگاه حمله', topic: 'یکی از اتاق‌های حمله را پایین انتخاب کن', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 7, pid: 6, order: 0, name: 'حمله ۱', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 8, pid: 6, order: 1, name: 'حمله ۲', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: true, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 9, pid: 0, order: 6, name: '[cspacer]Away', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
  { cid: 10, pid: 0, order: 7, name: 'AFK', topic: '', description: '', codec: 5, quality: 5, maxclients: -1, neededTalkPower: 0, forcedSilence: false, flagDefault: false, flagPassword: false, flagPermanent: true, flagSemiPermanent: false, flagTemporary: false },
];

const initialClients = (): DemoClient[] => [
  { clid: 11, cid: 2, cldbid: 101, nickname: 'Mira', uid: 'demo-Mira', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Linux', ip: '10.0.0.11', lastconnected: NOW - 1800, totalconnections: 42, inputMuted: false, outputMuted: false, channelGroupId: 5, iconId: 0, country: 'IR', created: NOW - 86_400 * 30, talkPower: 75, isTalker: true, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: true, groups: [316, 15, 29, 20] },
  { clid: 12, cid: 2, cldbid: 102, nickname: 'Kian', uid: 'demo-Kian', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Windows', ip: '10.0.0.12', lastconnected: NOW - 900, totalconnections: 18, inputMuted: false, outputMuted: false, channelGroupId: 6, iconId: 0, country: 'IR', created: NOW - 86_400 * 21, talkPower: 60, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [341, 29, 20] },
  { clid: 13, cid: 3, cldbid: 103, nickname: 'Sara', uid: 'demo-Sara', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Linux', ip: '10.0.0.13', lastconnected: NOW - 3600, totalconnections: 31, inputMuted: false, outputMuted: false, channelGroupId: 7, iconId: 0, country: 'IR', created: NOW - 86_400 * 14, talkPower: 50, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [29, 20] },
  { clid: 14, cid: 3, cldbid: 104, nickname: 'Dariush', uid: 'demo-Dariush', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'macOS', ip: '10.0.0.14', lastconnected: NOW - 2400, totalconnections: 9, inputMuted: true, outputMuted: false, channelGroupId: 7, iconId: 0, country: 'IR', created: NOW - 86_400 * 7, talkPower: 50, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [29, 20] },
  { clid: 15, cid: 5, cldbid: 105, nickname: 'Nika', uid: 'demo-Nika', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Windows', ip: '10.0.0.15', lastconnected: NOW - 600, totalconnections: 12, inputMuted: false, outputMuted: false, channelGroupId: 7, iconId: 0, country: 'IR', created: NOW - 86_400 * 5, talkPower: 20, isTalker: false, talkPowerRequest: true, talkPowerRequestMessage: 'برای صحبت در اتاق استراتژی اجازه می‌خواهم', isPrioritySpeaker: false, groups: [29, 20] },
  { clid: 16, cid: 5, cldbid: 106, nickname: 'Arman', uid: 'demo-Arman', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Linux', ip: '10.0.0.16', lastconnected: NOW - 4200, totalconnections: 27, inputMuted: false, outputMuted: true, channelGroupId: 7, iconId: 0, country: 'IR', created: NOW - 86_400 * 11, talkPower: 60, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [15, 29, 20] },
  { clid: 17, cid: 7, cldbid: 107, nickname: 'Leila', uid: 'demo-Leila', type: 0, away: false, awayMessage: '', version: '3.6.2 [Build: 1690193193]', platform: 'Windows', ip: '10.0.0.17', lastconnected: NOW - 300, totalconnections: 6, inputMuted: false, outputMuted: false, channelGroupId: 7, iconId: 0, country: 'IR', created: NOW - 86_400 * 3, talkPower: 50, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [29, 20] },
  { clid: 18, cid: 10, cldbid: 108, nickname: 'Bardia', uid: 'demo-Bardia', type: 0, away: true, awayMessage: 'brb', version: '3.6.2 [Build: 1690193193]', platform: 'Android', ip: '10.0.0.18', lastconnected: NOW - 7200, totalconnections: 15, inputMuted: false, outputMuted: false, channelGroupId: 7, iconId: 0, country: 'IR', created: NOW - 86_400 * 2, talkPower: 50, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [20] },
  { clid: 19, cid: 2, cldbid: 109, nickname: 'ServerQuery', uid: '', type: 1, away: false, awayMessage: '', version: '3.13.7 [Build: 1690193193]', platform: 'Linux', ip: '127.0.0.1', lastconnected: NOW - 60, totalconnections: 3, inputMuted: false, outputMuted: false, channelGroupId: 8, iconId: 0, country: '', created: NOW - 86_400, talkPower: 75, isTalker: false, talkPowerRequest: false, talkPowerRequestMessage: '', isPrioritySpeaker: false, groups: [20] },
];

const initialBans = (): DemoBan[] => [
  { banid: 1, ip: '', name: 'Troll_1', uid: 'troll-uid-1', created: NOW - 7200, duration: 3600, reason: 'اسپم در چت', invokerid: 11, invokername: 'Mira', invokeruid: 'demo-Mira', enforcements: 1 },
  { banid: 2, ip: '10.0.0.99', name: '', uid: '', created: NOW - 86_400, duration: 0, reason: 'توهین', invokerid: 12, invokername: 'Kian', invokeruid: 'demo-Kian', enforcements: 1 },
  { banid: 3, ip: '', name: 'Spammer', uid: 'spam-uid', created: NOW - 172_800, duration: 86_400, reason: 'تبلیغات', invokerid: 11, invokername: 'Mira', invokeruid: 'demo-Mira', enforcements: 1 },
];

const initialPerms = (): Record<number, DemoPerm[]> => {
  const make = (sgid: number, ids: [string, number][]): DemoPerm[] =>
    ids.map(([permsid, permvalue], i) => ({ permid: sgid * 100 + i + 1, permsid, permvalue, permnegated: 0, permskip: 0 }));
  return {
    316: make(316, [
      ['b_virtualserver_info_view', 1],
      ['b_virtualserver_client_list', 1],
      ['b_virtualserver_channel_list', 1],
      ['b_virtualserver_servergroup_list', 1],
      ['b_virtualserver_servergroup_permission_list', 1],
      ['b_virtualserver_servergroup_create', 1],
      ['b_virtualserver_servergroup_delete', 1],
      ['b_virtualserver_channelgroup_list', 1],
      ['b_virtualserver_channelgroup_permission_list', 1],
      ['b_virtualserver_channelgroup_create', 1],
      ['b_virtualserver_channelgroup_delete', 1],
      ['b_virtualserver_modify_default_servergroup', 1],
      ['b_virtualserver_modify_default_channelgroup', 1],
      ['b_virtualserver_modify_default_channeladmingroup', 1],
      ['b_client_ban_create', 1],
      ['b_client_ban_delete', 1],
      ['b_client_ban_list', 1],
      ['b_client_request_talker', 1],
      ['b_client_set_flag_talker', 1],
      ['b_icon_manage', 1],
      ['b_channel_create_child', 1],
      ['b_channel_modify_name', 1],
      ['b_channel_delete_permanent', 1],
      ['i_client_kick_from_server_power', 75],
      ['i_client_ban_power', 75],
      ['i_client_talk_power', 75],
      ['i_client_poke_power', 50],
      ['i_icon_id', 3505838841],
      ['i_max_icon_filesize', 8192],
      ['i_group_sort_id', 9],
      ['i_group_show_name_in_tree', 0],
      ['i_group_needed_modify_power', 75],
      ['i_group_needed_member_add_power', 75],
      ['i_group_needed_member_remove_power', 75],
    ]),
    15: make(15, [
      ['b_virtualserver_info_view', 1],
      ['b_virtualserver_client_list', 1],
      ['b_virtualserver_channel_list', 1],
      ['b_client_request_talker', 1],
      ['b_client_set_flag_talker', 1],
      ['b_channel_create_child', 1],
      ['b_channel_modify_name', 1],
      ['b_channel_modify_topic', 1],
      ['i_client_kick_from_channel_power', 50],
      ['i_client_needed_kick_from_channel_power', 50],
      ['i_client_poke_power', 50],
      ['i_client_talk_power', 60],
      ['i_icon_id', 586481388],
      ['i_group_sort_id', 10],
      ['i_group_needed_modify_power', 60],
      ['i_group_needed_member_add_power', 60],
      ['i_group_needed_member_remove_power', 60],
    ]),
    341: make(341, [
      ['b_virtualserver_info_view', 1],
      ['b_virtualserver_client_list', 1],
      ['b_virtualserver_channel_list', 1],
      ['b_client_channel_textmessage_send', 1],
      ['i_client_private_textmessage_power', 50],
      ['i_client_talk_power', 50],
      ['i_group_sort_id', 15],
      ['i_group_needed_modify_power', 50],
      ['i_group_needed_member_add_power', 50],
      ['i_group_needed_member_remove_power', 50],
    ]),
    29: make(29, [
      ['b_virtualserver_info_view', 1],
      ['b_virtualserver_client_list', 1],
      ['b_virtualserver_channel_list', 1],
      ['b_client_channel_textmessage_send', 1],
      ['i_client_private_textmessage_power', 50],
      ['i_client_talk_power', 50],
      ['i_group_sort_id', 38],
      ['i_group_needed_modify_power', 50],
      ['i_group_needed_member_add_power', 50],
      ['i_group_needed_member_remove_power', 50],
    ]),
    20: make(20, [
      ['b_virtualserver_info_view', 1],
      ['b_virtualserver_client_list', 1],
      ['b_virtualserver_channel_list', 1],
      ['b_client_channel_textmessage_send', 1],
      ['i_client_talk_power', 0],
      ['i_group_sort_id', 38],
    ]),
  };
};

const initialChannelGroupPerms = (): Record<number, DemoPerm[]> => {
  const make = (cgid: number, ids: [string, number][]): DemoPerm[] =>
    ids.map(([permsid, permvalue], i) => ({ permid: cgid * 100 + i + 1, permsid, permvalue, permnegated: 0, permskip: 0 }));
  return {
    5: make(5, [
      ['b_channel_modify_name', 1],
      ['b_channel_modify_topic', 1],
      ['b_channel_modify_password', 1],
      ['b_channel_create_child', 1],
      ['b_channel_delete_permanent', 1],
      ['b_channel_join_permanent', 1],
      ['i_client_kick_from_channel_power', 50],
      ['i_client_talk_power', 75],
      ['i_group_sort_id', 0],
    ]),
    6: make(6, [
      ['b_channel_modify_name', 1],
      ['b_channel_modify_topic', 1],
      ['b_channel_join_permanent', 1],
      ['i_client_kick_from_channel_power', 50],
      ['i_client_talk_power', 60],
      ['i_group_sort_id', 1],
    ]),
    7: make(7, [
      ['b_channel_join_permanent', 1],
      ['i_client_talk_power', 50],
      ['i_group_sort_id', 2],
    ]),
    8: make(8, [
      ['b_channel_join_permanent', 1],
      ['i_group_sort_id', 3],
    ]),
  };
};

const initialChannelPerms = (): Record<number, DemoPerm[]> => ({
  5: [{ permid: 501, permsid: 'b_channel_join_permanent', permvalue: 1, permnegated: 0, permskip: 0 }],
});

const initialClientPerms = (): Record<number, DemoPerm[]> => ({
  105: [{ permid: 1051, permsid: 'b_client_info_view', permvalue: 1, permnegated: 0, permskip: 0 }],
});

const ALL_PERMS = [
  'b_serverinstance_help_view',
  'b_serverinstance_version_view',
  'b_serverinstance_info_view',
  'b_serverinstance_virtualserver_list',
  'b_serverinstance_binding_list',
  'b_serverinstance_permission_list',
  'b_serverinstance_permission_find',
  'b_virtualserver_create',
  'b_virtualserver_delete',
  'b_virtualserver_start_any',
  'b_virtualserver_stop_any',
  'b_virtualserver_change_machine_id',
  'b_virtualserver_change_template',
  'b_serverquery_login',
  'b_serverinstance_textmessage_send',
  'b_serverinstance_log_view',
  'b_serverinstance_log_add',
  'b_serverinstance_stop',
  'b_serverinstance_modify_settings',
  'b_serverinstance_modify_querygroup',
  'b_serverinstance_modify_templates',
  'b_virtualserver_select',
  'b_virtualserver_info_view',
  'b_virtualserver_connectioninfo_view',
  'b_virtualserver_channel_list',
  'b_virtualserver_channel_search',
  'b_virtualserver_client_list',
  'b_virtualserver_client_search',
  'b_virtualserver_client_dblist',
  'b_virtualserver_client_dbsearch',
  'b_virtualserver_client_dbinfo',
  'b_virtualserver_permission_find',
  'b_virtualserver_custom_search',
  'b_virtualserver_start',
  'b_virtualserver_stop',
  'b_virtualserver_token_list',
  'b_virtualserver_token_add',
  'b_virtualserver_token_use',
  'b_virtualserver_token_delete',
  'b_virtualserver_log_view',
  'b_virtualserver_log_add',
  'b_virtualserver_join_ignore_password',
  'b_virtualserver_notify_register',
  'b_virtualserver_notify_unregister',
  'b_virtualserver_snapshot_create',
  'b_virtualserver_snapshot_deploy',
  'b_virtualserver_permission_reset',
  'b_virtualserver_modify_name',
  'b_virtualserver_modify_welcomemessage',
  'b_virtualserver_modify_maxclients',
  'b_virtualserver_modify_reserved_slots',
  'b_virtualserver_modify_password',
  'b_virtualserver_modify_default_servergroup',
  'b_virtualserver_modify_default_channelgroup',
  'b_virtualserver_modify_default_channeladmingroup',
  'b_virtualserver_modify_channel_forced_silence',
  'b_virtualserver_modify_complain',
  'b_virtualserver_modify_antiflood',
  'b_virtualserver_modify_ft_settings',
  'b_virtualserver_modify_ft_quotas',
  'b_virtualserver_modify_hostmessage',
  'b_virtualserver_modify_hostbanner',
  'b_virtualserver_modify_hostbutton',
  'b_virtualserver_modify_port',
  'b_virtualserver_modify_autostart',
  'b_virtualserver_modify_needed_identity_security_level',
  'b_virtualserver_modify_priority_speaker_dimm_modificator',
  'b_virtualserver_modify_log_settings',
  'b_virtualserver_modify_min_client_version',
  'b_virtualserver_modify_icon_id',
  'b_virtualserver_modify_weblist',
  'b_virtualserver_modify_codec_encryption_mode',
  'b_virtualserver_modify_temporary_passwords',
  'b_virtualserver_modify_temporary_passwords_own',
  'i_channel_min_depth',
  'i_channel_max_depth',
  'b_channel_group_inheritance_end',
  'i_channel_permission_modify_power',
  'i_channel_needed_permission_modify_power',
  'b_channel_info_view',
  'b_channel_create_child',
  'b_channel_create_permanent',
  'b_channel_create_semi_permanent',
  'b_channel_create_temporary',
  'b_channel_create_with_topic',
  'b_channel_create_with_description',
  'b_channel_create_with_password',
  'b_channel_create_modify_with_codec_speex8',
  'b_channel_create_modify_with_codec_speex16',
  'b_channel_create_modify_with_codec_speex32',
  'b_channel_create_modify_with_codec_celtmono48',
  'i_channel_create_modify_with_codec_maxquality',
  'i_channel_create_modify_with_codec_latency_factor_min',
  'b_channel_create_with_maxclients',
  'b_channel_create_with_maxfamilyclients',
  'b_channel_create_with_sortorder',
  'b_channel_create_with_default',
  'b_channel_create_with_needed_talk_power',
  'b_channel_create_modify_with_force_password',
  'b_channel_modify_parent',
  'b_channel_modify_make_default',
  'b_channel_modify_make_permanent',
  'b_channel_modify_make_semi_permanent',
  'b_channel_modify_make_temporary',
  'b_channel_modify_name',
  'b_channel_modify_topic',
  'b_channel_modify_description',
  'b_channel_modify_password',
  'b_channel_modify_codec',
  'b_channel_modify_codec_quality',
  'b_channel_modify_codec_latency_factor',
  'b_channel_modify_maxclients',
  'b_channel_modify_maxfamilyclients',
  'b_channel_modify_sortorder',
  'b_channel_modify_needed_talk_power',
  'i_channel_modify_power',
  'i_channel_needed_modify_power',
  'b_channel_modify_make_codec_encrypted',
  'b_channel_delete_permanent',
  'b_channel_delete_semi_permanent',
  'b_channel_delete_temporary',
  'b_channel_delete_flag_force',
  'i_channel_delete_power',
  'i_channel_needed_delete_power',
  'b_channel_join_permanent',
  'b_channel_join_semi_permanent',
  'b_channel_join_temporary',
  'b_channel_join_ignore_password',
  'b_channel_join_ignore_maxclients',
  'i_channel_join_power',
  'i_channel_needed_join_power',
  'i_channel_subscribe_power',
  'i_channel_needed_subscribe_power',
  'i_channel_description_view_power',
  'i_channel_needed_description_view_power',
  'i_icon_id',
  'i_max_icon_filesize',
  'b_icon_manage',
  'b_group_is_permanent',
  'i_group_auto_update_type',
  'i_group_auto_update_max_value',
  'i_group_sort_id',
  'i_group_show_name_in_tree',
  'b_virtualserver_servergroup_list',
  'b_virtualserver_servergroup_permission_list',
  'b_virtualserver_servergroup_client_list',
  'b_virtualserver_channelgroup_list',
  'b_virtualserver_channelgroup_permission_list',
  'b_virtualserver_channelgroup_client_list',
  'b_virtualserver_client_permission_list',
  'b_virtualserver_channel_permission_list',
  'b_virtualserver_channelclient_permission_list',
  'b_virtualserver_servergroup_create',
  'b_virtualserver_channelgroup_create',
  'i_group_modify_power',
  'i_group_needed_modify_power',
  'i_group_member_add_power',
  'i_group_needed_member_add_power',
  'i_group_member_remove_power',
  'i_group_needed_member_remove_power',
  'i_permission_modify_power',
  'b_permission_modify_power_ignore',
  'b_virtualserver_servergroup_delete',
  'b_virtualserver_channelgroup_delete',
  'i_client_permission_modify_power',
  'i_client_needed_permission_modify_power',
  'i_client_max_clones_uid',
  'i_client_max_idletime',
  'i_client_max_avatar_filesize',
  'i_client_max_channel_subscriptions',
  'b_client_is_priority_speaker',
  'b_client_skip_channelgroup_permissions',
  'b_client_force_push_to_talk',
  'b_client_ignore_bans',
  'b_client_ignore_antiflood',
  'b_client_issue_client_query_command',
  'b_client_use_reserved_slot',
  'b_client_use_channel_commander',
  'b_client_request_talker',
  'b_client_avatar_delete_other',
  'b_client_is_sticky',
  'b_client_ignore_sticky',
  'b_client_info_view',
  'b_client_permissionoverview_view',
  'b_client_permissionoverview_own',
  'b_client_remoteaddress_view',
  'i_client_serverquery_view_power',
  'i_client_needed_serverquery_view_power',
  'b_client_custom_info_view',
  'i_client_kick_from_server_power',
  'i_client_needed_kick_from_server_power',
  'i_client_kick_from_channel_power',
  'i_client_needed_kick_from_channel_power',
  'i_client_ban_power',
  'i_client_needed_ban_power',
  'i_client_move_power',
  'i_client_needed_move_power',
  'i_client_complain_power',
  'i_client_needed_complain_power',
  'b_client_complain_list',
  'b_client_complain_delete_own',
  'b_client_complain_delete',
  'b_client_ban_list',
  'b_client_ban_create',
  'b_client_ban_delete_own',
  'b_client_ban_delete',
  'i_client_ban_max_bantime',
  'i_client_private_textmessage_power',
  'i_client_needed_private_textmessage_power',
  'b_client_server_textmessage_send',
  'b_client_channel_textmessage_send',
  'b_client_offline_textmessage_send',
  'i_client_talk_power',
  'i_client_needed_talk_power',
  'i_client_poke_power',
  'i_client_needed_poke_power',
  'b_client_set_flag_talker',
  'i_client_whisper_power',
  'i_client_needed_whisper_power',
  'b_client_modify_description',
  'b_client_modify_own_description',
  'b_client_modify_dbproperties',
  'b_client_delete_dbproperties',
  'b_client_create_modify_serverquery_login',
  'b_ft_ignore_password',
  'b_ft_transfer_list',
  'i_ft_file_upload_power',
  'i_ft_needed_file_upload_power',
  'i_ft_file_download_power',
  'i_ft_needed_file_download_power',
  'i_ft_file_delete_power',
  'i_ft_needed_file_delete_power',
  'i_ft_file_rename_power',
  'i_ft_needed_file_rename_power',
  'i_ft_file_browse_power',
  'i_ft_needed_file_browse_power',
  'i_ft_directory_create_power',
  'i_ft_needed_directory_create_power',
  'i_ft_quota_mb_download_per_client',
  'i_ft_quota_mb_upload_per_client',
];

interface DemoState {
  groups: DemoGroup[];
  channelGroups: DemoChannelGroup[];
  channels: DemoChannel[];
  clients: DemoClient[];
  bans: DemoBan[];
  perms: Record<number, DemoPerm[]>;
  channelGroupPerms: Record<number, DemoPerm[]>;
  channelPerms: Record<number, DemoPerm[]>;
  clientPerms: Record<number, DemoPerm[]>;
  info: QueryRow;
  nextGroupId: number;
  nextChannelGroupId: number;
  nextBanId: number;
  nextPermId: number;
}

function freshState(): DemoState {
  return {
    groups: initialGroups(),
    channelGroups: initialChannelGroups(),
    channels: initialChannels(),
    clients: initialClients(),
    bans: initialBans(),
    perms: initialPerms(),
    channelGroupPerms: initialChannelGroupPerms(),
    channelPerms: initialChannelPerms(),
    clientPerms: initialClientPerms(),
    info: { ...serverInfo },
    nextGroupId: 400,
    nextChannelGroupId: 9,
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

function hasOption(args: Record<string, string>, name: string): boolean {
  return Object.prototype.hasOwnProperty.call(args, name);
}

/** Group settings are stored as group permissions on TeamSpeak; keep the demo rows in step. */
function applyGroupPerm(group: DemoGroup | DemoChannelGroup, permsid: string, value: number) {
  if (permsid === 'i_group_sort_id') group.sortid = value;
  else if (permsid === 'i_icon_id') group.iconid = value;
  else if (permsid === 'i_group_show_name_in_tree') group.namemode = value;
  else if (permsid === 'i_group_needed_modify_power') group.n_modifyp = value;
  else if (permsid === 'i_group_needed_member_add_power') group.n_member_addp = value;
  else if (permsid === 'i_group_needed_member_remove_power') group.n_member_removep = value;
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
    client_is_talker: bool(client.isTalker),
    client_talk_request: bool(client.talkPowerRequest),
    client_talk_request_msg: client.talkPowerRequestMessage,
    client_is_priority_speaker: bool(client.isPrioritySpeaker),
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
    client_channel_group_inherited_channel_id: '0',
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
    channel_needed_talk_power: String(channel.neededTalkPower),
    channel_forced_silence: bool(channel.forcedSilence),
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
    n_members: String(state.clients.filter((c) => c.groups.includes(group.sgid)).length),
  };
}

function channelGroupRow(group: DemoChannelGroup): QueryRow {
  return {
    cgid: String(group.cgid),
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

function permRow(perm: DemoPerm, withName: boolean): QueryRow {
  const row: QueryRow = {
    permid: String(perm.permid),
    permvalue: String(perm.permvalue),
    permnegated: String(perm.permnegated),
    permskip: String(perm.permskip),
  };
  if (withName) row.permsid = perm.permsid;
  return row;
}

function findGroup(sgid: number): DemoGroup {
  const group = state.groups.find((g) => g.sgid === sgid);
  if (!group) throw new Error('group not found');
  return group;
}

function findChannelGroup(cgid: number): DemoChannelGroup {
  const group = state.channelGroups.find((g) => g.cgid === cgid);
  if (!group) throw new Error('group not found');
  return group;
}

function findChannel(cid: number): DemoChannel {
  const channel = state.channels.find((c) => c.cid === cid);
  if (!channel) throw new Error('channel not found');
  return channel;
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

function upsertPerm(list: DemoPerm[], permsid: string, value: number, negated: number, skip: number) {
  const existing = list.find((p) => p.permsid === permsid);
  if (existing) {
    existing.permvalue = value;
    existing.permnegated = negated;
    existing.permskip = skip;
  } else {
    list.push({ permid: state.nextPermId++, permsid, permvalue: value, permnegated: negated, permskip: skip });
  }
}

function deletePerm(list: DemoPerm[], permsid: string) {
  const index = list.findIndex((p) => p.permsid === permsid);
  if (index < 0) throw new Error('permission not found');
  list.splice(index, 1);
}

/** Runs one command against the in-memory demo server. */
export async function demoQuery(req: QueryRequest): Promise<QueryRow[]> {
  if (req.login !== 'admin' || req.password !== 'demo') throw new Error('invalid loginname or password');
  if (req.serverId !== 1) throw new Error('invalid serverID');
  const args = req.args ?? {};
  switch (req.command) {
    case 'serverinfo':
      return [
        {
          ...state.info,
          virtualserver_clientsonline: String(state.clients.length),
          virtualserver_channelsonline: String(state.channels.length),
        },
      ];
    case 'clientlist':
      return state.clients.map(clientRow);
    case 'channellist':
      return state.channels.map(channelRow);
    case 'servergrouplist':
      return state.groups.map(groupRow);
    case 'channelgrouplist':
      return state.channelGroups.map(channelGroupRow);
    case 'banlist':
      return state.bans.map(banRow);
    case 'permissionlist':
      return ALL_PERMS.map((permsid, i) => ({ permid: String(i + 1), permsid, permdesc: '' }));
    case 'servergrouppermlist': {
      const sgid = numberArg(args, 'sgid');
      findGroup(sgid);
      const withName = hasOption(args, '-permsid');
      return [...(state.perms[sgid] ?? [])].sort((a, b) => a.permsid.localeCompare(b.permsid)).map((p) => permRow(p, withName));
    }
    case 'channelgrouppermlist': {
      const cgid = numberArg(args, 'cgid');
      findChannelGroup(cgid);
      const withName = hasOption(args, '-permsid');
      return [...(state.channelGroupPerms[cgid] ?? [])]
        .sort((a, b) => a.permsid.localeCompare(b.permsid))
        .map((p) => permRow(p, withName));
    }
    case 'channelpermlist': {
      const cid = numberArg(args, 'cid');
      findChannel(cid);
      const withName = hasOption(args, '-permsid');
      return [...(state.channelPerms[cid] ?? [])].sort((a, b) => a.permsid.localeCompare(b.permsid)).map((p) => permRow(p, withName));
    }
    case 'clientpermlist': {
      const cldbid = numberArg(args, 'cldbid');
      if (!state.clients.some((c) => c.cldbid === cldbid)) throw new Error('client not found');
      const withName = hasOption(args, '-permsid');
      return [...(state.clientPerms[cldbid] ?? [])].sort((a, b) => a.permsid.localeCompare(b.permsid)).map((p) => permRow(p, withName));
    }
    case 'servergroupclientlist': {
      const sgid = numberArg(args, 'sgid');
      findGroup(sgid);
      if (hasOption(args, 'names')) throw new Error('invalid parameter');
      const withNames = hasOption(args, '-names');
      return state.clients
        .filter((c) => c.groups.includes(sgid))
        .map((c) => ({
          cldbid: String(c.cldbid),
          ...(withNames ? { client_nickname: c.nickname, client_unique_identifier: c.uid } : {}),
        }));
    }
    case 'channelgroupclientlist': {
      const cgid = args.cgid ? numberArg(args, 'cgid') : undefined;
      const cid = args.cid ? numberArg(args, 'cid') : undefined;
      const cldbid = args.cldbid ? numberArg(args, 'cldbid') : undefined;
      return state.clients
        .filter(
          (c) =>
            (cgid === undefined || c.channelGroupId === cgid) &&
            (cid === undefined || c.cid === cid) &&
            (cldbid === undefined || c.cldbid === cldbid),
        )
        .map((c) => ({ cid: String(c.cid), cldbid: String(c.cldbid), cgid: String(c.channelGroupId) }));
    }
    case 'setclientchannelgroup': {
      const cgid = numberArg(args, 'cgid');
      const cid = numberArg(args, 'cid');
      const cldbid = numberArg(args, 'cldbid');
      findChannelGroup(cgid);
      findChannel(cid);
      const client = state.clients.find((c) => c.cldbid === cldbid);
      if (!client) throw new Error('client not found');
      client.channelGroupId = cgid;
      return [];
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
      const group = findGroup(sgid);
      upsertPerm((state.perms[sgid] ??= []), permsid, permvalue, permnegated, permskip);
      applyGroupPerm(group, permsid, permvalue);
      return [];
    }
    case 'servergroupdelperm': {
      const sgid = numberArg(args, 'sgid');
      const permsid = requireArg(args, 'permsid');
      findGroup(sgid);
      deletePerm((state.perms[sgid] ??= []), permsid);
      return [];
    }
    case 'channelgroupaddperm': {
      const cgid = numberArg(args, 'cgid');
      const permsid = requireArg(args, 'permsid');
      const permvalue = numberArg(args, 'permvalue');
      const permnegated = numberArg(args, 'permnegated', 0);
      const permskip = numberArg(args, 'permskip', 0);
      const group = findChannelGroup(cgid);
      upsertPerm((state.channelGroupPerms[cgid] ??= []), permsid, permvalue, permnegated, permskip);
      applyGroupPerm(group, permsid, permvalue);
      return [];
    }
    case 'channelgroupdelperm': {
      const cgid = numberArg(args, 'cgid');
      const permsid = requireArg(args, 'permsid');
      findChannelGroup(cgid);
      deletePerm((state.channelGroupPerms[cgid] ??= []), permsid);
      return [];
    }
    case 'channeladdperm': {
      const cid = numberArg(args, 'cid');
      const permsid = requireArg(args, 'permsid');
      const permvalue = numberArg(args, 'permvalue');
      const permnegated = numberArg(args, 'permnegated', 0);
      const permskip = numberArg(args, 'permskip', 0);
      findChannel(cid);
      upsertPerm((state.channelPerms[cid] ??= []), permsid, permvalue, permnegated, permskip);
      return [];
    }
    case 'channeldelperm': {
      const cid = numberArg(args, 'cid');
      const permsid = requireArg(args, 'permsid');
      findChannel(cid);
      deletePerm((state.channelPerms[cid] ??= []), permsid);
      return [];
    }
    case 'clientaddperm': {
      const cldbid = numberArg(args, 'cldbid');
      const permsid = requireArg(args, 'permsid');
      const permvalue = numberArg(args, 'permvalue');
      const permnegated = numberArg(args, 'permnegated', 0);
      const permskip = numberArg(args, 'permskip', 0);
      if (!state.clients.some((c) => c.cldbid === cldbid)) throw new Error('client not found');
      upsertPerm((state.clientPerms[cldbid] ??= []), permsid, permvalue, permnegated, permskip);
      return [];
    }
    case 'clientdelperm': {
      const cldbid = numberArg(args, 'cldbid');
      const permsid = requireArg(args, 'permsid');
      if (!state.clients.some((c) => c.cldbid === cldbid)) throw new Error('client not found');
      deletePerm((state.clientPerms[cldbid] ??= []), permsid);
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
        sortid: Math.max(0, ...state.groups.map((g) => g.sortid)) + 1,
        namemode: 0,
        n_member_addp: 50,
        n_member_removep: 50,
        n_modifyp: 50,
      });
      state.perms[sgid] = [];
      return [{ sgid: String(sgid) }];
    }
    case 'servergrouprename': {
      const sgid = numberArg(args, 'sgid');
      const name = requireArg(args, 'name');
      const group = findGroup(sgid);
      if (state.groups.some((g) => g.sgid !== sgid && g.name.toLowerCase() === name.toLowerCase())) {
        throw new Error('group name already exists');
      }
      group.name = name;
      return [];
    }
    case 'servergroupcopy': {
      const ssgid = numberArg(args, 'ssgid');
      const name = requireArg(args, 'name');
      const source = findGroup(ssgid);
      if (state.groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) throw new Error('group name already exists');
      const sgid = state.nextGroupId++;
      state.groups.push({ ...source, sgid, name, type: numberArg(args, 'type', source.type), sortid: Math.max(0, ...state.groups.map((g) => g.sortid)) + 1 });
      state.perms[sgid] = (state.perms[ssgid] ?? []).map((p) => ({ ...p, permid: state.nextPermId++ }));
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
    case 'channelgroupadd': {
      const name = requireArg(args, 'name');
      if (state.channelGroups.some((g) => g.name.toLowerCase() === name.toLowerCase())) throw new Error('group name already exists');
      const cgid = state.nextChannelGroupId++;
      state.channelGroups.push({
        cgid,
        name,
        type: numberArg(args, 'type', 1),
        iconid: 0,
        savedb: 1,
        sortid: state.channelGroups.length,
        namemode: 0,
        n_member_addp: 50,
        n_member_removep: 50,
        n_modifyp: 50,
      });
      state.channelGroupPerms[cgid] = [];
      return [{ cgid: String(cgid) }];
    }
    case 'channelgrouprename': {
      const cgid = numberArg(args, 'cgid');
      const name = requireArg(args, 'name');
      const group = findChannelGroup(cgid);
      if (state.channelGroups.some((g) => g.cgid !== cgid && g.name.toLowerCase() === name.toLowerCase())) {
        throw new Error('group name already exists');
      }
      group.name = name;
      return [];
    }
    case 'channelgroupcopy': {
      const scgid = numberArg(args, 'scgid');
      const name = requireArg(args, 'name');
      const source = findChannelGroup(scgid);
      if (state.channelGroups.some((g) => g.name.toLowerCase() === name.toLowerCase())) throw new Error('group name already exists');
      const cgid = state.nextChannelGroupId++;
      state.channelGroups.push({ ...source, cgid, name, type: numberArg(args, 'type', source.type), sortid: state.channelGroups.length });
      state.channelGroupPerms[cgid] = (state.channelGroupPerms[scgid] ?? []).map((p) => ({ ...p, permid: state.nextPermId++ }));
      return [{ cgid: String(cgid) }];
    }
    case 'channelgroupdel': {
      const cgid = numberArg(args, 'cgid');
      findChannelGroup(cgid);
      state.channelGroups = state.channelGroups.filter((g) => g.cgid !== cgid);
      delete state.channelGroupPerms[cgid];
      for (const client of state.clients) if (client.channelGroupId === cgid) client.channelGroupId = 8;
      return [];
    }
    case 'channeledit': {
      const cid = numberArg(args, 'cid');
      const channel = findChannel(cid);
      if (args.channel_name !== undefined) channel.name = args.channel_name;
      if (args.channel_topic !== undefined) channel.topic = args.channel_topic;
      if (args.channel_description !== undefined) channel.description = args.channel_description;
      if (args.channel_needed_talk_power !== undefined) channel.neededTalkPower = numberArg(args, 'channel_needed_talk_power');
      if (args.channel_maxclients !== undefined) channel.maxclients = numberArg(args, 'channel_maxclients');
      if (args.channel_flag_password !== undefined) channel.flagPassword = args.channel_flag_password === '1';
      return [];
    }
    case 'serveredit': {
      for (const key of [
        'virtualserver_name',
        'virtualserver_welcomemessage',
        'virtualserver_maxclients',
        'virtualserver_password',
        'virtualserver_default_server_group',
        'virtualserver_default_channel_group',
        'virtualserver_default_channel_admin_group',
      ]) {
        if (args[key] !== undefined) state.info[key] = args[key];
      }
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
