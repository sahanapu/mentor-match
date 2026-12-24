//! MentorshipMatch server module: every table, reducer, view and procedure.
//!
//! - **Table**: stored data. Private unless marked `public`.
//! - **Reducer**: a write that fully succeeds or fully rolls back.
//! - **View**: read-only rows picked for the person asking.
//! - **Procedure**: may call outside APIs (500 ms cap per request).
//!
//! Functions that return `not_built("TASK-0NN")` or an empty list are stubs. They refuse
//! or hide everything until their owner writes the logic, so a half-built module is safe.

// Stub arguments are unused until the logic is written. Delete this line in TASK-044.
#![allow(unused_variables)]

use spacetimedb::{ReducerContext, SpacetimeType};

pub mod admin;
pub mod auth;
pub mod booking;
pub mod chat;
pub mod competitions;
pub mod curriculum;
pub mod externships;
pub mod matching;
pub mod notify;
pub mod profiles;
pub mod requests;
pub mod reviews;

/// Settings passed in at publish time, never committed. See README, "Server settings".
#[spacetimedb::env]
pub struct Env {
    /// The account that registers with this email becomes the first admin.
    pub ADMIN_EMAIL: Option<String>,
    /// Daily.co key for video rooms.
    pub DAILY_API_KEY: Option<String>,
    /// Resend key for email notifications.
    pub RESEND_API_KEY: Option<String>,
}

/// What a user is allowed to do.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Role {
    Student,
    Mentor,
    Company,
    Admin,
}

/// Education or career stage shown on a profile.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Level {
    HighSchool,
    College,
    Professional,
}

/// Who can see a piece of content its owner controls.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Visibility {
    Public,
    Private,
}

/// Placeholder result for a reducer whose logic is not written yet.
pub(crate) fn not_built(task: &str) -> Result<(), String> {
    Err(format!("Not built yet ({task})"))
}

/// Runs once, when the database is first created.
#[spacetimedb::reducer(init)]
pub fn init(ctx: &ReducerContext) {
    log::info!("MentorshipMatch database created");
}
