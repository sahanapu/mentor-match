//! Mentorship requests. TASK-025.
//!
//! Two ways to start: a student asks a mentor (`Pending`, the mentor answers), or a mentor
//! picks a competition winner (`Invited`, the student answers).

use crate::auth::{require_ready, require_role, require_user, user_account, viewer, AccountStatus};
use crate::booking::{close_sessions, mentor_settings};
use crate::notify::{tell, EmailKind};
use crate::profiles::profile;
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// Where a request stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum RequestStatus {
    Pending,
    Accepted,
    Declined,
    Withdrawn,
    Invited,
    Ended,
}

/// A student and a mentor who may work together. Private: seen by the two people in it.
#[spacetimedb::table(accessor = mentor_request)]
#[derive(Clone)]
pub struct MentorRequest {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub student_id: u64,
    #[index(btree)]
    pub mentor_id: u64,
    pub project_summary: String,
    pub note: String,
    pub status: RequestStatus,
    pub created_at: Timestamp,
    pub responded_at: Option<Timestamp>,
    /// True when the mentor started it by inviting the student.
    pub invited: bool,
}

impl MentorRequest {
    pub fn includes(&self, user_id: u64) -> bool {
        self.student_id == user_id || self.mentor_id == user_id
    }

    /// Whether the student chose this mentor: they asked, or they said yes to an invitation.
    pub fn is_chosen(&self) -> bool {
        matches!(
            self.status,
            RequestStatus::Pending | RequestStatus::Accepted
        )
    }

    /// Waiting for an answer, or accepted and still going.
    pub fn is_live(&self) -> bool {
        matches!(
            self.status,
            RequestStatus::Pending | RequestStatus::Invited | RequestStatus::Accepted
        )
    }
}

/// The request between two people that is still open or accepted, if any.
pub fn live_request(
    ctx: &ReducerContext,
    student_id: u64,
    mentor_id: u64,
) -> Option<MentorRequest> {
    ctx.db
        .mentor_request()
        .student_id()
        .filter(student_id)
        .find(|request| request.mentor_id == mentor_id && request.is_live())
}

/// Insert a request. Shared with competitions, which create `Invited` ones.
pub fn create_request(
    ctx: &ReducerContext,
    student_id: u64,
    mentor_id: u64,
    project_summary: String,
    note: String,
    status: RequestStatus,
) -> MentorRequest {
    ctx.db.mentor_request().insert(MentorRequest {
        id: 0,
        student_id,
        mentor_id,
        project_summary,
        note,
        status,
        created_at: ctx.timestamp,
        responded_at: None,
        invited: status == RequestStatus::Invited,
    })
}

/// Ask a mentor for mentorship.
#[spacetimedb::reducer]
pub fn send_request(
    ctx: &ReducerContext,
    mentor_id: u64,
    project_summary: String,
    note: String,
) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Student])?;
    let project_summary = check::text("Project", &project_summary, 0, 800)?;
    let note = check::text("Your note", &note, 20, 2_000)?;

    let settings = ctx
        .db
        .mentor_settings()
        .user_id()
        .find(mentor_id)
        .ok_or("Mentor not found.")?;
    let listed = ctx
        .db
        .profile()
        .user_id()
        .find(mentor_id)
        .is_some_and(|p| p.onboarded);
    let account = ctx.db.user_account().id().find(mentor_id);
    let active =
        account.is_some_and(|a| a.status == AccountStatus::Active && a.role == Role::Mentor);
    if !settings.accepting || !listed || !active {
        return Err("This mentor isn't taking requests right now.".into());
    }
    if let Some(open) = live_request(ctx, me.id, mentor_id) {
        return Err(match open.status {
            RequestStatus::Accepted => "You already work with this mentor.".into(),
            RequestStatus::Invited => "This mentor invited you. Answer that first.".into(),
            _ => "You already asked this mentor.".into(),
        });
    }
    let waiting = ctx
        .db
        .mentor_request()
        .mentor_id()
        .filter(mentor_id)
        .filter(|request| request.status == RequestStatus::Pending)
        .count();
    if waiting >= settings.max_open_requests as usize {
        return Err("This mentor just filled up.".into());
    }
    let request = create_request(
        ctx,
        me.id,
        mentor_id,
        project_summary,
        note,
        RequestStatus::Pending,
    );
    tell(ctx, EmailKind::RequestSent, request.id, me.id, mentor_id);
    Ok(())
}

