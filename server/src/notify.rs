//! Email notifications. TASK-029, TASK-038.
//!
//! A reducer cannot call an outside API, so it inserts an `email_job` row and SpacetimeDB
//! runs `notify_email` for it afterward. The user's action never waits on the email.

use crate::admin::{audit, TargetKind};
use crate::auth::{user_account, AccountStatus};
use crate::booking::{booking, BookingStatus};
use crate::cancellations::{asker_of, cancellation};
use crate::profiles::profile;
use crate::recovery::email_link;
use crate::requests::{mentor_request, RequestStatus};
use crate::resume_reviews::{resume_review, ResumeReviewStatus};
use spacetimedb::{ProcedureContext, ReducerContext, ScheduleAt};
use spacetimedb::{SpacetimeType, Table, Timestamp};
use std::time::Duration;

const HOUR: Duration = Duration::from_secs(60 * 60);
const DAY: Duration = Duration::from_secs(24 * 60 * 60);
/// How many emails one person can cause in a day.
const DAILY_EMAILS: usize = 20;

/// Which email to send.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum EmailKind {
    RequestSent,
    RequestAccepted,
    BookingMade,
    PasswordReset,
    // New kinds go at the end, so a database that is already running can be upgraded.
    MeetingAsked,
    MeetingOff,
    RemindStudent,
    RemindMentor,
    ResumeAsked,
    ResumeAnswered,
    AccountClosed,
}

/// An email waiting to go out. Private; SpacetimeDB deletes the row after it runs.
#[spacetimedb::table(accessor = email_job, scheduled(notify_email))]
pub struct EmailJob {
    #[primary_key]
    #[auto_inc]
    pub scheduled_id: u64,
    pub scheduled_at: ScheduleAt,
    pub kind: EmailKind,
    /// The request, booking or account id, depending on `kind`.
    pub ref_id: u64,
}

/// Who caused an email to whom, for a day, so nobody can flood someone's inbox. Private.
#[spacetimedb::table(accessor = email_sent)]
pub struct EmailSent {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub sender_id: u64,
    pub recipient_id: u64,
    pub kind: EmailKind,
    pub at: Timestamp,
}

/// Tell `recipient_id` about something `sender_id` did. The site always shows it. The email is
/// skipped if they got the same kind from the same person in the last hour, or if the sender
/// caused too many today.
pub fn tell(ctx: &ReducerContext, kind: EmailKind, ref_id: u64, sender_id: u64, recipient_id: u64) {
    let sent = ctx.db.email_sent();
    let (today, old): (Vec<_>, Vec<_>) = sent
        .sender_id()
        .filter(sender_id)
        .partition(|email| ctx.timestamp < email.at + DAY);
    for email in old {
        sent.id().delete(email.id);
    }
    let repeated = today.iter().any(|email| {
        email.recipient_id == recipient_id && email.kind == kind && ctx.timestamp < email.at + HOUR
    });
    if repeated || today.len() >= DAILY_EMAILS {
        return;
    }
    sent.insert(EmailSent {
        id: 0,
        sender_id,
        recipient_id,
        kind,
        at: ctx.timestamp,
    });
    queue_email(ctx, kind, ref_id);
}

/// Remind both people an hour before a session. Skipped when it starts sooner than that,
/// because they just agreed on it. `compose` drops the reminder if the session is called off.
pub fn remind(ctx: &ReducerContext, booking_id: u64, starts_at: Timestamp) {
    if starts_at <= ctx.timestamp + HOUR {
        return;
    }
    for kind in [EmailKind::RemindStudent, EmailKind::RemindMentor] {
        queue_at(ctx, kind, booking_id, starts_at - HOUR);
    }
}

/// Send an email right away.
pub fn queue_email(ctx: &ReducerContext, kind: EmailKind, ref_id: u64) {
    queue_at(ctx, kind, ref_id, ctx.timestamp);
}

/// Queue an email. Skipped when email is not set up, so local testing sends nothing.
fn queue_at(ctx: &ReducerContext, kind: EmailKind, ref_id: u64, at: Timestamp) {
    if ctx.env.get("RESEND_API_KEY").is_none() {
        return;
    }
    ctx.db.email_job().insert(EmailJob {
        scheduled_id: 0,
        scheduled_at: at.into(),
        kind,
        ref_id,
    });
}

