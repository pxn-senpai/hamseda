import { useEffect, useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Edit3,
  GripVertical,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { Modal } from './Modal';
import { useSettings } from '../settings';
import { STATIC_DEMO } from '../bridge';
import { dictionaries } from '../i18n';
import type { Key } from '../i18n';
import { demoQuery, type QueryRow } from '../lib/queryDemo';
import { avatarColor, cleanRoleName, formatNumber, groupIconSrc, hash, rankGroups, rankInitial, roleColor } from '../lib/util';
import { displayRoleColor, useRoleColors } from '../lib/roleColors';
import { getRoleColorOverride, setRoleColorOverride } from '../lib/tags';
import { RoleChip, RoleColorSwatches } from './RankBadges';
import type { Group, ServerConfig } from '../types';

/** Column names that already had a hand-written label before the qcol_* keys. */
const LEGACY_COL: Record<string, Key> = {
  client_nickname: 'qcolNickname',
  client_database_id: 'qcolCldbid',
  client_channel_id: 'qcolChannel',
  client_servergroups: 'qcolGroups',
  client_ip: 'qcolIp',
  banid: 'qcolBanId',
  name: 'qcolName',
  uid: 'qcolBanUid',
  created: 'qcolBanCreated',
  duration: 'qcolBanDuration',
  reason: 'qcolBanReason',
  permsid: 'qcolPermId',
  permvalue: 'qcolPermValue',
  permnegated: 'qcolPermNeg',
  permskip: 'qcolPermSkip',
  sgid: 'qcolSgid',
  type: 'qcolType',
};

function columnKey(raw: string): Key | null {
  const legacy = LEGACY_COL[raw];
  if (legacy) return legacy;
  const key = `qcol_${raw}`;
  return key in dictionaries.en ? (key as Key) : null;
}

function permKey(raw: string): Key | null {
  const key = `qperm_${raw}`;
  return key in dictionaries.en ? (key as Key) : null;
}

const COMMON_PERMS = Object.keys(dictionaries.en)
  .filter((key) => key.startsWith('qperm_'))
  .map((key) => key.slice('qperm_'.length))
  .sort();

const BOOL_COLS = new Set([
  'client_away',
  'client_flag_talking',
  'client_input_muted',
  'client_output_muted',
  'client_input_hardware',
  'client_output_hardware',
  'client_is_talker',
  'client_is_priority_speaker',
  'client_is_recording',
  'client_is_channel_commander',
  'client_monitor_away',
  'client_autorecord',
  'channel_flag_default',
  'channel_flag_password',
  'channel_flag_permanent',
  'channel_flag_semi_permanent',
  'channel_flag_temporary',
  'channel_flag_maxclients_unlimited',
  'channel_flag_maxfamilyclients_unlimited',
  'channel_flag_maxfamilyclients_inherited',
  'channel_forced_silence',
  'channel_codec_is_unencrypted',
  'channel_flag_are_subscribed',
  'channel_flag_private',
  'channel_flag_encrypted',
  'channel_flag_auto_delete',
  'permnegated',
  'permskip',
  'savedb',
  'virtualserver_password',
  'virtualserver_autostart',
  'virtualserver_weblist_enabled',
  'virtualserver_ask_for_privilegekey',
  'virtualserver_log_client',
  'virtualserver_log_query',
  'virtualserver_log_channel',
  'virtualserver_log_permissions',
  'virtualserver_log_server',
  'virtualserver_log_filetransfer',
]);

const DATE_COLS = new Set(['created', 'client_lastconnected', 'client_created', 'client_lastactivity', 'virtualserver_created']);
const DURATION_COLS = new Set(['virtualserver_uptime', 'client_idle_time', 'channel_delete_delay']);
const NUMBER_COLS = new Set([
  'client_totalconnections',
  'client_talk_power',
  'client_talk_request',
  'virtualserver_clientsonline',
  'virtualserver_maxclients',
  'virtualserver_channelsonline',
  'virtualserver_port',
  'total_clients',
  'total_clients_family',
  'channel_maxclients',
  'channel_order',
  'channel_needed_talk_power',
  'sortid',
  'iconid',
  'permvalue',
  'channel_codec_quality',
  'enforcements',
]);

const CODECS: Record<string, string> = {
  '0': 'Speex Narrow',
  '1': 'Speex Wide',
  '2': 'Speex Ultra-Wide',
  '3': 'Celt Mono',
  '4': 'Celt Stereo',
  '5': 'Opus Voice',
  '6': 'Opus Music',
};

type Tab = 'server' | 'clients' | 'channels' | 'groups' | 'channelgroups' | 'bans' | 'perms';

const TABS: Tab[] = ['server', 'clients', 'channels', 'groups', 'channelgroups', 'bans', 'perms'];

const TAB_COMMAND: Record<Exclude<Tab, 'perms'>, string> = {
  server: 'serverinfo',
  clients: 'clientlist',
  channels: 'channellist',
  groups: 'servergrouplist',
  channelgroups: 'channelgrouplist',
  bans: 'banlist',
};

const TAB_LABEL: Record<Tab, Key> = {
  server: 'queryServer',
  clients: 'queryClients',
  channels: 'queryChannels',
  groups: 'queryGroups',
  channelgroups: 'queryChannelGroups',
  bans: 'queryBans',
  perms: 'queryPerms',
};

const COLUMN_ORDER: Record<Tab, string[]> = {
  server: [],
  clients: [
    'client_nickname',
    'client_database_id',
    'client_type',
    'client_unique_identifier',
    'client_servergroups',
    'client_channel_group_id',
    'cid',
    'client_channel_id',
    'client_talk_power',
    'client_is_talker',
    'client_talk_request',
    'client_talk_request_msg',
    'client_is_priority_speaker',
    'client_ip',
    'client_version',
    'client_platform',
    'client_away',
    'client_away_message',
    'client_input_muted',
    'client_output_muted',
    'client_lastconnected',
    'client_totalconnections',
    'clid',
  ],
  channels: [
    'channel_name',
    'cid',
    'pid',
    'channel_order',
    'channel_topic',
    'total_clients',
    'channel_maxclients',
    'channel_needed_talk_power',
    'channel_forced_silence',
    'channel_codec',
    'channel_codec_quality',
    'channel_flag_default',
    'channel_flag_password',
    'channel_flag_permanent',
    'channel_flag_semi_permanent',
    'channel_flag_temporary',
  ],
  groups: ['name', 'sgid', 'type', 'iconid', 'savedb', 'sortid', 'namemode', 'n_member_addp', 'n_member_removep', 'n_modifyp'],
  channelgroups: ['name', 'cgid', 'type', 'iconid', 'savedb', 'sortid', 'namemode', 'n_member_addp', 'n_member_removep', 'n_modifyp'],
  bans: ['banid', 'name', 'uid', 'ip', 'duration', 'reason', 'created', 'invokername', 'invokerid', 'invokeruid', 'enforcements'],
  perms: ['permsid', 'permvalue', 'permnegated', 'permskip', 'permid'],
};

const BAN_DURATIONS: { value: string; label: Key }[] = [
  { value: '0', label: 'queryBanForever' },
  { value: '3600', label: 'queryBanHour' },
  { value: '86400', label: 'queryBanDay' },
  { value: '604800', label: 'queryBanWeek' },
  { value: '2592000', label: 'queryBanMonth' },
];

const SERVER_CARDS: { key: string; label: Key; wide?: boolean }[] = [
  { key: 'virtualserver_name', label: 'qcol_virtualserver_name' },
  { key: 'virtualserver_version', label: 'qcol_virtualserver_version' },
  { key: 'virtualserver_platform', label: 'qcol_virtualserver_platform' },
  { key: 'virtualserver_clientsonline', label: 'qcol_virtualserver_clientsonline' },
  { key: 'virtualserver_channelsonline', label: 'qcol_virtualserver_channelsonline' },
  { key: 'virtualserver_uptime', label: 'qcol_virtualserver_uptime' },
  { key: 'virtualserver_port', label: 'qcol_virtualserver_port' },
  { key: 'virtualserver_created', label: 'qcol_virtualserver_created' },
];

const ERROR_MAP: [string, Key][] = [
  ['invalid loginname or password', 'queryErrLogin'],
  ['could not connect to the serverquery port', 'queryErrConnect'],
  ['could not connect to the webquery port', 'queryErrConnect'],
  ['the serverquery port did not answer in time', 'queryErrTimeout'],
  ['the webquery port did not answer in time', 'queryErrTimeout'],
  ['database empty result set', 'queryErrNotFound'],
  ['this command is not allowed from the panel', 'queryErrNotAllowed'],
  ['missing argument', 'queryErrBadArgs'],
  ['invalid argument', 'queryErrBadArgs'],
  ['is not allowed for this command', 'queryErrBadArgs'],
  ['takes no value', 'queryErrBadArgs'],
  ['invalid serverID', 'queryErrBadArgs'],
  ['client is already in the group', 'queryErrAlreadyMember'],
  ['client is not in the group', 'queryErrNotMember'],
  ['group name already exists', 'queryErrGroupExists'],
  ['group not found', 'queryErrGroupNotFound'],
  ['client not found', 'queryErrClientNotFound'],
  ['permission not found', 'queryErrPermNotFound'],
  ['permission is already set', 'queryErrPermExists'],
  ['a ban needs an ip, name or uid', 'queryErrBadTarget'],
  ['command not found', 'queryErrBadCommand'],
];

function errorText(e: unknown, t: (key: Key) => string): string {
  const raw = typeof e === 'string' ? e : e instanceof Error ? e.message : '';
  if (!raw) return t('queryFailed');
  const lower = raw.toLowerCase();
  for (const [needle, key] of ERROR_MAP) {
    if (lower.includes(needle)) return t(key);
  }
  return `${t('queryErrorPrefix')} ${raw}`;
}

type PermScope = 'server' | 'channelgroup' | 'channel' | 'client';

const PERM_SCOPE: Record<PermScope, { list: string; add: string; del: string; idKey: string }> = {
  server: { list: 'servergrouppermlist', add: 'servergroupaddperm', del: 'servergroupdelperm', idKey: 'sgid' },
  channelgroup: { list: 'channelgrouppermlist', add: 'channelgroupaddperm', del: 'channelgroupdelperm', idKey: 'cgid' },
  channel: { list: 'channelpermlist', add: 'channeladdperm', del: 'channeldelperm', idKey: 'cid' },
  client: { list: 'clientpermlist', add: 'clientaddperm', del: 'clientdelperm', idKey: 'cldbid' },
};

const PERM_SCOPES: PermScope[] = ['server', 'channelgroup', 'channel', 'client'];

const PERM_SCOPE_LABEL: Record<PermScope, Key> = {
  server: 'queryPermScopeServerGroup',
  channelgroup: 'queryPermScopeChannelGroup',
  channel: 'queryPermScopeChannel',
  client: 'queryPermScopeClient',
};

interface Props {
  server: ServerConfig;
  /** Server group icons by icon id (data URLs), used for the icon preview. */
  groupIcons?: Record<number, string>;
  onClose: () => void;
}

interface GroupDialogState {
  kind: 'edit' | 'copy';
  channel: boolean;
  group: QueryRow;
}

/** Small preview of a group icon: the downloaded picture when we have it, otherwise the
 *  group's first letter on a stable colour. Negative TeaSpeak icon ids are shown unsigned. */
function GroupIconPreview({ iconId, name, groupIcons }: { iconId?: string; name: string; groupIcons: Record<number, string> }) {
  const { t } = useSettings();
  const raw = Number(iconId ?? 0);
  const id = Number.isFinite(raw) ? raw >>> 0 : 0;
  if (!id) return <span className="qp-icon-none">—</span>;
  const src = groupIcons[id];
  return (
    <span className="qp-icon-preview-wrap" title={`${t('queryGroupIconPreview')}: ${id}`}>
      {src ? (
        <img className="qp-icon-preview" src={src} alt="" />
      ) : (
        <span className="qp-icon-preview fallback" style={{ background: `hsl(${hash(name) % 360} 55% 38%)` }}>
          {rankInitial(name)}
        </span>
      )}
      <small dir="ltr">{id}</small>
    </span>
  );
}

/**
 * Admin panel over ServerQuery: server info, clients, channels, server groups, channel groups,
 * bans and permissions (server group, channel group, channel and client). ServerQuery is not
 * encrypted; the login goes over the network as plain text. TeamSpeak 6 servers use WebQuery
 * over HTTP (port 10080), which the panel detects automatically or can be chosen explicitly.
 * In the browser demo (VITE_STATIC_DEMO) the same panel runs against in-memory sample data.
 */
export function QueryPanel({ server, groupIcons = {}, onClose }: Props) {
  const { t, uiStyle, lang } = useSettings();
  const [host, setHost] = useState(server.address);
  const [port, setPort] = useState(server.query?.port ?? 10011);
  const [protocol, setProtocol] = useState<'auto' | 'raw' | 'http'>('auto');
  const [login, setLogin] = useState(STATIC_DEMO ? 'admin' : '');
  const [password, setPassword] = useState(STATIC_DEMO ? 'demo' : '');
  const [serverId, setServerId] = useState(1);
  const [tab, setTab] = useState<Tab>('server');
  const [rows, setRows] = useState<QueryRow[] | null>(null);
  const [groups, setGroups] = useState<QueryRow[]>([]);
  const [channelGroups, setChannelGroups] = useState<QueryRow[]>([]);
  const [channels, setChannels] = useState<QueryRow[]>([]);
  const [clients, setClients] = useState<QueryRow[]>([]);
  const [serverInfo, setServerInfo] = useState<QueryRow | null>(null);
  const [serverPerms, setServerPerms] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [pickedGroup, setPickedGroup] = useState<Record<string, string>>({});
  const [pickedChannelGroup, setPickedChannelGroup] = useState<Record<string, string>>({});
  const [permScope, setPermScope] = useState<PermScope>('server');
  const [permTarget, setPermTarget] = useState('');
  const [newPerm, setNewPerm] = useState('');
  const [newValue, setNewValue] = useState('1');
  const [newNegated, setNewNegated] = useState(false);
  const [newSkip, setNewSkip] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState('1');
  const [newChannelGroupName, setNewChannelGroupName] = useState('');
  const [newChannelGroupType, setNewChannelGroupType] = useState('1');
  const [newBan, setNewBan] = useState<{ targetType: 'name' | 'uid' | 'ip'; target: string; time: string; reason: string }>({
    targetType: 'name',
    target: '',
    time: '0',
    reason: '',
  });
  const [kickReason, setKickReason] = useState('');
  const [banTime, setBanTime] = useState('0');
  const [members, setMembers] = useState<{ kind: 'server' | 'channel'; id: string; rows: QueryRow[] } | null>(null);
  const [groupDialog, setGroupDialog] = useState<GroupDialogState | null>(null);
  const [defaults, setDefaults] = useState({ server: '', channel: '', admin: '' });
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupCounts, setGroupCounts] = useState<Record<string, number>>({});
  useRoleColors();
  const colorServerId = server.id;

  const run = async (command: string, args: Record<string, string> = {}, quiet = false) => {
    if (!quiet) {
      setBusy(true);
      setError(null);
    }
    try {
      const result = STATIC_DEMO
        ? await demoQuery({ host, port, login, password, serverId, command, args, protocol })
        : await invoke<QueryRow[]>('query_run', { req: { host, port, login, password, serverId, command, args, protocol } });
      return result;
    } catch (e) {
      if (!quiet) setError(errorText(e, t));
      return null;
    } finally {
      if (!quiet) setBusy(false);
    }
  };

  const loadPerms = async (scope: PermScope, target: string) => {
    setPermScope(scope);
    setPermTarget(target);
    setMembers(null);
    setFilter('');
    setSort(null);
    setConfirm(null);
    if (!target) {
      setRows(null);
      return;
    }
    setLoading(true);
    const cfg = PERM_SCOPE[scope];
    const result = await run(cfg.list, { [cfg.idKey]: target, '-permsid': '' });
    setLoading(false);
    if (result) setRows(result);
  };

  const loadServerPerms = async () => {
    const list = await run('permissionlist', {}, true);
    if (list) {
      const map: Record<string, string> = {};
      for (const row of list) {
        if (row.permsid) map[row.permsid] = row.permdesc ?? '';
      }
      setServerPerms(map);
    }
  };

  const loadDefaults = async () => {
    const info = await run('serverinfo');
    if (info?.[0]) {
      setServerInfo(info[0]);
      setDefaults({
        server: info[0].virtualserver_default_server_group ?? '',
        channel: info[0].virtualserver_default_channel_group ?? '',
        admin: info[0].virtualserver_default_channel_admin_group ?? '',
      });
    }
  };

  const loadTab = async (next: Tab) => {
    setTab(next);
    setFilter('');
    setSort(null);
    setConfirm(null);
    setNotice(null);
    setMembers(null);
    setError(null);
    if (next === 'perms') {
      setRows(null);
      setLoading(true);
      const [g, cg, ch, cl] = await Promise.all([
        run('servergrouplist'),
        run('channelgrouplist'),
        run('channellist'),
        run('clientlist'),
      ]);
      if (g) setGroups(g);
      if (cg) setChannelGroups(cg);
      if (ch) setChannels(ch);
      if (cl) setClients(cl);
      if (Object.keys(serverPerms).length === 0) await loadServerPerms();
      setLoading(false);
      if (permTarget) {
        const stillThere =
          permScope === 'server'
            ? g?.some((row) => row.sgid === permTarget)
            : permScope === 'channelgroup'
              ? cg?.some((row) => row.cgid === permTarget)
              : permScope === 'channel'
                ? ch?.some((row) => row.cid === permTarget)
                : cl?.some((row) => row.client_database_id === permTarget);
        if (stillThere) await loadPerms(permScope, permTarget);
        else setPermTarget('');
      }
      return;
    }
    setLoading(true);
    const result = await run(TAB_COMMAND[next]);
    if (next === 'groups') {
      if (result) setGroups(result);
      await loadDefaults();
      const [cg, cl, ch] = await Promise.all([run('channelgrouplist'), run('clientlist'), run('channellist')]);
      if (cg) setChannelGroups(cg);
      if (cl) setClients(cl);
      if (ch) setChannels(ch);
      if (result) {
        const nextCounts: Record<string, number> = {};
        if (cl) {
          for (const c of cl) {
            for (const id of String(c.client_servergroups ?? '').split(',').filter(Boolean)) {
              nextCounts[id] = (nextCounts[id] ?? 0) + 1;
            }
          }
        }
        // The demo (and servers that report it) gives the exact member count per group.
        for (const r of result) {
          if (r.n_members !== undefined) nextCounts[r.sgid] = Number(r.n_members) || 0;
        }
        setGroupCounts(nextCounts);
      }
    } else if (next === 'channelgroups') {
      if (result) setChannelGroups(result);
      await loadDefaults();
    } else if (next === 'clients') {
      if (result) setClients(result);
      const [g, cg] = await Promise.all([run('servergrouplist'), run('channelgrouplist')]);
      if (g) setGroups(g);
      if (cg) setChannelGroups(cg);
    } else if (next === 'channels') {
      if (result) setChannels(result);
    } else if (next === 'server') {
      if (result?.[0]) setServerInfo(result[0]);
      const g = await run('servergrouplist');
      if (g) setGroups(g);
    }
    setLoading(false);
    if (result) setRows(result);
    else setRows(null);
  };

  const refresh = () => {
    if (tab === 'perms') {
      if (permTarget) void loadPerms(permScope, permTarget);
      else void loadTab('perms');
    } else {
      void loadTab(tab);
    }
  };

  useEffect(() => {
    if (STATIC_DEMO) void loadTab('server');
    // Runs once when the panel opens; the demo login is already filled in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!confirm) return;
    const timer = setTimeout(() => setConfirm(null), 5000);
    return () => clearTimeout(timer);
  }, [confirm]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const askConfirm = (key: string, action: () => void) => {
    if (confirm === key) {
      setConfirm(null);
      action();
    } else {
      setConfirm(key);
    }
  };

  const reloadGroups = async (channel: boolean) => {
    const list = await run(channel ? 'channelgrouplist' : 'servergrouplist');
    if (list) {
      if (channel) setChannelGroups(list);
      else setGroups(list);
      if (tab === (channel ? 'channelgroups' : 'groups')) setRows(list);
    }
  };

  const changeGroup = async (cldbid: string, add: boolean) => {
    const sgid = pickedGroup[cldbid] ?? groups[0]?.sgid;
    if (!sgid) return;
    const result = await run(add ? 'servergroupaddclient' : 'servergroupdelclient', { sgid, cldbid });
    if (result !== null) {
      setNotice(t(add ? 'queryGroupAdded' : 'queryGroupRemoved'));
      const list = await run('clientlist');
      if (list) {
        setClients(list);
        setRows(list);
      }
    }
  };

  const setChannelGroup = async (row: QueryRow) => {
    const cldbid = row.client_database_id;
    const cid = row.cid ?? row.client_channel_id;
    const cgid = pickedChannelGroup[cldbid] ?? channelGroups[0]?.cgid;
    if (!cldbid || !cid) return;
    if (!cgid) {
      setError(t('queryChannelGroupSetNeedsGroup'));
      return;
    }
    const result = await run('setclientchannelgroup', { cgid, cid, cldbid });
    if (result !== null) {
      setNotice(t('queryChannelGroupSet'));
      const list = await run('clientlist');
      if (list) {
        setClients(list);
        setRows(list);
      }
    }
  };

  const kickClient = async (clid: string) => {
    const reason = kickReason.trim();
    const result = await run('clientkick', { clid, reasonid: '5', ...(reason ? { reasonmsg: reason } : {}) });
    if (result !== null) {
      setNotice(t('queryKicked'));
      const list = await run('clientlist');
      if (list) {
        setClients(list);
        setRows(list);
      }
    }
  };

  const banClient = async (clid: string) => {
    const reason = kickReason.trim();
    const result = await run('banclient', { clid, time: banTime, ...(reason ? { banreason: reason } : {}) });
    if (result !== null) {
      setNotice(t('queryBanned'));
      const list = await run('clientlist');
      if (list) {
        setClients(list);
        setRows(list);
      }
    }
  };

  const unban = async (banid: string) => {
    const result = await run('bandel', { banid });
    if (result !== null) {
      setNotice(t('queryUnbanned'));
      const bans = await run('banlist');
      if (bans) setRows(bans);
    }
  };

  const removeAllBans = async () => {
    const result = await run('bandelall');
    if (result !== null) {
      setNotice(t('queryBansCleared'));
      const bans = await run('banlist');
      if (bans) setRows(bans);
    }
  };

  const addBan = async () => {
    const target = newBan.target.trim();
    if (!target) {
      setError(t('queryErrBadTarget'));
      return;
    }
    const args: Record<string, string> = { [newBan.targetType]: target, time: newBan.time };
    if (newBan.reason.trim()) args.banreason = newBan.reason.trim();
    const result = await run('banadd', args);
    if (result !== null) {
      setNotice(t('queryBanAdded'));
      setNewBan((b) => ({ ...b, target: '', reason: '' }));
      const bans = await run('banlist');
      if (bans) setRows(bans);
    }
  };

  const createGroup = async () => {
    const name = newGroupName.trim();
    if (!name) {
      setError(t('queryErrEmptyName'));
      return;
    }
    const result = await run('servergroupadd', { name, type: newGroupType });
    if (result !== null) {
      setNotice(t('queryGroupCreated'));
      setNewGroupName('');
      const g = await run('servergrouplist');
      if (g) {
        setGroups(g);
        setRows(g);
      }
    }
  };

  const createChannelGroup = async () => {
    const name = newChannelGroupName.trim();
    if (!name) {
      setError(t('queryErrEmptyName'));
      return;
    }
    const result = await run('channelgroupadd', { name, type: newChannelGroupType });
    if (result !== null) {
      setNotice(t('queryChannelGroupCreated'));
      setNewChannelGroupName('');
      const g = await run('channelgrouplist');
      if (g) {
        setChannelGroups(g);
        setRows(g);
      }
    }
  };

  const deleteGroup = async (sgid: string) => {
    const result = await run('servergroupdel', { sgid, force: '1' });
    if (result !== null) {
      setNotice(t('queryGroupDeleted'));
      if (permScope === 'server' && permTarget === sgid) setPermTarget('');
      setMembers(null);
      const g = await run('servergrouplist');
      if (g) {
        setGroups(g);
        setRows(g);
      }
    }
  };

  const deleteChannelGroup = async (cgid: string) => {
    const result = await run('channelgroupdel', { cgid, force: '1' });
    if (result !== null) {
      setNotice(t('queryChannelGroupDeleted'));
      if (permScope === 'channelgroup' && permTarget === cgid) setPermTarget('');
      setMembers(null);
      const g = await run('channelgrouplist');
      if (g) {
        setChannelGroups(g);
        setRows(g);
      }
    }
  };

  const openGroupPerms = async (sgid: string) => {
    setTab('perms');
    setFilter('');
    setSort(null);
    setConfirm(null);
    setNotice(null);
    setMembers(null);
    if (groups.length === 0 && rows) setGroups(rows);
    await loadPerms('server', sgid);
  };

  const openChannelGroupPerms = async (cgid: string) => {
    setTab('perms');
    setFilter('');
    setSort(null);
    setConfirm(null);
    setNotice(null);
    setMembers(null);
    if (channelGroups.length === 0 && rows) setChannelGroups(rows);
    await loadPerms('channelgroup', cgid);
  };

  const loadMembers = async (sgid: string) => {
    const result = await run('servergroupclientlist', { sgid, '-names': '' });
    if (result) setMembers({ kind: 'server', id: sgid, rows: result });
  };

  const loadChannelGroupMembers = async (cgid: string) => {
    const result = await run('channelgroupclientlist', { cgid });
    if (result) setMembers({ kind: 'channel', id: cgid, rows: result });
  };

  const removeMember = async (sgid: string, cldbid: string) => {
    const result = await run('servergroupdelclient', { sgid, cldbid });
    if (result !== null) {
      setNotice(t('queryMemberRemoved'));
      const list = await run('servergroupclientlist', { sgid, '-names': '' });
      if (list) setMembers({ kind: 'server', id: sgid, rows: list });
    }
  };

  const removeChannelGroupMember = async (row: QueryRow) => {
    const cldbid = row.cldbid;
    const cid = row.cid;
    const defaultGroup = serverInfo?.virtualserver_default_channel_group ?? defaults.channel;
    if (!cldbid || !cid || !defaultGroup) {
      setError(t('queryChannelGroupSetError'));
      return;
    }
    const result = await run('setclientchannelgroup', { cgid: defaultGroup, cid, cldbid });
    if (result !== null) {
      setNotice(t('queryChannelGroupMemberRemoved'));
      if (members) {
        const list = await run('channelgroupclientlist', { cgid: members.id });
        if (list) setMembers({ ...members, rows: list });
      }
    }
  };

  const addPerm = async () => {
    const permsid = newPerm.trim();
    if (!permTarget) return;
    if (!permsid) {
      setError(t('queryErrEmptyPerm'));
      return;
    }
    const value = newValue.trim() || '1';
    if (!/^-?\d+$/.test(value)) {
      setError(t('queryErrBadValue'));
      return;
    }
    const cfg = PERM_SCOPE[permScope];
    const result = await run(cfg.add, {
      [cfg.idKey]: permTarget,
      permsid,
      permvalue: value,
      permnegated: newNegated ? '1' : '0',
      permskip: newSkip ? '1' : '0',
    });
    if (result !== null) {
      setNotice(t('queryPermAdded'));
      setNewPerm('');
      setNewValue('1');
      setNewNegated(false);
      setNewSkip(false);
      const perms = await run(cfg.list, { [cfg.idKey]: permTarget, '-permsid': '' });
      if (perms) setRows(perms);
    }
  };

  const removePerm = async (permsid: string) => {
    const cfg = PERM_SCOPE[permScope];
    const result = await run(cfg.del, { [cfg.idKey]: permTarget, permsid });
    if (result !== null) {
      setNotice(t('queryPermRemoved'));
      const perms = await run(cfg.list, { [cfg.idKey]: permTarget, '-permsid': '' });
      if (perms) setRows(perms);
    }
  };

  const saveGroupEdit = async (values: Record<string, string>, target?: GroupDialogState) => {
    const active = target ?? groupDialog;
    if (!active || active.kind !== 'edit') return;
    const { group, channel } = active;
    const idKey = channel ? 'cgid' : 'sgid';
    const id = group[idKey];
    const renameCmd = channel ? 'channelgrouprename' : 'servergrouprename';
    const addPermCmd = channel ? 'channelgroupaddperm' : 'servergroupaddperm';
    let changed = false;
    const name = values.name.trim();
    if (name && name !== group.name) {
      const r = await run(renameCmd, { [idKey]: id, name });
      if (r === null) return;
      changed = true;
    }
    const props: [string, string][] = [
      ['i_group_sort_id', 'sortid'],
      ['i_icon_id', 'iconid'],
      ['i_group_show_name_in_tree', 'namemode'],
      ['i_group_needed_modify_power', 'n_modifyp'],
      ['i_group_needed_member_add_power', 'n_member_addp'],
      ['i_group_needed_member_remove_power', 'n_member_removep'],
    ];
    for (const [permsid, field] of props) {
      const raw = (values[field] ?? '').trim();
      if (raw === '' || raw === (group[field] ?? '')) continue;
      if (!/^-?\d+$/.test(raw)) {
        setError(t('queryErrBadValue'));
        return;
      }
      const r = await run(addPermCmd, { [idKey]: id, permsid, permvalue: raw, permnegated: '0', permskip: '0' });
      if (r === null) return;
      changed = true;
    }
    if (changed) {
      setNotice(t(channel ? 'queryChannelGroupUpdated' : 'queryGroupUpdated'));
      await reloadGroups(channel);
    }
    setGroupDialog(null);
  };

  const saveGroupCopy = async (values: Record<string, string>) => {
    if (!groupDialog || groupDialog.kind !== 'copy') return;
    const { group, channel } = groupDialog;
    const name = values.name.trim();
    if (!name) {
      setError(t('queryErrEmptyName'));
      return;
    }
    const type = values.type || '1';
    const result = channel
      ? await run('channelgroupcopy', { scgid: group.cgid, tcgid: '0', name, type })
      : await run('servergroupcopy', { ssgid: group.sgid, tsgid: '0', name, type });
    if (result !== null) {
      setNotice(t(channel ? 'queryChannelGroupCopied' : 'queryGroupCopied'));
      await reloadGroups(channel);
      setGroupDialog(null);
    }
  };

  const saveDefaults = async () => {
    const args: Record<string, string> = {};
    if (defaults.server) args.virtualserver_default_server_group = defaults.server;
    if (defaults.channel) args.virtualserver_default_channel_group = defaults.channel;
    if (defaults.admin) args.virtualserver_default_channel_admin_group = defaults.admin;
    if (Object.keys(args).length === 0) return;
    const result = await run('serveredit', args);
    if (result !== null) {
      setNotice(t('queryDefaultsSaved'));
      await loadDefaults();
    }
  };

  const defaultServerGroupId = serverInfo?.virtualserver_default_server_group ?? defaults.server ?? '';
  const orderedGroupRows = useMemo(() => {
    const asGroups = groups.map((r) => ({
      id: Number(r.sgid ?? 0),
      name: r.name ?? '',
      sortId: Number(r.sortid ?? 0) || 0,
      iconId: Number(r.iconid ?? 0) || 0,
    }));
    const ordered = rankGroups(asGroups, defaultServerGroupId ? Number(defaultServerGroupId) : undefined);
    return ordered.map((g) => groups.find((r) => r.sgid === String(g.id))).filter((r): r is QueryRow => Boolean(r));
  }, [groups, defaultServerGroupId]);

  const moveGroup = async (row: QueryRow, dir: -1 | 1) => {
    const id = row.sgid;
    // The default server group stays pinned after the explicit roles, so only those swap.
    const list = orderedGroupRows.filter((r) => r.sgid !== defaultServerGroupId);
    const idx = list.findIndex((r) => r.sgid === id);
    if (idx < 0) return;
    const other = list[idx + dir];
    if (!other) return;
    const a = groups.find((g) => g.sgid === id);
    const b = groups.find((g) => g.sgid === other.sgid);
    if (!a || !b) return;
    let aSort = Number(a.sortid ?? 0);
    let bSort = Number(b.sortid ?? 0);
    [aSort, bSort] = [bSort, aSort];
    if (dir < 0) {
      if (aSort >= bSort) aSort = Math.max(0, bSort - 1);
    } else if (aSort <= bSort) {
      aSort = bSort + 1;
    }
    const saveSort = (sgid: string, sort: number) =>
      run('servergroupaddperm', { sgid, permsid: 'i_group_sort_id', permvalue: String(sort), permnegated: '0', permskip: '0' });
    const first = await saveSort(a.sgid, aSort);
    if (first === null) return;
    const second = await saveSort(b.sgid, bSort);
    if (second === null) return;
    setNotice(t('queryGroupMoved'));
    setSelectedGroupId(id);
    await reloadGroups(false);
  };

  const colLabel = (key: string) => {
    const mapped = columnKey(key);
    return mapped ? t(mapped) : key;
  };

  const permLabel = (raw: string) => {
    if (raw.startsWith('i_needed_modify_power_')) {
      const base = raw.slice('i_needed_modify_power_'.length);
      const mapped = permKey(base);
      return `${t('queryPermGrantPrefix')} ${mapped ? t(mapped) : base}`;
    }
    const mapped = permKey(raw);
    if (mapped) return t(mapped);
    return serverPerms[raw] || raw;
  };

  const isKnownPerm = (raw: string) => {
    if (raw.startsWith('i_needed_modify_power_')) return true;
    return Boolean(permKey(raw)) || raw in serverPerms;
  };

  const groupName = (sgid: string) => groups.find((g) => g.sgid === sgid)?.name ?? sgid;
  const channelGroupName = (cgid: string) => channelGroups.find((g) => g.cgid === cgid)?.name ?? cgid;
  const channelName = (cid: string) => channels.find((c) => c.cid === cid)?.channel_name ?? cid;

  const groupNames = (value: string) => {
    const ids = value.split(',').filter(Boolean);
    if (ids.length === 0) return '—';
    return ids.map(groupName).join(lang === 'fa' ? '، ' : ', ');
  };

  const formatDate = (value: string) => {
    const seconds = Number(value);
    if (!Number.isFinite(seconds) || seconds <= 0) return value;
    try {
      return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(seconds * 1000),
      );
    } catch {
      return value;
    }
  };

  const formatDuration = (total: number) => {
    if (!Number.isFinite(total) || total < 0) return String(total);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = Math.floor(total % 60);
    const parts: string[] = [];
    if (days) parts.push(`${formatNumber(days, lang)} ${t('queryDays')}`);
    if (hours) parts.push(`${formatNumber(hours, lang)} ${t('queryHours')}`);
    if (minutes) parts.push(`${formatNumber(minutes, lang)} ${t('queryMinutes')}`);
    if (seconds || parts.length === 0) parts.push(`${formatNumber(seconds, lang)} ${t('querySeconds')}`);
    return parts.slice(0, 2).join(' ');
  };

  const formatCell = (key: string, value: string) => {
    if (value === '') return '—';
    if (BOOL_COLS.has(key)) return value === '1' ? t('queryYes') : value === '0' ? t('queryNo') : value;
    if (key === 'client_type') return value === '1' ? t('queryClientQuery') : value === '0' ? t('queryClientVoice') : value;
    if (key === 'type' && (tab === 'groups' || tab === 'channelgroups')) {
      return value === '0'
        ? t('queryGroupTypeTemplate')
        : value === '1'
          ? t('queryGroupTypeRegular')
          : value === '2'
            ? t('queryGroupTypeQuery')
            : value;
    }
    if (key === 'namemode') {
      return value === '0'
        ? t('queryGroupNameModeNone')
        : value === '1'
          ? t('queryGroupNameModeBefore')
          : value === '2'
            ? t('queryGroupNameModeAfter')
            : value;
    }
    if (key === 'channel_codec') return CODECS[value] ?? value;
    if (DATE_COLS.has(key)) return formatDate(value);
    if (key === 'duration') return value === '0' ? t('queryForever') : formatDuration(Number(value));
    if (DURATION_COLS.has(key)) return formatDuration(Number(value));
    if (NUMBER_COLS.has(key)) {
      const n = Number(value);
      return Number.isFinite(n) ? formatNumber(n, lang) : value;
    }
    return value;
  };

  const columns = useMemo(() => {
    if (!rows || rows.length === 0) return [];
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        if (!seen.has(key)) {
          seen.add(key);
          keys.push(key);
        }
      }
    }
    const order = COLUMN_ORDER[tab];
    if (order.length === 0) return keys;
    const original = new Map(keys.map((key, index) => [key, index]));
    const rank = (key: string) => {
      const index = order.indexOf(key);
      return index < 0 ? order.length : index;
    };
    return keys.sort((a, b) => rank(a) - rank(b) || (original.get(a) ?? 0) - (original.get(b) ?? 0));
  }, [rows, tab]);

  const filteredRows = useMemo(() => {
    if (!rows) return null;
    const needle = filter.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      Object.entries(row).some(([key, value]) => {
        const raw = String(value ?? '').toLowerCase();
        const label = colLabel(key).toLowerCase();
        const perm = key === 'permsid' ? permLabel(String(value ?? '')).toLowerCase() : '';
        return raw.includes(needle) || label.includes(needle) || perm.includes(needle);
      }),
    );
    // colLabel/permLabel only depend on t and the static dictionaries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, filter, t, serverPerms]);

  const sortedRows = useMemo(() => {
    if (!filteredRows) return null;
    if (!sort) return filteredRows;
    const collator = new Intl.Collator(lang === 'fa' ? 'fa' : 'en', { numeric: true, sensitivity: 'base' });
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const av = a[sort.key] ?? '';
      const bv = b[sort.key] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      if (av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)) return (an - bn) * dir;
      return collator.compare(av, bv) * dir;
    });
  }, [filteredRows, sort, lang]);

  const toggleSort = (key: string) => {
    setSort((current) => {
      if (current?.key !== key) return { key, dir: 'asc' };
      if (current.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  const showToolbar = (rows && rows.length > 0) || tab === 'clients' || tab === 'bans' || tab === 'groups' || tab === 'channelgroups';
  const hasActions = tab === 'bans' || tab === 'clients' || tab === 'perms' || tab === 'groups' || tab === 'channelgroups';
  const ts6Hint = error && /team\s*speak\s*6|webquery/i.test(error);

  const permTargetOptions = () => {
    if (permScope === 'server') return groups.map((g) => ({ value: g.sgid, label: g.name }));
    if (permScope === 'channelgroup') return channelGroups.map((g) => ({ value: g.cgid, label: g.name }));
    if (permScope === 'channel') return channels.map((c) => ({ value: c.cid, label: `${c.channel_name} (#${c.cid})` }));
    return clients.map((c) => ({ value: c.client_database_id, label: `${c.client_nickname} (#${c.client_database_id})` }));
  };

  const permTargetLabel = (): Key => {
    if (permScope === 'server') return 'queryGroupPick';
    if (permScope === 'channelgroup') return 'queryPermPickChannelGroup';
    if (permScope === 'channel') return 'queryPermPickChannel';
    return 'queryPermPickClient';
  };

  const groupQuery = filter.trim().toLowerCase();
  const shownGroupRows = orderedGroupRows.filter((r) => {
    if (!groupQuery) return true;
    const raw = (r.name ?? '').toLowerCase();
    return (
      raw.includes(groupQuery) ||
      cleanRoleName(r.name ?? '').toLowerCase().includes(groupQuery) ||
      String(r.sgid ?? '').includes(groupQuery)
    );
  });
  const selectedGroupRow = shownGroupRows.find((r) => r.sgid === selectedGroupId) ?? shownGroupRows[0] ?? null;
  const previewClients = [0, 1].map((i) => {
    const c = clients.length ? clients[i % clients.length] : undefined;
    const name = c?.client_nickname ?? (i === 0 ? 'Mira' : 'Kian');
    const ch = channels.find((x) => x.cid === c?.cid)?.channel_name ?? channels[0]?.channel_name ?? '';
    return { name, channel: ch };
  });

  return (
    <Modal title={t('queryTitle')} onClose={onClose} wide glass={uiStyle === 'neo'}>
      <div className="qp">
        <div className="query-warn" role="note">
          <Lock size={16} aria-hidden="true" />
          <div>
            <b>{t('queryWarnTitle')}</b>
            <p>{t('queryWarn')}</p>
            {STATIC_DEMO && (
              <p className="query-demo-note">
                <span className="query-demo-badge">{t('queryDemoBadge')}</span> {t('queryDemoNote')}
              </p>
            )}
          </div>
        </div>
        <div className="query-form">
          <label className="field">
            <span>{t('queryHost')}</span>
            <input value={host} onChange={(e) => setHost(e.target.value)} dir="ltr" />
          </label>
          <label className="field">
            <span>{t('queryProtocol')}</span>
            <select
              value={protocol}
              onChange={(e) => {
                const next = e.target.value as 'auto' | 'raw' | 'http';
                setProtocol(next);
                if (next === 'http' && port === 10011) setPort(10080);
                if (next === 'raw' && port === 10080) setPort(10011);
              }}
              aria-label={t('queryProtocol')}
            >
              <option value="auto">{t('queryProtoAuto')}</option>
              <option value="raw">{t('queryProtoRaw')}</option>
              <option value="http">{t('queryProtoHttp')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('queryPort')}</span>
            <input type="number" value={port} onChange={(e) => setPort(Number(e.target.value) || 10011)} dir="ltr" />
          </label>
          <label className="field">
            <span>{t('queryLogin')}</span>
            <input
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              dir="ltr"
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && login) void loadTab(tab);
              }}
            />
          </label>
          <label className="field">
            <span>{t('queryPassword')}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              autoComplete="off"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && login) void loadTab(tab);
              }}
            />
          </label>
          <label className="field">
            <span>{t('queryServerId')}</span>
            <input type="number" value={serverId} onChange={(e) => setServerId(Number(e.target.value) || 1)} dir="ltr" />
          </label>
        </div>
        {STATIC_DEMO && <p className="query-demo-hint">{t('queryDemoLoginHint')}</p>}
        {uiStyle === 'neo' && (
          <div className="qp-stats">
            <div className="qp-k hl">
              <small>{t(TAB_LABEL[tab])}</small>
              <b>{rows ? formatNumber(rows.length, lang) : '—'}</b>
            </div>
            <div className="qp-k">
              <small>{t('queryGroups')}</small>
              <b>{groups.length ? formatNumber(groups.length, lang) : '—'}</b>
            </div>
            <div className="qp-k">
              <small>{t('queryChannelGroups')}</small>
              <b>{channelGroups.length ? formatNumber(channelGroups.length, lang) : '—'}</b>
            </div>
          </div>
        )}
        <div className="query-tabs" role="tablist" aria-label={t('queryTitle')}>
          {TABS.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              className={tab === k ? 'on' : ''}
              disabled={busy || !login}
              onClick={() => void loadTab(k)}
            >
              {t(TAB_LABEL[k])}
            </button>
          ))}
        </div>
        {tab === 'perms' && (
          <div className="query-perms">
            <div className="query-perm-scope">
              <label className="field">
                <span>{t('queryPermScope')}</span>
                <select
                  value={permScope}
                  onChange={(e) => {
                    const scope = e.target.value as PermScope;
                    setPermScope(scope);
                    setPermTarget('');
                    setRows(null);
                  }}
                  disabled={busy}
                  aria-label={t('queryPermScope')}
                >
                  {PERM_SCOPES.map((s) => (
                    <option key={s} value={s}>
                      {t(PERM_SCOPE_LABEL[s])}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t(permTargetLabel())}</span>
                <select
                  value={permTarget}
                  onChange={(e) => void loadPerms(permScope, e.target.value)}
                  disabled={busy || permTargetOptions().length === 0}
                  aria-label={t(permTargetLabel())}
                >
                  <option value="">—</option>
                  {permTargetOptions().map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="query-perm-help" role="note">
              <Info size={14} aria-hidden="true" />
              <ul>
                <li>{t('queryPermSkipExplain')}</li>
                <li>{t('queryPermNegateExplain')}</li>
                <li>{t('queryPermGrantExplain')}</li>
              </ul>
            </div>
            {permTarget && (
              <div className="query-perm-form">
                <label className="field query-perm-common">
                  <span>{t('queryPermCommon')}</span>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setNewPerm(e.target.value);
                    }}
                    aria-label={t('queryPermCommon')}
                  >
                    <option value="">{t('queryPermCustom')}</option>
                    {COMMON_PERMS.map((raw) => (
                      <option key={raw} value={raw}>
                        {permLabel(raw)} — {raw}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field query-perm-name">
                  <span>{t('queryPermName')}</span>
                  <input
                    value={newPerm}
                    onChange={(e) => setNewPerm(e.target.value)}
                    placeholder={t('queryPermPick')}
                    list="qp-perm-list"
                    dir="ltr"
                    aria-label={t('queryPermName')}
                  />
                  <datalist id="qp-perm-list">
                    {COMMON_PERMS.map((raw) => (
                      <option key={raw} value={raw} label={permLabel(raw)} />
                    ))}
                  </datalist>
                  {newPerm.trim() && (
                    <small className="query-perm-preview">
                      {permLabel(newPerm.trim())}
                      {!isKnownPerm(newPerm.trim()) && ` — ${t('queryPermUnknown')}`}
                    </small>
                  )}
                </label>
                <label className="field query-perm-value">
                  <span>{t('queryPermValue')}</span>
                  <input
                    type="number"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    dir="ltr"
                    aria-label={t('queryPermValue')}
                  />
                </label>
                <label className="query-check">
                  <input type="checkbox" checked={newNegated} onChange={(e) => setNewNegated(e.target.checked)} />
                  <span>{t('queryPermNegated')}</span>
                </label>
                <label className="query-check">
                  <input type="checkbox" checked={newSkip} onChange={(e) => setNewSkip(e.target.checked)} />
                  <span>{t('queryPermSkip')}</span>
                </label>
                <button type="button" className="btn small primary" disabled={busy || !newPerm.trim()} onClick={() => void addPerm()}>
                  {t('queryPermAdd')}
                </button>
              </div>
            )}
          </div>
        )}
        {tab === 'clients' && (
          <div className="query-mod-tools">
            <label className="field">
              <span>{t('queryKickReason')}</span>
              <input value={kickReason} onChange={(e) => setKickReason(e.target.value)} placeholder={t('queryKickReason')} />
            </label>
            <label className="field">
              <span>{t('queryBanDuration')}</span>
              <select value={banTime} onChange={(e) => setBanTime(e.target.value)}>
                {BAN_DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {t(d.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {tab === 'bans' && (
          <div className="query-ban-form">
            <label className="field">
              <span>{t('queryBanTarget')}</span>
              <select
                value={newBan.targetType}
                onChange={(e) => setNewBan((b) => ({ ...b, targetType: e.target.value as 'name' | 'uid' | 'ip' }))}
              >
                <option value="name">{t('queryBanTargetName')}</option>
                <option value="uid">{t('queryBanTargetUid')}</option>
                <option value="ip">{t('queryBanTargetIp')}</option>
              </select>
            </label>
            <label className="field">
              <span>{t('queryBanTargetValue')}</span>
              <input
                value={newBan.target}
                onChange={(e) => setNewBan((b) => ({ ...b, target: e.target.value }))}
                placeholder={t('queryBanTargetValue')}
                dir="ltr"
              />
            </label>
            <label className="field">
              <span>{t('queryBanDuration')}</span>
              <select value={newBan.time} onChange={(e) => setNewBan((b) => ({ ...b, time: e.target.value }))}>
                {BAN_DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {t(d.label)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t('queryBanReason')}</span>
              <input
                value={newBan.reason}
                onChange={(e) => setNewBan((b) => ({ ...b, reason: e.target.value }))}
                placeholder={t('queryBanReason')}
              />
            </label>
            <button
              type="button"
              className={`btn small ${confirm === 'ban-add' ? 'danger' : ''}`}
              disabled={busy}
              onClick={() => askConfirm('ban-add', () => void addBan())}
            >
              {confirm === 'ban-add' ? t('queryConfirmBanAdd') : t('queryBanAdd')}
            </button>
            <button
              type="button"
              className={`btn small ${confirm === 'ban-all' ? 'danger' : ''}`}
              disabled={busy || !rows?.length}
              onClick={() => askConfirm('ban-all', () => void removeAllBans())}
            >
              {confirm === 'ban-all' ? t('queryConfirmRemoveAll') : t('queryBanRemoveAll')}
            </button>
          </div>
        )}
        {tab === 'groups' && (
          <>
            <div className="query-group-form">
              <label className="field">
                <span>{t('queryGroupName')}</span>
                <input
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder={t('queryGroupName')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newGroupName.trim()) void createGroup();
                  }}
                />
              </label>
              <label className="field query-group-type">
                <span>{t('queryGroupType')}</span>
                <select value={newGroupType} onChange={(e) => setNewGroupType(e.target.value)} aria-label={t('queryGroupType')}>
                  <option value="1">{t('queryGroupTypeRegular')}</option>
                  <option value="2">{t('queryGroupTypeQuery')}</option>
                  <option value="0">{t('queryGroupTypeTemplate')}</option>
                </select>
              </label>
              <button type="button" className="btn small primary" disabled={busy || !newGroupName.trim()} onClick={() => void createGroup()}>
                {t('queryGroupCreate')}
              </button>
            </div>
            <div className="query-defaults">
              <b>{t('queryGroupDefaultTitle')}</b>
              <div className="query-defaults-grid">
                <label className="field">
                  <span>{t('queryDefaultServerGroup')}</span>
                  <select value={defaults.server} onChange={(e) => setDefaults((d) => ({ ...d, server: e.target.value }))}>
                    <option value="">—</option>
                    {groups.map((g) => (
                      <option key={g.sgid} value={g.sgid}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('queryDefaultChannelGroup')}</span>
                  <select value={defaults.channel} onChange={(e) => setDefaults((d) => ({ ...d, channel: e.target.value }))}>
                    <option value="">—</option>
                    {channelGroups.map((g) => (
                      <option key={g.cgid} value={g.cgid}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>{t('queryDefaultChannelAdminGroup')}</span>
                  <select value={defaults.admin} onChange={(e) => setDefaults((d) => ({ ...d, admin: e.target.value }))}>
                    <option value="">—</option>
                    {channelGroups.map((g) => (
                      <option key={g.cgid} value={g.cgid}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="btn small" disabled={busy} onClick={() => void saveDefaults()}>
                  {t('queryDefaultsSave')}
                </button>
              </div>
            </div>
            <div className="qp-groups">
              <div className="qp-group-list">
                <label className="qp-group-search">
                  <Search size={14} aria-hidden="true" />
                  <input
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder={t('queryGroupSearch')}
                    aria-label={t('queryGroupSearch')}
                  />
                  {filter && (
                    <button type="button" className="query-clear" onClick={() => setFilter('')} aria-label={t('queryClearFilter')}>
                      <X size={14} />
                    </button>
                  )}
                </label>
                <div className="qp-group-scroll">
                  {shownGroupRows.length === 0 ? (
                    <p className="query-empty">{t('queryNone')}</p>
                  ) : (
                    shownGroupRows.map((r, i) => {
                      const g: Group = {
                        id: Number(r.sgid ?? 0),
                        name: r.name ?? '',
                        sortId: Number(r.sortid ?? 0) || 0,
                        iconId: Number(r.iconid ?? 0) || 0,
                      };
                      const isDefault = r.sgid === defaultServerGroupId;
                      const explicit = orderedGroupRows.filter((x) => x.sgid !== defaultServerGroupId);
                      const pos = explicit.findIndex((x) => x.sgid === r.sgid);
                      const canUp = !isDefault && pos > 0;
                      const canDown = !isDefault && pos >= 0 && pos < explicit.length - 1;
                      const color = displayRoleColor(colorServerId, g);
                      const icon = groupIconSrc(groupIcons, g.iconId);
                      const count = r.n_members !== undefined ? Number(r.n_members) || 0 : groupCounts[r.sgid];
                      const selected = selectedGroupRow?.sgid === r.sgid;
                      return (
                        <div
                          key={`${r.sgid}-${i}`}
                          className={`qp-group-row${selected ? ' sel' : ''}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedGroupId(r.sgid)}
                          onKeyDown={(e) => {
                            if (e.target !== e.currentTarget) return;
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedGroupId(r.sgid);
                            }
                          }}
                        >
                          <span className="qp-grip" aria-hidden="true">
                            <GripVertical size={13} />
                          </span>
                          <span className="qp-ord">
                            <button
                              type="button"
                              className="qp-move up"
                              disabled={busy || !canUp}
                              aria-label={t('queryGroupMoveUp')}
                              title={t('queryGroupMoveUp')}
                              onClick={(e) => {
                                e.stopPropagation();
                                void moveGroup(r, -1);
                              }}
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              className="qp-move down"
                              disabled={busy || !canDown}
                              aria-label={t('queryGroupMoveDown')}
                              title={t('queryGroupMoveDown')}
                              onClick={(e) => {
                                e.stopPropagation();
                                void moveGroup(r, 1);
                              }}
                            >
                              ▼
                            </button>
                          </span>
                          <RoleChip group={g} color={color} iconSrc={icon} small />
                          <span className="qp-group-name">
                            <b>
                              {cleanRoleName(r.name ?? '')}
                              {isDefault && <span className="qp-badge-default">{t('queryDefaultServerBadge')}</span>}
                            </b>
                            <small dir="ltr">
                              sgid {r.sgid} · sortid {r.sortid} · iconid {r.iconid || '0'}
                            </small>
                          </span>
                          <span className="qp-group-count">
                            {count !== undefined ? `${formatNumber(count, lang)} ${t('groupMemberUnit')}` : '—'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
              {selectedGroupRow && (
                <GroupEditor
                  key={selectedGroupRow.sgid}
                  group={selectedGroupRow}
                  isDefault={selectedGroupRow.sgid === defaultServerGroupId}
                  serverId={colorServerId}
                  groupIcons={groupIcons}
                  samples={previewClients}
                  busy={busy}
                  confirmDelete={confirm === `group-${selectedGroupRow.sgid}`}
                  onSave={(values) => void saveGroupEdit(values, { kind: 'edit', channel: false, group: selectedGroupRow })}
                  onCopy={() => setGroupDialog({ kind: 'copy', channel: false, group: selectedGroupRow })}
                  onDelete={() => askConfirm(`group-${selectedGroupRow.sgid}`, () => void deleteGroup(selectedGroupRow.sgid))}
                  onMembers={() => void loadMembers(selectedGroupRow.sgid)}
                  onPerms={() => void openGroupPerms(selectedGroupRow.sgid)}
                />
              )}
            </div>
          </>
        )}
        {tab === 'channelgroups' && (
          <div className="query-group-form">
            <label className="field">
              <span>{t('queryGroupName')}</span>
              <input
                value={newChannelGroupName}
                onChange={(e) => setNewChannelGroupName(e.target.value)}
                placeholder={t('queryGroupName')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newChannelGroupName.trim()) void createChannelGroup();
                }}
              />
            </label>
            <label className="field query-group-type">
              <span>{t('queryGroupType')}</span>
              <select value={newChannelGroupType} onChange={(e) => setNewChannelGroupType(e.target.value)} aria-label={t('queryGroupType')}>
                <option value="1">{t('queryGroupTypeRegular')}</option>
                <option value="2">{t('queryGroupTypeQuery')}</option>
                <option value="0">{t('queryGroupTypeTemplate')}</option>
              </select>
            </label>
            <button
              type="button"
              className="btn small primary"
              disabled={busy || !newChannelGroupName.trim()}
              onClick={() => void createChannelGroup()}
            >
              {t('queryChannelGroupCreate')}
            </button>
          </div>
        )}
        {members && (
          <div className="query-members">
            <div className="query-members-head">
              <b>
                {t(members.kind === 'channel' ? 'queryChannelGroupMembersTitle' : 'queryGroupMembersTitle')}{' '}
                {members.kind === 'channel' ? channelGroupName(members.id) : groupName(members.id)}
              </b>
              <button type="button" className="icon-btn" onClick={() => setMembers(null)} aria-label={t('queryGroupCloseMembers')}>
                <X size={16} />
              </button>
            </div>
            {members.rows.length === 0 ? (
              <p className="query-empty">{t(members.kind === 'channel' ? 'queryChannelGroupNoMembers' : 'queryGroupNoMembers')}</p>
            ) : (
              <ul className="query-member-list">
                {members.rows.map((m) => {
                  const id = members.kind === 'channel' ? m.cldbid : m.cldbid;
                  const confirmKey = `member-${members.kind}-${members.id}-${id}`;
                  return (
                    <li key={`${id}-${m.cid ?? ''}`}>
                      <span>{m.client_nickname || m.cldbid}</span>
                      <small dir="ltr">
                        #{m.cldbid}
                        {members.kind === 'channel' && m.cid ? ` · ${channelName(m.cid)}` : ''}
                      </small>
                      <button
                        type="button"
                        className={`btn small ${confirm === confirmKey ? 'danger' : ''}`}
                        disabled={busy}
                        onClick={() =>
                          askConfirm(confirmKey, () =>
                            members.kind === 'channel' ? void removeChannelGroupMember(m) : void removeMember(members.id, m.cldbid),
                          )
                        }
                      >
                        {confirm === confirmKey
                          ? t(members.kind === 'channel' ? 'queryConfirmChannelGroupMemberRemove' : 'queryConfirmMemberRemove')
                          : t(members.kind === 'channel' ? 'queryChannelGroupMemberRemove' : 'queryGroupMemberRemove')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
        {showToolbar && (
          <div className="query-toolbar">
            {rows && rows.length > 0 && tab !== 'server' && tab !== 'groups' && (
              <label className="query-search">
                <Search size={14} aria-hidden="true" />
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder={t('querySearch')}
                  aria-label={t('querySearch')}
                />
                {filter && (
                  <button type="button" className="query-clear" onClick={() => setFilter('')} aria-label={t('queryClearFilter')}>
                    <X size={14} />
                  </button>
                )}
              </label>
            )}
            <button type="button" className="btn small" disabled={busy || !login} onClick={refresh}>
              <RefreshCw size={14} aria-hidden="true" /> {t('queryRefresh')}
            </button>
            {rows && rows.length > 0 && tab !== 'server' && (
              <span className="query-count">
                {formatNumber(sortedRows?.length ?? rows.length, lang)} / {formatNumber(rows.length, lang)}
              </span>
            )}
          </div>
        )}
        {error && (
          <div className="query-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <span>{error}</span>
              {ts6Hint && <p className="query-ts6-hint">{t('queryTs6Hint')}</p>}
            </div>
            <button type="button" className="btn small" onClick={refresh}>
              {t('queryRetry')}
            </button>
          </div>
        )}
        {notice && (
          <p className="query-notice" role="status">
            <Check size={14} aria-hidden="true" /> {notice}
          </p>
        )}
        {loading && (
          <div className="query-loading" role="status" aria-live="polite">
            <Loader2 size={16} className="spin" aria-hidden="true" /> {t('queryLoading')}
          </div>
        )}
        {!loading && !error && !rows && (
          <p className="query-empty">{tab === 'perms' && !permTarget ? t('queryNoGroupSelected') : t('queryPickTab')}</p>
        )}
        {!loading && rows && rows.length === 0 && tab !== 'groups' && (
          <p className="query-empty">{tab === 'perms' ? t('queryPermNone') : t('queryNone')}</p>
        )}
        {!loading && rows && rows.length > 0 && sortedRows && sortedRows.length === 0 && tab !== 'groups' && (
          <p className="query-empty">{tab === 'perms' ? t('queryPermNone') : t('queryNone')}</p>
        )}
        {!loading && tab === 'server' && rows && rows.length > 0 && (
          <div className="query-server">
            <div className="qp-cards">
              {SERVER_CARDS.map((card) => {
                const value = rows[0][card.key];
                if (value === undefined) return null;
                let shown = formatCell(card.key, value);
                if (card.key === 'virtualserver_clientsonline') {
                  const max = rows[0].virtualserver_maxclients;
                  if (max !== undefined) shown = `${formatNumber(Number(value), lang)} / ${formatNumber(Number(max), lang)}`;
                }
                return (
                  <div key={card.key} className={`qp-card${card.wide ? ' wide' : ''}`}>
                    <small>{t(card.label)}</small>
                    <b dir="auto">{shown}</b>
                  </div>
                );
              })}
            </div>
            <h3 className="query-section-title">{t('queryServerDetails')}</h3>
            <div className="query-table-wrap">
              <table className="query-table query-server-table">
                <thead>
                  <tr>
                    <th>{t('queryServerKey')}</th>
                    <th>{t('queryServerValue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {columns.map((k) => (
                    <tr key={k}>
                      <th scope="row">{colLabel(k)}</th>
                      <td dir="auto">{formatCell(k, rows[0][k] ?? '')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {!loading && tab !== 'server' && tab !== 'groups' && sortedRows && sortedRows.length > 0 && (
          <div className="query-table-wrap">
            <table className="query-table">
              <thead>
                <tr>
                  {columns.map((k) => (
                    <th
                      key={k}
                      aria-sort={sort?.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button type="button" className="qp-sort" onClick={() => toggleSort(k)} title={t('querySortHint')}>
                        <span>{colLabel(k)}</span>
                        {sort?.key === k &&
                          (sort.dir === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
                      </button>
                    </th>
                  ))}
                  {hasActions && <th className="qp-actions-col">{t('queryActions')}</th>}
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((r, i) => (
                  <tr key={`${r.clid ?? r.banid ?? r.sgid ?? r.cgid ?? r.permsid ?? i}-${i}`}>
                    {columns.map((k) => (
                      <td key={k} dir="auto">
                        {k === 'permsid' ? (
                          <span className="qp-perm-cell">
                            <span dir="ltr">{r[k]}</span>
                            {permLabel(r[k] ?? '') !== (r[k] ?? '') && <small>{permLabel(r[k] ?? '')}</small>}
                            {!isKnownPerm(r[k] ?? '') && (
                              <small className="qp-perm-unknown" title={t('queryPermUnknownHint')}>
                                {t('queryPermUnknown')}
                              </small>
                            )}
                          </span>
                        ) : k === 'client_servergroups' ? (
                          <span title={r[k]}>{groupNames(r[k] ?? '')}</span>
                        ) : k === 'client_channel_group_id' ? (
                          <span title={r[k]}>{channelGroupName(r[k] ?? '')}</span>
                        ) : k === 'iconid' && tab === 'channelgroups' ? (
                          <GroupIconPreview iconId={r[k]} name={r.name ?? ''} groupIcons={groupIcons} />
                        ) : k === 'name' && tab === 'channelgroups' ? (
                          <span className="qp-group-name">
                            {r[k]}
                            {(r.cgid === (serverInfo?.virtualserver_default_channel_group ?? defaults.channel) ||
                              r.cgid === (serverInfo?.virtualserver_default_channel_admin_group ?? defaults.admin)) && (
                              <span className="chip good">{t('queryDefaultBadge')}</span>
                            )}
                          </span>
                        ) : (
                          formatCell(k, r[k] ?? '')
                        )}
                      </td>
                    ))}
                    {tab === 'bans' && (
                      <td className="qp-actions-col">
                        <button
                          type="button"
                          className={`btn small ${confirm === `ban-${r.banid}` ? 'danger' : ''}`}
                          disabled={busy}
                          onClick={() => askConfirm(`ban-${r.banid}`, () => void unban(r.banid))}
                        >
                          {confirm === `ban-${r.banid}` ? t('queryConfirmUnban') : t('queryUnban')}
                        </button>
                      </td>
                    )}
                    {tab === 'perms' && (
                      <td className="qp-actions-col">
                        <button
                          type="button"
                          className={`btn small ${confirm === `perm-${r.permsid}` ? 'danger' : ''}`}
                          disabled={busy}
                          onClick={() => askConfirm(`perm-${r.permsid}`, () => void removePerm(r.permsid))}
                        >
                          {confirm === `perm-${r.permsid}` ? t('queryConfirmRemove') : t('queryPermRemove')}
                        </button>
                      </td>
                    )}
                    {tab === 'channelgroups' && (
                      <td className="qp-actions-col">
                        <div className="query-actions">
                          <button type="button" className="btn small" disabled={busy} onClick={() => void openChannelGroupPerms(r.cgid)}>
                            {t('queryChannelGroupViewPerms')}
                          </button>
                          <button type="button" className="btn small" disabled={busy} onClick={() => void loadChannelGroupMembers(r.cgid)}>
                            {t('queryChannelGroupMembers')}
                          </button>
                          <button
                            type="button"
                            className="btn small"
                            disabled={busy}
                            onClick={() => setGroupDialog({ kind: 'edit', channel: true, group: r })}
                          >
                            <Edit3 size={12} aria-hidden="true" /> {t('queryGroupEdit')}
                          </button>
                          <button
                            type="button"
                            className="btn small"
                            disabled={busy}
                            onClick={() => setGroupDialog({ kind: 'copy', channel: true, group: r })}
                          >
                            <Copy size={12} aria-hidden="true" /> {t('queryGroupCopy')}
                          </button>
                          <button
                            type="button"
                            className={`btn small ${confirm === `cg-${r.cgid}` ? 'danger' : ''}`}
                            disabled={busy}
                            onClick={() => askConfirm(`cg-${r.cgid}`, () => void deleteChannelGroup(r.cgid))}
                          >
                            {confirm === `cg-${r.cgid}` ? t('queryConfirmChannelGroupDelete') : t('queryChannelGroupDelete')}
                          </button>
                        </div>
                      </td>
                    )}
                    {tab === 'clients' && (
                      <td className="qp-actions-col">
                        <div className="query-actions">
                          {groups.length > 0 && r.client_database_id && (
                            <span className="query-group-tools">
                              <select
                                aria-label={t('queryGroupPick')}
                                value={pickedGroup[r.client_database_id] ?? groups[0].sgid}
                                onChange={(e) => setPickedGroup((p) => ({ ...p, [r.client_database_id]: e.target.value }))}
                              >
                                {groups.map((g) => (
                                  <option key={g.sgid} value={g.sgid}>
                                    {g.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="btn small"
                                disabled={busy}
                                title={t('queryGroupAdd')}
                                aria-label={t('queryGroupAdd')}
                                onClick={() => void changeGroup(r.client_database_id, true)}
                              >
                                {t('queryGroupAddShort')}
                              </button>
                              <button
                                type="button"
                                className="btn small"
                                disabled={busy}
                                title={t('queryGroupRemove')}
                                aria-label={t('queryGroupRemove')}
                                onClick={() => void changeGroup(r.client_database_id, false)}
                              >
                                {t('queryGroupRemoveShort')}
                              </button>
                            </span>
                          )}
                          {channelGroups.length > 0 && r.client_database_id && (r.cid || r.client_channel_id) && (
                            <span className="query-group-tools">
                              <select
                                aria-label={t('queryChannelGroupPick')}
                                value={pickedChannelGroup[r.client_database_id] ?? channelGroups[0].cgid}
                                onChange={(e) => setPickedChannelGroup((p) => ({ ...p, [r.client_database_id]: e.target.value }))}
                              >
                                {channelGroups.map((g) => (
                                  <option key={g.cgid} value={g.cgid}>
                                    {g.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="btn small"
                                disabled={busy}
                                title={t('querySetChannelGroup')}
                                aria-label={t('querySetChannelGroup')}
                                onClick={() => void setChannelGroup(r)}
                              >
                                {t('queryChannelGroupApply')}
                              </button>
                            </span>
                          )}
                          <button
                            type="button"
                            className={`btn small ${confirm === `kick-${r.clid}` ? 'danger' : ''}`}
                            disabled={busy}
                            onClick={() => askConfirm(`kick-${r.clid}`, () => void kickClient(r.clid))}
                          >
                            {confirm === `kick-${r.clid}` ? t('queryConfirmKick') : t('queryKick')}
                          </button>
                          <button
                            type="button"
                            className={`btn small ${confirm === `ban-${r.clid}` ? 'danger' : ''}`}
                            disabled={busy}
                            onClick={() => askConfirm(`ban-${r.clid}`, () => void banClient(r.clid))}
                          >
                            {confirm === `ban-${r.clid}` ? t('queryConfirmBan') : t('queryBan')}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {groupDialog && (
        <GroupDialog
          state={groupDialog}
          onClose={() => setGroupDialog(null)}
          onSaveEdit={(values) => void saveGroupEdit(values)}
          onSaveCopy={(values) => void saveGroupCopy(values)}
        />
      )}
    </Modal>
  );
}

interface GroupEditorProps {
  group: QueryRow;
  isDefault: boolean;
  serverId: string;
  groupIcons: Record<number, string>;
  samples: { name: string; channel: string }[];
  busy: boolean;
  confirmDelete: boolean;
  onSave: (values: Record<string, string>) => void;
  onCopy: () => void;
  onDelete: () => void;
  onMembers: () => void;
  onPerms: () => void;
}

/** The edit panel beside the server group list: fields, live preview and the local colour. */
function GroupEditor({ group, isDefault, serverId, groupIcons, samples, busy, confirmDelete, onSave, onCopy, onDelete, onMembers, onPerms }: GroupEditorProps) {
  const { t, lang } = useSettings();
  useRoleColors();
  const [values, setValues] = useState<Record<string, string>>(() => ({
    name: group.name ?? '',
    sortid: group.sortid ?? '0',
    iconid: group.iconid ?? '0',
    namemode: group.namemode ?? '0',
    n_modifyp: group.n_modifyp ?? '0',
    n_member_addp: group.n_member_addp ?? '0',
    n_member_removep: group.n_member_removep ?? '0',
  }));
  useEffect(() => {
    setValues({
      name: group.name ?? '',
      sortid: group.sortid ?? '0',
      iconid: group.iconid ?? '0',
      namemode: group.namemode ?? '0',
      n_modifyp: group.n_modifyp ?? '0',
      n_member_addp: group.n_member_addp ?? '0',
      n_member_removep: group.n_member_removep ?? '0',
    });
  }, [group.sgid, group.name, group.sortid, group.iconid, group.namemode, group.n_modifyp, group.n_member_addp, group.n_member_removep]);
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const draft: Group = {
    id: Number(group.sgid ?? 0),
    name: values.name || group.name || '',
    sortId: Number(values.sortid) || 0,
    iconId: Number(values.iconid) || 0,
  };
  const override = getRoleColorOverride(serverId, draft.id, group.name ?? '');
  const currentColor = displayRoleColor(serverId, draft, undefined) ?? roleColor(draft);
  const icon = groupIconSrc(groupIcons, values.iconid);

  return (
    <div className="qp-group-edit">
      <h3>
        {t('queryGroupEditTitle')}
        {isDefault && <span className="qp-badge-default">{t('queryDefaultServerBadge')}</span>}
      </h3>
      <label className="field">
        <span>{t('queryGroupRawName')}</span>
        <input dir="ltr" value={values.name} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label className="field">
        <span>{t('queryGroupSortId')}</span>
        <input type="number" dir="ltr" value={values.sortid} onChange={(e) => set('sortid', e.target.value)} />
        <span className="hint">{t('queryGroupSortHint')}</span>
      </label>
      <label className="field">
        <span>{t('queryGroupIconId')}</span>
        <input type="number" dir="ltr" value={values.iconid} onChange={(e) => set('iconid', e.target.value)} />
        <span className="hint">{t('queryGroupIconHint')}</span>
      </label>
      <details className="qp-more">
        <summary>{t('queryGroupMore')}</summary>
        <div className="qp-more-grid">
          <label className="field">
            <span>{t('queryGroupNameMode')}</span>
            <select value={values.namemode} onChange={(e) => set('namemode', e.target.value)}>
              <option value="0">{t('queryGroupNameModeNone')}</option>
              <option value="1">{t('queryGroupNameModeBefore')}</option>
              <option value="2">{t('queryGroupNameModeAfter')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('queryGroupNeededModify')}</span>
            <input type="number" dir="ltr" value={values.n_modifyp} onChange={(e) => set('n_modifyp', e.target.value)} />
          </label>
          <label className="field">
            <span>{t('queryGroupNeededAdd')}</span>
            <input type="number" dir="ltr" value={values.n_member_addp} onChange={(e) => set('n_member_addp', e.target.value)} />
          </label>
          <label className="field">
            <span>{t('queryGroupNeededRemove')}</span>
            <input type="number" dir="ltr" value={values.n_member_removep} onChange={(e) => set('n_member_removep', e.target.value)} />
          </label>
        </div>
      </details>
      <div className="qp-prev">
        <div className="qp-prev-label">{t('livePreview')}</div>
        {samples.map((s, i) => (
          <div key={i} className="qp-prev-row">
            <span className="qp-prev-avatar" style={{ background: avatarColor(s.name) }}>
              {rankInitial(s.name)}
            </span>
            <span className="qp-prev-main">
              <b style={{ color: currentColor }}>{s.name}</b>
              <small>{s.channel}</small>
            </span>
            <span className="qp-prev-chips">
              <RoleChip group={draft} color={currentColor} iconSrc={icon} small />
              {i === 1 && <span className="role-chip more">+{formatNumber(1, lang)}</span>}
            </span>
          </div>
        ))}
      </div>
      <div className="field">
        <span>{t('roleDisplayColorLocal')}</span>
        <RoleColorSwatches
          roleName={draft.name}
          current={currentColor}
          onPick={(color) => setRoleColorOverride(serverId, draft.id, color, group.name ?? '')}
        />
        {override && (
          <button
            type="button"
            className="pop-link qp-reset-color"
            onClick={() => setRoleColorOverride(serverId, draft.id, null, group.name ?? '')}
          >
            {t('resetColor')}
          </button>
        )}
      </div>
      <div className="qp-group-actions">
        <button type="button" className="btn small primary" disabled={busy || !values.name.trim()} onClick={() => onSave(values)}>
          {t('queryGroupSave')}
        </button>
        <button type="button" className="btn small" disabled={busy} onClick={onCopy}>
          <Copy size={12} aria-hidden="true" /> {t('queryGroupCopy')}
        </button>
        <button type="button" className="btn small" disabled={busy} onClick={onMembers}>
          {t('queryGroupMembers')}
        </button>
        <button type="button" className="btn small" disabled={busy} onClick={onPerms}>
          {t('queryGroupViewPerms')}
        </button>
        <button
          type="button"
          className={`btn small${confirmDelete ? ' danger' : ''}`}
          disabled={busy}
          onClick={onDelete}
        >
          {confirmDelete ? t('queryConfirmGroupDelete') : t('queryGroupDelete')}
        </button>
      </div>
    </div>
  );
}

function GroupDialog({
  state,
  onClose,
  onSaveEdit,
  onSaveCopy,
}: {
  state: GroupDialogState;
  onClose: () => void;
  onSaveEdit: (values: Record<string, string>) => void;
  onSaveCopy: (values: Record<string, string>) => void;
}) {
  const { t } = useSettings();
  const { group, kind } = state;
  const [values, setValues] = useState<Record<string, string>>(() => ({
    name: kind === 'edit' ? (group.name ?? '') : '',
    type: group.type ?? '1',
    sortid: group.sortid ?? '0',
    iconid: group.iconid ?? '0',
    namemode: group.namemode ?? '0',
    n_modifyp: group.n_modifyp ?? '0',
    n_member_addp: group.n_member_addp ?? '0',
    n_member_removep: group.n_member_removep ?? '0',
  }));
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const title = kind === 'edit' ? `${t('queryGroupEditTitle')} · ${group.name}` : `${t('queryGroupCopyTitle')} · ${group.name}`;
  const save = () => {
    if (kind === 'edit') onSaveEdit(values);
    else onSaveCopy(values);
  };
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="button" className="btn primary" disabled={!values.name.trim()} onClick={save}>
            {kind === 'edit' ? t('queryGroupSave') : t('queryGroupCopy')}
          </button>
        </>
      }
    >
      <div className="query-group-dialog">
        <label className="field">
          <span>{kind === 'edit' ? t('queryGroupNewName') : t('queryGroupName')}</span>
          <input value={values.name} onChange={(e) => set('name', e.target.value)} autoFocus />
        </label>
        {kind === 'copy' ? (
          <label className="field">
            <span>{t('queryGroupType')}</span>
            <select value={values.type} onChange={(e) => set('type', e.target.value)}>
              <option value="1">{t('queryGroupTypeRegular')}</option>
              <option value="2">{t('queryGroupTypeQuery')}</option>
              <option value="0">{t('queryGroupTypeTemplate')}</option>
            </select>
          </label>
        ) : (
          <>
            <div className="query-group-dialog-grid">
              <label className="field">
                <span>{t('queryGroupSortId')}</span>
                <input type="number" value={values.sortid} onChange={(e) => set('sortid', e.target.value)} dir="ltr" />
              </label>
              <label className="field">
                <span>{t('queryGroupIconId')}</span>
                <input type="number" value={values.iconid} onChange={(e) => set('iconid', e.target.value)} dir="ltr" />
              </label>
              <label className="field">
                <span>{t('queryGroupNameMode')}</span>
                <select value={values.namemode} onChange={(e) => set('namemode', e.target.value)}>
                  <option value="0">{t('queryGroupNameModeNone')}</option>
                  <option value="1">{t('queryGroupNameModeBefore')}</option>
                  <option value="2">{t('queryGroupNameModeAfter')}</option>
                </select>
              </label>
              <label className="field">
                <span>{t('queryGroupNeededModify')}</span>
                <input type="number" value={values.n_modifyp} onChange={(e) => set('n_modifyp', e.target.value)} dir="ltr" />
              </label>
              <label className="field">
                <span>{t('queryGroupNeededAdd')}</span>
                <input type="number" value={values.n_member_addp} onChange={(e) => set('n_member_addp', e.target.value)} dir="ltr" />
              </label>
              <label className="field">
                <span>{t('queryGroupNeededRemove')}</span>
                <input
                  type="number"
                  value={values.n_member_removep}
                  onChange={(e) => set('n_member_removep', e.target.value)}
                  dir="ltr"
                />
              </label>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
