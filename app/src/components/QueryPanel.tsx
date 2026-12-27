import { useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Modal } from './Modal';
import { useSettings } from '../settings';
import type { ServerConfig } from '../types';
import type { Key } from '../i18n';

const COL_LABEL: Record<string, Key> = {
  client_nickname: 'qcolNickname',
  client_database_id: 'qcolCldbid',
  client_channel_id: 'qcolChannel',
  cid: 'qcolChannel',
  client_servergroups: 'qcolGroups',
  client_ip: 'qcolIp',
  banid: 'qcolBanId',
  name: 'qcolBanName',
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

type Row = Record<string, string>;
type Tab = 'clients' | 'groups' | 'bans' | 'perms';

const TAB_COMMAND: Record<Tab, string> = {
  clients: 'clientlist',
  groups: 'servergrouplist',
  bans: 'banlist',
  perms: 'servergrouppermlist',
};

interface Props {
  server: ServerConfig;
  onClose: () => void;
}

/**
 * Admin panel over ServerQuery: lists clients, server groups and the ban list, and can lift a ban.
 * ServerQuery is not encrypted; the login goes over the network as plain text.
 */
export function QueryPanel({ server, onClose }: Props) {
  const { t, uiStyle } = useSettings();
  const [host, setHost] = useState(server.address);
  const [port, setPort] = useState(server.query?.port ?? 10011);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [serverId, setServerId] = useState(1);
  const [tab, setTab] = useState<Tab>('clients');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [groups, setGroups] = useState<Row[]>([]);
  const [pickedGroup, setPickedGroup] = useState<Record<string, string>>({});
  const [permGroup, setPermGroup] = useState<string>('');
  const [newPerm, setNewPerm] = useState('');
  const [newValue, setNewValue] = useState('1');
  const [filter, setFilter] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const colLabel = (key: string) => {
    const mapped = COL_LABEL[key];
    return mapped ? t(mapped) : key;
  };
  const shownRows = useMemo(() => {
    if (!rows) return null;
    const needle = filter.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(needle)));
  }, [rows, filter]);

  const run = async (command: string, args: Record<string, string> = {}) => {
    setBusy(true);
    setError(null);
    try {
      const result = await invoke<Row[]>('query_run', { req: { host, port, login, password, serverId, command, args } });
      return result;
    } catch (e) {
      setError(typeof e === 'string' ? e : t('queryFailed'));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const loadGroups = async () => {
    const result = await run('servergrouplist');
    if (result) setGroups(result);
  };

  const load = async (next: Tab) => {
    setTab(next);
    if (next === 'perms') {
      await loadGroups();
      setRows(null);
      return;
    }
    const result = await run(TAB_COMMAND[next]);
    if (result) setRows(result);
    if (next === 'clients') await loadGroups();
  };

  /** Adds or removes a server group for a client (by client database id). */
  const changeGroup = async (cldbid: string, add: boolean) => {
    const sgid = pickedGroup[cldbid] ?? groups[0]?.sgid;
    if (!sgid) return;
    const result = await run(add ? 'servergroupaddclient' : 'servergroupdelclient', { sgid, cldbid });
    if (result !== null) await load('clients');
  };

  /** Loads the permissions of a server group (the group picked above). */
  const loadPerms = async (sgid: string) => {
    setPermGroup(sgid);
    if (!sgid) return;
    const result = await run('servergrouppermlist', { sgid });
    if (result) setRows(result);
  };

  const addPerm = async () => {
    const sgid = permGroup;
    const permsid = newPerm.trim();
    if (!sgid || !permsid) return;
    const result = await run('servergroupaddperm', {
      sgid,
      permsid,
      permvalue: newValue || '1',
      permnegated: '0',
      permskip: '0',
    });
    if (result !== null) {
      setNewPerm('');
      await loadPerms(sgid);
    }
  };

  const removePerm = async (permsid: string) => {
    const result = await run('servergroupdelperm', { sgid: permGroup, permsid });
    if (result !== null) await loadPerms(permGroup);
  };

  const unban = async (banId: string) => {
    const result = await run('bandel', { banid: banId });
    if (result !== null) await load('bans');
  };

  return (
    <Modal title={t('queryTitle')} onClose={onClose} wide glass={uiStyle === 'neo'}>
      <div className="qp">
      <p className="query-warn">{t('queryWarn')}</p>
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
          <input value={login} onChange={(e) => setLogin(e.target.value)} dir="ltr" autoComplete="off" />
        </label>
        <label className="field">
          <span>{t('queryPassword')}</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" autoComplete="off" />
        </label>
        <label className="field">
          <span>{t('queryServerId')}</span>
          <input type="number" value={serverId} onChange={(e) => setServerId(Number(e.target.value) || 1)} dir="ltr" />
        </label>
      </div>
      {uiStyle === 'neo' && (
        <div className="qp-stats">
          <div className="qp-k hl">
            <small>{t(tab === 'clients' ? 'queryClients' : tab === 'groups' ? 'queryGroups' : tab === 'bans' ? 'queryBans' : 'queryPerms')}</small>
            <b>{rows ? rows.length : '—'}</b>
          </div>
          <div className="qp-k">
            <small>{t('queryGroups')}</small>
            <b>{groups.length || '—'}</b>
          </div>
        </div>
      )}
      <div className="query-tabs" role="tablist">
        {(Object.keys(TAB_COMMAND) as Tab[]).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? 'on' : ''}
            disabled={busy || !login}
            onClick={() => void load(k)}
          >
            {t(k === 'clients' ? 'queryClients' : k === 'groups' ? 'queryGroups' : k === 'bans' ? 'queryBans' : 'queryPerms')}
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
            <div className="query-group-tools">
              <input
                value={newPerm}
                onChange={(e) => setNewPerm(e.target.value)}
                placeholder="b_client_poke"
                dir="ltr"
                aria-label={t('queryPermName')}
              />
              <input
                type="number"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                dir="ltr"
                aria-label={t('queryPermValue')}
                style={{ width: 90 }}
              />
              <button type="button" className="btn small primary" disabled={busy || !newPerm.trim()} onClick={() => void addPerm()}>
                {t('queryPermAdd')}
              </button>
            </div>
          )}
        </div>
      )}
      {error && <p className="query-error" role="alert">{error}</p>}
      {rows && rows.length > 0 && (
        <label className="query-search">
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('querySearch')}
            aria-label={t('querySearch')}
          />
        </label>
      )}
      {rows && rows.length === 0 && <p className="query-empty">{t('queryNone')}</p>}
      {shownRows && shownRows.length === 0 && rows && rows.length > 0 && <p className="query-empty">{t('queryNone')}</p>}
      {shownRows && shownRows.length > 0 && (
        <div className="query-table-wrap">
          <table className="query-table">
            <thead>
              <tr>
                {Object.keys(shownRows[0]).map((k) => (
                  <th key={k}>{colLabel(k)}</th>
                ))}
                {(tab === 'bans' || tab === 'clients' || tab === 'perms') && <th />}
              </tr>
            </thead>
            <tbody>
              {shownRows.map((r, i) => (
                <tr key={i}>
                  {Object.keys(shownRows[0]).map((k) => (
                    <td key={k} dir="auto">{r[k] ?? ''}</td>
                  ))}
                  {tab === 'bans' && (
                    <td>
                      <button
                        type="button"
                        className={`btn small ${confirm === `ban-${r.banid}` ? 'danger' : ''}`}
                        disabled={busy}
                        onClick={() => {
                          if (confirm === `ban-${r.banid}`) {
                            setConfirm(null);
                            void unban(r.banid);
                          } else setConfirm(`ban-${r.banid}`);
                        }}
                      >
                        {confirm === `ban-${r.banid}` ? t('queryConfirmUnban') : t('queryUnban')}
                      </button>
                    </td>
                  )}
                  {tab === 'perms' && (
                    <td>
                      <button
                        type="button"
                        className={`btn small ${confirm === `perm-${r.permsid}` ? 'danger' : ''}`}
                        disabled={busy}
                        onClick={() => {
                          if (confirm === `perm-${r.permsid}`) {
                            setConfirm(null);
                            void removePerm(r.permsid);
                          } else setConfirm(`perm-${r.permsid}`);
                        }}
                      >
                        {confirm === `perm-${r.permsid}` ? t('queryConfirmRemove') : t('queryPermRemove')}
                      </button>
                    </td>
                  )}
                  {tab === 'clients' && (
                    <td>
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
                          <button type="button" className="btn small" disabled={busy} onClick={() => void changeGroup(r.client_database_id, true)}>
                            {t('queryGroupAdd')}
                          </button>
                          <button type="button" className="btn small" disabled={busy} onClick={() => void changeGroup(r.client_database_id, false)}>
                            {t('queryGroupRemove')}
                          </button>
                        </span>
                      )}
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
