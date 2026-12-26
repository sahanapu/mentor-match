//! A daily limit on AI drafts. TASK-026.
//!
//! The draft itself is written by `api/draft-request.ts`, which calls `use_draft` with the
//! student's own token first. So only signed-in students can spend our AI credit, and only
//! this much of it.

use crate::auth::require_role;
use crate::Role;
use spacetimedb::{ReducerContext, Table, TimeDuration, Timestamp};

pub const DRAFTS_PER_DAY: usize = 10;

/// One AI draft. Private. Rows older than a day are removed as the student makes new ones.
#[spacetimedb::table(accessor = draft_use)]
pub struct DraftUse {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub at: Timestamp,
}

/// Count one AI draft for this student, or refuse when today's are used up.
#[spacetimedb::reducer]
pub fn use_draft(ctx: &ReducerContext) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    let day_ago = ctx.timestamp - TimeDuration::from_micros(24 * 60 * 60 * 1_000_000);
    let uses: Vec<DraftUse> = ctx.db.draft_use().student_id().filter(me.id).collect();
    let (old, recent): (Vec<_>, Vec<_>) = uses.into_iter().partition(|used| used.at <= day_ago);
    if recent.len() >= DRAFTS_PER_DAY {
        return Err("You've used today's AI drafts. Write your own note.".into());
    }
    for used in old {
        ctx.db.draft_use().id().delete(used.id);
    }
    ctx.db.draft_use().insert(DraftUse {
        id: 0,
        student_id: me.id,
        at: ctx.timestamp,
    });
    Ok(())
}
