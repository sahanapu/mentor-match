//! Skill tracks, quizzes and badges. TASK-051. Placement badges come from TASK-046.

use crate::admin::{audit, TargetKind};
use crate::auth::{require_role, viewer};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};
use std::collections::BTreeSet;

const PASS_PERCENT: usize = 80;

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

/// One lesson in a track. Plain text: a blank line starts a new paragraph.
#[spacetimedb::table(accessor = track_module, public)]
pub struct TrackModule {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub track_id: u64,
    pub position: u32,
    pub title: String,
    pub content: String,
    pub created_at: Timestamp,
    /// Lets `quiz_prompts` list every lesson: views can only read through an index.
    #[index(btree)]
    pub listed: bool,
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

/// Give someone a badge, unless they already have it.
pub fn award_badge(
    ctx: &ReducerContext,
    user_id: u64,
    kind: BadgeKind,
    ref_id: u64,
    label: String,
) {
    let mut owned = ctx.db.badge().user_id().filter(user_id);
    if owned.any(|badge| badge.kind == kind && badge.ref_id == ref_id) {
        return;
    }
    ctx.db.badge().insert(Badge {
        id: 0,
        user_id,
        kind,
        ref_id,
        label,
        awarded_at: ctx.timestamp,
    });
}

/// Percent of answers that are right, rounded down.
pub fn grade(correct: &[u8], answers: &[u8]) -> u8 {
    if correct.is_empty() {
        return 0;
    }
    let right = correct.iter().zip(answers).filter(|(a, b)| a == b).count();
    (100 * right / correct.len()) as u8
}

/// Grade a quiz on the server, so the answers never reach the browser. 80% passes, and
/// passing every lesson in a track earns its badge.
#[spacetimedb::reducer]
pub fn submit_quiz(ctx: &ReducerContext, module_id: u64, answers: Vec<u8>) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    let module = ctx
        .db
        .track_module()
        .id()
        .find(module_id)
        .ok_or("Lesson not found.")?;
    let mut questions: Vec<_> = ctx
        .db
        .quiz_question()
        .module_id()
        .filter(module_id)
        .collect();
    questions.sort_by_key(|question| question.id);
    if questions.is_empty() {
        return Err("This lesson has no quiz yet.".into());
    }
    if answers.len() != questions.len() {
        return Err("Answer every question.".into());
    }
    let correct: Vec<u8> = questions
        .iter()
        .map(|question| question.correct_index)
        .collect();
    let score = grade(&correct, &answers);
    ctx.db.quiz_attempt().insert(QuizAttempt {
        id: 0,
        module_id,
        student_id: me.id,
        score,
        passed: score as usize >= PASS_PERCENT,
        created_at: ctx.timestamp,
    });
    let passed: BTreeSet<u64> = ctx
        .db
        .quiz_attempt()
        .student_id()
        .filter(me.id)
        .filter(|attempt| attempt.passed)
        .map(|attempt| attempt.module_id)
        .collect();
    // A lesson without a quiz can't be passed, so it doesn't hold anyone back.
    let has_quiz = |lesson_id: u64| {
        let mut questions = ctx.db.quiz_question().module_id().filter(lesson_id);
        questions.next().is_some()
    };
    let lessons = ctx.db.track_module().track_id().filter(module.track_id);
    let mut lessons = lessons.filter(|lesson| has_quiz(lesson.id));
    if lessons.all(|lesson| passed.contains(&lesson.id)) {
        let track = ctx
            .db
            .track()
            .id()
            .find(module.track_id)
            .ok_or("Track not found.")?;
        award_badge(ctx, me.id, BadgeKind::TrackComplete, track.id, track.title);
    }
    Ok(())
}

/// Add a track.
#[spacetimedb::reducer]
pub fn admin_create_track(
    ctx: &ReducerContext,
    title: String,
    field: String,
    description: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let track = ctx.db.track().insert(Track {
        id: 0,
        title: check::text("Title", &title, 3, 80)?,
        field: check::text("Field", &field, 2, 60)?,
        description: check::text("Description", &description, 10, 500)?,
        created_at: ctx.timestamp,
    });
    audit(
        ctx,
        admin.id,
        "Created track",
        TargetKind::Track,
        track.id,
        track.title,
    );
    Ok(())
}

