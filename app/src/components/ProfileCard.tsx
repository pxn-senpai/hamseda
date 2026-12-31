import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Bot, Hand, Headphones, Hash, MessageCircle, Mic, MicOff, MoonStar, Palette, Star, Volume2, X } from 'lucide-react';
import { useSettings } from '../settings';
import type { Client, Group } from '../types';
import { cleanRoleName, clientChannelRole, clientRoles, formatNumber, groupIconSrc, rankInitial, roleColor, sortGroupsByRank } from '../lib/util';
import { displayRoleColor, useRoleColors } from '../lib/roleColors';
import { setRoleColorOverride } from '../lib/tags';
import { ClientAvatar } from './ClientAvatar';
import { loadProfile } from '../lib/profile';
import { bannerCss } from '../lib/banners';
import { Popover } from './Popover';
import { RoleColorSwatches } from './RankBadges';

interface Props {
  client: Client;
  /** All server groups of this server (names and order). */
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
  groupIcons?: Record<number, string>;
  channelName: string;
  /** Talk power needed to speak in this person's channel, when the server says. */
  neededTalkPower?: number;
  isBot: boolean;
  /** The person is in the channel we are in. */
  sameChannel: boolean;
  /** Text of the last private message with them, if any. */
  lastPrivate?: string;
  /** Where the member row is on screen; the card opens next to it. */
  anchor: DOMRect;
  onMessage?: () => void;
  onJoin?: () => void;
  /** Marks or unmarks this person as a music bot. */
  onToggleBot?: () => void;
  onClose: () => void;
}

const WIDTH = 360;

/** A stable number for a person, from their TeamSpeak identity (the same on every server).
 *  Clients without an identity (for example ServerQuery) show their session id instead. */
export function userNumber(client: Client): string {
  // The key is the TeamSpeak uid written as letters a-p (two letters per byte).
  const key = client.avatarKey ?? '';
  if (!/^[a-p]{10,}$/.test(key)) return String(client.id);
  let n = 0n;
  for (let i = 0; i + 1 < key.length && i < 10; i += 2) {
    n = n * 256n + BigInt((key.charCodeAt(i) - 97) * 16 + (key.charCodeAt(i + 1) - 97));
  }
  return (n % 10_000_000_000n).toString().padStart(10, '0');
}

const GAP = 10;
const EDGE = 8;

