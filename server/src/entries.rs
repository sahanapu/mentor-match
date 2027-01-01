//! A student's side of a competition: registering, the project they write, and bookmarks.

use crate::auth::{require_ready, require_role, require_user, viewer};
use crate::competitions::{
    competition, host_submissions, open_competition, submission, Submission,
};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// The caller's entry in a competition, if they registered.
fn entry_of(ctx: &ReducerContext, competition_id: u64, student_id: u64) -> Option<Submission> {
    let entries = ctx.db.submission().competition_id().filter(competition_id);
    entries
        .into_iter()
        .find(|entry| entry.student_id == student_id)
}

/// Sign up for a competition before the deadline.
#[spacetimedb::reducer]
pub fn register_entry(ctx: &ReducerContext, competition_id: u64) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Student])?;
    open_competition(ctx, competition_id)?;
    if entry_of(ctx, competition_id, me.id).is_some() {
        return Err("You already registered.".into());
    }
    ctx.db.submission().insert(Submission {
        id: 0,
        competition_id,
        student_id: me.id,
        link: None,
        summary: String::new(),
        score: None,
        feedback: String::new(),
        selected: false,
        placement: None,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// A question from the brief, and the student's answer to it.
#[derive(SpacetimeType, Clone, Debug, PartialEq)]
pub struct EntryAnswer {
    pub question: String,
    pub answer: String,
}

/// Everything the project form sends.
#[derive(SpacetimeType, Clone)]
pub struct ProjectInput {
    pub title: String,
    pub link: String,
    pub summary: String,
    /// A second link some briefs ask for, such as a video. Empty when there is none.
    pub evidence: String,
    pub answers: Vec<EntryAnswer>,
}

/// The project behind an entry. It saves while the student writes, so they can finish it on
/// another device. The host sees it once it is handed in.
#[spacetimedb::table(accessor = entry_project)]
#[derive(Clone)]
pub struct EntryProject {
    #[primary_key]
    pub submission_id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub title: String,
    pub link: String,
    pub summary: String,
    pub evidence: String,
    pub answers: Vec<EntryAnswer>,
    pub saved_at: Timestamp,
}

/// Find the caller's entry in an open competition, if they have not handed it in yet.
fn unfinished_entry(ctx: &ReducerContext, competition_id: u64) -> Result<Submission, String> {
    let me = require_role(ctx, &[Role::Student])?;
    open_competition(ctx, competition_id)?;
    let entry = entry_of(ctx, competition_id, me.id).ok_or("Register first.")?;
    if entry.link.is_some() {
        return Err("You already submitted a project.".into());
    }
    Ok(entry)
}

/// Check the size and wording of a project, and save it. Fields may still be empty.
fn save_project(
    ctx: &ReducerContext,
    entry: &Submission,
    input: ProjectInput,
) -> Result<EntryProject, String> {
    if input.answers.len() > 10 {
        return Err("Answer up to 10 questions.".into());
    }
    let mut answers = Vec::new();
    for row in &input.answers {
        answers.push(EntryAnswer {
            question: check::text("Question", &row.question, 1, 300)?,
            answer: check::text("Answer", &row.answer, 0, 1_200)?,
        });
    }
    let project = EntryProject {
        submission_id: entry.id,
        student_id: entry.student_id,
        title: check::text("Title", &input.title, 0, 100)?,
        link: check::bounded("Project link", &input.link, 0, 500)?,
        summary: check::text("Summary", &input.summary, 0, 1_500)?,
        evidence: check::bounded("Second link", &input.evidence, 0, 500)?,
        answers,
        saved_at: ctx.timestamp,
    };
    ctx.db.entry_project().submission_id().delete(entry.id);
    Ok(ctx.db.entry_project().insert(project))
}

/// Keep an unfinished project. The form calls this while the student types.
#[spacetimedb::reducer]
pub fn save_entry_draft(
    ctx: &ReducerContext,
    competition_id: u64,
    input: ProjectInput,
) -> Result<(), String> {
    let entry = unfinished_entry(ctx, competition_id)?;
    save_project(ctx, &entry, input)?;
    Ok(())
}

/// Hand in a project. One entry per student, and it can't be changed after.
#[spacetimedb::reducer]
pub fn submit_entry(
    ctx: &ReducerContext,
    competition_id: u64,
    input: ProjectInput,
) -> Result<(), String> {
    let mut entry = unfinished_entry(ctx, competition_id)?;
    let project = save_project(ctx, &entry, input)?;
    check::bounded("Title", &project.title, 1, 100)?;
    check::bounded("Summary", &project.summary, 10, 1_500)?;
    if !project.evidence.is_empty() {
        check::https_link("Second link", &project.evidence)?;
    }
    if project.answers.iter().any(|row| row.answer.is_empty()) {
        return Err("Answer every question.".into());
    }
    entry.link = Some(check::https_link("Project link", &project.link)?);
    entry.summary = format!("{}\n\n{}", project.title, project.summary);
    ctx.db.submission().id().update(entry);
    Ok(())
}

/// Projects the caller may read: their own, and handed-in ones they host or judge.
#[spacetimedb::view(accessor = entry_projects, public)]
pub fn entry_projects(ctx: &ViewContext) -> Vec<EntryProject> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    let to_score = host_submissions(ctx)
        .into_iter()
        .filter(|entry| entry.link.is_some())
        .filter_map(|entry| ctx.db.entry_project().submission_id().find(entry.id));
    let own = ctx.db.entry_project().student_id().filter(me.id);
    own.chain(to_score).collect()
}

/// Delete an entry and its project.
pub fn remove_entry(ctx: &ReducerContext, submission_id: u64) {
    ctx.db.entry_project().submission_id().delete(submission_id);
    ctx.db.submission().id().delete(submission_id);
}

/// A competition someone bookmarked. Private.
#[spacetimedb::table(accessor = saved_competition)]
pub struct SavedCompetition {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    #[index(btree)]
    pub competition_id: u64,
}

/// Bookmark a competition, or remove the bookmark.
#[spacetimedb::reducer]
pub fn save_competition(
    ctx: &ReducerContext,
    competition_id: u64,
    saved: bool,
) -> Result<(), String> {
    let me = require_user(ctx)?;
    ctx.db
        .competition()
        .id()
        .find(competition_id)
        .ok_or("Competition not found.")?;
    let rows = ctx.db.saved_competition();
    let old = rows
        .user_id()
        .filter(me.id)
        .find(|row| row.competition_id == competition_id);
    match (old, saved) {
        (None, true) => {
            rows.insert(SavedCompetition {
                id: 0,
                user_id: me.id,
                competition_id,
            });
        }
        (Some(row), false) => {
            rows.id().delete(row.id);
        }
        _ => {}
    }
    Ok(())
}

/// The caller's bookmarked competitions.
#[spacetimedb::view(accessor = my_saved_competitions, public)]
pub fn my_saved_competitions(ctx: &ViewContext) -> Vec<SavedCompetition> {
    match viewer(ctx) {
        Some(me) => ctx.db.saved_competition().user_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}
