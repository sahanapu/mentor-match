//! Flags, admin actions and the audit log. TASK-039, TASK-040.

use crate::auth::{end_sessions, require_role, require_user, viewer, AccountStatus};
use crate::auth::{user_account, user_account__view};
use crate::booking::{availability_slot, mentor_settings, weekly_hours, MentorSettings};
use crate::chat::message;
use crate::competitions::{competition, competition_judge, stop_hosting, submission};
use crate::curriculum::{quiz_question, track, track_module};
use crate::externships::{externship, stop_offering};
use crate::forum::{forum_post, forum_reply};
use crate::outreach::professor;
use crate::profiles::profile;
use crate::requests::{finish_all, mentor_request};
use crate::resume_reviews::{resume_review, stop_reviews};
use crate::reviews::review;
use crate::{check, Role, Visibility};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// What kind of content a flag or audit entry points at.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum TargetKind {
    User,
    Message,
    Review,
    Submission,
    Competition,
    Externship,
    Flag,
    Track,
    Post,
    Reply,
    Professor,
    Lesson,
    Question,
    ResumeReview,
}

impl TargetKind {
    pub const ALL: [TargetKind; 14] = [
        TargetKind::User,
        TargetKind::Message,
        TargetKind::Review,
        TargetKind::Submission,
        TargetKind::Competition,
        TargetKind::Externship,
        TargetKind::Flag,
        TargetKind::Track,
        TargetKind::Post,
        TargetKind::Reply,
        TargetKind::Professor,
        TargetKind::Lesson,
        TargetKind::Question,
        TargetKind::ResumeReview,
    ];
}

/// Where a flag stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum FlagStatus {
    Open,
    Resolved,
    Dismissed,
}

/// A report of inappropriate content. Private: admins only.
#[spacetimedb::table(accessor = flag)]
pub struct Flag {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub reporter_id: u64,
    pub target_kind: TargetKind,
    pub target_id: u64,
    /// Who wrote it, so an admin knows whom to talk to or suspend.
    pub author_id: Option<u64>,
    /// What the content said when it was reported, so an admin can judge it later.
    pub snapshot: String,
    pub reason: String,
    #[index(btree)]
    pub status: FlagStatus,
    pub resolved_by: Option<u64>,
    pub created_at: Timestamp,
}

/// A record of one admin action. Private: admins only, never edited.
#[spacetimedb::table(accessor = audit_log)]
pub struct AuditLog {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    /// `None` for an entry the system wrote, such as a failed email.
    pub admin_id: Option<u64>,
    pub action: String,
    #[index(btree)]
    pub target_kind: TargetKind,
    pub target_id: u64,
    pub detail: String,
    pub at: Timestamp,
}

/// An account as the admin panel shows it, without the password hash.
#[derive(SpacetimeType)]
pub struct AdminUser {
    pub id: u64,
    pub email: String,
    pub role: Role,
    pub status: AccountStatus,
    pub created_at: Timestamp,
}

/// Write one line to the audit log.
pub fn audit(
    ctx: &ReducerContext,
    admin_id: impl Into<Option<u64>>,
    action: &str,
    target_kind: TargetKind,
    target_id: u64,
    detail: String,
) {
    ctx.db.audit_log().insert(AuditLog {
        id: 0,
        admin_id: admin_id.into(),
        action: action.into(),
        target_kind,
        target_id,
        detail,
        at: ctx.timestamp,
    });
}

