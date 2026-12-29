import { Hand, Mic, Star } from 'lucide-react';
import { useSettings } from '../settings';
import type { Client, Group } from '../types';
import { clientRoles, rankInitial, roleColor } from '../lib/util';

interface RankBadgesProps {
  /** All server groups of the server (highest rank first). */
  groups: Group[];
  /** The group ids the person has. */
  groupIds: number[];
  /** The server's default group id (usually Guest); hidden when the person has other roles. */
  defaultGroupId?: number;
  /** Server group icons by icon id (data URLs). */
  groupIcons?: Record<number, string>;
  /** Sorted groups, used for the fallback role colour. */
  sortedGroups?: Group[];
  /** How many badges to show before the +N counter. */
  max?: number;
}

/** Role badges next to a name: the server's icon when one was downloaded, otherwise the
 *  first letter of the role on its colour. Shared by the classic list, the neo panel and
 *  the channel tree so every view shows the same roles. */
export function RankBadges({ groups, groupIds, defaultGroupId, groupIcons = {}, sortedGroups, max = 3 }: RankBadgesProps) {
  const roles = clientRoles(groupIds, groups, defaultGroupId);
  if (roles.length === 0) return null;
  return (
    <span className="rank-badges" title={roles.map((g) => g.name).join('، ')}>
      {roles.slice(0, max).map((g) => (
        <i key={g.id} style={{ background: roleColor(g, sortedGroups) }}>
          {g.iconId && groupIcons[g.iconId] ? <img src={groupIcons[g.iconId]} alt={g.name} /> : rankInitial(g.name)}
        </i>
      ))}
      {roles.length > max && <i className="more">+{roles.length - max}</i>}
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
  return (
    <span className="chg-badge" title={label} aria-label={label} style={{ background: roleColor(group, sortedGroups) }}>
      {group.iconId && groupIcons[group.iconId] ? <img src={groupIcons[group.iconId]} alt="" /> : rankInitial(group.name)}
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
