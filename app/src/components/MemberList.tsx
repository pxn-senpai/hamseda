import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from './Modal';
import { ArrowUpDown, Check, ChevronDown, Filter, Headphones, Hash, MessageCircle, MicOff, MoonStar, MoreHorizontal, Palette, Search, Users, Volume2, X } from 'lucide-react';
import { useSettings } from '../settings';
import { useDialogFocus } from '../lib/useDialogFocus';
import { cleanRoleName, clientChannelRole, clientRoles, formatNumber, groupIconSrc, rankGroups, rankInitial, roleColor, sortGroupsByRank } from '../lib/util';
import { displayRoleColor, useRoleColors } from '../lib/roleColors';
import { getRoleColorOverride, setRoleColorOverride } from '../lib/tags';
import type { Channel, ChatMessage, Client, Group } from '../types';
import { ClientAvatar } from './ClientAvatar';
import { ProfileCard } from './ProfileCard';
import { ChannelGroupBadge, RoleChips, RoleColorSwatches, TalkPowerFlags } from './RankBadges';
import { Popover } from './Popover';

interface Props {
  /** Extra class, used by the phone drawer. */
  className?: string;
  /** Closes the drawer (Escape). */
  onCloseDrawer?: () => void;
  clients: Client[];
  groups: Group[];
  /** Channel groups (roles inside one channel). */
  channelGroups?: Group[];
  /** The server's default server group id (usually Guest). */
  defaultServerGroup?: number;
  /** The server's default channel group id (usually Guest). */
  defaultChannelGroup?: number;
  /** Server id, used to keep local role colours per server. */
  serverId?: string;
  /** Server group icons by icon id (data URLs). */
  groupIcons: Record<number, string>;
  channels: Channel[];
  /** Private conversations, by client id (for the last message shown in the panel). */
  privateMessages?: Record<number, ChatMessage[]>;
  onMessage?: (clientId: number) => void;
  onJoinChannel?: (channelId: number) => void;
}

type SortMode = 'role' | 'tp' | 'name';

interface Section {
  key: string;
  title: string;
  group?: Group;
  color?: string;
  members: Client[];
}

/** Server query clients and the names the user marked as music bots. */
function isBot(c: Client, botNames: string[]): boolean {
  if (c.isQuery) return true;
  const nick = c.nickname.trim().toLowerCase();
  return botNames.some((n) => n.trim().toLowerCase() === nick);
}

