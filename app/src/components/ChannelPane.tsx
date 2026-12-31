import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Headphones,
  Loader2,
  Lock,
  LogIn,
  MicOff,
  MoonStar,
  MoreVertical,
  Volume2,
  VolumeX, MessageCircle, Copy, Hash, Hand, Mic, ArrowUpDown } from 'lucide-react';
import { ContextMenu, type MenuEntry } from './ContextMenu';
import { userNumber } from './ProfileCard';
import { useSettings } from '../settings';
import { buildRows } from '../lib/tree';
import type { Channel, Client, Group, ServerState } from '../types';
import { clientChannelRole, clientRoles, errorKey, formatNumber, sortGroupsByRank, rankGroups, sortClientsByTalkPower, spacerAlign, spacerLabel, spacerRepeats, isArtLabel } from '../lib/util';
import { ClientAvatar } from './ClientAvatar';
import { TagEditor } from './TagEditor';
import { getChannelTags, tagColor } from '../lib/tags';
import { displayRoleColor, useRoleColors } from '../lib/roleColors';
import { ChannelGroupBadge, RoleChips, TalkPowerFlags } from './RankBadges';
import { Popover } from './Popover';

import { ClientVolume } from './ClientVolume';
import { ModerateDialog, type ModKind } from './ModerateDialog';
import { ChannelDialog, type ChannelMode } from './ChannelDialog';
import { QueryPanel } from './QueryPanel';
import { Modal } from './Modal';
import { IS_DESKTOP, STATIC_DEMO } from '../bridge';