/// Who gets an email and what it says: address, subject, text.
///
/// Names are the only thing in it that a member wrote. Addresses are never checked, so without
/// this rule anyone could use the site to send their own text to a stranger.
pub fn compose(
    ctx: &ReducerContext,
    kind: EmailKind,
    ref_id: u64,
) -> Option<(String, String, String)> {
    let email = |user_id: u64| {
        let account = ctx.db.user_account().id().find(user_id)?;
        // Sample people have made-up `.test` addresses, which no email can reach.
        let real = !account.email.ends_with(".test");
        (account.status == AccountStatus::Active && real).then_some(account.email)
    };
    let name = |user_id: u64| {
        ctx.db
            .profile()
            .user_id()
            .find(user_id)
            .map(|p| p.display_name)
    };
    match kind {
        EmailKind::RequestSent => {
            let request = ctx.db.mentor_request().id().find(ref_id)?;
            let student = name(request.student_id)?;
            Some((
                email(request.mentor_id)?,
                format!("{student} asked for mentorship"),
                format!("Log in to read what {student} wrote, then accept or decline."),
            ))
        }
        EmailKind::RequestAccepted => {
            let request = ctx.db.mentor_request().id().find(ref_id)?;
            if request.status != RequestStatus::Accepted {
                return None;
            }
            // A student answers an invitation, so then the news is for the mentor.
            let (reader, other) = if request.invited {
                (request.mentor_id, name(request.student_id)?)
            } else {
                (request.student_id, name(request.mentor_id)?)
            };
            Some((
                email(reader)?,
                format!("You and {other} are matched"),
                format!("Your mentorship with {other} is on. Log in to plan your first session."),
            ))
        }
        // The code is made here, so it never waits in a table where someone could read it.
        EmailKind::PasswordReset => {
            let link = email_link(ctx, ref_id)?;
            Some((
                email(ref_id)?,
                "Reset your password".into(),
                format!(
                    "Choose a new password here:\n\n{link}\n\nThe link works once, for one hour. If you didn't ask for this, you can ignore it."
                ),
            ))
        }
        EmailKind::BookingMade => {
            let booking = ctx.db.booking().id().find(ref_id)?;
            use crate::booking::student_proposal;
            if ctx
                .db
                .student_proposal()
                .booking_id()
                .find(ref_id)
                .is_some()
            {
                let mentor = name(booking.mentor_id)?;
                return Some((
                    email(booking.student_id)?,
                    format!("Meeting confirmed with {mentor}"),
                    "Open Meetings in MentorshipMatch for the time and session link.".into(),
                ));
            }
            let student = name(booking.student_id)?;
            Some((
                email(booking.mentor_id)?,
                format!("{student} booked a session"),
                format!("Log in to see what {student} wants to talk about, and when."),
            ))
        }
        EmailKind::MeetingAsked => {
            let booking = ctx.db.booking().id().find(ref_id)?;
            if booking.status != BookingStatus::Proposed {
                return None;
            }
            let asker = asker_of(ctx, &booking);
            let other = name(asker)?;
            Some((
                email(booking.other(asker))?,
                format!("{other} asked to meet"),
                format!("Log in to see the time {other} suggested, then accept or decline."),
            ))
        }
        EmailKind::MeetingOff => {
            let booking = ctx.db.booking().id().find(ref_id)?;
            let off = ctx.db.cancellation().booking_id().find(ref_id)?;
            let other = name(off.by_id)?;
            let subject = if off.confirmed {
                format!("Your session with {other} was cancelled")
            } else {
                format!("{other} can't make the time you suggested")
            };
            Some((
                email(booking.other(off.by_id))?,
                subject,
                "Log in to find another time.".into(),
            ))
        }
        EmailKind::RemindStudent | EmailKind::RemindMentor => {
            let booking = ctx.db.booking().id().find(ref_id)?;
            if booking.status != BookingStatus::Scheduled || booking.starts_at <= ctx.timestamp {
                return None;
            }
            let reader = if kind == EmailKind::RemindStudent {
                booking.student_id
            } else {
                booking.mentor_id
            };
            let other = name(booking.other(reader))?;
            Some((
                email(reader)?,
                format!("Your session with {other} starts in an hour"),
                "Open Meetings in MentorshipMatch a few minutes early and choose Join.".into(),
            ))
        }
        // The account and its sessions are already gone, so there is no name to give.
        EmailKind::AccountClosed => Some((
            email(ref_id)?,
            "Your MentorshipMatch session was cancelled".into(),
            "Someone you were going to meet deleted their account, so that session is off. Log in to see the sessions you still have.".into(),
        )),
        EmailKind::ResumeAsked => {
            let review = ctx.db.resume_review().id().find(ref_id)?;
            if review.status != ResumeReviewStatus::Waiting {
                return None;
            }
            let student = name(review.student_id)?;
            Some((
                email(review.mentor_id)?,
                format!("{student} asked you to read their résumé"),
                format!("Log in to read {student}'s résumé and question, then write back."),
            ))
        }
        EmailKind::ResumeAnswered => {
            let review = ctx.db.resume_review().id().find(ref_id)?;
            let mentor = name(review.mentor_id)?;
            Some((
                email(review.student_id)?,
                format!("{mentor} reviewed your résumé"),
                "Log in to read the feedback.".into(),
            ))
        }
    }
}

/// Send one queued email through Resend. A failure goes to the audit log and nothing else
/// breaks. Only SpacetimeDB itself may run this.
#[spacetimedb::procedure]
pub fn notify_email(ctx: &mut ProcedureContext, job: EmailJob) {
    if ctx.sender() != ctx.database_identity() {
        return;
    }
    let Some(key) = ctx.env.get("RESEND_API_KEY") else {
        return;
    };
    let from = ctx
        .env
        .get("MAIL_FROM")
        .unwrap_or("onboarding@resend.dev".into());
    // Read what we need, let go of the database, and only then use the network.
    let Some((to, subject, text)) = ctx.with_tx(|tx| compose(tx, job.kind, job.ref_id)) else {
        return;
    };
    let body = serde_json::json!({ "from": from, "to": [to], "subject": subject, "text": text });
    let request = spacetimedb::http::Request::builder()
        .method("POST")
        .uri("https://api.resend.com/emails")
        .header("Authorization", format!("Bearer {key}"))
        .header("Content-Type", "application/json")
        .body(body.to_string());
    let problem = match request.map(|request| ctx.http.send(request)) {
        Ok(Ok(response)) if response.status().is_success() => return,
        Ok(Ok(response)) => format!("Resend returned {}", response.status()),
        Ok(Err(error)) => format!("Resend did not answer: {error}"),
        Err(error) => format!("Bad request: {error}"),
    };
    let detail = format!("{:?} for {}: {problem}", job.kind, job.ref_id);
    ctx.with_tx(|tx| {
        audit(
            tx,
            None,
            "Email failed",
            TargetKind::User,
            0,
            detail.clone(),
        )
    });
}