export function MemberList({ className, onCloseDrawer, clients, groups, channelGroups = [], defaultServerGroup, defaultChannelGroup, serverId = '', groupIcons, channels, privateMessages, onMessage, onJoinChannel }: Props) {
  const { t, lang, botNames, setBotNames, uiStyle } = useSettings();
  const roleRev = useRoleColors();

  // New look on desktop: members live in a floating panel that can be opened and closed.
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 681px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 681px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const neoPanel = uiStyle === 'neo' && wide;
  // Narrower windows show the list as a drawer, which behaves like a dialog.
  // On a wide window the classic list sits beside the chat again, so it is not a drawer there.
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1000px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1000px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const drawer = !neoPanel && narrow && className === 'open';
  const drawerRef = useRef<HTMLElement>(null);
  useDialogFocus(drawerRef, () => onCloseDrawer?.(), { active: drawer, isolate: false });
  const [panelOpen, setPanelOpen] = useState(() => {
    try {
      return localStorage.getItem('hamseda.membersOpen') === '1';
    } catch {
      return false;
    }
  });
  const [q, setQ] = useState('');
  const fabRef = useRef<HTMLButtonElement>(null);
  // Closing from inside the panel puts the focus back on the button that opens it.
  const closePanel = () => {
    setPanelOpen(false);
    fabRef.current?.focus();
  };
  const [filter, setFilter] = useState<'all' | 'room' | 'talk' | 'away'>('all');
  useEffect(() => {
    try {
      localStorage.setItem('hamseda.membersOpen', panelOpen ? '1' : '0');
    } catch {
      /* storage blocked */
    }
  }, [panelOpen]);
  useEffect(() => {
    if (!neoPanel) return;
    document.documentElement.dataset.members = panelOpen ? 'open' : 'closed';
    return () => {
      delete document.documentElement.dataset.members;
    };
  }, [neoPanel, panelOpen]);

  // Mark or unmark a person as a music bot (kept on this computer, by nickname).
  const toggleBot = (nickname: string) => {
    const key = nickname.trim().toLowerCase();
    const marked = botNames.some((n) => n.trim().toLowerCase() === key);
    setBotNames(marked ? botNames.filter((n) => n.trim().toLowerCase() !== key) : [...botNames, nickname]);
  };
  const [open, setOpen] = useState<{ client: Client; anchor: DOMRect } | null>(null);
  const [colorFor, setColorFor] = useState<Group | null>(null);
  const [filterRoles, setFilterRoles] = useState<Set<number>>(() => new Set());
  const [sort, setSort] = useState<SortMode>('role');
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(() => new Set());
  const [toolPop, setToolPop] = useState<{ kind: 'filter' | 'sort'; anchor: HTMLElement } | null>(null);

  const sortedGroups = useMemo(() => sortGroupsByRank(groups), [groups]);
  const badgeGroups = useMemo(() => rankGroups(sortedGroups, defaultServerGroup), [sortedGroups, defaultServerGroup]);
  const sortedChannelGroups = useMemo(() => sortGroupsByRank(channelGroups), [channelGroups]);
  const rankOf = useMemo(() => new Map(badgeGroups.map((g, i) => [g.id, i])), [badgeGroups]);
  const channelGroupOf = (c: Client) => clientChannelRole(c.channelGroupId, sortedChannelGroups, defaultChannelGroup);
  const topRoleOf = (c: Client) => clientRoles(c.groupIds, badgeGroups, defaultServerGroup)[0];
  const colorOf = (c: Client) => displayRoleColor(serverId, topRoleOf(c), sortedGroups);
  const colorOfGroup = (g: Group) => getRoleColorOverride(serverId, g.id, g.name) ?? roleColor(g, sortedGroups);

  const channelName = (id: number) => channels.find((c) => c.id === id)?.name ?? '';
  const myChannel = clients.find((c) => c.isSelf)?.channelId;
  const openClient = open?.client;

  const needle = q.trim().toLowerCase();
  const FILTERS: ['all' | 'room' | 'talk' | 'away', string][] = [
    ['all', t('memAll')],
    ['room', t('memInRoom')],
    ['talk', t('memTalking')],
    ['away', t('away')],
  ];
  const matchQuick = (c: Client) => {
    if (needle && !c.nickname.toLowerCase().includes(needle)) return false;
    if (filter === 'room') return myChannel !== undefined && c.channelId === myChannel;
    if (filter === 'talk') return !!c.talking;
    if (filter === 'away') return !!c.away;
    return true;
  };
  const matchRole = (c: Client) => {
    if (filterRoles.size === 0) return true;
    return clientRoles(c.groupIds, badgeGroups, defaultServerGroup).some((g) => filterRoles.has(g.id));
  };
  const match = (c: Client) => matchQuick(c) && matchRole(c);

  const sections = useMemo<Section[]>(() => {
    const visible = clients.filter(match);
    const out: Section[] = [];
    const talkers = visible.filter((c) => c.talking).sort((a, b) => a.nickname.localeCompare(b.nickname));
    if (talkers.length > 0) {
      out.push({ key: 'talk', title: t('memTalking'), color: 'var(--good)', members: talkers });
    }
    const rest = visible.filter((c) => !c.talking);
    const people = rest.filter((c) => !isBot(c, botNames));
    const bots = rest.filter((c) => isBot(c, botNames));

    if (sort === 'role') {
      // Each person is listed once, under their most important role.
      const buckets = new Map<number | 'none', Client[]>();
      for (const client of people) {
        const group = topRoleOf(client);
        const key = group ? group.id : 'none';
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key)!.push(client);
      }
      const ordered = [...buckets.keys()].sort((a, b) => {
        if (a === 'none') return 1;
        if (b === 'none') return -1;
        return (rankOf.get(a) ?? Infinity) - (rankOf.get(b) ?? Infinity);
      });
      for (const key of ordered) {
        const members = [...buckets.get(key)!].sort((a, b) => a.nickname.localeCompare(b.nickname));
        if (key === 'none') {
          out.push({ key: 'none', title: t('online'), members });
        } else {
          const group = badgeGroups.find((g) => g.id === key)!;
          out.push({ key: String(key), title: cleanRoleName(group.name), group, color: colorOfGroup(group), members });
        }
      }
    } else {
      const flat = [...people];
      if (sort === 'tp') {
        flat.sort((a, b) => (b.talkPower ?? 0) - (a.talkPower ?? 0) || a.nickname.localeCompare(b.nickname));
      } else {
        flat.sort((a, b) => a.nickname.localeCompare(b.nickname));
      }
      if (flat.length > 0) {
        out.push({ key: 'flat', title: sort === 'tp' ? t('sortByTalkPowerTitle') : t('sortByNameTitle'), members: flat });
      }
    }
    // Bots go in their own section at the bottom.
    if (bots.length > 0) {
      out.push({ key: 'bots', title: t('botsLabel'), members: bots.sort((a, b) => a.nickname.localeCompare(b.nickname)) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clients, botNames, t, lang, q, filter, filterRoles, sort, myChannel, badgeGroups, rankOf, sortedGroups, serverId, roleRev]);

  const toggleSection = (key: string) =>
    setCollapsedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const clearFilters = () => {
    setQ('');
    setFilter('all');
    setFilterRoles(new Set());
  };

  const groupColor = (g: Group) => colorOfGroup(g);
  const roleCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const c of clients) {
      if (isBot(c, botNames)) continue;
      for (const g of clientRoles(c.groupIds, badgeGroups, defaultServerGroup)) {
        counts.set(g.id, (counts.get(g.id) ?? 0) + 1);
      }
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clients, botNames, badgeGroups, defaultServerGroup]);

  const colorButton = (group: Group) => {
    const label = `${t('roleColor')}: ${group.name}`;
    return (
      <button
        type="button"
        className="role-color-btn"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          setColorFor(group);
        }}
      >
        <Palette size={13} />
      </button>
    );
  };

  const colorPicker = colorFor && (
    <RoleColorPicker
      serverId={serverId}
      group={colorFor}
      sortedGroups={sortedGroups}
      onClose={() => setColorFor(null)}
    />
  );

  const toolbar = (
    <div className="mem-toolbar mp-toolbar">
      <button
        type="button"
        className={`tool-btn${filterRoles.size > 0 ? ' on' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={toolPop?.kind === 'filter'}
        onClick={(e) => {
          const anchor = e.currentTarget;
          setToolPop((cur) => (cur?.kind === 'filter' ? null : { kind: 'filter', anchor }));
        }}
      >
        <Filter size={13} />
        {t('roleFilter')}
        {filterRoles.size > 0 && <span className="cnt">{formatNumber(filterRoles.size, lang)}</span>}
      </button>
      <button
        type="button"
        className={`tool-btn${sort !== 'role' ? ' on' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={toolPop?.kind === 'sort'}
        onClick={(e) => {
          const anchor = e.currentTarget;
          setToolPop((cur) => (cur?.kind === 'sort' ? null : { kind: 'sort', anchor }));
        }}
      >
        <ArrowUpDown size={13} />
        {t('sortLabel')}: {sort === 'tp' ? t('sortByTalkPowerShort') : sort === 'name' ? t('sortByName') : t('sortByRole')}
      </button>
      {toolPop?.kind === 'filter' && (
        <Popover anchor={toolPop.anchor} onClose={() => setToolPop(null)} label={t('roleFilterTitle')} className="filter-pop">
          <h4>
            <span>{t('roleFilterTitle')}</span>
            {filterRoles.size > 0 && (
              <button type="button" className="pop-link" onClick={() => setFilterRoles(new Set())}>
                {t('clearFilters')}
              </button>
            )}
          </h4>
          <div className="pop-list">
            {badgeGroups.map((g) => {
              const icon = groupIconSrc(groupIcons, g.iconId);
              return (
                <label key={g.id} className="pop-item" style={{ '--rc': groupColor(g) } as CSSProperties}>
                  <input
                    type="checkbox"
                    checked={filterRoles.has(g.id)}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setFilterRoles((prev) => {
                        const next = new Set(prev);
                        if (on) next.add(g.id);
                        else next.delete(g.id);
                        return next;
                      });
                    }}
                  />
                  <i className="ini">{icon ? <img src={icon} alt="" /> : rankInitial(g.name)}</i>
                  <span className="nm">{cleanRoleName(g.name)}</span>
                  <span className="tag">{formatNumber(roleCounts.get(g.id) ?? 0, lang)}</span>
                </label>
              );
            })}
          </div>
        </Popover>
      )}
      {toolPop?.kind === 'sort' && (
        <Popover anchor={toolPop.anchor} onClose={() => setToolPop(null)} label={t('sortMembersTitle')} className="sort-pop">
          <h4>
            <span>{t('sortMembersTitle')}</span>
          </h4>
          <div className="pop-list">
            {(['role', 'tp', 'name'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className="pop-item"
                onClick={() => {
                  setSort(k);
                  setToolPop(null);
                }}
              >
                <span className="nm">{k === 'role' ? t('sortByRoleDefault') : k === 'tp' ? t('sortByTalkPowerShort') : t('sortByName')}</span>
                {sort === k && <Check size={13} className="pop-check" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </Popover>
      )}
    </div>
  );

  const chipsFor = (c: Client) => (
    <RoleChips
      groups={badgeGroups}
      groupIds={c.groupIds}
      defaultGroupId={defaultServerGroup}
      groupIcons={groupIcons}
      sortedGroups={sortedGroups}
      serverId={serverId}
      max={1}
      small
      ownerName={c.nickname}
    />
  );

  const flagsFor = (c: Client) => (
    <>
      <TalkPowerFlags client={c} />
      {c.inputMuted && <MicOff size={13} aria-label={t('mute')} />}
      {c.outputMuted && <Headphones size={13} aria-label={t('deafen')} />}
      {c.away && <MoonStar size={13} aria-label={t('away')} />}
    </>
  );

  const talkPowerPill = (c: Client) =>
    (c.talkPower ?? 0) > 0 ? (
      <span className="tp-pill" title={t('talkPower')}>
        {formatNumber(c.talkPower ?? 0, lang)}+
      </span>
    ) : null;

  const openProfile = (c: Client, anchor: DOMRect) => setOpen({ client: c, anchor });

  const classicRow = (c: Client) => {
    const color = colorOf(c);
    return (
      <li key={c.id} className={`${c.away ? 'away' : ''}${c.talking ? ' talk' : ''}`}>
        <div
          className={`member-row${c.talking ? ' talk' : ''}`}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          onClick={(e) => openProfile(c, e.currentTarget.getBoundingClientRect())}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openProfile(c, e.currentTarget.getBoundingClientRect());
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            openProfile(c, e.currentTarget.getBoundingClientRect());
          }}
        >
          <ClientAvatar clientId={c.id} name={c.nickname} size={32} talking={c.talking} dim={c.away} />
          <span className="r-main">
            <span className="r-top">
              <span className="m-name r-name" style={color ? { color } : undefined}>
                {c.nickname}
                {c.isSelf && <em> ({t('you')})</em>}
              </span>
            </span>
            <span className="r-sub">
              {flagsFor(c)}
              <ChannelGroupBadge group={channelGroupOf(c)} groupIcons={groupIcons} sortedGroups={sortedChannelGroups} />
              <span className="r-ch">{channelName(c.channelId)}</span>
            </span>
          </span>
          <span className="r-right">
            {talkPowerPill(c)}
            {chipsFor(c)}
          </span>
        </div>
      </li>
    );
  };

  const neoRow = (c: Client) => {
    const color = colorOf(c);
    return (
      <li key={c.id} className={`mp-row${c.talking ? ' talk' : ''}${c.away ? ' away' : ''}`}>
        <div
          className="mp-main"
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          onClick={(e) => openProfile(c, e.currentTarget.getBoundingClientRect())}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openProfile(c, e.currentTarget.getBoundingClientRect());
            }
          }}
        >
          <ClientAvatar clientId={c.id} name={c.nickname} size={38} talking={c.talking} dim={c.away} />
          <span className="mp-name">
            <b style={color ? { color } : undefined}>
              {c.nickname}
              {c.isSelf && <em> ({t('you')})</em>}
            </b>
            <small>
              {flagsFor(c)}
              <ChannelGroupBadge group={channelGroupOf(c)} groupIcons={groupIcons} sortedGroups={sortedChannelGroups} />
              <Hash size={11} /> {channelName(c.channelId)}
            </small>
          </span>
          <span className="r-right">
            {talkPowerPill(c)}
            {chipsFor(c)}
          </span>
        </div>
        {c.talking && (
          <span className="mp-bars" aria-hidden>
            <s /><s /><s /><s />
          </span>
        )}
        {!c.isSelf && (
          <span className="mp-act">
            {onMessage && (
              <button type="button" aria-label={t('sendPrivate')} title={t('sendPrivate')} onClick={() => onMessage(c.id)}>
                <MessageCircle size={14} />
              </button>
            )}
            {onJoinChannel && (
              <button type="button" aria-label={t('memJoin')} title={t('memJoin')} onClick={() => onJoinChannel(c.channelId)}>
                <Volume2 size={14} />
              </button>
            )}
            <button
              type="button"
              aria-label={t('members')}
              onClick={(e) => openProfile(c, e.currentTarget.getBoundingClientRect())}
            >
              <MoreHorizontal size={14} />
            </button>
          </span>
        )}
      </li>
    );
  };

  const emptyState = (
    <div className="mem-empty">
      <Search size={18} aria-hidden="true" />
      <span>{t('memNone')}</span>
      <button type="button" className="tool-btn" onClick={clearFilters}>
        {t('clearFiltersEmpty')}
      </button>
    </div>
  );

  const profilePortal = open && openClient && createPortal(
    <ProfileCard
      client={openClient}
      groups={groups}
      channelGroups={channelGroups}
      defaultServerGroup={defaultServerGroup}
      defaultChannelGroup={defaultChannelGroup}
      serverId={serverId}
      groupIcons={groupIcons}
      channelName={channelName(openClient.channelId)}
      neededTalkPower={channels.find((c) => c.id === openClient.channelId)?.neededTalkPower}
      isBot={isBot(openClient, botNames)}
      onToggleBot={openClient.isQuery ? undefined : () => toggleBot(openClient.nickname)}
      sameChannel={myChannel !== undefined && myChannel === openClient.channelId}
      lastPrivate={privateMessages?.[openClient.id]?.at(-1)?.text}
      anchor={open.anchor}
      onMessage={
        onMessage
          ? () => {
              onMessage(openClient.id);
              setOpen(null);
            }
          : undefined
      }
      onJoin={
        onJoinChannel
          ? () => {
              onJoinChannel(openClient.channelId);
              setOpen(null);
            }
          : undefined
      }
      onClose={() => setOpen(null)}
    />,
    document.body,
  );

  if (neoPanel) {
    return (
      <>
        <button ref={fabRef} type="button" className={`mp-fab${panelOpen ? ' on' : ''}`} onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen}>
          <Users size={15} />
          {t('members')} · {formatNumber(clients.length, lang)} {t('memOnline')}
        </button>
        {panelOpen &&
          createPortal(
            <aside
              className="mp"
              aria-label={t('members')}
              onKeyDown={(e) => e.key === 'Escape' && !e.defaultPrevented && !toolPop && closePanel()}
            >
              <header className="mp-head">
                <div className="mp-title">
                  <b>{t('members')}</b>
                  <span>
                    {formatNumber(clients.length, lang)} {t('memOnline')}
                  </span>
                  <button type="button" className="mp-x" aria-label={t('closeLabel')} onClick={closePanel}>
                    <X size={16} />
                  </button>
                </div>
                <label className="mp-search">
                  <Search size={15} />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('memSearch')} aria-label={t('memSearch')} />
                </label>
                <div className="mp-chips">
                  {FILTERS.map(([k, label]) => (
                    <button key={k} type="button" className={filter === k ? 'a' : ''} onClick={() => setFilter(k)}>
                      {label}
                    </button>
                  ))}
                </div>
                {toolbar}
              </header>
              <div className="mp-list">
                {sections.map((s) => {
                  const collapsed = collapsedKeys.has(s.key);
                  return (
                    <section key={s.key} className={`mp-sec${collapsed ? ' collapsed' : ''}`}>
                      <h5
                        onContextMenu={(e) => {
                          if (!s.group) return;
                          e.preventDefault();
                          setColorFor(s.group);
                        }}
                      >
                        <button
                          type="button"
                          className="mp-sec-toggle"
                          aria-expanded={!collapsed}
                          onClick={() => toggleSection(s.key)}
                          title={t('toggleCategory')}
                        >
                          <ChevronDown size={12} className="chev" aria-hidden="true" />
                          <i style={{ background: s.color ?? 'var(--text-faint)' }} />
                          <span className="mp-sec-title">{s.title}</span>
                          <em>{formatNumber(s.members.length, lang)}</em>
                        </button>
                        {s.group && colorButton(s.group)}
                      </h5>
                      {!collapsed && <ul>{s.members.map(neoRow)}</ul>}
                    </section>
                  );
                })}
                {sections.length === 0 && <div className="mp-none">{emptyState}</div>}
              </div>
            </aside>,
            document.body,
          )}
        {colorPicker}
        {profilePortal}
      </>
    );
  }

  return (
    <aside
      className={`members${className ? ` ${className}` : ''}`}
      aria-label={t('members')}
      ref={drawerRef}
      tabIndex={-1}
      {...(drawer ? { role: 'dialog', 'aria-modal': true } : {})}
    >
      <div className="mem-head">
        <h3>
          {t('members')} <span>{formatNumber(clients.length, lang)} {t('memOnline')}</span>
        </h3>
        {drawer && onCloseDrawer && (
          <button type="button" className="mem-close" aria-label={t('closeLabel')} onClick={onCloseDrawer}>
            <X size={15} />
          </button>
        )}
      </div>
      <label className="mp-search mem-search">
        <Search size={15} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('memSearch')} aria-label={t('memSearch')} type="search" />
      </label>
      <div className="mp-chips mem-filters">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" className={filter === k ? 'a' : ''} onClick={() => setFilter(k)}>
            {label}
          </button>
        ))}
      </div>
      {toolbar}
      <div className="mem-list">
        {sections.map((s) => {
          const collapsed = collapsedKeys.has(s.key);
          return (
            <section key={s.key} className={`mem-sec${collapsed ? ' collapsed' : ''}`}>
              <h4
                className="mem-sec-h"
                onContextMenu={(e) => {
                  if (!s.group) return;
                  e.preventDefault();
                  setColorFor(s.group);
                }}
              >
                <button
                  type="button"
                  className="mem-sec-toggle"
                  aria-expanded={!collapsed}
                  onClick={() => toggleSection(s.key)}
                  title={t('toggleCategory')}
                >
                  <ChevronDown size={12} className="chev" aria-hidden="true" />
                  <span className="dot" style={{ background: s.color ?? 'var(--text-faint)' }} />
                  <span className="mem-title">{s.title}</span>
                  <span className="mem-count">{formatNumber(s.members.length, lang)}</span>
                </button>
                {s.group && colorButton(s.group)}
              </h4>
              {!collapsed && <ul>{s.members.map(classicRow)}</ul>}
            </section>
          );
        })}
        {sections.length === 0 && emptyState}
      </div>

      {colorPicker}
      {profilePortal}
    </aside>
  );
}

// Local colours for roles: TeamSpeak does not store colours, so they stay on this device.
function RoleColorPicker({
  serverId,
  group,
  sortedGroups,
  onClose,
}: {
  serverId: string;
  group: Group;
  sortedGroups: Group[];
  onClose: () => void;
}) {
  const { t } = useSettings();
  const current = displayRoleColor(serverId, group, sortedGroups);
  const pick = (color: string | null) => {
    setRoleColorOverride(serverId, group.id, color, group.name);
    onClose();
  };
  return (
    <Modal
      glass
      title={`${t('roleColor')}: ${group.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="button" className="btn ghost" onClick={() => pick(null)}>
            {t('resetColor')}
          </button>
        </>
      }
    >
      <RoleColorSwatches roleName={group.name} current={current} onPick={(c) => pick(c)} grid={false} />
    </Modal>
  );
}
