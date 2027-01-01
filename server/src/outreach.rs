use crate::admin::{audit, TargetKind};
use crate::auth::{require_ready, require_role, require_user, user_account, viewer, UserAccount};
use crate::moderation::inappropriate;
use crate::profiles::{profile, MeetingFormat};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};
use std::time::Duration;

const MAX_DRAFTS: usize = 50;
/// If the server stops in the middle of sending, the email can be handled again after this.
const SENDING_LIMIT: Duration = Duration::from_secs(10 * 60);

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

/// Review status is separate so existing drafts stay in the outbox.
#[spacetimedb::table(accessor = outreach_review)]
pub struct OutreachReview {
    #[primary_key]
    pub draft_id: u64,
    #[index(btree)]
    pub student_id: u64,
    #[index(btree)]
    pub sent: bool,
}

/// What an admin decided about an email waiting for review. `reason` is why it was turned down,
/// and is empty when it was approved. `sending` is true until the email service answers.
#[spacetimedb::table(accessor = mail_decision)]
pub struct MailDecision {
    #[primary_key]
    pub draft_id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub reason: String,
    pub sending: bool,
    pub updated: Timestamp,
}

/// The decisions on the caller's own emails.
#[spacetimedb::view(accessor = my_mail_decisions, public)]
pub fn my_mail_decisions(ctx: &ViewContext) -> Vec<MailDecision> {
    viewer(ctx)
        .map(|me| ctx.db.mail_decision().student_id().filter(me.id).collect())
        .unwrap_or_default()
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
    store_draft(ctx, professor_id, to_email, subject, body, false)
}

/// Save an email and ask an admin to review it. MentorshipMatch sends it once an admin approves.
#[spacetimedb::reducer]
pub fn submit_outreach_review(
    ctx: &ReducerContext,
    professor_id: u64,
    to_email: String,
    subject: String,
    body: String,
) -> Result<(), String> {
    store_draft(ctx, professor_id, to_email, subject, body, true)
}

fn store_draft(
    ctx: &ReducerContext,
    professor_id: u64,
    to_email: String,
    subject: String,
    body: String,
    review: bool,
) -> Result<(), String> {
    if inappropriate(&to_email) {
        return Err("Remove profanity or abusive language before continuing.".into());
    }
    // Once an admin approves it, a professor reads this, so there has to be a name behind it.
    let me = if review {
        require_ready(ctx, &[Role::Student])?
    } else {
        require_role(ctx, &[Role::Student])?
    };
    ctx.db
        .professor()
        .id()
        .find(professor_id)
        .ok_or("Professor not found.")?;
    if ctx.db.outreach_draft().student_id().filter(me.id).count() >= MAX_DRAFTS {
        return Err("Your outbox is full. Delete an old draft first.".into());
    }
    let draft = ctx.db.outreach_draft().insert(OutreachDraft {
        id: 0,
        student_id: me.id,
        professor_id,
        to_email: check::email(&to_email)?,
        subject: check::text("Subject", &subject, 1, 150)?,
        body: check::text("Message", &body, 20, 4_000)?,
        opened: false,
        created_at: ctx.timestamp,
    });
    if review {
        ctx.db.outreach_review().insert(OutreachReview {
            draft_id: draft.id,
            student_id: me.id,
            sent: false,
        });
    }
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
    if ctx.db.outreach_review().draft_id().find(draft_id).is_some() {
        return Err("Move this message to Outbox first.".into());
    }
    if inappropriate(&draft.to_email) || inappropriate(&draft.subject) || inappropriate(&draft.body)
    {
        return Err("This draft contains blocked language.".into());
    }
    draft.opened = true;
    ctx.db.outreach_draft().id().update(draft);
    Ok(())
}

/// Delete a draft, or an email that an admin already sent or turned down.
#[spacetimedb::reducer]
pub fn delete_draft(ctx: &ReducerContext, draft_id: u64) -> Result<(), String> {
    let draft = my_draft(ctx, draft_id)?;
    if let Some(review) = ctx.db.outreach_review().draft_id().find(draft.id) {
        let decision = ctx.db.mail_decision().draft_id().find(draft.id);
        let turned_down = decision.is_some_and(|decision| !decision.reason.is_empty());
        if !review.sent && !turned_down {
            return Err("MentorshipMatch is still reviewing this. Move it to Outbox first.".into());
        }
    }
    ctx.db.mail_decision().draft_id().delete(draft.id);
    ctx.db.outreach_review().draft_id().delete(draft.id);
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

/// Which of the caller's emails went to review, and which were sent.
#[spacetimedb::view(accessor = my_outreach_reviews, public)]
pub fn my_outreach_reviews(ctx: &ViewContext) -> Vec<OutreachReview> {
    viewer(ctx)
        .map(|me| {
            ctx.db
                .outreach_review()
                .student_id()
                .filter(me.id)
                .collect()
        })
        .unwrap_or_default()
}

/// Emails waiting for a decision. Empty for everyone but admins.
#[spacetimedb::view(accessor = admin_outreach_queue, public)]
pub fn admin_outreach_queue(ctx: &ViewContext) -> Vec<OutreachDraft> {
    if !viewer(ctx).is_some_and(|me| me.role == Role::Admin) {
        return Vec::new();
    }
    ctx.db
        .outreach_review()
        .sent()
        .filter(false)
        .filter(|review| {
            ctx.db
                .mail_decision()
                .draft_id()
                .find(review.draft_id)
                .is_none_or(|d| d.reason.is_empty())
        })
        .filter_map(|review| ctx.db.outreach_draft().id().find(review.draft_id))
        .collect()
}

/// Take an email back out of review, as long as no admin has decided on it.
#[spacetimedb::reducer]
pub fn withdraw_outreach_review(ctx: &ReducerContext, draft_id: u64) -> Result<(), String> {
    my_draft(ctx, draft_id)?;
    if ctx.db.mail_decision().draft_id().find(draft_id).is_some() {
        return Err("Review already processed.".into());
    }
    let review = ctx
        .db
        .outreach_review()
        .draft_id()
        .find(draft_id)
        .ok_or("Review not found.")?;
    if review.sent {
        return Err("MentorshipMatch already sent this email.".into());
    }
    ctx.db.outreach_review().draft_id().delete(draft_id);
    Ok(())
}

/// An email an admin can still decide on, and the admin who is asking.
fn pending(ctx: &ReducerContext, id: u64) -> Result<(UserAccount, OutreachDraft), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let review = ctx.db.outreach_review().draft_id().find(id);
    let decision = ctx.db.mail_decision().draft_id().find(id);
    let stuck = decision.as_ref().is_some_and(|decision| {
        decision.sending && decision.updated + SENDING_LIMIT < ctx.timestamp
    });
    if !review.is_some_and(|review| !review.sent) || (decision.is_some() && !stuck) {
        return Err("This email is already being handled.".into());
    }
    ctx.db.mail_decision().draft_id().delete(id);
    let draft = ctx.db.outreach_draft().id().find(id);
    Ok((admin, draft.ok_or("This email was deleted.")?))
}

