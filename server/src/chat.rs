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

/// Messages in the caller's own chats.
#[spacetimedb::view(accessor = my_messages, public)]
pub fn my_messages(ctx: &ViewContext) -> Vec<Message> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    requests_of(ctx, me.id)
        .into_iter()
        .flat_map(|request| ctx.db.message().request_id().filter(request.id))
        .collect()
}
