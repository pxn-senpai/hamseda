//! Converts tsclientlib's book into Hamseda's wire types.
//!
//! This part is pure (no network), so it can be unit-tested without a server.

use std::collections::HashMap;

use tsclientlib::data::{
	Channel as TsChannel, ChannelGroup, Client as TsClient, Connection, ServerGroup,
};
use tsclientlib::{ChannelGroupId, ChannelId, ClientId, ServerGroupId};
use tsproto_types::{ClientType, GroupNamingMode, GroupType};

use crate::protocol::{Channel, Client, Group, ServerInfo, Snapshot};

/// TeamSpeak uses channels named "[cspacer]Title" as visual separators.
/// Hamseda shows them as category headers, so the UI can tell them apart.
pub fn is_spacer(name: &str) -> bool {
	let lower = name.to_ascii_lowercase();
	lower.starts_with("[cspacer") || lower.starts_with("[rspacer") || lower.starts_with("[*spacer")
}

/// Where a group name is shown in the channel tree: 0 none, 1 before, 2 after.
fn naming_mode_of(mode: GroupNamingMode) -> u8 {
	match mode {
		GroupNamingMode::None => 0,
		GroupNamingMode::Before => 1,
		GroupNamingMode::After => 2,
	}
}

/// Keeps only groups a user can see on the sidebar (normal ones, not query or template groups).
pub fn visible_groups(groups: &HashMap<ServerGroupId, ServerGroup>) -> Vec<Group> {
	let mut out: Vec<Group> = groups
		.values()
		.filter(|g| is_normal_group(g))
		.map(|g| Group {
			id: g.id.0,
			name: g.name.clone(),
			sort_id: g.sort_id,
			icon_id: g.icon.0,
			naming_mode: naming_mode_of(g.naming_mode),
		})
		.collect();
	out.sort_by_key(|g| (g.sort_id, g.id));
	out
}

/// Channel groups are roles inside one channel. They use the same shape as server groups.
pub fn visible_channel_groups(groups: &HashMap<ChannelGroupId, ChannelGroup>) -> Vec<Group> {
	let mut out: Vec<Group> = groups
		.values()
		.filter(|g| is_normal_channel_group(g))
		.map(|g| Group {
			id: g.id.0,
			name: g.name.clone(),
			sort_id: g.sort_id,
			icon_id: g.icon.0,
			naming_mode: naming_mode_of(g.naming_mode),
		})
		.collect();
	out.sort_by_key(|g| (g.sort_id, g.id));
	out
}

fn is_normal_type(group_type: GroupType) -> bool {
	// TeamSpeak has three group types: regular (1), template (0) and query (2). The library
	// names them in different ways across versions, so instead of trusting one spelling we
	// drop the two kinds that are never a rank. Everything else is a group a member can have.
	let kind = format!("{group_type:?}").to_ascii_lowercase();
	!kind.contains("query") && !kind.contains("template")
}

pub fn is_normal_group(g: &ServerGroup) -> bool {
	is_normal_type(g.group_type)
}

pub fn is_normal_channel_group(g: &ChannelGroup) -> bool {
	is_normal_type(g.group_type)
}