/** The user panel: a card with a person's status, roles, channel, talk power and actions. */
export function ProfileCard({
  client,
  groups,
  channelGroups = [],
  defaultServerGroup,
  defaultChannelGroup,
  serverId = '',
  groupIcons = {},
  channelName,
  neededTalkPower,
  isBot,
  sameChannel,
  lastPrivate,
  anchor,
  onMessage,
  onJoin,
  onToggleBot,
  onClose,
}: Props) {
  const { t, lang } = useSettings();
  useRoleColors();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [paletteAnchor, setPaletteAnchor] = useState<HTMLElement | null>(null);

  // Open to the side of the row that has room, then keep the card inside the window.
  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 380;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(WIDTH, vw - EDGE * 2);
    let left = anchor.right + GAP;
    if (left + width > vw - EDGE) left = anchor.left - width - GAP;
    left = Math.max(EDGE, Math.min(left, vw - width - EDGE));
    const top = Math.max(EDGE, Math.min(anchor.top, vh - height - EDGE));
    setPos({ left, top });
  }, [anchor]);

  // Close on Escape, on a click outside, or when the window resizes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('.pop')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.('.pop')) return;
      if (ref.current && !ref.current.contains(target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const status = client.away ? 'away' : 'online';
  const isSelf = client.isSelf;

  const sortedGroups = sortGroupsByRank(groups);
  const roles = clientRoles(client.groupIds, sortedGroups, defaultServerGroup);
  const topRole = roles[0];
  const topColor = displayRoleColor(serverId, topRole, sortedGroups) ?? 'var(--accent)';
  const sortedChannelGroups = sortGroupsByRank(channelGroups);
  const channelRole = clientChannelRole(client.channelGroupId, sortedChannelGroups, defaultChannelGroup);
  const roleTint = (g: Group) => displayRoleColor(serverId, g, sortedGroups) ?? roleColor(g, sortedGroups);
  const banner = (isSelf && bannerCss(loadProfile().banner)) || `linear-gradient(120deg, ${topColor}, color-mix(in srgb, ${topColor} 30%, var(--bg-modal)))`;
  const meterMax = Math.max(60, neededTalkPower ?? 0);
  const meterWidth = `${Math.min(100, Math.round(((client.talkPower ?? 0) / meterMax) * 100))}%`;
  const hasFlags = client.talking || client.away || client.inputMuted || client.outputMuted || client.isTalker || client.isPrioritySpeaker || client.talkPowerRequest;

  return (
    <div
      className="profile-card"
      role="dialog"
      aria-label={client.nickname}
      ref={ref}
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, visibility: pos ? 'visible' : 'hidden' }}
    >
      <div className="profile-banner" style={{ background: banner }} />
      <button type="button" className="profile-close" aria-label={t('closeLabel')} title={t('closeLabel')} onClick={onClose}>
        <X size={15} />
      </button>
      <div className="profile-avatar">
        <ClientAvatar clientId={client.id} name={client.nickname} size={68} talking={client.talking} dim={client.away} />
        <span className={`profile-status ${status}`} aria-label={t(status === 'away' ? 'away' : 'online')} />
      </div>

      <div className="profile-body">
        <h3 className="profile-name">
          <span>{client.nickname}</span>
          {isSelf && <span className="badge">{t('profileYou')}</span>}
          {isBot && (
            <span className="badge bot">
              <Bot size={12} /> {t('profileBot')}
            </span>
          )}
        </h3>
        <div className="profile-statusline">
          <span className={`profile-dot ${client.talking ? 'talk' : status}`} aria-hidden="true" />
          <span>{client.talking ? t('memTalking') : t(status === 'away' ? 'away' : 'online')}</span>
          <span className="profile-sep">·</span>
          <span className="profile-channel-name">{channelName || '—'}</span>
        </div>

        {roles.length > 0 && (
          <div className="profile-block">
            <div className="profile-block-label">
              <span>{t('ranks')}</span>
              {topRole && (
                <button
                  type="button"
                  className="profile-color-btn"
                  aria-haspopup="dialog"
                  aria-expanded={paletteAnchor !== null}
                  onClick={(e) => {
                    const anchorEl = e.currentTarget;
                    setPaletteAnchor((cur) => (cur ? null : anchorEl));
                  }}
                >
                  <Palette size={13} /> {t('roleColor')}
                </button>
              )}
            </div>
            <div className="profile-roles">
              {roles.map((g, i) => {
                const c = roleTint(g);
                const icon = groupIconSrc(groupIcons, g.iconId);
                const defaultOnly = roles.length === 1 && g.id === defaultServerGroup;
                const primary = i === 0 && roles.length > 1;
                return (
                  <span
                    key={g.id}
                    className={`profile-role${defaultOnly ? ' muted' : ''}`}
                    style={{ '--rc': c } as CSSProperties}
                  >
                    <i>{icon ? <img src={icon} alt="" /> : rankInitial(g.name)}</i>
                    <b>{cleanRoleName(g.name)}</b>
                    {primary && <small className="profile-role-tag">{t('primaryRoleTag')}</small>}
                    {g.id === defaultServerGroup && <small className="profile-role-tag">{t('defaultRoleTag')}</small>}
                  </span>
                );
              })}
            </div>
            {paletteAnchor && topRole && (
              <Popover
                anchor={paletteAnchor}
                onClose={() => setPaletteAnchor(null)}
                label={`${t('roleDisplayColor')} ${cleanRoleName(topRole.name)}`}
                className="palette-pop"
              >
                <h4>
                  <span>
                    {t('roleDisplayColor')} «{cleanRoleName(topRole.name)}»
                  </span>
                </h4>
                <RoleColorSwatches
                  roleName={topRole.name}
                  current={roleTint(topRole)}
                  onPick={(color) => setRoleColorOverride(serverId, topRole.id, color, topRole.name)}
                />
                <div className="pop-note">{t('roleColorLocalHint')}</div>
                <div className="pop-foot">
                  <button
                    type="button"
                    className="pop-link"
                    onClick={() => setRoleColorOverride(serverId, topRole.id, null, topRole.name)}
                  >
                    {t('resetColor')}
                  </button>
                </div>
              </Popover>
            )}
          </div>
        )}

        {channelRole && (
          <div className="profile-block profile-channel-role">
            <div className="profile-block-label">
              <span>{t('channelRole')}</span>
            </div>
            <div className="profile-roles">
              <span className="profile-role chan">
                <i>
                  {groupIconSrc(groupIcons, channelRole.iconId) ? (
                    <img src={groupIconSrc(groupIcons, channelRole.iconId)} alt="" />
                  ) : (
                    rankInitial(channelRole.name)
                  )}
                </i>
                <b>{channelRole.name}</b>
              </span>
            </div>
          </div>
        )}

        <div className="profile-block profile-talk">
          <div className="profile-block-label">
            <span>{t('talkPower')}</span>
            {neededTalkPower !== undefined && neededTalkPower > 0 && (
              <span className="profile-hint">
                {formatNumber(neededTalkPower, lang)} {t('talkPowerNeededShort')}
              </span>
            )}
          </div>
          <div className="profile-meter">
            <div className="profile-meter-bar">
              <i style={{ width: meterWidth }} />
            </div>
            <b>{formatNumber(client.talkPower ?? 0, lang)}</b>
          </div>
          <div className="profile-flags">
            {client.talking && (
              <span className="p-flag good">
                <Volume2 size={12} /> {t('memTalking')}
              </span>
            )}
            {client.away && (
              <span className="p-flag warn">
                <MoonStar size={12} /> {t('away')}
              </span>
            )}
            {client.inputMuted && (
              <span className="p-flag">
                <MicOff size={12} /> {t('mute')}
              </span>
            )}
            {client.outputMuted && (
              <span className="p-flag">
                <Headphones size={12} /> {t('deafen')}
              </span>
            )}
            {client.isTalker && (
              <span className="p-flag good">
                <Mic size={12} /> {t('talker')}
              </span>
            )}
            {client.isPrioritySpeaker && (
              <span className="p-flag good">
                <Star size={12} /> {t('prioritySpeaker')}
              </span>
            )}
            {client.talkPowerRequest ? (
              <span className="p-flag warn" title={client.talkPowerRequestMessage}>
                <Hand size={12} /> {t('talkRequestYes')}
              </span>
            ) : (
              <span className="p-flag">
                <Hand size={12} /> {t('talkRequestNone')}
              </span>
            )}
            {!hasFlags && !client.talkPowerRequest && <span className="p-flag">{t('noSpecialFlags')}</span>}
          </div>
        </div>

        {client.awayMessage && <p className="profile-quote">{client.awayMessage}</p>}

        <div className="profile-fields">
          <div className="profile-field">
            <span className="profile-label">{t('profileChannel')}</span>
            <span className="profile-value">
              <Volume2 size={14} />
              {channelName || '—'}
              {sameChannel && !isSelf && <span className="chip good">{t('inYourChannel')}</span>}
            </span>
          </div>
          {client.databaseId !== undefined && (
            <div className="profile-field profile-id">
              <span className="profile-label">{t('profileDbId')}</span>
              <span className="profile-value" dir="ltr">
                <bdi>#{client.databaseId}</bdi>
              </span>
            </div>
          )}
          <div className="profile-field">
            <span className="profile-label">{client.avatarKey ? t('profileUniqueId') : t('profileSessionId')}</span>
            <span className="profile-value" dir="ltr">
              <Hash size={14} />
              <bdi>{userNumber(client)}</bdi>
            </span>
          </div>
        </div>

        {lastPrivate && (
          <div className="profile-field">
            <span className="profile-label">{t('lastPrivate')}</span>
            <p className="profile-quote">{lastPrivate}</p>
          </div>
        )}

        <div className="profile-actions">
          {!isSelf && onMessage && (
            <button type="button" className="btn primary small" onClick={onMessage}>
              <MessageCircle size={14} /> {t('sendPrivate')}
            </button>
          )}
          {!isSelf && !sameChannel && onJoin && (
            <button type="button" className="btn small" onClick={onJoin}>
              {t('goToChannel')}
            </button>
          )}
          {!isSelf && onToggleBot && (
            <button type="button" className="btn small" onClick={onToggleBot} title={t('botHint')}>
              <Bot size={14} /> {isBot ? t('unmarkBot') : t('markBot')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
