//! Accounts, login sessions and the role guard. TASK-011, TASK-012, TASK-013.

use crate::{not_built, Level, Role};
use spacetimedb::{Identity, ReducerContext, SpacetimeType, Timestamp, ViewContext};

/// Whether an account may sign in.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum AccountStatus {
    Active,
    Suspended,
}

/// One registered person. Private: holds the email and password hash.
#[spacetimedb::table(accessor = user_account)]
pub struct UserAccount {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[unique]
    pub email: String,
    pub password_hash: String,
    pub role: Role,
    pub status: AccountStatus,
    pub failed_logins: u8,
    pub locked_until: Option<Timestamp>,
    pub created_at: Timestamp,
}

/// Links a browser's SpacetimeDB identity to the account signed in there. Private.
#[spacetimedb::table(accessor = login_session)]
pub struct LoginSession {
    #[primary_key]
    pub identity: Identity,
    #[index(btree)]
    pub user_id: u64,
    pub created_at: Timestamp,
    pub last_seen: Timestamp,
}

/// The signed-in user's own account, without the password hash.
#[derive(SpacetimeType)]
pub struct MyAccount {
    pub id: u64,
    pub email: String,
    pub role: Role,
    pub status: AccountStatus,
}

/// Role guard. Every reducer except `register` and `login` calls this first.
///
/// TASK-011: find `login_session` by `ctx.sender()`, load the account, reject a suspended
/// one, then check that `allowed` contains its role. Until then it refuses everyone.
pub fn require_role(ctx: &ReducerContext, allowed: &[Role]) -> Result<UserAccount, String> {
    Err("Not built yet (TASK-011)".into())
}

/// Create an account, its profile and a session.
///
/// TASK-012: email format; password 10+ characters with a letter and a digit; role is not
/// Admin (unless the email matches `ADMIN_EMAIL`); argon2id hash; "Email already registered".
#[spacetimedb::reducer]
pub fn register(
    ctx: &ReducerContext,
    email: String,
    password: String,
    role: Role,
    display_name: String,
    level: Level,
) -> Result<(), String> {
    not_built("TASK-012")
}

/// Sign this browser in.
///
/// TASK-012: one generic error, "Email or password is wrong"; 5 failures lock for 15 minutes.
/// Returning `Err` rolls back every write, including the failed-login counter. Work out how
/// to save the count and still tell the user the login failed.
#[spacetimedb::reducer]
pub fn login(ctx: &ReducerContext, email: String, password: String) -> Result<(), String> {
    not_built("TASK-012")
}

/// Sign this browser out. TASK-012: delete the caller's session row.
#[spacetimedb::reducer]
pub fn logout(ctx: &ReducerContext) -> Result<(), String> {
    not_built("TASK-012")
}

/// Change the caller's password. TASK-012: check the old one, apply the same password rules.
#[spacetimedb::reducer]
pub fn change_password(
    ctx: &ReducerContext,
    old_password: String,
    new_password: String,
) -> Result<(), String> {
    not_built("TASK-012")
}

/// The caller's account, or nothing when signed out. TASK-013.
#[spacetimedb::view(accessor = my_account, public)]
pub fn my_account(ctx: &ViewContext) -> Option<MyAccount> {
    None
}
