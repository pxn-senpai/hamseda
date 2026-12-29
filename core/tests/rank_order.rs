//! Checks the rank model the member list relies on: every regular server group is a role
//! (an icon is only decoration), groups are ordered by `sortid` (lower first), and a member
//! belongs to their most important role, not their last one.

use std::collections::HashMap;

use hamseda_core::snapshot::{is_normal_group, visible_channel_groups, visible_groups};
use tsclientlib::data::{ChannelGroup, ServerGroup};
use tsclientlib::{ChannelGroupId, ServerGroupId};
use tsproto_types::{GroupNamingMode, GroupType, IconId};

fn group(id: u64, name: &str, sort_id: i32, icon: u32, kind: GroupType) -> ServerGroup {
	ServerGroup {
		id: ServerGroupId(id),
		name: name.to_owned(),
		group_type: kind,
		icon: IconId(icon),
		is_permanent: true,
		sort_id,
		naming_mode: GroupNamingMode::None,
		needed_modify_power: 50,
		needed_member_add_power: 50,
		needed_member_remove_power: Some(50),
	}
}

fn channel_group(id: u64, name: &str, sort_id: i32, icon: u32, kind: GroupType) -> ChannelGroup {
	ChannelGroup {
		id: ChannelGroupId(id),
		name: name.to_owned(),
		group_type: kind,
		icon: IconId(icon),
		is_permanent: true,
		sort_id,
		naming_mode: GroupNamingMode::None,
		needed_modify_power: 50,
		needed_member_add_power: 50,
		needed_member_remove_power: Some(50),
	}
}

#[test]
fn a_member_belongs_to_their_highest_rank() {
	let mut groups = HashMap::new();
	groups.insert(ServerGroupId(7), group(7, "Admin", 1, 0, GroupType::Regular));
	groups.insert(ServerGroupId(9), group(9, "Guest", 70, 0, GroupType::Regular));
	groups.insert(ServerGroupId(4), group(4, "Moderator", 20, 0, GroupType::Regular));

	let order: Vec<u64> = visible_groups(&groups).iter().map(|g| g.id).collect();
	assert_eq!(order, vec![7, 4, 9], "highest rank first");

	let best = |member: &[u64]| order.iter().copied().find(|id| member.contains(id));
	// Two ranks: the highest must win, whatever order the server sends them in.
	assert_eq!(best(&[9, 7]), Some(7));
	assert_eq!(best(&[7, 9]), Some(7));
	// One rank still lands in its own section.
	assert_eq!(best(&[9]), Some(9));
	// A member with no known rank falls back to the online section.
	assert_eq!(best(&[999]), None);
}

#[test]
fn default_guest_group_has_the_lowest_sort_id_but_is_still_a_group() {
	// Like a real TeamSpeak server: Guest is the default group (sort id 0, lower id than
	// the roles created later), so raw sort id order puts it first. The UI uses
	// `defaultServerGroup` to treat it as a fallback instead of the highest rank.
	let mut groups = HashMap::new();
	groups.insert(ServerGroupId(8), group(8, "Guest", 0, 0, GroupType::Regular));
	groups.insert(ServerGroupId(1), group(1, "Admin", 1, 0, GroupType::Regular));
	groups.insert(ServerGroupId(4), group(4, "Moderator", 2, 0, GroupType::Regular));

	let visible = visible_groups(&groups);
	let order: Vec<u64> = visible.iter().map(|g| g.id).collect();
	assert_eq!(order, vec![8, 1, 4], "lower sort id first, Guest stays in the list");
	assert_eq!(visible[0].name, "Guest");
	assert_eq!(visible[1].name, "Admin");
	assert_eq!(visible[2].name, "Moderator");
}

#[test]
fn roles_without_icons_are_still_roles() {
	let mut groups = HashMap::new();
	groups.insert(ServerGroupId(1), group(1, "Admin", 1, 0, GroupType::Regular));
	groups.insert(ServerGroupId(2), group(2, "VIP", 2, 1234, GroupType::Regular));
	groups.insert(ServerGroupId(3), group(3, "Member", 3, 0, GroupType::Regular));

	let visible = visible_groups(&groups);
	assert_eq!(visible.len(), 3, "groups without icons must not be filtered out");
	assert_eq!(visible[0].name, "Admin");
	assert_eq!(visible[0].icon_id, 0);
	assert_eq!(visible[1].icon_id, 1234);
	assert_eq!(visible[2].name, "Member");
}

#[test]
fn query_and_template_groups_are_not_roles() {
	assert!(is_normal_group(&group(1, "Regular", 1, 0, GroupType::Regular)));
	assert!(!is_normal_group(&group(2, "Query", 1, 0, GroupType::Query)));
	assert!(!is_normal_group(&group(3, "Template", 1, 0, GroupType::Template)));

	let mut groups = HashMap::new();
	groups.insert(ServerGroupId(1), group(1, "Regular", 1, 0, GroupType::Regular));
	groups.insert(ServerGroupId(2), group(2, "Query", 0, 0, GroupType::Query));
	groups.insert(ServerGroupId(3), group(3, "Template", 0, 0, GroupType::Template));
	let ids: Vec<u64> = visible_groups(&groups).iter().map(|g| g.id).collect();
	assert_eq!(ids, vec![1]);
}

#[test]
fn channel_groups_are_ordered_like_server_groups() {
	let mut groups = HashMap::new();
	groups.insert(ChannelGroupId(5), channel_group(5, "Channel Admin", 0, 100, GroupType::Regular));
	groups.insert(ChannelGroupId(6), channel_group(6, "Operator", 1, 0, GroupType::Regular));
	groups.insert(ChannelGroupId(7), channel_group(7, "Query", 2, 0, GroupType::Query));
	let visible = visible_channel_groups(&groups);
	let ids: Vec<u64> = visible.iter().map(|g| g.id).collect();
	assert_eq!(ids, vec![5, 6]);
	assert_eq!(visible[0].icon_id, 100);
	assert_eq!(visible[1].icon_id, 0);
}