/// Accept or decline: the mentor answers a request, the student answers an invitation.
#[spacetimedb::reducer]
pub fn respond_request(ctx: &ReducerContext, request_id: u64, accept: bool) -> Result<(), String> {
    let me = require_user(ctx)?;
    let mut request = ctx
        .db
        .mentor_request()
        .id()
        .find(request_id)
        .ok_or("Request not found.")?;
    let my_turn = match request.status {
        RequestStatus::Pending => request.mentor_id == me.id,
        RequestStatus::Invited => request.student_id == me.id,
        _ => return Err("This request was already answered.".into()),
    };
    if !my_turn {
        return Err("Only the person who was asked can answer.".into());
    }
    request.status = if accept {
        RequestStatus::Accepted
    } else {
        RequestStatus::Declined
    };
    request.responded_at = Some(ctx.timestamp);
    let other = if me.id == request.mentor_id {
        request.student_id
    } else {
        request.mentor_id
    };
    ctx.db.mentor_request().id().update(request);
    if accept {
        tell(ctx, EmailKind::RequestAccepted, request_id, me.id, other);
    }
    Ok(())
}

/// Take back a request that has no answer yet.
#[spacetimedb::reducer]
pub fn withdraw_request(ctx: &ReducerContext, request_id: u64) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    let mut request = ctx
        .db
        .mentor_request()
        .id()
        .find(request_id)
        .ok_or("Request not found.")?;
    if request.student_id != me.id {
        return Err("That isn't your request.".into());
    }
    if request.status != RequestStatus::Pending {
        return Err("This request was already answered.".into());
    }
    request.status = RequestStatus::Withdrawn;
    ctx.db.mentor_request().id().update(request);
    Ok(())
}

/// End an accepted mentorship. Either person can, at any time and without giving a reason.
///
/// The chat closes and sessions that haven't started are cancelled. Both people keep their
/// old messages and notes, and the student may ask again later.
#[spacetimedb::reducer]
pub fn end_mentorship(ctx: &ReducerContext, request_id: u64) -> Result<(), String> {
    let me = require_user(ctx)?;
    let request = ctx
        .db
        .mentor_request()
        .id()
        .find(request_id)
        .ok_or("Mentorship not found.")?;
    if !request.includes(me.id) {
        return Err("That isn't your mentorship.".into());
    }
    if request.status != RequestStatus::Accepted {
        return Err("This mentorship isn't active.".into());
    }
    // The two may also have planned a meeting outside the mentorship. That one is off too.
    use crate::chat::{direct_chat, DIRECT};
    let chats = ctx.db.direct_chat().student_id().filter(request.student_id);
    for chat in chats.filter(|chat| chat.mentor_id == request.mentor_id) {
        close_sessions(ctx, DIRECT | chat.id, me.id);
    }
    finish(ctx, request, RequestStatus::Ended, me.id);
    Ok(())
}

/// Give a request its last status and close its open sessions. `by_id` is who ended it.
fn finish(ctx: &ReducerContext, mut request: MentorRequest, status: RequestStatus, by_id: u64) {
    let request_id = request.id;
    request.status = status;
    request.responded_at = Some(ctx.timestamp);
    ctx.db.mentor_request().id().update(request);
    close_sessions(ctx, request_id, by_id);
}

/// End everything one person has going, when they are suspended or change role. What they
/// asked for is withdrawn, and what others asked of them is declined.
pub fn finish_all(ctx: &ReducerContext, user_id: u64) {
    use crate::chat::{direct_chat, DIRECT};
    for chat in ctx
        .db
        .direct_chat()
        .student_id()
        .filter(user_id)
        .chain(ctx.db.direct_chat().mentor_id().filter(user_id))
    {
        close_sessions(ctx, DIRECT | chat.id, user_id);
    }
    let sent = ctx.db.mentor_request().student_id().filter(user_id);
    let received = ctx.db.mentor_request().mentor_id().filter(user_id);
    let live: Vec<_> = sent.chain(received).filter(|r| r.is_live()).collect();
    for request in live {
        let asker = if request.invited {
            request.mentor_id
        } else {
            request.student_id
        };
        let status = match request.status {
            RequestStatus::Accepted => RequestStatus::Ended,
            _ if asker == user_id => RequestStatus::Withdrawn,
            _ => RequestStatus::Declined,
        };
        finish(ctx, request, status, user_id);
    }
}

/// Requests one user sent or received. Other views build on this.
pub fn requests_of(ctx: &ViewContext, user_id: u64) -> Vec<MentorRequest> {
    let sent = ctx.db.mentor_request().student_id().filter(user_id);
    let received = ctx.db.mentor_request().mentor_id().filter(user_id);
    sent.chain(received).collect()
}

/// Requests the caller sent or received.
#[spacetimedb::view(accessor = my_requests, public)]
pub fn my_requests(ctx: &ViewContext) -> Vec<MentorRequest> {
    viewer(ctx)
        .map(|me| requests_of(ctx, me.id))
        .unwrap_or_default()
}
