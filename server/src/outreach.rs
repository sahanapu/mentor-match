//! Outreach Hall: a directory of professors, saved people, and email drafts.
//!
//! Drafts are never sent from here. The student copies one into their own email app, so every
//! message to a professor really comes from the student.

use crate::auth::{require_role, require_user, viewer};
use crate::profiles::{profile, MeetingFormat};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

const MAX_DRAFTS: usize = 50;

/// A professor students can write to. Not a user: an admin adds these from public pages.
/// Private: read through `professors`, so the list is not open to scrapers.
#[spacetimedb::table(accessor = professor)]
#[derive(Clone)]
pub struct Professor {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    pub name: String,
    pub org: String,
    pub field: String,
    /// What they research, matched against interests.
    pub topic: String,
    /// Skills their work uses, separated by commas.
    pub skills: String,
    /// Career their students usually go into, matched against goals.
    pub career: String,
    pub bio: String,
    /// Their public work address. Empty when the admin has not added one.
    pub email: String,
    pub format: MeetingFormat,
    /// Lets the view list every row: views can only read through an index.
    #[index(btree)]
    pub listed: bool,
}

/// Mentors are users and professors are not, so an id alone is not enough.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum PersonKind {
    Mentor,
    Professor,
}

/// A mentor or professor someone bookmarked. Private.
#[spacetimedb::table(accessor = saved_person)]
pub struct SavedPerson {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    pub kind: PersonKind,
    pub target_id: u64,
}

/// An email a student is preparing for a professor. Private to the student.
#[spacetimedb::table(accessor = outreach_draft)]
pub struct OutreachDraft {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub professor_id: u64,
    pub to_email: String,
    pub subject: String,
    pub body: String,
    /// True once the student opened it in their email app.
    pub opened: bool,
    pub created_at: Timestamp,
}

/// Bookmark someone, or remove the bookmark.
#[spacetimedb::reducer]
pub fn set_saved(
    ctx: &ReducerContext,
    kind: PersonKind,
    target_id: u64,
    saved: bool,
) -> Result<(), String> {
    let me = require_user(ctx)?;
    let exists = match kind {
        PersonKind::Mentor => {
            let profile = ctx.db.profile().user_id().find(target_id);
            profile.is_some_and(|profile| profile.role == Role::Mentor)
        }
        PersonKind::Professor => ctx.db.professor().id().find(target_id).is_some(),
    };
    if !exists {
        return Err("Person not found.".into());
    }
    let old: Vec<_> = ctx.db.saved_person().user_id().filter(me.id).collect();
    for row in old
        .iter()
        .filter(|row| row.kind == kind && row.target_id == target_id)
    {
        ctx.db.saved_person().id().delete(row.id);
    }
    if saved {
        ctx.db.saved_person().insert(SavedPerson {
            id: 0,
            user_id: me.id,
            kind,
            target_id,
        });
    }
    Ok(())
}

/// Save an email draft to the caller's outbox.
#[spacetimedb::reducer]
pub fn save_draft(
    ctx: &ReducerContext,
    professor_id: u64,
    to_email: String,
    subject: String,
    body: String,
) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    ctx.db
        .professor()
        .id()
        .find(professor_id)
        .ok_or("Professor not found.")?;
    if ctx.db.outreach_draft().student_id().filter(me.id).count() >= MAX_DRAFTS {
        return Err("Your outbox is full. Delete an old draft first.".into());
    }
    ctx.db.outreach_draft().insert(OutreachDraft {
        id: 0,
        student_id: me.id,
        professor_id,
        to_email: check::email(&to_email)?,
        subject: check::text("Subject", &subject, 1, 150)?,
        body: check::text("Message", &body, 20, 4_000)?,
        opened: false,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// Load a draft and check that it belongs to the caller.
fn my_draft(ctx: &ReducerContext, draft_id: u64) -> Result<OutreachDraft, String> {
    let me = require_role(ctx, &[Role::Student])?;
    let draft = ctx
        .db
        .outreach_draft()
        .id()
        .find(draft_id)
        .ok_or("Draft not found.")?;
    if draft.student_id != me.id {
        return Err("That isn't your draft.".into());
    }
    Ok(draft)
}

/// Note that the student opened a draft in their email app.
#[spacetimedb::reducer]
pub fn mark_draft_opened(ctx: &ReducerContext, draft_id: u64) -> Result<(), String> {
    let mut draft = my_draft(ctx, draft_id)?;
    draft.opened = true;
    ctx.db.outreach_draft().id().update(draft);
    Ok(())
}

/// Delete a draft.
#[spacetimedb::reducer]
pub fn delete_draft(ctx: &ReducerContext, draft_id: u64) -> Result<(), String> {
    let draft = my_draft(ctx, draft_id)?;
    ctx.db.outreach_draft().id().delete(draft.id);
    Ok(())
}

/// The professor directory, for signed-in users.
#[spacetimedb::view(accessor = professors, public)]
pub fn professors(ctx: &ViewContext) -> Vec<Professor> {
    match viewer(ctx) {
        Some(_) => ctx.db.professor().listed().filter(true).collect(),
        None => Vec::new(),
    }
}

/// People the caller bookmarked.
#[spacetimedb::view(accessor = my_saved, public)]
pub fn my_saved(ctx: &ViewContext) -> Vec<SavedPerson> {
    match viewer(ctx) {
        Some(me) => ctx.db.saved_person().user_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}

/// The caller's own drafts.
#[spacetimedb::view(accessor = my_drafts, public)]
pub fn my_drafts(ctx: &ViewContext) -> Vec<OutreachDraft> {
    match viewer(ctx) {
        Some(me) => ctx.db.outreach_draft().student_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}
