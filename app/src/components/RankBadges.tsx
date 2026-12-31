import { useState, type CSSProperties } from 'react';
import { Hand, Mic, Star } from 'lucide-react';
import { useSettings } from '../settings';
import type { Client, Group } from '../types';
import { cleanRoleName, clientRoles, formatNumber, groupIconSrc, rankGroups, rankInitial, roleColor, ROLE_COLOR_TOKENS } from '../lib/util';
import { displayRoleColor, useRoleColors } from '../lib/roleColors';
import { Popover } from './Popover';

interface RoleChipProps {
  group: Group;
  /** The colour to show; defaults to the group's own stable colour. */
  color?: string;
  iconSrc?: string;
  muted?: boolean;
  small?: boolean;
  className?: string;
}

/** A role as a readable chip: its first letter on a coloured square plus the role name. */
export function RoleChip({ group, color, iconSrc, muted, small, className }: RoleChipProps) {
  const name = cleanRoleName(group.name);
  const style = { '--rc': color ?? 'var(--text-faint)' } as CSSProperties;
  return (
    <span
      className={`role-chip${muted ? ' muted' : ''}${small ? ' sm' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      title={group.name}
    >
      <i>
        {iconSrc ? <img src={iconSrc} alt="" /> : rankInitial(group.name)}
      </i>
      <b>{name}</b>
    </span>
  );
}

interface RoleChipsProps {
  /** All server groups of the server. */
  groups: Group[];
  /** The group ids the person has. */
  groupIds: number[];
  /** The server's default group id (usually Guest); hidden when the person has other roles. */
  defaultGroupId?: number;
  /** Server group icons by icon id (data URLs). */
  groupIcons?: Record<number, string>;
  /** Sorted groups, used for the fallback role colour. */
  sortedGroups?: Group[];
  /** Server id, used for local colour overrides. */
  serverId?: string;
  /** How many role chips to show before the +N chip. */
  max?: number;
  small?: boolean;
  /** Name shown in the +N popover title. */
  ownerName?: string;
  className?: string;
}

/** Role chips next to a name: the main role with its name, the rest behind a +N chip that
 *  opens the full list (with the default group tagged). Shared by the classic list, the neo
 *  panel and the channel tree so every view shows the same roles. */
export function RoleChips({
  groups,
  groupIds,
  defaultGroupId,
  groupIcons = {},
  sortedGroups,
  serverId = '',
  max = 1,
  small,
  ownerName,
  className,
}: RoleChipsProps) {
  const { t, lang } = useSettings();
  useRoleColors();
  const [pop, setPop] = useState<HTMLElement | null>(null);
  const roles = clientRoles(groupIds, groups, defaultGroupId);
  if (roles.length === 0) return null;
  const allRoles = rankGroups(groups, defaultGroupId).filter((g) => groupIds.includes(g.id));
  const shown = roles.slice(0, Math.max(1, max));
  const rest = roles.length - shown.length;
  const defaultOnly = roles.length === 1 && roles[0].id === defaultGroupId;
  const colorOf = (g: Group) => displayRoleColor(serverId, g, sortedGroups);
  const iconOf = (g: Group) => groupIconSrc(groupIcons, g.iconId);

  return (
    <span className={`role-chips${small ? ' sm' : ''}${className ? ` ${className}` : ''}`}>
      {shown.map((g) => (
        <RoleChip
          key={g.id}
          group={g}
          color={colorOf(g)}
          iconSrc={iconOf(g)}
          muted={defaultOnly}
          small={small}
        />
      ))}
      {rest > 0 && (
        <button
          type="button"
          className="role-chip more"
          aria-haspopup="dialog"
          aria-expanded={pop !== null}
          aria-label={t('showAllRoles')}
          onClick={(e) => {
            e.stopPropagation();
            setPop((cur) => (cur ? null : e.currentTarget));
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          +{formatNumber(rest, lang)}
        </button>
      )}
      {pop && (
        <Popover
          anchor={pop}
          onClose={() => setPop(null)}
          label={`${t('rolesOf')} ${ownerName ?? ''}`.trim()}
          className="role-pop"
        >
          <h4>
            <span>{`${t('rolesOf')} ${ownerName ?? ''}`.trim()}</span>
            <span className="pop-count">
              {formatNumber(allRoles.length, lang)} {t('rolesCount')}
            </span>
          </h4>
          <div className="pop-list">
            {allRoles.map((g) => (
              <div key={g.id} className="pop-item" style={{ '--rc': colorOf(g) } as CSSProperties}>
                <i className="ini">
                  {iconOf(g) ? <img src={iconOf(g)} alt="" /> : rankInitial(g.name)}
                </i>
                <span className="nm">{cleanRoleName(g.name)}</span>
                {g.id === defaultGroupId && <span className="tag">{t('defaultRoleTag')}</span>}
              </div>
            ))}
          </div>
        </Popover>
      )}
    </span>
  );
}

interface ChannelGroupBadgeProps {
  group?: Group;
  groupIcons?: Record<number, string>;
  sortedGroups?: Group[];
}

/** The role a person has inside one channel (channel group). */
export function ChannelGroupBadge({ group, groupIcons = {}, sortedGroups }: ChannelGroupBadgeProps) {
  const { t } = useSettings();
  if (!group) return null;
  const label = `${t('channelRole')}: ${group.name}`;
  const icon = groupIconSrc(groupIcons, group.iconId);
  return (
    <span className="chg-badge" title={label} aria-label={label} style={{ background: roleColor(group, sortedGroups) }}>
      {icon ? <img src={icon} alt="" /> : rankInitial(group.name)}
    </span>
  );
}

/** Talk power state: priority speaker, allowed to talk, and a pending talk request. */
export function TalkPowerFlags({ client }: { client: Client }) {
  const { t } = useSettings();
  return (
    <>
      {client.isPrioritySpeaker && (
        <Star size={13} className="tp-flag priority" aria-label={t('prioritySpeaker')} />
      )}
      {client.isTalker && <Mic size={13} className="tp-flag talker" aria-label={t('talker')} />}
      {client.talkPowerRequest && (
        <span
          className="tp-request"
          title={client.talkPowerRequestMessage ? `${t('talkRequested')}: ${client.talkPowerRequestMessage}` : t('talkRequested')}
          aria-label={t('talkRequested')}
        >
          <Hand size={13} />
        </span>
      )}
    </>
  );
}

interface RoleColorSwatchesProps {
  roleName: string;
  /** The colour shown now (override or the role's default token). */
  current?: string;
  onPick: (color: string) => void;
  /** Grid of rounded squares with the role initial (profile popover, admin panel), or the modal's circles. */
  grid?: boolean;
}

/** The six role colour tokens (--role-1..6) of the current theme. */
export function RoleColorSwatches({ roleName, current, onPick, grid = true }: RoleColorSwatchesProps) {
  const { t } = useSettings();
  const initial = rankInitial(roleName);
  return (
    <div className={grid ? 'role-swatches' : 'swatch-row'}>
      {ROLE_COLOR_TOKENS.map((token, i) => (
        <button
          key={token}
          type="button"
          className={`${grid ? 'role-swatch' : 'swatch'}${current === token ? ' on' : ''}`}
          style={{ background: token }}
          aria-label={`${t('roleColor')} ${formatNumber(i + 1, 'en')}`}
          aria-pressed={current === token}
          onClick={() => onPick(token)}
        >
          {grid ? initial : null}
        </button>
      ))}
    </div>
  );
}
