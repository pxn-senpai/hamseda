//! Checks the rank model the member list relies on: every regular server group is a role
//! (an icon is only decoration), groups are ordered by `sortid` (lower first), and a member
//! belongs to their most important role, not their last one.

use std::collections::HashMap;

use hamseda_core::snapshot::{is_normal_group, visible_channel_groups, visible_groups};
use tsclientlib::data::{ChannelGroup, ServerGroup};
use tsclientlib::messages::s2c::InMessage;
use tsclientlib::{ChannelGroupId, ServerGroupId};
use tsproto_packets::packets::{Direction, Flags, OutPacket, PacketType};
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

/// Parses a raw server message the way tsclientlib does when a packet arrives.
fn parse_s2c(raw: &str) -> InMessage {
	let header = OutPacket::new_with_dir(Direction::S2C, Flags::empty(), PacketType::Command);
	let logger = slog::Logger::root(slog::Discard, slog::o!());
	InMessage::new(&logger, &header.header(), raw.as_bytes()).expect("message should parse")
}

#[test]
fn teaspeak_group_list_with_unknown_naming_mode_and_type_is_kept() {
	// TeaSpeak (and some other TS3 servers) sends a naming mode outside 0/1/2 (seen: 90)
	// and can send an unknown group type. One unknown value used to drop the whole
	// server group list, leaving every rank empty. The vendored parser falls back instead.
	let msg = parse_s2c(
		"notifyservergrouplist \
		 sgid=20 name=New\\sMember type=1 sortid=38 namemode=90 savedb=1 iconid=0 n_modifyp=75 n_member_addp=50 n_member_removep=50|\
		 sgid=341 name=Helper type=42 sortid=15 namemode=0 savedb=1 iconid=0 n_modifyp=75 n_member_addp=50 n_member_removep=50",
	);
	let InMessage::ServerGroupList(list) = msg else {
		panic!("expected a server group list");
	};
	let parts: Vec<_> = list.iter().collect();
	assert_eq!(parts.len(), 2, "both groups must survive parsing");
	assert_eq!(parts[0].server_group_id.0, 20);
	assert_eq!(parts[0].naming_mode, GroupNamingMode::None);
	assert_eq!(parts[1].group_type, GroupType::Regular);
	assert_eq!(parts[1].sort_id, 15);
}

#[test]
fn app_manifest_resolves_the_vendored_bookkeeping() {
	// The desktop app is built from src-tauri, which is its own workspace root: Cargo
	// ignores the [patch] in ../core/Cargo.toml unless src-tauri repeats it. Without the
	// patch the app links the crates.io ts-bookkeeping and TeaSpeak group lists vanish.
	let manifest = include_str!("../../src-tauri/Cargo.toml");
	assert!(
		manifest.contains("ts-bookkeeping = { path = \"../core/vendor/ts-bookkeeping\" }"),
		"src-tauri/Cargo.toml must patch ts-bookkeeping to the vendored copy"
	);
	let lock = include_str!("../../src-tauri/Cargo.lock");
	let block = lock
		.split("[[package]]")
		.find(|p| p.contains("name = \"ts-bookkeeping\""))
		.expect("ts-bookkeeping entry in src-tauri/Cargo.lock");
	assert!(
		!block.contains("source = \"registry"),
		"the app must not link the crates.io ts-bookkeeping"
	);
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