/// Write an admin's decision about an email to the audit log, under the student who wrote it.
fn audit_email(ctx: &ReducerContext, admin_id: u64, action: &str, draft: &OutreachDraft) {
    let detail = format!("To {}: {}", draft.to_email, draft.subject);
    audit(
        ctx,
        admin_id,
        action,
        TargetKind::User,
        draft.student_id,
        detail,
    );
}

/// Turn an email down and tell the student why. Admins only.
#[spacetimedb::reducer]
pub fn reject_outreach(ctx: &ReducerContext, draft_id: u64, reason: String) -> Result<(), String> {
    let (admin, draft) = pending(ctx, draft_id)?;
    ctx.db.mail_decision().insert(MailDecision {
        draft_id,
        student_id: draft.student_id,
        reason: check::text("Reason", &reason, 1, 600)?,
        sending: false,
        updated: ctx.timestamp,
    });
    audit_email(ctx, admin.id, "Turned down email", &draft);
    Ok(())
}

/// Approve an email and send it. Admins only.
///
/// The decision is saved before sending, so two admins can't send it twice. If the email service
/// doesn't confirm, the decision is removed and the email goes back in the queue. The
/// professor's reply goes to the student's own address.
#[spacetimedb::procedure]
pub fn approve_outreach(
    ctx: &mut spacetimedb::ProcedureContext,
    draft_id: u64,
) -> Result<(), String> {
    let (Some(key), Some(from)) = (ctx.env.get("RESEND_API_KEY"), ctx.env.get("MAIL_FROM")) else {
        return Err(
            "Email isn't set up yet, so this can't be sent. See README, Server settings.".into(),
        );
    };
    let (admin, draft, reply_to) = ctx.with_tx(|tx| -> Result<_, String> {
        let (admin, draft) = pending(tx, draft_id)?;
        if inappropriate(&draft.to_email)
            || inappropriate(&draft.subject)
            || inappropriate(&draft.body)
        {
            return Err(
                "This email has blocked language. Turn it down and say what to fix.".into(),
            );
        }
        let student = tx.db.user_account().id().find(draft.student_id);
        let reply_to = student.ok_or("The student deleted their account.")?.email;
        tx.db.mail_decision().insert(MailDecision {
            draft_id,
            student_id: draft.student_id,
            reason: String::new(),
            sending: true,
            updated: tx.timestamp,
        });
        Ok((admin.id, draft, reply_to))
    })?;
    let body = serde_json::json!({
        "from": from,
        "to": [draft.to_email],
        "reply_to": reply_to,
        "subject": draft.subject,
        "text": draft.body,
    });
    let response = spacetimedb::http::Request::builder()
        .method("POST")
        .uri("https://api.resend.com/emails")
        .header("Authorization", format!("Bearer {key}"))
        .header("Content-Type", "application/json")
        .header(
            "Idempotency-Key",
            format!(
                "atria-{}-{draft_id}",
                draft.created_at.to_micros_since_unix_epoch()
            ),
        )
        .body(body.to_string())
        .ok()
        .and_then(|r| ctx.http.send(r).ok());
    let success = response.is_some_and(|r| r.status().is_success());
    ctx.with_tx(|tx| {
        if !success {
            tx.db.mail_decision().draft_id().delete(draft_id);
            return Err("The email service didn't accept this. Try again in a minute.".into());
        }
        if let Some(mut review) = tx.db.outreach_review().draft_id().find(draft_id) {
            review.sent = true;
            tx.db.outreach_review().draft_id().update(review);
        }
        if let Some(mut decision) = tx.db.mail_decision().draft_id().find(draft_id) {
            decision.sending = false;
            decision.updated = tx.timestamp;
            tx.db.mail_decision().draft_id().update(decision);
        }
        audit_email(tx, admin, "Sent email", &draft);
        Ok(())
    })
}
