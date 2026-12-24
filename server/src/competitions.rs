//! Competitions run by mentors and companies. TASK-046.

use crate::not_built;
use spacetimedb::{ReducerContext, SpacetimeType, Timestamp, ViewContext};

/// What the winner gets.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum PrizeKind {
    Internship,
    LabSpot,
    Other,
}

/// Where a competition stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum CompetitionStatus {
    Open,
    Judging,
    Closed,
}

/// A challenge students can enter.
#[spacetimedb::table(accessor = competition, public)]
pub struct Competition {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub host_id: u64,
    pub title: String,
    pub prompt: String,
    pub field: String,
    pub prize_kind: PrizeKind,
    pub prize_text: String,
    pub deadline: Timestamp,
    pub status: CompetitionStatus,
    pub created_at: Timestamp,
}

/// A student's entry. Private: seen by the student and the host.
#[spacetimedb::table(accessor = submission)]
pub struct Submission {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub competition_id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub link: String,
    pub summary: String,
    pub score: Option<u8>,
    pub placement: Option<u8>,
    pub created_at: Timestamp,
}

/// Start a competition. TASK-046: Mentor or Company; deadline in the future.
#[spacetimedb::reducer]
pub fn create_competition(
    ctx: &ReducerContext,
    title: String,
    prompt: String,
    field: String,
    prize_kind: PrizeKind,
    prize_text: String,
    deadline: Timestamp,
) -> Result<(), String> {
    not_built("TASK-046")
}

/// Close a competition and award placement badges to the top 3. TASK-046: host only.
#[spacetimedb::reducer]
pub fn close_competition(ctx: &ReducerContext, competition_id: u64) -> Result<(), String> {
    not_built("TASK-046")
}

/// Enter a competition. TASK-046: one per student, `https://` link, before the deadline.
#[spacetimedb::reducer]
pub fn submit_entry(
    ctx: &ReducerContext,
    competition_id: u64,
    link: String,
    summary: String,
) -> Result<(), String> {
    not_built("TASK-046")
}

/// Score an entry. TASK-046: host only.
#[spacetimedb::reducer]
pub fn score_submission(
    ctx: &ReducerContext,
    submission_id: u64,
    score: u8,
    placement: Option<u8>,
) -> Result<(), String> {
    not_built("TASK-046")
}

/// The caller's own entries. TASK-046.
#[spacetimedb::view(accessor = my_submissions, public)]
pub fn my_submissions(ctx: &ViewContext) -> Vec<Submission> {
    Vec::new()
}

/// Entries in competitions the caller hosts. TASK-046.
#[spacetimedb::view(accessor = host_submissions, public)]
pub fn host_submissions(ctx: &ViewContext) -> Vec<Submission> {
    Vec::new()
}