interface Props {
  server: ServerState;
  /** Server groups, ranked highest first for the badges. */
  groups?: Group[];
  /** Channel groups (roles inside one channel). */
  channelGroups?: Group[];
  /** The server's default server group id (usually Guest). */
  defaultServerGroup?: number;
  /** The server's default channel group id (usually Guest). */
  defaultChannelGroup?: number;
  /** Server id, used to keep local role colours per server. */
  serverId?: string;
  /** Server group icons by icon id (data URLs). */
  groupIcons?: Record<number, string>;
  /** Sends this person's volume or mute to the core (desktop audio). */
  onClientVolume?: (clientId: number, volume: number, muted: boolean) => void;
  /** Opens a private chat with this person. */
  onPrivate?: (clientId: number) => void;
  /** Sends a moderation or away action to the core (poke, kick, ban, move, away). */
  onModerate?: (action: Record<string, unknown>) => void;
  /** Creates, edits or deletes a channel (needs rights on the server). */
  onChannelAdmin?: (action: Record<string, unknown>) => void;
  selectedChannelId: number | null;
  onSelectChannel: (id: number) => void;
  onJoinChannel: (id: number) => void;
  onReconnect: () => void;
  onDisconnect: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

export function ChannelPane({
  server,
  groups = [],
  channelGroups = [],
  defaultServerGroup,
  defaultChannelGroup,
  serverId = '',
  groupIcons = {},
  selectedChannelId,
  onSelectChannel,
  onJoinChannel,
  onReconnect,
  onDisconnect,
  onEdit,
  onRemove,
  onClientVolume,
  onPrivate,
  onModerate,
  onChannelAdmin,
}: Props) {
  const [chDialog, setChDialog] = useState<{ mode: ChannelMode; channelId: number; name: string; topic?: string; password?: boolean; neededTalkPower?: number } | null>(null);
  const [queryOpen, setQueryOpen] = useState(false);
  const [mod, setMod] = useState<{ kind: ModKind; clientId?: number; name?: string } | null>(null);
  const { t, lang, uiStyle } = useSettings();
  useRoleColors();
  const copyText = (value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  // Per-person volume set in this session. The core keeps it per connection, so reset on disconnect.
  const [gains, setGains] = useState<Record<number, { volume: number; muted: boolean }>>({});
  const [volOpen, setVolOpen] = useState<{ clientId: number; anchor: DOMRect } | null>(null);
  const [ctx, setCtx] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null);
  // Bumped after tags change, so the channel rows read the new local tags.
  const [tagRev, setTagRev] = useState(0);
  const [tagEdit, setTagEdit] = useState<string | null>(null);
  useEffect(() => {
    if (server.status !== 'connected') {
      setGains({});
      setVolOpen(null);
    }
  }, [server.status]);
  const setGain = (clientId: number, next: { volume: number; muted: boolean }) => {
    setGains((g) => ({ ...g, [clientId]: next }));
    onClientVolume?.(clientId, next.volume, next.muted);
  };
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [openUsers, setOpenUsers] = useState<Set<number>>(new Set());
  const [sortByTalkPower, setSortByTalkPower] = useState(() => {
    try {
      return localStorage.getItem('hamseda.sortByTalkPower') === '1';
    } catch {
      return false;
    }
  });
  const toggleTalkPowerSort = () =>
    setSortByTalkPower((on) => {
      const next = !on;
      try {
        localStorage.setItem('hamseda.sortByTalkPower', next ? '1' : '0');
      } catch {
        /* storage blocked */
      }
      return next;
    });
  const snap = server.snapshot;
  const ownChannelId = snap?.clients.find((c) => c.isSelf)?.channelId;

  const rows = useMemo(() => {
    if (!snap) return [];
    const occupied = new Set(snap.clients.map((c) => c.channelId));
    return buildRows(snap.channels, occupied);
  }, [snap]);
  const clientsByChannel = useMemo(() => {
    const map = new Map<number, Client[]>();
    for (const c of snap?.clients ?? []) {
      const list = map.get(c.channelId) ?? [];
      list.push(c);
      map.set(c.channelId, list);
    }
    for (const [channelId, list] of map) {
      map.set(channelId, sortByTalkPower ? sortClientsByTalkPower(list) : [...list].sort((a, b) => a.nickname.localeCompare(b.nickname)));
    }
    return map;
  }, [snap, sortByTalkPower]);
  const sortedGroups = useMemo(() => sortGroupsByRank(groups), [groups]);
  const badgeGroups = useMemo(() => rankGroups(sortedGroups, defaultServerGroup), [sortedGroups, defaultServerGroup]);
  const sortedChannelGroups = useMemo(() => sortGroupsByRank(channelGroups), [channelGroups]);
  const channelGroupOf = (c: Client) => clientChannelRole(c.channelGroupId, sortedChannelGroups, defaultChannelGroup);
  const bestRoleOf = (c: Client) => clientRoles(c.groupIds, badgeGroups, defaultServerGroup)[0];
  const roleTint = (c: Client) => displayRoleColor(serverId, bestRoleOf(c), sortedGroups);

  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const toggleUsers = (id: number) =>
    setOpenUsers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const channelMenu = (ch: Channel): MenuEntry[] => {
    const items: MenuEntry[] = [{ label: t('channelTags'), icon: <Hash size={15} />, onSelect: () => setTagEdit(ch.name) }];
    if (onChannelAdmin) {
      items.push('sep');
      items.push({ label: t('chSubCreate'), onSelect: () => setChDialog({ mode: 'create', channelId: ch.id, name: ch.name }) });
      items.push({
        label: t('chEdit'),
        onSelect: () =>
          setChDialog({
            mode: 'edit',
            channelId: ch.id,
            name: ch.name,
            topic: ch.topic,
            password: ch.password,
            neededTalkPower: ch.neededTalkPower,
          }),
      });
      items.push({ label: t('chDelete'), danger: true, onSelect: () => setChDialog({ mode: 'delete', channelId: ch.id, name: ch.name }) });
    }
    return items;
  };

  const message = server.message ? t(errorKey(server.message)) : t('errConnectFailed');
  const serverName = snap?.server.name ?? server.config.name;

  return (
    <section className="pane">
      <header className="pane-head">
        <div className="pane-title">
          <strong>{snap?.server.name ?? server.config.name}</strong>
          <small dir="ltr">
            {server.config.address}:{server.config.port}
          </small>
          {uiStyle === 'neo' && snap && (
            <span className="pane-stats">
              <span className="pane-stat on">
                <i aria-hidden="true" />
                {formatNumber(snap.clients.filter((c) => !c.isQuery).length, lang)} {t('memOnline')}
              </span>
              {/* "3.13.7 [Build: …]": only the number is useful; servers that do not say show nothing. */}
              {snap.server.version && <span className="pane-stat" dir="ltr">TeamSpeak {snap.server.version.split(' ')[0]}</span>}
            </span>
          )}
        </div>
        <div className="pane-tools">
          <div className="menu-wrap">
          <button
            className="icon-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={t('serverMenu')}
            aria-expanded={menuOpen}
          >
            <MoreVertical size={18} />
          </button>
          {menuOpen && (
            <>
              <div className="menu-cover" onClick={() => setMenuOpen(false)} />
              <ul className="menu" role="menu" onClick={() => setMenuOpen(false)}>
                {(IS_DESKTOP || STATIC_DEMO) && (
                  <li role="menuitem" onClick={() => setQueryOpen(true)}>
                    {t('queryOpen')}
                  </li>
                )}
                {server.status === 'connected' || server.status === 'connecting' ? (
                  <li role="menuitem" onClick={onDisconnect}>
                    {t('disconnect')}
                  </li>
                ) : (
                  <li role="menuitem" onClick={onReconnect}>
                    {t('reconnect')}
                  </li>
                )}
                <li role="menuitem" onClick={onEdit}>
                  {t('edit')}
                </li>
                <li role="menuitem" className="danger" onClick={() => setConfirmRemove(true)}>
                  {t('remove')}
                </li>
              </ul>
            </>
          )}
          </div>
          <button
            type="button"
            className={`icon-btn${sortByTalkPower ? ' on' : ''}`}
            onClick={toggleTalkPowerSort}
            aria-label={t('sortByTalkPower')}
            aria-pressed={sortByTalkPower}
            title={t('sortByTalkPower')}
          >
            <ArrowUpDown size={16} />
          </button>
        </div>
      </header>

      <div className="pane-scroll">
        {server.status === 'connecting' && (
          <div className="state-box">
            <Loader2 className="spin" size={22} />
            <p>{t('connecting')}</p>
          </div>
        )}

        {server.status === 'error' && (
          <div className="state-box error">
            <AlertTriangle size={22} />
            <strong>{t('errorTitle')}</strong>
            <p dir="auto">{message}</p>
            {server.message && (
              <details className="err-detail">
                <summary>{t('errDetails')}</summary>
                <code dir="ltr">{server.message}</code>
              </details>
            )}
            <button className="btn small" onClick={onReconnect}>
              {t('reconnect')}
            </button>
          </div>
        )}

        {server.status === 'disconnected' && (
          <div className="state-box">
            <p>{t('disconnected')}</p>
            <button className="btn small primary" onClick={onReconnect}>
              {t('connect')}
            </button>
          </div>
        )}

        {snap && server.status === 'connected' && rows.length === 0 && (
          <div className="state-box">
            <strong>{t('emptyChannelsTitle')}</strong>
            <small>{t('emptyChannelsHint')}</small>
          </div>
        )}

        {snap && server.status === 'connected' && (
          <ul className="channels">
            {rows.map((row) => {
              if (row.kind === 'category') {
                if (!row.label) return <li key={row.key} className="cat-line" />;
                const closed = collapsed.has(row.key);
                return (
                  <li key={row.key}>
                    <button
                      className={`cat${closed ? ' closed' : ''}`}
                      onClick={() => toggle(row.key)}
                      aria-expanded={!closed}
                      title={t('toggleCategory')}
                    >
                      <ChevronDown size={12} />
                      <span className={`cat-label${isArtLabel(row.label) ? ' art' : ''}`} style={{ textAlign: row.repeat ? 'start' : row.align }}>
                        {row.repeat && row.label ? row.label.repeat(Math.ceil(160 / [...row.label].length)) : row.label}
                      </span>
                    </button>
                  </li>
                );
              }

              if (row.category && collapsed.has(row.category)) return null;

              const ch = row.channel;
              const users = clientsByChannel.get(ch.id) ?? [];
              const hasSelf = users.some((u) => u.isSelf);
              const crowded = users.length > 4;
              const shown = crowded ? users.slice(0, 4) : users;
              const rest = crowded ? users.slice(4) : [];
              const showUsers = uiStyle === 'neo' || openUsers.has(ch.id);
              return (
                <li key={row.key} className={`ch-item tone-${ch.id % 5}${uiStyle === 'neo' && users.some((u) => u.talking) ? ' live' : ''}${uiStyle === 'neo' && !hasSelf && row.category && rows.filter((r) => r.kind === 'channel' && r.category === row.category && !(clientsByChannel.get(r.channel.id) ?? []).some((u) => u.isSelf)).length === 1 ? ' solo' : ''}`} data-depth={row.depth}>
                  <button
                    className={`channel${selectedChannelId === ch.id ? ' selected' : ''}${hasSelf ? ' joined' : ''}`}
                    style={{ paddingInlineStart: 10 + row.depth * 16 }}
                    onClick={() => onSelectChannel(ch.id)}
                    onDoubleClick={() => onJoinChannel(ch.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setCtx({ x: e.clientX, y: e.clientY, items: channelMenu(ch) });
                    }}
                    title={ch.topic ? `${ch.topic} · ${t('joinHint')}` : t('joinHint')}
                  >
                    <span className="ch-ic">
                      {ch.password ? <Lock size={14} /> : <Volume2 size={15} />}
                    </span>
                    <span className={`channel-name${ch.isSpacer && isArtLabel(spacerLabel(ch.name)) ? ' art' : ''}`} style={ch.isSpacer ? { textAlign: spacerAlign(ch.name) } : undefined}>
                      {ch.isSpacer
                        ? spacerRepeats(ch.name) && spacerLabel(ch.name)
                          ? spacerLabel(ch.name).repeat(Math.ceil(120 / [...spacerLabel(ch.name)].length))
                          : spacerLabel(ch.name) || ch.name
                        : ch.name}
                    </span>
                    {getChannelTags(ch.name).length > 0 && (
                      <span className="tag-row" data-rev={tagRev}>
                        {getChannelTags(ch.name).map((tag) => (
                          <span key={tag} className="tag-chip" style={{ '--tag': tagColor(tag) } as React.CSSProperties}>{tag}</span>
                        ))}
                      </span>
                    )}
                    {ch.neededTalkPower !== undefined && ch.neededTalkPower > 0 && (
                      <small className="ch-talk-power" title={`${t('talkPowerNeeded')}: ${formatNumber(ch.neededTalkPower, lang)}`}>
                        <Mic size={11} aria-hidden="true" /> {formatNumber(ch.neededTalkPower, lang)}
                      </small>
                    )}
                    {ch.forcedSilence && <VolumeX size={13} className="ch-silence" aria-label={t('forcedSilence')} />}
                    {uiStyle === 'neo' && !ch.maxClients && users.length > 0 && <small className="count">{formatNumber(users.length, lang)}</small>}
                    {ch.maxClients ? (
                      <small dir="ltr" className={`count${ch.maxClients && users.length >= ch.maxClients ? ' full' : ''}`}>
                        {formatNumber(users.length, lang)}/{formatNumber(ch.maxClients, lang)}
                      </small>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    className="ch-more"
                    aria-label={t('chActions')}
                    title={t('chActions')}
                    onClick={(e) => {
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      setCtx({ x: rect.left, y: rect.bottom, items: channelMenu(ch) });
                    }}
                  >
                    <MoreVertical size={15} />
                  </button>
                  {users.length > 0 && !showUsers && (
                    <button
                      type="button"
                      className="channel-users-toggle"
                      style={{ paddingInlineStart: 28 + row.depth * 16 }}
                      aria-expanded={false}
                      onClick={() => toggleUsers(ch.id)}
                    >
                      <span className="cu-avatars">
                        {users.slice(0, 4).map((u) => (
                          <ClientAvatar key={u.id} clientId={u.id} name={u.nickname} size={18} talking={u.talking} dim={u.away} />
                        ))}
                      </span>
                      <span>{formatNumber(users.length, lang)} {t('users')}</span>
                      <ChevronDown size={12} />
                    </button>
                  )}
                  {uiStyle === 'neo' && ch.maxClients ? (
                    <span className={`ch-cap${users.length >= ch.maxClients ? ' full' : ''}`} aria-hidden="true">
                      <i style={{ width: `${Math.min(100, (users.length / ch.maxClients) * 100)}%` }} />
                    </span>
                  ) : null}
                  {uiStyle === 'neo' && !ch.isSpacer && (
                    <div className="ch-sub">
                      <p className="ch-topic" dir="auto" title={ch.topic || undefined}>{ch.topic}</p>
                      {hasSelf && <span className="ch-here">{t('youHere')}</span>}
                    </div>
                  )}
                  {uiStyle === 'neo' && users.length === 0 && !ch.isSpacer && (
                    <p className="ch-empty">
                      <Volume2 size={28} aria-hidden="true" />
                      {t('roomEmpty')}
                    </p>
                  )}
                  {users.length > 0 && showUsers && (
                    <ul className="channel-users" style={{ paddingInlineStart: 28 + row.depth * 16 }}>
                      {shown.map((u) => (
                        <li
                          key={u.id}
                          className={`${u.away ? 'away' : ''}${!u.isSelf ? ' can-adjust' : ''}`}
                          onClick={(e) => {
                            if (u.isSelf) return;
                            setVolOpen({ clientId: u.id, anchor: e.currentTarget.getBoundingClientRect() });
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const items: MenuEntry[] = [];
                            if (!u.isSelf) {
                              if (onPrivate) items.push({ label: t('privateChat'), icon: <MessageCircle size={15} />, onSelect: () => onPrivate(u.id) });
                              items.push({ label: t('adjustVolume'), icon: <Volume2 size={15} />, onSelect: () => setVolOpen({ clientId: u.id, anchor: rect }) });
                              items.push('sep');
                              if (onModerate) {
                                const ask = (kind: ModKind) => () => setMod({ kind, clientId: u.id, name: u.nickname });
                                items.push({ label: t('modPoke'), onSelect: ask('poke') });
                                const whispering = (server.whisperTo ?? []).includes(u.id);
                                items.push({
                                  label: `${whispering ? '✓ ' : ''}${t('whisperToggle')}`,
                                  onSelect: () => onModerate({ type: 'whisperToggle', clientId: u.id }),
                                });
                                if (ownChannelId !== undefined && u.channelId !== ownChannelId) {
                                  items.push({
                                    label: t('modMove'),
                                    onSelect: () => onModerate({ type: 'moveClient', clientId: u.id, channelId: ownChannelId }),
                                  });
                                }
                                items.push({ label: t('modKick'), danger: true, onSelect: ask('kick') });
                                items.push({ label: t('modKickServer'), danger: true, onSelect: ask('kickServer') });
                                items.push({ label: t('modBan'), danger: true, onSelect: ask('ban') });
                                items.push({
                                  label: t('modTalkGrant'),
                                  onSelect: () => onModerate({ type: 'grantTalkPower', clientId: u.id, granted: true }),
                                });
                                items.push({
                                  label: t('modTalkTake'),
                                  onSelect: () => onModerate({ type: 'grantTalkPower', clientId: u.id, granted: false }),
                                });
                                items.push('sep');
                              }
                            } else if (onModerate) {
                              items.push({ label: t('modAway'), onSelect: () => setMod({ kind: 'away' }) });
                              if ((server.whisperTo ?? []).length > 0) {
                                items.push({ label: t('whisperClear'), onSelect: () => onModerate({ type: 'whisperClear' }) });
                              }
                              items.push({ label: t('modTalkRequest'), onSelect: () => setMod({ kind: 'talk' }) });
                              items.push({
                                label: t('modTalkCancel'),
                                onSelect: () => onModerate({ type: 'requestTalkPower', on: false }),
                              });
                              items.push({ label: t('modUseToken'), onSelect: () => setMod({ kind: 'token' }) });
                              if (u.away) items.push({ label: t('modAwayBack'), onSelect: () => onModerate({ type: 'setAway', message: null }) });
                              items.push('sep');
                            }
                            items.push({ label: t('copyName'), icon: <Copy size={15} />, onSelect: () => copyText(u.nickname) });
                            items.push({ label: t('copyNumId'), icon: <Hash size={15} />, onSelect: () => copyText(userNumber(u)) });
                            setCtx({ x: e.clientX, y: e.clientY, items });
                          }}
                        >
                          <ClientAvatar clientId={u.id} name={u.nickname} size={uiStyle === 'neo' ? 30 : 22} talking={u.talking} dim={u.away} />
                          <span className="u-main">
                            <span className="u-name" style={roleTint(u) ? { color: roleTint(u) } : undefined}>
                              {u.nickname}
                            </span>
                            <RoleChips
                              groups={badgeGroups}
                              groupIds={u.groupIds}
                              defaultGroupId={defaultServerGroup}
                              groupIcons={groupIcons}
                              sortedGroups={sortedGroups}
                              serverId={serverId}
                              max={1}
                              small
                              ownerName={u.nickname}
                              className="u-chips"
                            />
                            <ChannelGroupBadge group={channelGroupOf(u)} groupIcons={groupIcons} sortedGroups={sortedChannelGroups} />
                            <TalkPowerFlags client={u} />
                            {u.talking && (
                              <span className="wave" aria-hidden="true">
                                <i />
                                <i />
                                <i />
                                <i />
                                <i />
                              </span>
                            )}
                            {u.inputMuted && <MicOff size={13} aria-label={t('mute')} />}
                            {u.outputMuted && <Headphones size={13} aria-label={t('deafen')} />}
                            {u.away && <MoonStar size={13} aria-label={t('away')} />}
                            {gains[u.id]?.muted && <VolumeX size={13} className="vol-flag" aria-label={t('volMuted')} />}
                            {!gains[u.id]?.muted && gains[u.id] && gains[u.id].volume !== 1 && (
                              <small className="vol-flag">{Math.round(gains[u.id].volume * 100)}%</small>
                            )}
                          </span>
                          {onModerate && !u.isSelf && (
                            <button
                              type="button"
                              className="member-poke"
                              title={t('modPoke')}
                              aria-label={t('modPoke')}
                              onClick={(e) => {
                                e.stopPropagation();
                                setMod({ kind: 'poke', clientId: u.id, name: u.nickname });
                              }}
                            >
                              <Hand size={14} />
                            </button>
                          )}
                        </li>
                      ))}
                      {rest.length > 0 && (
                        <MoreUsers users={rest} onPick={(id, anchor) => setVolOpen({ clientId: id, anchor })} />
                      )}
                    </ul>
                  )}
                  {uiStyle === 'neo' && !ch.isSpacer && !hasSelf && (
                    <button type="button" className="ch-join" onClick={() => onJoinChannel(ch.id)}>
                      <span className="cj-ic" aria-hidden="true">{ch.password ? <Lock size={14} /> : <LogIn size={14} />}</span>
                      {t(ch.password ? 'roomJoinLocked' : 'roomJoin')}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {ctx && <ContextMenu x={ctx.x} y={ctx.y} items={ctx.items} onClose={() => setCtx(null)} />}
      {tagEdit && (
        <TagEditor channelName={tagEdit} onClose={() => setTagEdit(null)} onSaved={() => setTagRev((n) => n + 1)} />
      )}
      {volOpen && (() => {
        const person = snap?.clients.find((c) => c.id === volOpen.clientId);
        if (!person) return null;
        const g = gains[person.id] ?? { volume: 1, muted: false };
        return (
          <ClientVolume
            clientId={person.id}
            nickname={person.nickname}
            volume={g.volume}
            muted={g.muted}
            anchor={volOpen.anchor}
            onChange={(next) => setGain(person.id, next)}
            onClose={() => setVolOpen(null)}
          />
        );
      })()}
      {(IS_DESKTOP || STATIC_DEMO) && queryOpen && (
        <QueryPanel server={server.config} groupIcons={groupIcons} onClose={() => setQueryOpen(false)} />
      )}
      {chDialog && (
        <ChannelDialog
          mode={chDialog.mode}
          channelName={chDialog.name}
          initialTopic={chDialog.topic}
          hasPassword={chDialog.password}
          initialNeededTalkPower={chDialog.neededTalkPower}
          onClose={() => setChDialog(null)}
          onConfirm={({ name, topic, password, neededTalkPower }) => {
            if (!onChannelAdmin) return;
            if (chDialog.mode === 'create') {
              onChannelAdmin({ type: 'createChannel', parentId: chDialog.channelId, name, topic, password: password ?? undefined });
            } else if (chDialog.mode === 'edit') {
              onChannelAdmin({
                type: 'editChannel',
                channelId: chDialog.channelId,
                name: name || undefined,
                topic: topic || undefined,
                password: password ?? undefined,
                neededTalkPower,
              });
            } else {
              onChannelAdmin({ type: 'deleteChannel', channelId: chDialog.channelId });
            }
          }}
        />
      )}
      {confirmRemove && (
        <Modal
          title={`${t('remove')} · ${serverName}`}
          onClose={() => setConfirmRemove(false)}
          footer={
            <>
              <button type="button" className="btn ghost" onClick={() => setConfirmRemove(false)}>
                {t('cancel')}
              </button>
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  setConfirmRemove(false);
                  onRemove();
                }}
              >
                {t('remove')}
              </button>
            </>
          }
        >
          <p>{t('removeConfirmText')}</p>
        </Modal>
      )}
      {mod && (
        <ModerateDialog
          kind={mod.kind}
          name={mod.name}
          onClose={() => setMod(null)}
          onConfirm={({ text, seconds }) => {
            if (!onModerate) return;
            if (mod.kind === 'away') onModerate({ type: 'setAway', message: text || null });
            else if (mod.kind === 'talk') onModerate({ type: 'requestTalkPower', on: true, message: text });
            else if (mod.kind === 'token') onModerate({ type: 'usePrivilegeKey', token: text });
            else if (mod.kind === 'poke') onModerate({ type: 'poke', clientId: mod.clientId, message: text });
            else if (mod.kind === 'ban') onModerate({ type: 'ban', clientId: mod.clientId, seconds, reason: text });
            else onModerate({ type: 'kick', clientId: mod.clientId, fromServer: mod.kind === 'kickServer', reason: text });
          }}
        />
      )}
    </section>
  );
}

/** The people a crowded channel does not show: "+N more" opens the rest of the list. */
function MoreUsers({ users, onPick }: { users: Client[]; onPick: (clientId: number, anchor: DOMRect) => void }) {
  const { t, lang } = useSettings();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <li className="more-users">
      <button
        type="button"
        className="more-btn"
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        onClick={(e) => {
          e.stopPropagation();
          const el = e.currentTarget;
          setAnchor((cur) => (cur ? null : el));
        }}
      >
        <span dir="ltr">+{formatNumber(users.length, lang)}</span> {t('moreUsers')}
      </button>
      {anchor && (
        <Popover anchor={anchor} onClose={() => setAnchor(null)} label={t('moreUsers')} className="more-users-pop">
          <div className="pop-list">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                className={`pop-item${u.talking ? ' talking' : ''}`}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setAnchor(null);
                  onPick(u.id, rect);
                }}
              >
                <ClientAvatar clientId={u.id} name={u.nickname} size={22} talking={u.talking} dim={u.away} />
                <span className="nm">{u.nickname}</span>
              </button>
            ))}
          </div>
        </Popover>
      )}
    </li>
  );
}