/// The text of a piece of content, or `None` when it does not exist.
pub fn content_of(ctx: &ReducerContext, kind: TargetKind, id: u64) -> Option<String> {
    match kind {
        TargetKind::User => ctx.db.profile().user_id().find(id).map(|p| p.display_name),
        TargetKind::Message => ctx.db.message().id().find(id).map(|m| m.body),
        TargetKind::Review => ctx.db.review().id().find(id).map(|r| r.comment),
        TargetKind::Submission => ctx.db.submission().id().find(id).map(|s| s.summary),
        TargetKind::Competition => ctx.db.competition().id().find(id).map(|c| c.title),
        TargetKind::Externship => ctx.db.externship().id().find(id).map(|e| e.title),
        TargetKind::Post => ctx
            .db
            .forum_post()
            .id()
            .find(id)
            .map(|p| format!("{}: {}", p.title, p.body)),
        TargetKind::Reply => ctx.db.forum_reply().id().find(id).map(|r| r.body),
        TargetKind::Professor => ctx.db.professor().id().find(id).map(|p| p.name),
        TargetKind::Track => ctx.db.track().id().find(id).map(|t| t.title),
        TargetKind::Lesson => ctx.db.track_module().id().find(id).map(|m| m.title),
        TargetKind::Question => ctx.db.quiz_question().id().find(id).map(|q| q.prompt),
        // The résumé itself stays out of reports. Only the words of the reported person go in.
        TargetKind::ResumeReview => ctx.db.resume_review().id().find(id).map(|r| {
            if r.feedback.is_empty() {
                r.question
            } else {
                r.feedback
            }
        }),
        TargetKind::Flag => None,
    }
}

/// Who wrote a piece of content, or who a reported profile belongs to.
fn author_of(ctx: &ReducerContext, kind: TargetKind, id: u64) -> Option<u64> {
    match kind {
        TargetKind::User => Some(id),
        TargetKind::Message => ctx.db.message().id().find(id).map(|m| m.sender_id),
        TargetKind::Review => ctx.db.review().id().find(id).map(|r| r.reviewer_id),
        TargetKind::Submission => ctx.db.submission().id().find(id).map(|s| s.student_id),
        TargetKind::Competition => ctx.db.competition().id().find(id).map(|c| c.host_id),
        TargetKind::Externship => ctx.db.externship().id().find(id).map(|e| e.company_id),
        TargetKind::Post => ctx.db.forum_post().id().find(id).map(|p| p.author_id),
        TargetKind::Reply => ctx.db.forum_reply().id().find(id).map(|r| r.author_id),
        TargetKind::ResumeReview => ctx.db.resume_review().id().find(id).map(|r| {
            if r.feedback.is_empty() {
                r.student_id
            } else {
                r.mentor_id
            }
        }),
        _ => None,
    }
}

/// Whether someone may see a piece of content, so they can't use flags to read private things.
fn can_flag(ctx: &ReducerContext, me: u64, kind: TargetKind, id: u64) -> bool {
    match kind {
        TargetKind::User => id != me,
        TargetKind::Message => {
            let message = ctx.db.message().id().find(id);
            use crate::chat::{direct_chat, DIRECT};
            if let Some(m) = &message {
                if m.request_id & DIRECT != 0 {
                    return ctx
                        .db
                        .direct_chat()
                        .id()
                        .find(m.request_id ^ DIRECT)
                        .is_some_and(|c| c.student_id == me || c.mentor_id == me);
                }
            }
            let request = message.and_then(|m| ctx.db.mentor_request().id().find(m.request_id));
            request.is_some_and(|request| request.includes(me))
        }
        TargetKind::Review => ctx.db.review().id().find(id).is_some_and(|review| {
            review.visibility == Visibility::Public || review.reviewee_id == me
        }),
        TargetKind::Submission => {
            let entry = ctx.db.submission().id().find(id);
            let contest = entry.and_then(|e| ctx.db.competition().id().find(e.competition_id));
            contest.is_some_and(|contest| {
                let judges = ctx.db.competition_judge().competition_id();
                contest.host_id == me || judges.filter(contest.id).any(|row| row.judge_id == me)
            })
        }
        // The mentor can report the question until they answer, then the student the answer.
        TargetKind::ResumeReview => ctx.db.resume_review().id().find(id).is_some_and(|r| {
            let reader = if r.feedback.is_empty() {
                r.mentor_id
            } else {
                r.student_id
            };
            reader == me
        }),
        // Admins write the workshops, so there is nobody to report.
        TargetKind::Track | TargetKind::Lesson | TargetKind::Question => false,
        _ => true,
    }
}

