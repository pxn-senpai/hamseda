import { useEffect, useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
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
import { formatNumber } from '../lib/util';
import type { ServerConfig } from '../types';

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
  'virtualserver_clientsonline',
  'virtualserver_maxclients',
  'virtualserver_channelsonline',
  'virtualserver_port',
  'total_clients',
  'total_clients_family',
  'channel_maxclients',
  'channel_order',
  'sortid',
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

type Tab = 'server' | 'clients' | 'channels' | 'groups' | 'bans' | 'perms';

const TABS: Tab[] = ['server', 'clients', 'channels', 'groups', 'bans', 'perms'];

const TAB_COMMAND: Record<Exclude<Tab, 'perms'>, string> = {
  server: 'serverinfo',
  clients: 'clientlist',
  channels: 'channellist',
  groups: 'servergrouplist',
  bans: 'banlist',
};

const TAB_LABEL: Record<Tab, Key> = {
  server: 'queryServer',
  clients: 'queryClients',
  channels: 'queryChannels',
  groups: 'queryGroups',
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
    'cid',
    'client_channel_id',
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
    'channel_codec',
    'channel_codec_quality',
    'channel_flag_default',
    'channel_flag_password',
    'channel_flag_permanent',
    'channel_flag_semi_permanent',
    'channel_flag_temporary',
  ],
  groups: ['name', 'sgid', 'type', 'iconid', 'savedb', 'sortid', 'namemode', 'n_member_addp', 'n_member_removep', 'n_modifyp'],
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
  ['could not connect to the ServerQuery port', 'queryErrConnect'],
  ['the ServerQuery port did not answer in time', 'queryErrTimeout'],
  ['database empty result set', 'queryErrNotFound'],
  ['this command is not allowed from the panel', 'queryErrNotAllowed'],
  ['missing argument', 'queryErrBadArgs'],
  ['invalid argument', 'queryErrBadArgs'],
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

interface Props {
  server: ServerConfig;
  onClose: () => void;
}

/**
 * Admin panel over ServerQuery: server info, clients, channels, server groups, bans and
 * group permissions. ServerQuery is not encrypted; the login goes over the network as plain text.
 * In the browser demo (VITE_STATIC_DEMO) the same panel runs against in-memory sample data.
 */
export function QueryPanel({ server, onClose }: Props) {
  const { t, uiStyle, lang } = useSettings();
  const [host, setHost] = useState(server.address);
  const [port, setPort] = useState(server.query?.port ?? 10011);
  const [login, setLogin] = useState(STATIC_DEMO ? 'admin' : '');
  const [password, setPassword] = useState(STATIC_DEMO ? 'demo' : '');
  const [serverId, setServerId] = useState(1);
  const [tab, setTab] = useState<Tab>('server');
  const [rows, setRows] = useState<QueryRow[] | null>(null);
  const [groups, setGroups] = useState<QueryRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [pickedGroup, setPickedGroup] = useState<Record<string, string>>({});
  const [permGroup, setPermGroup] = useState('');
  const [newPerm, setNewPerm] = useState('');
  const [newValue, setNewValue] = useState('1');
  const [newNegated, setNewNegated] = useState(false);
  const [newSkip, setNewSkip] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newBan, setNewBan] = useState<{ targetType: 'name' | 'uid' | 'ip'; target: string; time: string; reason: string }>({
    targetType: 'name',
    target: '',
    time: '0',
    reason: '',
  });
  const [kickReason, setKickReason] = useState('');
  const [banTime, setBanTime] = useState('0');
  const [members, setMembers] = useState<{ sgid: string; rows: QueryRow[] } | null>(null);

  const run = async (command: string, args: Record<string, string> = {}) => {
    setBusy(true);
    setError(null);
    try {
      const result = STATIC_DEMO
        ? await demoQuery({ host, port, login, password, serverId, command, args })
        : await invoke<QueryRow[]>('query_run', { req: { host, port, login, password, serverId, command, args } });
      return result;
    } catch (e) {
      setError(errorText(e, t));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const loadPerms = async (sgid: string) => {
    setPermGroup(sgid);
    setMembers(null);
    setFilter('');
    setSort(null);
    setConfirm(null);
    if (!sgid) {
      setRows(null);
      return;
    }
    setLoading(true);
    const result = await run('servergrouppermlist', { sgid });
    setLoading(false);
    if (result) setRows(result);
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
      const g = await run('servergrouplist');
      setLoading(false);
      if (g) {
        setGroups(g);
        if (permGroup && g.some((row) => row.sgid === permGroup)) {
          await loadPerms(permGroup);
        } else {
          setPermGroup('');
        }
      }
      return;
    }
    setLoading(true);
    const result = await run(TAB_COMMAND[next]);
    if (next === 'groups') {
      if (result) setGroups(result);
    } else if (next === 'clients' || next === 'server') {
      const g = await run('servergrouplist');
      if (g) setGroups(g);
    }
    setLoading(false);
    if (result) setRows(result);
    else setRows(null);
  };

  const refresh = () => {
    if (tab === 'perms') {
      if (permGroup) void loadPerms(permGroup);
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

  const changeGroup = async (cldbid: string, add: boolean) => {
    const sgid = pickedGroup[cldbid] ?? groups[0]?.sgid;
    if (!sgid) return;
    const result = await run(add ? 'servergroupaddclient' : 'servergroupdelclient', { sgid, cldbid });
    if (result !== null) {
      setNotice(t(add ? 'queryGroupAdded' : 'queryGroupRemoved'));
      const clients = await run('clientlist');
      if (clients) setRows(clients);
    }
  };

  const kickClient = async (clid: string) => {
    const reason = kickReason.trim();
    const result = await run('clientkick', { clid, reasonid: '5', ...(reason ? { reasonmsg: reason } : {}) });
    if (result !== null) {
      setNotice(t('queryKicked'));
      const clients = await run('clientlist');
      if (clients) setRows(clients);
    }
  };

  const banClient = async (clid: string) => {
    const reason = kickReason.trim();
    const result = await run('banclient', { clid, time: banTime, ...(reason ? { banreason: reason } : {}) });
    if (result !== null) {
      setNotice(t('queryBanned'));
      const clients = await run('clientlist');
      if (clients) setRows(clients);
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
    const result = await run('servergroupadd', { name, type: '1' });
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

  const deleteGroup = async (sgid: string) => {
    const result = await run('servergroupdel', { sgid, force: '1' });
    if (result !== null) {
      setNotice(t('queryGroupDeleted'));
      if (permGroup === sgid) setPermGroup('');
      setMembers(null);
      const g = await run('servergrouplist');
      if (g) {
        setGroups(g);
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
    await loadPerms(sgid);
  };

  const loadMembers = async (sgid: string) => {
    const result = await run('servergroupclientlist', { sgid, names: '1' });
    if (result) setMembers({ sgid, rows: result });
  };

  const removeMember = async (sgid: string, cldbid: string) => {
    const result = await run('servergroupdelclient', { sgid, cldbid });
    if (result !== null) {
      setNotice(t('queryMemberRemoved'));
      const list = await run('servergroupclientlist', { sgid, names: '1' });
      if (list) setMembers({ sgid, rows: list });
    }
  };

  const addPerm = async () => {
    const permsid = newPerm.trim();
    if (!permGroup) return;
    if (!permsid) {
      setError(t('queryErrEmptyPerm'));
      return;
    }
    const value = newValue.trim() || '1';
    if (!/^-?\d+$/.test(value)) {
      setError(t('queryErrBadValue'));
      return;
    }
    const result = await run('servergroupaddperm', {
      sgid: permGroup,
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
      const perms = await run('servergrouppermlist', { sgid: permGroup });
      if (perms) setRows(perms);
    }
  };

  const removePerm = async (permsid: string) => {
    const result = await run('servergroupdelperm', { sgid: permGroup, permsid });
    if (result !== null) {
      setNotice(t('queryPermRemoved'));
      const perms = await run('servergrouppermlist', { sgid: permGroup });
      if (perms) setRows(perms);
    }
  };

  const colLabel = (key: string) => {
    const mapped = columnKey(key);
    return mapped ? t(mapped) : key;
  };

  const permLabel = (raw: string) => {
    const mapped = permKey(raw);
    return mapped ? t(mapped) : raw;
  };

  const groupName = (sgid: string) => groups.find((g) => g.sgid === sgid)?.name ?? sgid;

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
    if (key === 'type' && tab === 'groups') {
      return value === '0'
        ? t('queryGroupTypeTemplate')
        : value === '1'
          ? t('queryGroupTypeRegular')
          : value === '2'
            ? t('queryGroupTypeQuery')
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
  }, [rows, filter, t]);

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

  const showToolbar = (rows && rows.length > 0) || tab === 'clients' || tab === 'bans' || tab === 'groups';
  const hasActions = tab === 'bans' || tab === 'clients' || tab === 'perms' || tab === 'groups';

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
            <label className="field">
              <span>{t('queryGroupPick')}</span>
              <select value={permGroup} onChange={(e) => void loadPerms(e.target.value)} disabled={busy || !groups.length}>
                <option value="">—</option>
                {groups.map((g) => (
                  <option key={g.sgid} value={g.sgid}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            {permGroup && (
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
                  {newPerm.trim() && <small className="query-perm-preview">{permLabel(newPerm.trim())}</small>}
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
            <button type="button" className="btn small primary" disabled={busy || !newGroupName.trim()} onClick={() => void createGroup()}>
              {t('queryGroupCreate')}
            </button>
          </div>
        )}
        {tab === 'groups' && members && (
          <div className="query-members">
            <div className="query-members-head">
              <b>
                {t('queryGroupMembersTitle')} {groupName(members.sgid)}
              </b>
              <button type="button" className="icon-btn" onClick={() => setMembers(null)} aria-label={t('queryGroupCloseMembers')}>
                <X size={16} />
              </button>
            </div>
            {members.rows.length === 0 ? (
              <p className="query-empty">{t('queryGroupNoMembers')}</p>
            ) : (
              <ul className="query-member-list">
                {members.rows.map((m) => (
                  <li key={m.cldbid}>
                    <span>{m.client_nickname || m.cldbid}</span>
                    <small dir="ltr">#{m.cldbid}</small>
                    <button
                      type="button"
                      className={`btn small ${confirm === `member-${members.sgid}-${m.cldbid}` ? 'danger' : ''}`}
                      disabled={busy}
                      onClick={() => askConfirm(`member-${members.sgid}-${m.cldbid}`, () => void removeMember(members.sgid, m.cldbid))}
                    >
                      {confirm === `member-${members.sgid}-${m.cldbid}` ? t('queryConfirmMemberRemove') : t('queryGroupMemberRemove')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {showToolbar && (
          <div className="query-toolbar">
            {rows && rows.length > 0 && tab !== 'server' && (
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
            <span>{error}</span>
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
          <p className="query-empty">{tab === 'perms' && !permGroup ? t('queryNoGroupSelected') : t('queryPickTab')}</p>
        )}
        {!loading && rows && rows.length === 0 && (
          <p className="query-empty">{tab === 'perms' ? t('queryPermNone') : t('queryNone')}</p>
        )}
        {!loading && rows && rows.length > 0 && sortedRows && sortedRows.length === 0 && (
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
        {!loading && tab !== 'server' && sortedRows && sortedRows.length > 0 && (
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
                  <tr key={`${r.clid ?? r.banid ?? r.sgid ?? r.permsid ?? i}-${i}`}>
                    {columns.map((k) => (
                      <td key={k} dir="auto">
                        {k === 'permsid' ? (
                          <span className="qp-perm-cell">
                            <span dir="ltr">{r[k]}</span>
                            {permKey(r[k] ?? '') && <small>{permLabel(r[k] ?? '')}</small>}
                          </span>
                        ) : k === 'client_servergroups' ? (
                          <span title={r[k]}>{groupNames(r[k] ?? '')}</span>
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
                    {tab === 'groups' && (
                      <td className="qp-actions-col">
                        <div className="query-actions">
                          <button type="button" className="btn small" disabled={busy} onClick={() => void openGroupPerms(r.sgid)}>
                            {t('queryGroupViewPerms')}
                          </button>
                          <button type="button" className="btn small" disabled={busy} onClick={() => void loadMembers(r.sgid)}>
                            {t('queryGroupMembers')}
                          </button>
                          <button
                            type="button"
                            className={`btn small ${confirm === `group-${r.sgid}` ? 'danger' : ''}`}
                            disabled={busy}
                            onClick={() => askConfirm(`group-${r.sgid}`, () => void deleteGroup(r.sgid))}
                          >
                            {confirm === `group-${r.sgid}` ? t('queryConfirmGroupDelete') : t('queryGroupDelete')}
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
    </Modal>
  );
}
