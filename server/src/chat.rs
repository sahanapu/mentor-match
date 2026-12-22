//! Live chat between an accepted student and mentor. TASK-034.

use crate::not_built;
use spacetimedb::{ReducerContext, Timestamp, ViewContext};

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

/// Send a message. TASK-034: accepted request, caller is in it, 1-2,000 characters.
#[spacetimedb::reducer]
pub fn send_message(ctx: &ReducerContext, request_id: u64, body: String) -> Result<(), String> {
    not_built("TASK-034")
}

/// Messages in the caller's own conversations. TASK-034.
#[spacetimedb::view(accessor = my_messages, public)]
pub fn my_messages(ctx: &ViewContext) -> Vec<Message> {
    Vec::new()
}