/// Builds the full snapshot the UI renders. `own` is our own client id, if known.
pub fn build_snapshot(con: &Connection) -> Snapshot {
	let channels: Vec<Channel> = {
		// Channels are stored in a map; TeamSpeak's "order" is the id of the previous sibling.
		// Turn that chain into 0..n positions per parent.
		let mut by_parent: HashMap<ChannelId, Vec<&TsChannel>> = HashMap::new();
		for ch in con.channels.values() {
			by_parent.entry(ch.parent).or_default().push(ch);
		}
		let mut out = Vec::with_capacity(con.channels.len());
		for siblings in by_parent.values() {
			let ordered = order_siblings(siblings);
			for (i, ch) in ordered.into_iter().enumerate() {
				out.push(Channel {
					id: ch.id.0,
					parent_id: ch.parent.0,
					order: i as u32,
					name: ch.name.clone(),
					topic: ch.topic.clone().filter(|t| !t.is_empty()),
					max_clients: max_clients_of(ch),
					password: ch.has_password.unwrap_or(false),
					is_spacer: is_spacer(&ch.name),
					needed_talk_power: ch.needed_talk_power,
					forced_silence: ch.forced_silence,
				});
			}
		}
		out
	};

	let clients: Vec<Client> = con
		.clients
		.values()
		.map(|c| to_client(c, con.own_client))
		.collect();

	Snapshot {
		self_id: con.own_client.0,
		server: ServerInfo {
			name: con.server.name.clone(),
			welcome: con.server.welcome_message.clone(),
			version: con.server.version.clone(),
			default_server_group: con.server.default_server_group.0,
			default_channel_group: con.server.default_channel_group.0,
			default_channel_admin_group: con
				.server
				.optional_data
				.as_ref()
				.map(|d| d.default_channel_admin_group.0)
				.unwrap_or(0),
		},
		groups: visible_groups(&con.server_groups),
		channel_groups: visible_channel_groups(&con.channel_groups),
		channels,
		clients,
	}
}

fn to_client(c: &TsClient, own: ClientId) -> Client {
	Client {
		id: c.id.0,
		channel_id: c.channel.0,
		nickname: c.name.clone(),
		input_muted: c.input_muted,
		output_muted: c.output_muted,
		away: c.away_message.is_some(),
		away_message: c.away_message.clone().filter(|m| !m.is_empty()),
		group_ids: c.server_groups.iter().map(|g| g.0).collect(),
		channel_group_id: c.channel_group.0,
		channel_group_inherited_channel_id: c.inherited_channel_group_from_channel.0,
		database_id: c.database_id.0,
		talk_power: c.talk_power,
		is_talker: c.talk_power_granted,
		talk_power_request: c.talk_power_request.is_some(),
		talk_power_request_message: c
			.talk_power_request
			.as_ref()
			.map(|r| r.message.clone())
			.filter(|m| !m.is_empty()),
		is_priority_speaker: c.is_priority_speaker,
		is_self: c.id == own,
		is_query: matches!(c.client_type, ClientType::Query { .. }),
		avatar_key: c.uid.as_ref().map(|u| u.as_avatar()).unwrap_or_default(),
	}
}

/// Walks the "previous sibling" chain. A broken chain is kept at the end, so nothing disappears.
fn order_siblings<'a>(siblings: &[&'a TsChannel]) -> Vec<&'a TsChannel> {
	let by_prev: HashMap<ChannelId, &TsChannel> = siblings.iter().map(|c| (c.order, *c)).collect();
	let mut out = Vec::with_capacity(siblings.len());
	let mut seen = std::collections::HashSet::new();
	let mut prev = ChannelId(0);
	while let Some(next) = by_prev.get(&prev) {
		if !seen.insert(next.id) {
			break; // cycle guard
		}
		out.push(*next);
		prev = next.id;
	}
	for ch in siblings {
		if !seen.contains(&ch.id) {
			out.push(*ch);
		}
	}
	out
}

fn max_clients_of(ch: &TsChannel) -> Option<u16> {
	// tsclientlib stores MaxClients as an enum; only a finite limit is shown in the UI.
	match ch.max_clients {
		Some(tsclientlib::MaxClients::Limited(n)) => Some(n),
		_ => None,
	}
}

#[cfg(test)]
mod tests {
	use super::*;
	use tsproto_types::IconId;

	fn server_group(id: u64, name: &str, sort_id: i32, icon: u32, group_type: GroupType) -> ServerGroup {
		ServerGroup {
			id: ServerGroupId(id),
			name: name.to_owned(),
			group_type,
			icon: IconId(icon),
			is_permanent: true,
			sort_id,
			naming_mode: GroupNamingMode::None,
			needed_modify_power: 50,
			needed_member_add_power: 50,
			needed_member_remove_power: Some(50),
		}
	}

	fn channel_group(id: u64, name: &str, sort_id: i32, icon: u32, group_type: GroupType) -> ChannelGroup {
		ChannelGroup {
			id: ChannelGroupId(id),
			name: name.to_owned(),
			group_type,
			icon: IconId(icon),
			is_permanent: true,
			sort_id,
			naming_mode: GroupNamingMode::After,
			needed_modify_power: 50,
			needed_member_add_power: 50,
			needed_member_remove_power: None,
		}
	}

