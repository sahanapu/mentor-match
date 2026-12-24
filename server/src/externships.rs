//! Externships posted by companies. TASK-049.

use crate::not_built;
use spacetimedb::{ReducerContext, SpacetimeType, Timestamp, ViewContext};

/// Whether an externship takes applications.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ExternshipStatus {
    Open,
    Closed,
}

/// Where an application stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ApplicationStatus {
    Submitted,
    Accepted,
    Declined,
}

/// A short work experience offered by a company.
#[spacetimedb::table(accessor = externship, public)]
pub struct Externship {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub company_id: u64,
    pub title: String,
    pub description: String,
    pub field: String,
    pub weeks: u8,
    pub remote: bool,
    pub deadline: Timestamp,
    pub status: ExternshipStatus,
    pub created_at: Timestamp,
}

/// A student's application. Private: seen by the student and the company.
#[spacetimedb::table(accessor = application)]
pub struct Application {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub externship_id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub statement: String,
    pub status: ApplicationStatus,
    pub created_at: Timestamp,
}

/// Post an externship. TASK-049: Company only.
#[spacetimedb::reducer]
#[allow(clippy::too_many_arguments)]
pub fn post_externship(
    ctx: &ReducerContext,
    title: String,
    description: String,
    field: String,
    weeks: u8,
    remote: bool,
    deadline: Timestamp,
) -> Result<(), String> {
    not_built("TASK-049")
}

/// Apply to an externship. TASK-049: Student, open, statement 50-1,500 characters.
#[spacetimedb::reducer]
pub fn apply_externship(
    ctx: &ReducerContext,
    externship_id: u64,
    statement: String,
) -> Result<(), String> {
    not_built("TASK-049")
}

/// Accept or decline an application. TASK-049: only the company that posted it.
#[spacetimedb::reducer]
pub fn decide_application(
    ctx: &ReducerContext,
    application_id: u64,
    accept: bool,
) -> Result<(), String> {
    not_built("TASK-049")
}

/// The caller's own applications. TASK-049.
#[spacetimedb::view(accessor = my_applications, public)]
pub fn my_applications(ctx: &ViewContext) -> Vec<Application> {
    Vec::new()
}

/// Applications to the caller's externships. TASK-049.
#[spacetimedb::view(accessor = company_applications, public)]
pub fn company_applications(ctx: &ViewContext) -> Vec<Application> {
    Vec::new()
}
