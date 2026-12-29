import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from './Modal';
import { getRoleColorOverride, setRoleColorOverride } from '../lib/tags';
import { Headphones, Hash, MessageCircle, MicOff, MoonStar, MoreHorizontal, Palette, Search, Users, Volume2, X } from 'lucide-react';
import { useSettings } from '../settings';
import { useDialogFocus } from '../lib/useDialogFocus';
import { clientChannelRole, clientRoles, formatNumber, roleColor, sortGroupsByRank, rankGroups } from '../lib/util';
import type { Channel, ChatMessage, Client, Group } from '../types';
import { ClientAvatar } from './ClientAvatar';
import { ProfileCard } from './ProfileCard';
import { ChannelGroupBadge, RankBadges, TalkPowerFlags } from './RankBadges';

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

interface Section {
  key: string;
  title: string;
  members: { client: Client; color?: string }[];
}

/** Server query clients and the names the user marked as music bots. */
function isBot(c: Client, botNames: string[]): boolean {
  if (c.isQuery) return true;
  const nick = c.nickname.trim().toLowerCase();
  return botNames.some((n) => n.trim().toLowerCase() === nick);
}

export function MemberList({ className, onCloseDrawer, clients, groups, channelGroups = [], defaultServerGroup, defaultChannelGroup, serverId = '', groupIcons, channels, privateMessages, onMessage, onJoinChannel }: Props) {
  const { t, lang, botNames, setBotNames, uiStyle } = useSettings();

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
  const [roleRev, setRoleRev] = useState(0);
  const [colorFor, setColorFor] = useState<{ id: number; name: string } | null>(null);
  const sortedGroups = useMemo(() => sortGroupsByRank(groups), [groups]);
  const badgeGroups = useMemo(() => rankGroups(sortedGroups, defaultServerGroup), [sortedGroups, defaultServerGroup]);
  const sortedChannelGroups = useMemo(() => sortGroupsByRank(channelGroups), [channelGroups]);
  const rankOf = useMemo(() => new Map(badgeGroups.map((g, i) => [g.id, i])), [badgeGroups]);
  const channelGroupOf = (c: Client) => clientChannelRole(c.channelGroupId, sortedChannelGroups, defaultChannelGroup);
  const bestGroupOf = (c: Client) => clientRoles(c.groupIds, badgeGroups, defaultServerGroup)[0];
  const colorOf = (c: Client) => {
    const group = bestGroupOf(c);
    return group ? getRoleColorOverride(serverId, group.id, group.name) ?? roleColor(group, sortedGroups) : undefined;
  };

  const sections = useMemo<Section[]>(() => {
    const sorted = badgeGroups;
    const rank = rankOf;

    // Each person is listed once, under their most important role.
    const buckets = new Map<number | 'none', Section>();
    const people = clients.filter((c) => !isBot(c, botNames));
    const bots = clients.filter((c) => isBot(c, botNames));
    for (const client of people) {
      // The list is highest rank first, so index 0 is the most important group. The default
      // group (Guest) is only used when the person has no other role.
      const group = clientRoles(client.groupIds, sorted, defaultServerGroup)[0];
      const key = group ? group.id : 'none';
      if (!buckets.has(key)) {
        buckets.set(key, { key: String(key), title: group ? group.name : t('online'), members: [] });
      }
      const override = group ? getRoleColorOverride(serverId, group.id, group.name) : undefined;
      buckets.get(key)!.members.push({ client, color: override ?? roleColor(group, sortedGroups) });
    }

    const list = [...buckets.entries()]
      .sort(([a], [b]) => {
        if (a === 'none') return 1;
        if (b === 'none') return -1;
        return (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity);
      })
      .map(([, s]) => s);
    for (const s of list) s.members.sort((a, b) => a.client.nickname.localeCompare(b.client.nickname));
    // Bots go in their own section at the bottom.
    if (bots.length > 0) {
      list.push({
        key: 'bots',
        title: t('botsLabel'),
        members: bots
          .sort((a, b) => a.nickname.localeCompare(b.nickname))
          .map((client) => ({ client })),
      });
    }
    return list;
  }, [clients, groups, botNames, t, roleRev, sortedGroups, badgeGroups, rankOf, serverId, defaultServerGroup]);

  const channelName = (id: number) => channels.find((c) => c.id === id)?.name ?? '';
  const myChannel = clients.find((c) => c.isSelf)?.channelId;
  const openClient = open?.client;

  // The colour of a role can be changed from its heading, by right click or by this button.
  const groupOf = (s: Section) => groups.find((g) => String(g.id) === s.key);
  const colorButton = (s: Section) => {
    const group = groupOf(s);
    if (!group) return null;
    const label = `${t('roleColor')}: ${group.name}`;
    return (
      <button type="button" className="role-color-btn" aria-label={label} title={label} aria-haspopup="dialog" onClick={() => setColorFor({ id: group.id, name: group.name })}>
        <Palette size={13} />
      </button>
    );
  };
  const colorPicker = colorFor && (
    <RoleColorPicker
      serverId={serverId}
      groupId={colorFor.id}
      roleName={colorFor.name}
      onClose={() => setColorFor(null)}
      onChanged={() => setRoleRev((n) => n + 1)}
    />
  );
  const needle = q.trim().toLowerCase();
  const match = (c: Client) => {
    if (needle && !c.nickname.toLowerCase().includes(needle)) return false;
    if (filter === 'room') return myChannel !== undefined && c.channelId === myChannel;
    if (filter === 'talk') return !!c.talking;
    if (filter === 'away') return !!c.away;
    return true;
  };
  const FILTERS: ['all' | 'room' | 'talk' | 'away', string][] = [
    ['all', t('memAll')],
    ['room', t('memInRoom')],
    ['talk', t('memTalking')],
    ['away', t('away')],
  ];

  if (neoPanel) {
    const talkers = clients.filter((c) => c.talking && match(c));
    const talkIds = new Set(talkers.map((c) => c.id));
    const groupsShown = sections
      .map((sec) => ({ ...sec, members: sec.members.filter((m) => !talkIds.has(m.client.id) && match(m.client)) }))
      .filter((sec) => sec.members.length > 0);
    const row = (c: Client, color?: string) => (
      <li key={c.id} className={`mp-row${c.talking ? ' talk' : ''}${c.away ? ' away' : ''}`}>
        <button
          type="button"
          className="mp-main"
          aria-haspopup="dialog"
          onClick={(e) => setOpen({ client: c, anchor: e.currentTarget.getBoundingClientRect() })}
        >
          <ClientAvatar clientId={c.id} name={c.nickname} size={38} talking={c.talking} dim={c.away} />
          <span className="mp-name">
            <b style={color ? { color } : undefined}>
              {c.nickname}
              {c.isSelf && <em> ({t('you')})</em>}
              <RankBadges groups={badgeGroups} groupIds={c.groupIds} defaultGroupId={defaultServerGroup} groupIcons={groupIcons} sortedGroups={sortedGroups} />
              <ChannelGroupBadge group={channelGroupOf(c)} groupIcons={groupIcons} sortedGroups={sortedChannelGroups} />
            </b>
            <small>
              <Hash size={11} /> {channelName(c.channelId)}
              <TalkPowerFlags client={c} />
              {c.inputMuted && <MicOff size={12} aria-label={t('mute')} />}
              {c.outputMuted && <Headphones size={12} aria-label={t('deafen')} />}
              {c.away && <MoonStar size={12} aria-label={t('away')} />}
            </small>
          </span>
          {c.talking && (
            <span className="mp-bars" aria-hidden>
              <s /><s /><s /><s />
            </span>
          )}
        </button>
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
              onClick={(e) => setOpen({ client: c, anchor: e.currentTarget.getBoundingClientRect() })}
            >
              <MoreHorizontal size={14} />
            </button>
          </span>
        )}
      </li>
    );
    return (
      <>
        <button ref={fabRef} type="button" className={`mp-fab${panelOpen ? ' on' : ''}`} onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen}>
          <Users size={15} />
          {t('members')} · {formatNumber(clients.length, lang)} {t('memOnline')}
        </button>
        {panelOpen &&
          createPortal(
            <aside className="mp" aria-label={t('members')} onKeyDown={(e) => e.key === 'Escape' && !e.defaultPrevented && closePanel()}>
              <header className="mp-head">
                <div className="mp-title">
                  <b>{t('members')}</b>
                  <span>{formatNumber(clients.length, lang)}</span>
                  <button type="button" className="mp-x" aria-label={t('closeLabel')} onClick={closePanel}>
                    <X size={16} />
                  </button>
                </div>
                <label className="mp-search">
                  <Search size={15} />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('memSearch')} />
                </label>
                <div className="mp-chips">
                  {FILTERS.map(([k, label]) => (
                    <button key={k} type="button" className={filter === k ? 'a' : ''} onClick={() => setFilter(k)}>
                      {label}
                    </button>
                  ))}
                </div>
              </header>
              <div className="mp-list">
                {talkers.length > 0 && (
                  <section>
                    <h5><i style={{ background: 'var(--accent)' }} />{t('memTalking')}<em>{formatNumber(talkers.length, lang)}</em></h5>
                    <ul>{talkers.map((c) => row(c, colorOf(c)))}</ul>
                  </section>
                )}
                {groupsShown.map((sec) => (
                  <section key={sec.key}>
                    <h5
                      onContextMenu={(e) => {
                        const group = groupOf(sec);
                        if (!group) return;
                        e.preventDefault();
                        setColorFor({ id: group.id, name: group.name });
                      }}
                    >
                      {sec.title}<em>{formatNumber(sec.members.length, lang)}</em>{colorButton(sec)}
                    </h5>
                    <ul>{sec.members.map((m) => row(m.client, m.color))}</ul>
                  </section>
                ))}
                {talkers.length === 0 && groupsShown.length === 0 && <p className="mp-none">{t('memNone')}</p>}
              </div>
            </aside>,
            document.body,
          )}
        {colorPicker}
        {open && openClient && createPortal(
          <ProfileCard
            client={openClient}
            groups={groups}
            channelGroups={channelGroups}
            defaultServerGroup={defaultServerGroup}
            defaultChannelGroup={defaultChannelGroup}
            serverId={serverId}
            groupIcons={groupIcons}
            channelName={channelName(openClient.channelId)}
            isBot={isBot(openClient, botNames)}
            onToggleBot={openClient.isQuery ? undefined : () => toggleBot(openClient.nickname)}
            sameChannel={myChannel !== undefined && myChannel === openClient.channelId}
            lastPrivate={privateMessages?.[openClient.id]?.at(-1)?.text}
            anchor={open.anchor}
            onMessage={onMessage ? () => { onMessage(openClient.id); setOpen(null); } : undefined}
            onJoin={onJoinChannel ? () => { onJoinChannel(openClient.channelId); setOpen(null); } : undefined}
            onClose={() => setOpen(null)}
          />,
          document.body,
        )}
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
      {drawer && (
        <div className="mem-drawer-head">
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
        </div>
      )}
      {(drawer ? sections.map((sec) => ({ ...sec, members: sec.members.filter((m) => match(m.client)) })).filter((sec) => sec.members.length > 0) : sections).map((s) => (
        <section key={s.key}>
          <h4
            onContextMenu={(e) => {
              const group = groupOf(s);
              if (!group) return;
              e.preventDefault();
              setColorFor({ id: group.id, name: group.name });
            }}
          >
            <span className="mem-title">{s.title}</span> <span>{formatNumber(s.members.length, lang)}</span>
            {colorButton(s)}
          </h4>
          <ul>
            {s.members.map(({ client: c, color }) => (
              <li key={c.id} className={c.away ? 'away' : ''}>
                <button
                  type="button"
                  className="member-row"
                  aria-haspopup="dialog"
                  onClick={(e) => setOpen({ client: c, anchor: e.currentTarget.getBoundingClientRect() })}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setOpen({ client: c, anchor: e.currentTarget.getBoundingClientRect() });
                  }}
                >
                  <ClientAvatar clientId={c.id} name={c.nickname} size={32} talking={c.talking} dim={c.away} />
                  <span className="m-main">
                    <span className="m-name" style={color ? { color } : undefined}>
                      {c.nickname}
                    </span>
                    <RankBadges groups={badgeGroups} groupIds={c.groupIds} defaultGroupId={defaultServerGroup} groupIcons={groupIcons} sortedGroups={sortedGroups} />
                    <ChannelGroupBadge group={channelGroupOf(c)} groupIcons={groupIcons} sortedGroups={sortedChannelGroups} />
                    <TalkPowerFlags client={c} />
                    {c.inputMuted && <MicOff size={14} aria-label={t('mute')} />}
                    {c.outputMuted && <Headphones size={14} aria-label={t('deafen')} />}
                    {c.away && <MoonStar size={14} aria-label={t('away')} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {drawer && q.trim() && !sections.some((sec) => sec.members.some((m) => match(m.client))) && (
        <p className="mem-none">{t('memNone')}</p>
      )}

      {colorPicker}

      {open && openClient && createPortal(
        <ProfileCard
          client={openClient}
          groups={groups}
          channelGroups={channelGroups}
          defaultServerGroup={defaultServerGroup}
          defaultChannelGroup={defaultChannelGroup}
          serverId={serverId}
          groupIcons={groupIcons}
          channelName={channelName(openClient.channelId)}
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
      )}
    </aside>
  );
}

// Local colours for roles: TeamSpeak does not store colours, so they stay on this device.
const ROLE_SWATCHES = ['#f87171', '#fb923c', '#fbbf24', '#34d399', '#22d3ee', '#60a5fa', '#a78bfa', '#f472b6'];

function RoleColorPicker({
  serverId,
  groupId,
  roleName,
  onClose,
  onChanged,
}: {
  serverId: string;
  groupId: number;
  roleName: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useSettings();
  const current = getRoleColorOverride(serverId, groupId, roleName);
  const pick = (color: string | null) => {
    setRoleColorOverride(serverId, groupId, color, roleName);
    onChanged();
    onClose();
  };
  return (
    <Modal glass title={`${t('roleColor')}: ${roleName}`} onClose={onClose} footer={
      <>
        <button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button type="button" className="btn ghost" onClick={() => pick(null)}>{t('resetColor')}</button>
      </>
    }>
      <div className="swatch-row">
        {ROLE_SWATCHES.map((c) => (
          <button
            key={c}
            type="button"
            className={`swatch${current === c ? ' on' : ''}`}
            style={{ background: c }}
            aria-label={c}
            onClick={() => pick(c)}
          />
        ))}
      </div>
    </Modal>
  );
}