	#[test]
	fn spacer_names_are_detected() {
		assert!(is_spacer("[cspacer]Games"));
		assert!(is_spacer("[*spacer1]"));
		assert!(is_spacer("[RSPACER]"));
		assert!(!is_spacer("Lobby"));
		assert!(!is_spacer("spacer talk"));
	}

	#[test]
	fn group_ids_are_plain_numbers() {
		// Guards the conversion used everywhere in the UI.
		let id = tsclientlib::ServerGroupId(7);
		assert_eq!(id.0, 7);
	}

	#[test]
	fn normal_groups_keep_regular_and_drop_query_and_template() {
		assert!(is_normal_group(&server_group(1, "Admin", 1, 0, GroupType::Regular)));
		assert!(!is_normal_group(&server_group(2, "Query", 2, 0, GroupType::Query)));
		assert!(!is_normal_group(&server_group(3, "Template", 3, 0, GroupType::Template)));
	}

	#[test]
	fn visible_groups_are_sorted_and_keep_icon_and_naming_mode() {
		let mut groups = HashMap::new();
		groups.insert(ServerGroupId(9), server_group(9, "Guest", 70, 0, GroupType::Regular));
		groups.insert(ServerGroupId(7), server_group(7, "Admin", 1, 0, GroupType::Regular));
		groups.insert(ServerGroupId(4), server_group(4, "Moderator", 20, 42, GroupType::Regular));
		groups.insert(ServerGroupId(2), server_group(2, "Query", 0, 0, GroupType::Query));
		groups.insert(ServerGroupId(3), server_group(3, "Template", 0, 0, GroupType::Template));

		let visible = visible_groups(&groups);
		let ids: Vec<u64> = visible.iter().map(|g| g.id).collect();
		assert_eq!(ids, vec![7, 4, 9], "lower sort id first, query/template dropped");
		assert_eq!(visible[1].icon_id, 42);
		assert_eq!(visible[1].naming_mode, 0);
		// Groups without an icon are still roles: the icon is only decoration.
		assert_eq!(visible[0].icon_id, 0);
	}

	#[test]
	fn visible_groups_keep_the_default_group_with_the_lowest_sort_id() {
		// TeamSpeak puts every client in the default group (Guest) and gives it the lowest
		// sort id. The core keeps it in the list so the UI can show it for guest-only members
		// and hide it for members with explicit roles.
		let mut groups = HashMap::new();
		groups.insert(ServerGroupId(8), server_group(8, "Guest", 0, 0, GroupType::Regular));
		groups.insert(ServerGroupId(1), server_group(1, "Admin", 1, 0, GroupType::Regular));
		groups.insert(ServerGroupId(2), server_group(2, "Moderator", 2, 0, GroupType::Regular));

		let visible = visible_groups(&groups);
		let ids: Vec<u64> = visible.iter().map(|g| g.id).collect();
		assert_eq!(ids, vec![8, 1, 2], "raw order follows sort id; Guest is not dropped");
		assert_eq!(visible[0].name, "Guest");
	}

	#[test]
	fn visible_channel_groups_keep_regular_groups_and_naming_mode() {
		let mut groups = HashMap::new();
		groups.insert(ChannelGroupId(5), channel_group(5, "Channel Admin", 0, 100, GroupType::Regular));
		groups.insert(ChannelGroupId(6), channel_group(6, "Operator", 1, 0, GroupType::Regular));
		groups.insert(ChannelGroupId(7), channel_group(7, "Query", 2, 0, GroupType::Query));

		let visible = visible_channel_groups(&groups);
		let ids: Vec<u64> = visible.iter().map(|g| g.id).collect();
		assert_eq!(ids, vec![5, 6]);
		assert_eq!(visible[0].icon_id, 100);
		assert_eq!(visible[0].naming_mode, 2);
		assert_eq!(visible[1].icon_id, 0);
	}
}
