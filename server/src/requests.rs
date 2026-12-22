//! Mentorship requests and saved drafts. TASK-025.

use crate::not_built;
use spacetimedb::{ReducerContext, SpacetimeType, Timestamp, ViewContext};

/// Where a request stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum RequestStatus {
    Pending,
    Accepted,
    Declined,
    Withdrawn,
}

/// A student asking a mentor for mentorship. Private: seen by the two people in it.
#[spacetimedb::table(accessor = mentor_request)]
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
}

/// A note the student is still editing. Private to the student.
#[spacetimedb::table(accessor = outreach_draft)]
pub struct OutreachDraft {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub mentor_id: u64,
    pub project_summary: String,
    pub draft_text: String,
    pub sent: bool,
    pub created_at: Timestamp,
}

/// Save the student's edited draft. TASK-025.
#[spacetimedb::reducer]
pub fn save_draft(
    ctx: &ReducerContext,
    mentor_id: u64,
    project_summary: String,
    draft_text: String,
) -> Result<(), String> {
    not_built("TASK-025")
}

/// Send a request to a mentor. TASK-025: mentor is accepting and has room; one pending
/// request per pair; "This mentor just filled up." when full.
#[spacetimedb::reducer]
pub fn send_request(
    ctx: &ReducerContext,
    mentor_id: u64,
    project_summary: String,
    note: String,
) -> Result<(), String> {
    not_built("TASK-025")
}

/// Accept or decline a request. TASK-025: the mentor it was sent to, pending only.
#[spacetimedb::reducer]
pub fn respond_request(ctx: &ReducerContext, request_id: u64, accept: bool) -> Result<(), String> {
    not_built("TASK-025")
}

/// Take back a request. TASK-025: the student who sent it, pending only.
#[spacetimedb::reducer]
pub fn withdraw_request(ctx: &ReducerContext, request_id: u64) -> Result<(), String> {
    not_built("TASK-025")
}

/// Requests the caller sent or received. TASK-025.
#[spacetimedb::view(accessor = my_requests, public)]
pub fn my_requests(ctx: &ViewContext) -> Vec<MentorRequest> {
    Vec::new()
}

/// The caller's own drafts. TASK-025.
#[spacetimedb::view(accessor = my_drafts, public)]
pub fn my_drafts(ctx: &ViewContext) -> Vec<OutreachDraft> {
    Vec::new()
}
