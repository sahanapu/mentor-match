//! Email notifications. TASK-029, TASK-038.
//!
//! A reducer cannot call an outside API, so it inserts an `email_job` row and SpacetimeDB
//! runs `notify_email` for it afterward. The user's action never waits on the email.

use spacetimedb::{ProcedureContext, ScheduleAt, SpacetimeType};

/// Which email to send.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum EmailKind {
    RequestSent,
    RequestAccepted,
    BookingMade,
}

/// An email waiting to go out. Private; SpacetimeDB deletes the row after it runs.
#[spacetimedb::table(accessor = email_job, scheduled(notify_email))]
pub struct EmailJob {
    #[primary_key]
    #[auto_inc]
    pub scheduled_id: u64,
    pub scheduled_at: ScheduleAt,
    pub kind: EmailKind,
    /// The request or booking id, depending on `kind`.
    pub ref_id: u64,
}

/// Send one queued email.
///
/// TASK-029: read the recipient in a short transaction, POST to Resend with
/// `ctx.env.RESEND_API_KEY()`, and write an `audit_log` row if it fails.
#[spacetimedb::procedure]
pub fn notify_email(ctx: &mut ProcedureContext, job: EmailJob) {
    log::warn!("Not built yet (TASK-029)");
}
