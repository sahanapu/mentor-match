//! Flags, admin actions, the audit log and reports. TASK-039, TASK-040.

use crate::auth::AccountStatus;
use crate::{not_built, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Timestamp, ViewContext};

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
    pub reason: String,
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

/// Signups of one role in one week.
#[derive(SpacetimeType)]
pub struct WeeklySignups {
    pub week_start: Timestamp,
    pub role: Role,
    pub count: u32,
}

/// Every number on the admin Reports page.
#[derive(SpacetimeType)]
pub struct AdminReports {
    pub signups: Vec<WeeklySignups>,
    pub requests_sent: u32,
    pub requests_accepted: u32,
    pub sessions_completed: u32,
    pub avg_rating_x10: u16,
    pub open_flags: u32,
}

/// Report content. TASK-039: signed in, reason 5-500 characters, one open flag per target.
#[spacetimedb::reducer]
pub fn flag_content(
    ctx: &ReducerContext,
    target_kind: TargetKind,
    target_id: u64,
    reason: String,
) -> Result<(), String> {
    not_built("TASK-039")
}

/// Suspend or restore an account. TASK-040: suspending deletes its sessions; audit logged.
#[spacetimedb::reducer]
pub fn admin_set_user_status(
    ctx: &ReducerContext,
    user_id: u64,
    status: AccountStatus,
) -> Result<(), String> {
    not_built("TASK-040")
}

/// Change a user's role. TASK-040: audit logged.
#[spacetimedb::reducer]
pub fn admin_set_role(ctx: &ReducerContext, user_id: u64, role: Role) -> Result<(), String> {
    not_built("TASK-040")
}

/// Correct a user's public profile. TASK-040: same limits as `update_profile`; audit logged.
#[spacetimedb::reducer]
pub fn admin_edit_profile(
    ctx: &ReducerContext,
    user_id: u64,
    display_name: String,
    headline: String,
    field: String,
    org: String,
) -> Result<(), String> {
    not_built("TASK-040")
}

/// Delete a review and recompute the rating. TASK-040: audit logged.
#[spacetimedb::reducer]
pub fn admin_delete_review(ctx: &ReducerContext, review_id: u64) -> Result<(), String> {
    not_built("TASK-040")
}

/// Resolve or dismiss a flag. TASK-040: audit logged.
#[spacetimedb::reducer]
pub fn admin_resolve_flag(
    ctx: &ReducerContext,
    flag_id: u64,
    status: FlagStatus,
) -> Result<(), String> {
    not_built("TASK-040")
}

/// Every account, for the admin Users screen. TASK-040: Admin only.
#[spacetimedb::view(accessor = admin_users, public)]
pub fn admin_users(ctx: &ViewContext) -> Vec<AdminUser> {
    Vec::new()
}

/// Every flag. TASK-039: Admin only.
#[spacetimedb::view(accessor = admin_flags, public)]
pub fn admin_flags(ctx: &ViewContext) -> Vec<Flag> {
    Vec::new()
}

/// The audit log. TASK-039: Admin only.
#[spacetimedb::view(accessor = admin_audit, public)]
pub fn admin_audit(ctx: &ViewContext) -> Vec<AuditLog> {
    Vec::new()
}

/// Live report numbers. TASK-040: Admin only, `None` for everyone else.
#[spacetimedb::view(accessor = admin_reports, public)]
pub fn admin_reports(ctx: &ViewContext) -> Option<AdminReports> {
    None
}
