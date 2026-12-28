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

#[spacetimedb::view(accessor = my_mail_decisions, public)]
pub fn my_mail_decisions(ctx: &ViewContext) -> Vec<MailDecision> {
    viewer(ctx)
        .map(|me| ctx.db.mail_decision().student_id().filter(me.id).collect())
        .unwrap_or_default()
}

fn inappropriate(text: &str) -> bool {
    use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};
    let mut normalized = String::new();
    for ch in text.nfkd().flat_map(char::to_lowercase) {
        if is_combining_mark(ch) {
            continue;
        }
        normalized.push(match ch {
            '1' | '!' | 'і' | 'ı' | '|' => 'i',
            '0' | 'ο' | 'о' => 'o',
            '3' | 'е' => 'e',
            '4' | '@' | 'а' => 'a',
            '$' | '5' | 'ѕ' => 's',
            '7' | '+' => 't',
            '8' => 'b',
            'υ' => 'u',
            'с' => 'c',
            'к' => 'k',
            'х' => 'x',
            'a'..='z' | '*' => ch,
            _ => ' ',
        });
    }
    if normalized.contains("***") {
        return true;
    }
    contains_blocked_words(&normalized) || contains_blocked_words(&text.to_lowercase())
}

fn contains_blocked_words(text: &str) -> bool {
    let terms: Vec<_> = include_str!("../assets/outreach-blocklist.txt")
        .lines()
        .map(|word| word.replace(' ', ""))
        .collect();
    let max = terms.iter().map(String::len).max().unwrap_or_default();
    let parts: Vec<_> = text
        .split(|c: char| !c.is_ascii_alphabetic() && c != '*')
        .filter(|s| !s.is_empty())
        .collect();
    for start in 0..parts.len() {
        let mut candidate = String::new();
        let mut folded = String::new();
        for part in &parts[start..] {
            candidate.push_str(part);
            for ch in part.chars() {
                if !folded.ends_with(ch) {
                    folded.push(ch);
                }
            }
            if folded.len() > max {
                break;
            }
            if terms.iter().any(|term| {
                [&candidate, &folded].iter().any(|word| {
                    word.len() == term.len()
                        && word
                            .bytes()
                            .zip(term.bytes())
                            .all(|(a, b)| a == b || a == b'*')
                })
            }) {
                return true;
            }
        }
    }
    false
}

#[test]
fn outreach_moderation() {
    for text in [
        "***",
        "sh1t",
        "b!tch",
        "shít",
        "f**k",
        "f.u.c.k",
        "ＦＵＣＫ",
        "shit!",
        "shiiiit",
        "sh\u{200b}it",
    ] {
        assert!(inappropriate(text), "{text}");
    }
    assert!(!inappropriate(
        "Dear Professor, I would like to assist with your class project."
    ));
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
    if inappropriate(&to_email) || inappropriate(&subject) || inappropriate(&body) {
        return Err("Remove profanity or abusive language before continuing.".into());
    }
    let me = require_role(ctx, &[Role::Student])?;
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

/// Delete a draft.
#[spacetimedb::reducer]
pub fn delete_draft(ctx: &ReducerContext, draft_id: u64) -> Result<(), String> {
    let draft = my_draft(ctx, draft_id)?;
    if ctx.db.outreach_review().draft_id().find(draft.id).is_some() {
        return Err("This message is in review history.".into());
    }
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
        return Err("Atria already sent this email.".into());
    }
    ctx.db.outreach_review().draft_id().delete(draft_id);
    Ok(())
}

fn pending(ctx: &ReducerContext, id: u64) -> Result<OutreachDraft, String> {
    require_role(ctx, &[Role::Admin])?;
    if !ctx
        .db
        .outreach_review()
        .draft_id()
        .find(id)
        .is_some_and(|r| !r.sent)
        || ctx.db.mail_decision().draft_id().find(id).is_some()
    {
        return Err("This review is already being handled.".into());
    }
    ctx.db
        .outreach_draft()
        .id()
        .find(id)
        .ok_or("Message unavailable.".into())
}

#[spacetimedb::reducer]
pub fn reject_outreach(ctx: &ReducerContext, draft_id: u64, reason: String) -> Result<(), String> {
    let draft = pending(ctx, draft_id)?;
    ctx.db.mail_decision().insert(MailDecision {
        draft_id,
        student_id: draft.student_id,
        reason: check::text("Reason", &reason, 1, 600)?,
        sending: false,
        updated: ctx.timestamp,
    });
    Ok(())
}

#[spacetimedb::procedure]
pub fn approve_outreach(
    ctx: &mut spacetimedb::ProcedureContext,
    draft_id: u64,
) -> Result<(), String> {
    let key = ctx
        .env
        .get("RESEND_API_KEY")
        .ok_or("Configure RESEND_API_KEY before sending.")?;
    let from = ctx
        .env
        .get("MAIL_FROM")
        .ok_or("Configure Atria’s verified MAIL_FROM address before sending.")?;
    let draft = ctx.with_tx(|tx| -> Result<OutreachDraft, String> {
        let draft = pending(tx, draft_id)?;
        if inappropriate(&draft.to_email)
            || inappropriate(&draft.subject)
            || inappropriate(&draft.body)
        {
            return Err("Blocked content. Reject this message for revision.".into());
        }
        tx.db.mail_decision().insert(MailDecision {
            draft_id,
            student_id: draft.student_id,
            reason: String::new(),
            sending: true,
            updated: tx.timestamp,
        });
        Ok(draft)
    })?;
    let body = serde_json::json!({"from":from,"to":[draft.to_email],"subject":draft.subject,"text":draft.body});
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
            return Err(
                "Resend did not confirm sending. Review the sender configuration and retry.".into(),
            );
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
        Ok(())
    })
}
