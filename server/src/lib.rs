//! MentorshipMatch server module: every table, reducer, view and procedure.
//!
//! - **Table**: stored data. Private unless marked `public`.
//! - **Reducer**: a write that fully succeeds or fully rolls back.
//! - **View**: read-only rows picked for the person asking. Views can only read through an
//!   index, so tables that a view lists in full have an indexed column such as `listed`.
//! - **Procedure**: may call outside APIs (500 ms cap per request) and return a value.
//!
//! Reducers reach a table through its trait (`user_account`), and views through a read-only
//! twin (`user_account__view`), so some files import both.
//!
//! Every reducer that changes someone's data starts with a guard from `auth.rs`.

use spacetimedb::{ReducerContext, SpacetimeType};

pub mod admin;
pub mod auth;
pub mod booking;
pub mod calls;
pub mod cancellations;
pub mod chat;
pub mod check;
pub mod competitions;
pub mod curriculum;
pub mod directory;
pub mod drafts;
pub mod entries;
pub mod externships;
pub mod filters;
pub mod forum;
pub mod matching;
mod moderation;
pub mod notify;
pub mod outreach;
pub mod profiles;
pub mod progress;
pub mod providers;
pub mod recovery;
pub mod removal;
pub mod reports;
pub mod requests;
pub mod resume_reviews;
pub mod reviews;

#[cfg(test)]
mod tests;

/// Settings passed in at publish time, never committed. See README, "Server settings".
#[spacetimedb::env]
pub struct Env {
    /// Reserved address for verified provider or password setup.
    pub ADMIN_EMAIL: Option<String>,
    pub ADMIN_SETUP_HASH: Option<String>,
    /// Daily.co key for backup video rooms.
    pub DAILY_API_KEY: Option<String>,
    /// Resend key for email notifications, and the address they come from.
    pub RESEND_API_KEY: Option<String>,
    pub MAIL_FROM: Option<String>,
    /// At least 32 random characters. Password reset emails need it to make codes nobody can guess.
    pub CODE_SECRET: Option<String>,
    /// Where the site lives, such as `https://example.com`. Used for links in emails.
    pub SITE_URL: Option<String>,
    /// Public ids that prove a Google or Apple token was made for this site.
    pub GOOGLE_CLIENT_ID: Option<String>,
    pub APPLE_CLIENT_ID: Option<String>,
}

/// What a user is allowed to do.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Role {
    Student,
    Mentor,
    Company,
    Admin,
}

impl Role {
    pub const ALL: [Role; 4] = [Role::Student, Role::Mentor, Role::Company, Role::Admin];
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

/// Runs once, when the database is first created.
#[spacetimedb::reducer(init)]
pub fn init(_ctx: &ReducerContext) {
    log::info!("MentorshipMatch database created");
}
