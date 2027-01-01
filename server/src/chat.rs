//! Live chat between an accepted student and mentor. TASK-034.

use crate::auth::{require_user, viewer};
use crate::check;
use crate::requests::{mentor_request, requests_of, RequestStatus};
use spacetimedb::{ReducerContext, Table, Timestamp, ViewContext};

/// One chat message. Private: seen by the two people on the request.
#[spacetimedb::table(accessor = message)]
pub struct Message {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub request_id: u64,
    pub sender_id: u64,
    pub body: String,
    pub sent_at: Timestamp,
}

/// Send a message to the other person in an accepted mentorship.
#[spacetimedb::reducer]
pub fn send_message(ctx: &ReducerContext, request_id: u64, body: String) -> Result<(), String> {
    let me = require_user(ctx)?;
    let request = ctx
        .db
        .mentor_request()
        .id()
        .find(request_id)
        .ok_or("Chat not found.")?;
    if !request.includes(me.id) {
        return Err("That isn't your chat.".into());
    }
    if request.status != RequestStatus::Accepted {
        return Err("You can only chat during an accepted mentorship.".into());
    }
    ctx.db.message().insert(Message {
        id: 0,
        request_id,
        sender_id: me.id,
        body: check::text("Message", &body, 1, 2_000)?,
        sent_at: ctx.timestamp,
    });
    Ok(())
}

/// When someone last read a chat, so the unread dot is the same on every device. Private.
#[spacetimedb::table(accessor = chat_seen)]
pub struct ChatSeen {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    /// The same key as `Message::request_id`.
    #[index(btree)]
    pub chat_id: u64,
    pub seen_at: Timestamp,
}

/// Whether this person is one of the two people in a chat.
fn in_chat(ctx: &ReducerContext, chat_id: u64, user_id: u64) -> bool {
    if chat_id & DIRECT != 0 {
        let chat = ctx.db.direct_chat().id().find(chat_id ^ DIRECT);
        return chat.is_some_and(|c| c.student_id == user_id || c.mentor_id == user_id);
    }
    let request = ctx.db.mentor_request().id().find(chat_id);
    request.is_some_and(|request| request.includes(user_id))
}

/// Note that the caller has read a chat up to now.
#[spacetimedb::reducer]
pub fn mark_chat_seen(ctx: &ReducerContext, chat_id: u64) -> Result<(), String> {
    let me = require_user(ctx)?;
    if !in_chat(ctx, chat_id, me.id) {
        return Err("That isn't your chat.".into());
    }
    let seen = ctx.db.chat_seen();
    let old = seen.user_id().filter(me.id).find(|s| s.chat_id == chat_id);
    if let Some(mut row) = old {
        row.seen_at = ctx.timestamp;
        seen.id().update(row);
    } else {
        seen.insert(ChatSeen {
            id: 0,
            user_id: me.id,
            chat_id,
            seen_at: ctx.timestamp,
        });
    }
    Ok(())
}

/// When the caller last read each of their chats.
#[spacetimedb::view(accessor = my_chats_seen, public)]
pub fn my_chats_seen(ctx: &ViewContext) -> Vec<ChatSeen> {
    match viewer(ctx) {
        Some(me) => ctx.db.chat_seen().user_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}

/// Messages in the caller's own chats.
#[spacetimedb::view(accessor = my_messages, public)]
pub fn my_messages(ctx: &ViewContext) -> Vec<Message> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    requests_of(ctx, me.id)
        .into_iter()
        .map(|r| r.id)
        .chain(my_direct_chats(ctx).into_iter().map(|c| DIRECT | c.id))
        .flat_map(|id| ctx.db.message().request_id().filter(id))
        .collect()
}

/// Direct chats share the message table with mentorships. This bit marks a message as belonging
/// to a direct chat, so the two kinds of id never mix.
pub const DIRECT: u64 = 1 << 63;

/// A conversation between a student and a mentor who have no mentorship yet.
#[spacetimedb::table(accessor = direct_chat)]
pub struct DirectChat {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub student_id: u64,
    #[index(btree)]
    pub mentor_id: u64,
}

/// The direct conversations the caller is part of.
#[spacetimedb::view(accessor = my_direct_chats, public)]
pub fn my_direct_chats(ctx: &ViewContext) -> Vec<DirectChat> {
    let Some(me) = viewer(ctx) else { return vec![] };
    ctx.db
        .direct_chat()
        .student_id()
        .filter(me.id)
        .chain(ctx.db.direct_chat().mentor_id().filter(me.id))
        .collect()
}

/// Message someone without a mentorship. Only a student can start the conversation.
#[spacetimedb::reducer]
pub fn send_direct(ctx: &ReducerContext, recipient_id: u64, body: String) -> Result<(), String> {
    use crate::auth::{require_ready, user_account, AccountStatus};
    use crate::profiles::profile;
    use crate::Role;
    let me = require_ready(ctx, &[Role::Student, Role::Mentor])?;
    let (student_id, mentor_id, role) = if me.role == Role::Student {
        (me.id, recipient_id, Role::Mentor)
    } else {
        (recipient_id, me.id, Role::Student)
    };
    if !ctx
        .db
        .user_account()
        .id()
        .find(recipient_id)
        .is_some_and(|u| u.role == role && u.status == AccountStatus::Active)
        || !ctx
            .db
            .profile()
            .user_id()
            .find(recipient_id)
            .is_some_and(|p| p.onboarded)
    {
        return Err("This member is unavailable.".into());
    }
    let body = check::text("Message", &body, 1, 2000)?;
    let chat = direct_thread(ctx, student_id, mentor_id, me.role == Role::Student)?;
    ctx.db.message().insert(Message {
        id: 0,
        request_id: DIRECT | chat.id,
        sender_id: me.id,
        body,
        sent_at: ctx.timestamp,
    });
    Ok(())
}

pub fn direct_thread(
    ctx: &ReducerContext,
    student_id: u64,
    mentor_id: u64,
    create: bool,
) -> Result<DirectChat, String> {
    let existing = ctx
        .db
        .direct_chat()
        .student_id()
        .filter(student_id)
        .find(|c| c.mentor_id == mentor_id);
    let chat = match existing {
        Some(row) => row,
        None if create => ctx.db.direct_chat().insert(DirectChat {
            id: 0,
            student_id,
            mentor_id,
        }),
        None => return Err("Students start direct conversations.".into()),
    };
    Ok(chat)
}
