//! Small things to remember about a person: campus objectives they finished and alerts they
//! read. Kept here instead of in the browser, so they follow the person to every device.

use crate::auth::{require_user, viewer};
use crate::check;
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// The most rows one person can have. Only there to stop someone from filling the database.
const MAX_MARKS: usize = 5_000;

/// What a mark is about.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum MarkKind {
    Objective,
    AlertRead,
}

/// One finished objective or one read alert. Private.
#[spacetimedb::table(accessor = progress_mark)]
pub struct ProgressMark {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    pub kind: MarkKind,
    /// Such as "0-1" for an objective or "message12" for an alert.
    pub key: String,
    pub at: Timestamp,
}

/// Add marks. Ones that are already there stay as they are.
#[spacetimedb::reducer]
pub fn add_marks(ctx: &ReducerContext, kind: MarkKind, keys: Vec<String>) -> Result<(), String> {
    let me = require_user(ctx)?;
    if keys.len() > 500 {
        return Err("Too many at once.".into());
    }
    let mine = ctx.db.progress_mark().user_id().filter(me.id);
    let mut have: Vec<(MarkKind, String)> = mine.map(|mark| (mark.kind, mark.key)).collect();
    for key in keys {
        let mark = (kind, check::bounded("Key", &key, 1, 60)?);
        if have.contains(&mark) {
            continue;
        }
        check::limit(have.len(), MAX_MARKS, "There is no room for more.")?;
        ctx.db.progress_mark().insert(ProgressMark {
            id: 0,
            user_id: me.id,
            kind,
            key: mark.1.clone(),
            at: ctx.timestamp,
        });
        have.push(mark);
    }
    Ok(())
}

/// The caller's own marks.
#[spacetimedb::view(accessor = my_marks, public)]
pub fn my_marks(ctx: &ViewContext) -> Vec<ProgressMark> {
    match viewer(ctx) {
        Some(me) => ctx.db.progress_mark().user_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}
