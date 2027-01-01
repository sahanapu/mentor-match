//! Outreach Hub: discussions grouped by industry.

use crate::auth::{require_ready, require_user, viewer};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};
use std::time::Duration;

const DAY: Duration = Duration::from_secs(24 * 60 * 60);

/// A discussion. Private: read through `posts`, for signed-in users.
#[spacetimedb::table(accessor = forum_post)]
pub struct ForumPost {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub author_id: u64,
    /// The industry group, such as "Healthcare".
    pub field: String,
    pub title: String,
    pub body: String,
    pub created_at: Timestamp,
    /// Lets the view list every row: views can only read through an index.
    #[index(btree)]
    pub listed: bool,
}

/// A reply to a discussion.
#[spacetimedb::table(accessor = forum_reply)]
pub struct ForumReply {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub post_id: u64,
    #[index(btree)]
    pub author_id: u64,
    pub body: String,
    pub created_at: Timestamp,
}

/// Start a discussion.
#[spacetimedb::reducer]
pub fn create_post(
    ctx: &ReducerContext,
    field: String,
    title: String,
    body: String,
) -> Result<(), String> {
    let me = require_ready(ctx, &Role::ALL)?;
    let mine = ctx.db.forum_post().author_id().filter(me.id);
    let today = mine.filter(|post| ctx.timestamp < post.created_at + DAY);
    check::limit(today.count(), 10, "You can start 10 discussions a day.")?;
    ctx.db.forum_post().insert(ForumPost {
        id: 0,
        author_id: me.id,
        field: check::text("Industry", &field, 2, 60)?,
        title: check::text("Title", &title, 5, 120)?,
        body: check::text("Post", &body, 10, 2_000)?,
        created_at: ctx.timestamp,
        listed: true,
    });
    Ok(())
}

/// Reply to a discussion.
#[spacetimedb::reducer]
pub fn create_reply(ctx: &ReducerContext, post_id: u64, body: String) -> Result<(), String> {
    let me = require_ready(ctx, &Role::ALL)?;
    let mine = ctx.db.forum_reply().author_id().filter(me.id);
    let today = mine.filter(|reply| ctx.timestamp < reply.created_at + DAY);
    check::limit(today.count(), 100, "You can write 100 replies a day.")?;
    ctx.db
        .forum_post()
        .id()
        .find(post_id)
        .ok_or("Discussion not found.")?;
    ctx.db.forum_reply().insert(ForumReply {
        id: 0,
        post_id,
        author_id: me.id,
        body: check::text("Reply", &body, 1, 1_000)?,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// Delete one of the caller's own discussions and its replies.
#[spacetimedb::reducer]
pub fn delete_post(ctx: &ReducerContext, post_id: u64) -> Result<(), String> {
    let me = require_user(ctx)?;
    let post = ctx
        .db
        .forum_post()
        .id()
        .find(post_id)
        .ok_or("Discussion not found.")?;
    if post.author_id != me.id {
        return Err("That isn't your discussion.".into());
    }
    remove_post(ctx, post_id);
    Ok(())
}

/// Delete a discussion and its replies. Shared with the admin panel.
pub fn remove_post(ctx: &ReducerContext, post_id: u64) {
    let replies = ctx.db.forum_reply().post_id().filter(post_id);
    for reply in replies.collect::<Vec<_>>() {
        remove_reply(ctx, reply.id);
    }
    ctx.db.forum_post().id().delete(post_id);
}

/// Delete a reply and its likes.
pub fn remove_reply(ctx: &ReducerContext, reply_id: u64) {
    ctx.db.reply_like().reply_id().delete(reply_id);
    ctx.db.forum_reply().id().delete(reply_id);
}

/// One person's like on a reply. Private: others only see the count.
#[spacetimedb::table(accessor = reply_like)]
pub struct ReplyLike {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub reply_id: u64,
    #[index(btree)]
    pub user_id: u64,
}

/// Like a reply, or take the like back.
#[spacetimedb::reducer]
pub fn like_reply(ctx: &ReducerContext, reply_id: u64, liked: bool) -> Result<(), String> {
    let me = require_ready(ctx, &Role::ALL)?;
    ctx.db
        .forum_reply()
        .id()
        .find(reply_id)
        .ok_or("Reply not found.")?;
    let likes = ctx.db.reply_like();
    let old = likes
        .reply_id()
        .filter(reply_id)
        .find(|l| l.user_id == me.id);
    match (old, liked) {
        (None, true) => {
            likes.insert(ReplyLike {
                id: 0,
                reply_id,
                user_id: me.id,
            });
        }
        (Some(like), false) => {
            likes.id().delete(like.id);
        }
        _ => {}
    }
    Ok(())
}

/// How many people liked a reply, and whether the caller is one of them.
#[derive(SpacetimeType)]
pub struct ReplyLikes {
    pub reply_id: u64,
    pub count: u32,
    pub mine: bool,
}

/// Likes on every reply that has any, for signed-in users.
#[spacetimedb::view(accessor = reply_likes, public)]
pub fn reply_likes(ctx: &ViewContext) -> Vec<ReplyLikes> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    replies(ctx)
        .into_iter()
        .filter_map(|reply| {
            let likes = ctx.db.reply_like().reply_id().filter(reply.id);
            let people: Vec<u64> = likes.map(|like| like.user_id).collect();
            (!people.is_empty()).then(|| ReplyLikes {
                reply_id: reply.id,
                count: people.len() as u32,
                mine: people.contains(&me.id),
            })
        })
        .collect()
}

/// Every discussion, for signed-in users.
#[spacetimedb::view(accessor = posts, public)]
pub fn posts(ctx: &ViewContext) -> Vec<ForumPost> {
    match viewer(ctx) {
        Some(_) => ctx.db.forum_post().listed().filter(true).collect(),
        None => Vec::new(),
    }
}

/// Every reply, for signed-in users.
#[spacetimedb::view(accessor = replies, public)]
pub fn replies(ctx: &ViewContext) -> Vec<ForumReply> {
    posts(ctx)
        .into_iter()
        .flat_map(|post| ctx.db.forum_reply().post_id().filter(post.id))
        .collect()
}
