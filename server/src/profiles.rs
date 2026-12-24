//! Profiles, interests and who can see what. TASK-015.

use crate::{not_built, Level, Role, Visibility};
use spacetimedb::{ReducerContext, SpacetimeType, ViewContext};

/// The part of a profile that is safe for anyone to see.
#[spacetimedb::table(accessor = profile, public)]
pub struct Profile {
    #[primary_key]
    pub user_id: u64,
    pub display_name: String,
    pub headline: String,
    pub level: Level,
    pub field: String,
    pub org: String,
    pub role: Role,
    /// Average rating times ten (47 means 4.7). Zero means no reviews yet.
    pub avg_rating_x10: u16,
}

/// Profile text with a visibility setting. Private: read through `visible_profile_details`.
#[spacetimedb::table(accessor = profile_detail)]
pub struct ProfileDetail {
    #[primary_key]
    pub user_id: u64,
    pub bio: String,
    pub career_goals: String,
    pub bio_visibility: Visibility,
    pub goals_visibility: Visibility,
}

/// One interest name, stored once and shared by every profile that has it.
#[spacetimedb::table(accessor = interest, public)]
pub struct Interest {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[unique]
    pub name: String,
}

/// Links a profile to an interest (many to many).
#[spacetimedb::table(accessor = profile_interest, public)]
pub struct ProfileInterest {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    #[index(btree)]
    pub interest_id: u64,
}

/// Profile text the caller may read. A hidden field is `None`.
#[derive(SpacetimeType)]
pub struct VisibleProfileDetail {
    pub user_id: u64,
    pub bio: Option<String>,
    pub career_goals: Option<String>,
}

/// Edit the caller's profile. TASK-015: headline up to 80, bio 1,000, goals 500 characters.
#[spacetimedb::reducer]
#[allow(clippy::too_many_arguments)]
pub fn update_profile(
    ctx: &ReducerContext,
    headline: String,
    field: String,
    org: String,
    bio: String,
    career_goals: String,
    bio_visibility: Visibility,
    goals_visibility: Visibility,
) -> Result<(), String> {
    not_built("TASK-015")
}

/// Replace the caller's interests. TASK-015: 1-8 names, 2-40 characters each, lowercase,
/// no duplicates; create missing `interest` rows.
#[spacetimedb::reducer]
pub fn set_interests(ctx: &ReducerContext, names: Vec<String>) -> Result<(), String> {
    not_built("TASK-015")
}

/// Profile text the caller may see. TASK-015: private fields go only to the owner and to
/// mentors the student has requested.
#[spacetimedb::view(accessor = visible_profile_details, public)]
pub fn visible_profile_details(ctx: &ViewContext) -> Vec<VisibleProfileDetail> {
    Vec::new()
}
