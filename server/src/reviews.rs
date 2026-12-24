//! Reviews left after a session. TASK-036.

use crate::{not_built, Visibility};
use spacetimedb::{ReducerContext, Timestamp, ViewContext};

/// One person's review of the other after a session. Private: read through `visible_reviews`.
#[spacetimedb::table(accessor = review)]
pub struct Review {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub booking_id: u64,
    #[index(btree)]
    pub reviewer_id: u64,
    #[index(btree)]
    pub reviewee_id: u64,
    pub rating: u8,
    pub comment: String,
    pub visibility: Visibility,
    pub created_at: Timestamp,
}

/// Review the other person in a session. TASK-036: completed booking, caller is in it, one
/// review per side, rating 1-5; then update the reviewee's `avg_rating_x10`.
#[spacetimedb::reducer]
pub fn leave_review(
    ctx: &ReducerContext,
    booking_id: u64,
    rating: u8,
    comment: String,
    visibility: Visibility,
) -> Result<(), String> {
    not_built("TASK-036")
}

/// Public reviews, plus private ones the caller wrote or received. TASK-036.
#[spacetimedb::view(accessor = visible_reviews, public)]
pub fn visible_reviews(ctx: &ViewContext) -> Vec<Review> {
    Vec::new()
}
