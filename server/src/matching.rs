//! Ranked mentor recommendations. TASK-023.

use spacetimedb::{SpacetimeType, ViewContext};

/// One suggested mentor and why they were suggested.
#[derive(SpacetimeType)]
pub struct Recommendation {
    pub mentor_id: u64,
    pub score: u32,
    pub reason: String,
}

/// The caller's top 10 mentors, best first.
///
/// TASK-023: put the scoring in a pure function with `cargo test` cases. +3 per shared
/// interest, +2 same field, +2 accepting with room, +1 per 0.5 rating above 3.0, +1 if a slot
/// is open in the next 14 days. A view has no clock, so decide how to handle "14 days".
#[spacetimedb::view(accessor = mentor_recommendations, public)]
pub fn mentor_recommendations(ctx: &ViewContext) -> Vec<Recommendation> {
    Vec::new()
}