/// Report content to the admins. One open report per person and item.
#[spacetimedb::reducer]
pub fn flag_content(
    ctx: &ReducerContext,
    target_kind: TargetKind,
    target_id: u64,
    reason: String,
) -> Result<(), String> {
    let me = require_user(ctx)?;
    let reason = check::text("Reason", &reason, 5, 500)?;
    let snapshot = content_of(ctx, target_kind, target_id)
        .filter(|_| can_flag(ctx, me.id, target_kind, target_id))
        .ok_or("You can't report that.")?;
    let duplicate = ctx.db.flag().reporter_id().filter(me.id).any(|flag| {
        flag.status == FlagStatus::Open
            && flag.target_kind == target_kind
            && flag.target_id == target_id
    });
    if duplicate {
        return Err("You already reported this. An admin will look at it.".into());
    }
    ctx.db.flag().insert(Flag {
        id: 0,
        reporter_id: me.id,
        target_kind,
        target_id,
        author_id: author_of(ctx, target_kind, target_id),
        snapshot,
        reason,
        status: FlagStatus::Open,
        resolved_by: None,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// Close every open report that `about` picks, because the thing itself is gone.
pub fn resolve_flags(ctx: &ReducerContext, admin_id: u64, about: impl Fn(&Flag) -> bool) {
    let open: Vec<_> = ctx.db.flag().status().filter(FlagStatus::Open).collect();
    for mut flag in open.into_iter().filter(about) {
        flag.status = FlagStatus::Resolved;
        flag.resolved_by = Some(admin_id);
        ctx.db.flag().id().update(flag);
    }
}

/// End what someone has going with other people: mentorships, sessions and open listings.
fn step_down(ctx: &ReducerContext, user_id: u64) {
    finish_all(ctx, user_id);
    stop_hosting(ctx, user_id);
    stop_offering(ctx, user_id);
    stop_reviews(ctx, user_id);
}

/// Suspend or restore an account. Suspending signs it out everywhere at once and ends its
/// mentorships. Restoring brings back the account, but not those.
#[spacetimedb::reducer]
pub fn admin_set_user_status(
    ctx: &ReducerContext,
    user_id: u64,
    status: AccountStatus,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    if admin.id == user_id {
        return Err("You can't suspend yourself.".into());
    }
    let mut account = ctx
        .db
        .user_account()
        .id()
        .find(user_id)
        .ok_or("User not found.")?;
    account.status = status;
    let email = account.email.clone();
    ctx.db.user_account().id().update(account);
    let action = match status {
        AccountStatus::Suspended => {
            end_sessions(ctx, user_id);
            step_down(ctx, user_id);
            "Suspended user"
        }
        AccountStatus::Active => "Restored user",
    };
    audit(ctx, admin.id, action, TargetKind::User, user_id, email);
    Ok(())
}

/// Change a user's role. Ends what they had going, because each role can do different things.
#[spacetimedb::reducer]
pub fn admin_set_role(ctx: &ReducerContext, user_id: u64, role: Role) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    if admin.id == user_id {
        return Err("You can't change your own role, or nobody might be left in charge.".into());
    }
    let mut account = ctx
        .db
        .user_account()
        .id()
        .find(user_id)
        .ok_or("User not found.")?;
    let mut profile = ctx
        .db
        .profile()
        .user_id()
        .find(user_id)
        .ok_or("User not found.")?;
    if account.role == role {
        return Ok(());
    }
    step_down(ctx, user_id);
    if account.role == Role::Mentor {
        ctx.db.mentor_settings().user_id().delete(user_id);
        ctx.db.availability_slot().mentor_id().delete(user_id);
        ctx.db.weekly_hours().mentor_id().delete(user_id);
    }
    let detail = format!("{:?} to {:?}", account.role, role);
    // Someone who already finished setup fills in their mentor details first, then opens up.
    let accepting = !profile.onboarded;
    account.role = role;
    profile.role = role;
    ctx.db.user_account().id().update(account);
    ctx.db.profile().user_id().update(profile);
    if role == Role::Mentor && ctx.db.mentor_settings().user_id().find(user_id).is_none() {
        ctx.db.mentor_settings().insert(MentorSettings {
            user_id,
            accepting,
            max_open_requests: 5,
        });
    }
    audit(
        ctx,
        admin.id,
        "Changed role",
        TargetKind::User,
        user_id,
        detail,
    );
    Ok(())
}

/// Correct a user's public profile, with the same limits as the user's own form.
#[spacetimedb::reducer]
pub fn admin_edit_profile(
    ctx: &ReducerContext,
    user_id: u64,
    display_name: String,
    headline: String,
    field: String,
    org: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let mut profile = ctx
        .db
        .profile()
        .user_id()
        .find(user_id)
        .ok_or("User not found.")?;
    profile.display_name = check::text("Name", &display_name, 1, 60)?;
    profile.headline = check::text("Headline", &headline, 0, 80)?;
    profile.field = check::text("Field", &field, 0, 60)?;
    profile.org = check::text("Organization", &org, 0, 80)?;
    let name = profile.display_name.clone();
    ctx.db.profile().user_id().update(profile);
    audit(
        ctx,
        admin.id,
        "Edited profile",
        TargetKind::User,
        user_id,
        name,
    );
    Ok(())
}

/// Resolve or dismiss a flag.
#[spacetimedb::reducer]
pub fn admin_resolve_flag(
    ctx: &ReducerContext,
    flag_id: u64,
    status: FlagStatus,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let mut flag = ctx
        .db
        .flag()
        .id()
        .find(flag_id)
        .ok_or("Report not found.")?;
    let action = match status {
        FlagStatus::Open => "Reopened report",
        FlagStatus::Resolved => "Resolved report",
        FlagStatus::Dismissed => "Dismissed report",
    };
    flag.status = status;
    flag.resolved_by = (status != FlagStatus::Open).then_some(admin.id);
    let reason = flag.reason.clone();
    ctx.db.flag().id().update(flag);
    audit(ctx, admin.id, action, TargetKind::Flag, flag_id, reason);
    Ok(())
}

/// The caller, but only when they are an admin.
pub fn admin_viewer(ctx: &ViewContext) -> Option<crate::auth::UserAccount> {
    viewer(ctx).filter(|me| me.role == Role::Admin)
}

/// Every account, for the admin Users screen.
#[spacetimedb::view(accessor = admin_users, public)]
pub fn admin_users(ctx: &ViewContext) -> Vec<AdminUser> {
    if admin_viewer(ctx).is_none() {
        return Vec::new();
    }
    Role::ALL
        .into_iter()
        .flat_map(|role| ctx.db.user_account().role().filter(role))
        .map(|account| AdminUser {
            id: account.id,
            email: account.email,
            role: account.role,
            status: account.status,
            created_at: account.created_at,
        })
        .collect()
}

/// Every flag, for admins.
#[spacetimedb::view(accessor = admin_flags, public)]
pub fn admin_flags(ctx: &ViewContext) -> Vec<Flag> {
    if admin_viewer(ctx).is_none() {
        return Vec::new();
    }
    [
        FlagStatus::Open,
        FlagStatus::Resolved,
        FlagStatus::Dismissed,
    ]
    .into_iter()
    .flat_map(|status| ctx.db.flag().status().filter(status))
    .collect()
}

/// The audit log, for admins.
#[spacetimedb::view(accessor = admin_audit, public)]
pub fn admin_audit(ctx: &ViewContext) -> Vec<AuditLog> {
    if admin_viewer(ctx).is_none() {
        return Vec::new();
    }
    TargetKind::ALL
        .into_iter()
        .flat_map(|kind| ctx.db.audit_log().target_kind().filter(kind))
        .collect()
}
