//! Mentor filters a person named and kept, so they are there on every device.

use crate::auth::{require_user, viewer};
use crate::check;
use spacetimedb::{ReducerContext, SpacetimeType, Table, ViewContext};

const MAX_FILTERS: usize = 30;

/// One part of a filter, such as "Format" with "Remote" and "Hybrid" picked.
#[derive(SpacetimeType, Clone, Debug, PartialEq)]
pub struct FilterGroup {
    pub name: String,
    pub picks: Vec<String>,
}

/// A named filter. Private.
#[spacetimedb::table(accessor = saved_filter)]
pub struct SavedFilter {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    pub name: String,
    pub groups: Vec<FilterGroup>,
}

/// Keep a filter. Using a name again replaces the old filter.
#[spacetimedb::reducer]
pub fn save_filter(
    ctx: &ReducerContext,
    name: String,
    groups: Vec<FilterGroup>,
) -> Result<(), String> {
    let me = require_user(ctx)?;
    let name = check::text("Name", &name, 1, 48)?;
    if groups.len() > 10 || groups.iter().any(|group| group.picks.len() > 100) {
        return Err("That filter is too long.".into());
    }
    for group in &groups {
        check::bounded("Filter", &group.name, 1, 40)?;
        for pick in &group.picks {
            check::bounded("Filter", pick, 1, 100)?;
        }
    }
    let rows = ctx.db.saved_filter();
    let mine: Vec<SavedFilter> = rows.user_id().filter(me.id).collect();
    if let Some(old) = mine.iter().find(|filter| filter.name == name) {
        rows.id().delete(old.id);
    } else {
        check::limit(mine.len(), MAX_FILTERS, "Delete a saved filter first.")?;
    }
    rows.insert(SavedFilter {
        id: 0,
        user_id: me.id,
        name,
        groups,
    });
    Ok(())
}

/// Delete one of the caller's filters.
#[spacetimedb::reducer]
pub fn remove_filter(ctx: &ReducerContext, id: u64) -> Result<(), String> {
    let me = require_user(ctx)?;
    let rows = ctx.db.saved_filter();
    if rows.id().find(id).is_none_or(|row| row.user_id != me.id) {
        return Err("Filter not found.".into());
    }
    rows.id().delete(id);
    Ok(())
}

/// The caller's own filters.
#[spacetimedb::view(accessor = my_saved_filters, public)]
pub fn my_saved_filters(ctx: &ViewContext) -> Vec<SavedFilter> {
    match viewer(ctx) {
        Some(me) => ctx.db.saved_filter().user_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}
