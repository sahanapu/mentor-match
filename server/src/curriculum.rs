//! Skill tracks, quizzes and badges. TASK-051. Placement badges come from TASK-046.

use crate::not_built;
use spacetimedb::{ReducerContext, SpacetimeType, Timestamp, ViewContext};

/// What a badge was earned for.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum BadgeKind {
    TrackComplete,
    CompetitionPlacement,
}

/// A short course that ends in a badge.
#[spacetimedb::table(accessor = track, public)]
pub struct Track {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    pub title: String,
    pub field: String,
    pub description: String,
    pub created_at: Timestamp,
}

/// One lesson in a track, written in Markdown.
#[spacetimedb::table(accessor = track_module, public)]
pub struct TrackModule {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub track_id: u64,
    pub position: u32,
    pub title: String,
    pub content_md: String,
    pub created_at: Timestamp,
}

/// A quiz question with its answer. Private: clients read `quiz_prompts` instead.
#[spacetimedb::table(accessor = quiz_question)]
pub struct QuizQuestion {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub module_id: u64,
    pub prompt: String,
    pub choices: Vec<String>,
    pub correct_index: u8,
    pub created_at: Timestamp,
}

/// One try at a module's quiz. Private.
#[spacetimedb::table(accessor = quiz_attempt)]
pub struct QuizAttempt {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub module_id: u64,
    #[index(btree)]
    pub student_id: u64,
    /// Percent correct, 0-100.
    pub score: u8,
    pub passed: bool,
    pub created_at: Timestamp,
}

/// Proof of a finished track or a competition placement.
#[spacetimedb::table(accessor = badge, public)]
pub struct Badge {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    pub kind: BadgeKind,
    /// The track or competition id, depending on `kind`.
    pub ref_id: u64,
    pub label: String,
    pub awarded_at: Timestamp,
}

/// A quiz question without its answer.
#[derive(SpacetimeType)]
pub struct QuizPrompt {
    pub id: u64,
    pub module_id: u64,
    pub prompt: String,
    pub choices: Vec<String>,
}

/// Grade a quiz. TASK-051: 80% passes; the last module passed awards the track badge once.
#[spacetimedb::reducer]
pub fn submit_quiz(ctx: &ReducerContext, module_id: u64, answers: Vec<u8>) -> Result<(), String> {
    not_built("TASK-051")
}

/// Add a track. TASK-051: Admin, audit logged.
#[spacetimedb::reducer]
pub fn admin_create_track(
    ctx: &ReducerContext,
    title: String,
    field: String,
    description: String,
) -> Result<(), String> {
    not_built("TASK-051")
}

/// Add a lesson to a track. TASK-051: Admin, audit logged.
#[spacetimedb::reducer]
pub fn admin_create_module(
    ctx: &ReducerContext,
    track_id: u64,
    position: u32,
    title: String,
    content_md: String,
) -> Result<(), String> {
    not_built("TASK-051")
}

/// Add a quiz question. TASK-051: Admin, audit logged; `correct_index` is inside `choices`.
#[spacetimedb::reducer]
pub fn admin_create_question(
    ctx: &ReducerContext,
    module_id: u64,
    prompt: String,
    choices: Vec<String>,
    correct_index: u8,
) -> Result<(), String> {
    not_built("TASK-051")
}

/// Quiz questions without answers, for signed-in users. TASK-051.
#[spacetimedb::view(accessor = quiz_prompts, public)]
pub fn quiz_prompts(ctx: &ViewContext) -> Vec<QuizPrompt> {
    Vec::new()
}

/// The caller's own quiz attempts, used to show progress. TASK-051.
#[spacetimedb::view(accessor = my_quiz_attempts, public)]
pub fn my_quiz_attempts(ctx: &ViewContext) -> Vec<QuizAttempt> {
    Vec::new()
}