/// Correct a track.
#[spacetimedb::reducer]
pub fn admin_edit_track(
    ctx: &ReducerContext,
    track_id: u64,
    title: String,
    field: String,
    description: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let mut track = ctx
        .db
        .track()
        .id()
        .find(track_id)
        .ok_or("Track not found.")?;
    track.title = check::text("Title", &title, 3, 80)?;
    track.field = check::text("Field", &field, 2, 60)?;
    track.description = check::text("Description", &description, 10, 500)?;
    let title = track.title.clone();
    ctx.db.track().id().update(track);
    audit(
        ctx,
        admin.id,
        "Edited track",
        TargetKind::Track,
        track_id,
        title,
    );
    Ok(())
}

/// Correct a lesson.
#[spacetimedb::reducer]
pub fn admin_edit_module(
    ctx: &ReducerContext,
    module_id: u64,
    title: String,
    content: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let mut module = ctx
        .db
        .track_module()
        .id()
        .find(module_id)
        .ok_or("Lesson not found.")?;
    module.title = check::text("Title", &title, 3, 80)?;
    module.content = check::text("Lesson", &content, 20, 10_000)?;
    let title = module.title.clone();
    ctx.db.track_module().id().update(module);
    audit(
        ctx,
        admin.id,
        "Edited lesson",
        TargetKind::Lesson,
        module_id,
        title,
    );
    Ok(())
}

/// Add a lesson to the end of a track.
#[spacetimedb::reducer]
pub fn admin_create_module(
    ctx: &ReducerContext,
    track_id: u64,
    title: String,
    content: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    ctx.db
        .track()
        .id()
        .find(track_id)
        .ok_or("Track not found.")?;
    let lessons = ctx.db.track_module().track_id().filter(track_id);
    let position = lessons.map(|lesson| lesson.position).max().unwrap_or(0) + 1;
    let module = ctx.db.track_module().insert(TrackModule {
        id: 0,
        track_id,
        position,
        title: check::text("Title", &title, 3, 80)?,
        content: check::text("Lesson", &content, 20, 10_000)?,
        created_at: ctx.timestamp,
        listed: true,
    });
    audit(
        ctx,
        admin.id,
        "Added lesson",
        TargetKind::Track,
        track_id,
        module.title,
    );
    Ok(())
}

/// Add a quiz question to a lesson.
#[spacetimedb::reducer]
pub fn admin_create_question(
    ctx: &ReducerContext,
    module_id: u64,
    prompt: String,
    choices: Vec<String>,
    correct_index: u8,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let module = ctx
        .db
        .track_module()
        .id()
        .find(module_id)
        .ok_or("Lesson not found.")?;
    if !(2..=6).contains(&choices.len()) {
        return Err("Give 2 to 6 choices.".into());
    }
    if correct_index as usize >= choices.len() {
        return Err("Pick which choice is right.".into());
    }
    let choices = choices
        .iter()
        .map(|choice| check::text("Each choice", choice, 1, 200))
        .collect::<Result<Vec<_>, _>>()?;
    ctx.db.quiz_question().insert(QuizQuestion {
        id: 0,
        module_id,
        prompt: check::text("Question", &prompt, 5, 300)?,
        choices,
        correct_index,
        created_at: ctx.timestamp,
    });
    audit(
        ctx,
        admin.id,
        "Added quiz question",
        TargetKind::Track,
        module.track_id,
        module.title,
    );
    Ok(())
}

/// Quiz questions without their answers, for signed-in users.
#[spacetimedb::view(accessor = quiz_prompts, public)]
pub fn quiz_prompts(ctx: &ViewContext) -> Vec<QuizPrompt> {
    if viewer(ctx).is_none() {
        return Vec::new();
    }
    ctx.db
        .track_module()
        .listed()
        .filter(true)
        .flat_map(|module| ctx.db.quiz_question().module_id().filter(module.id))
        .map(|question| QuizPrompt {
            id: question.id,
            module_id: question.module_id,
            prompt: question.prompt,
            choices: question.choices,
        })
        .collect()
}

/// The caller's own quiz attempts, used to show progress.
#[spacetimedb::view(accessor = my_quiz_attempts, public)]
pub fn my_quiz_attempts(ctx: &ViewContext) -> Vec<QuizAttempt> {
    match viewer(ctx) {
        Some(me) => ctx.db.quiz_attempt().student_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}
