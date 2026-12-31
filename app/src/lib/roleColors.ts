import { useSyncExternalStore } from 'react';
import type { Group } from '../types';
import { getRoleColorOverride, roleColorRevisionSnapshot, subscribeRoleColorChanges } from './tags';
import { roleColor } from './util';

/** Re-renders a component whenever a local role colour override changes anywhere in the app. */
export function useRoleColors(): number {
  return useSyncExternalStore(subscribeRoleColorChanges, roleColorRevisionSnapshot, () => 0);
}

/** The colour a role is shown with: this device's override when set, otherwise a stable pick. */
export function displayRoleColor(serverId: string, group: Group | undefined, sortedGroups?: Group[]): string | undefined {
  if (!group) return undefined;
  return getRoleColorOverride(serverId, group.id, group.name) ?? roleColor(group, sortedGroups);
}
