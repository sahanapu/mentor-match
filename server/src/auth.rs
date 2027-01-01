//! Accounts, login sessions and the role guard. TASK-011, TASK-012, TASK-013.
//!
//! Every browser has a SpacetimeDB identity. Signing in links that identity to an account
//! with a `login_session` row, and `require_role` reads the row back on every call.

use crate::directory::mentor_invite;
use crate::profiles::{create_profile, profile};
use crate::recovery::password_reset;
use crate::{check, Level, Role};
use argon2::password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString};
use argon2::{Algorithm, Argon2, Params, Version};
use spacetimedb::rand::RngCore;
use spacetimedb::{
    Identity, ProcedureContext, ReducerContext, SpacetimeType, Table, Timestamp, ViewContext,
};
use std::time::Duration;

const MAX_FAILED_LOGINS: u8 = 5;
const LOCKOUT: Duration = Duration::from_secs(15 * 60);
/// A browser that stays away this long has to sign in again.
const SESSION_LIFETIME: Duration = Duration::from_secs(30 * 24 * 60 * 60);
const WRONG_LOGIN: &str = "Email or password is wrong.";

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
    /// `None` for someone who only signs in with Google or Apple, or has not used their invite.
    pub password_hash: Option<String>,
    #[index(btree)]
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
    /// False for someone who has only ever used Google or Apple.
    pub has_password: bool,
    pub created_at: Timestamp,
}

/// Role guard. Every reducer that needs a signed-in user calls this first.
///
/// Caller's identity -> session -> account -> is it active -> is its role in `allowed`.
pub fn require_role(ctx: &ReducerContext, allowed: &[Role]) -> Result<UserAccount, String> {
    let session = ctx
        .db
        .login_session()
        .identity()
        .find(ctx.sender())
        .ok_or("Log in first.")?;
    let account = ctx
        .db
        .user_account()
        .id()
        .find(session.user_id)
        .ok_or("Log in first.")?;
    if account.status == AccountStatus::Suspended {
        return Err("This account is suspended.".into());
    }
    if !allowed.contains(&account.role) {
        return Err("Your account can't do that.".into());
    }
    Ok(account)
}

/// `require_role` for anything other people will see. The profile has to be finished first, so
/// there is always a name behind it. Admins skip setup.
pub fn require_ready(ctx: &ReducerContext, allowed: &[Role]) -> Result<UserAccount, String> {
    let account = require_role(ctx, allowed)?;
    let profile = ctx.db.profile().user_id().find(account.id);
    let ready = account.role == Role::Admin || profile.is_some_and(|profile| profile.onboarded);
    if !ready {
        return Err("Finish setting up your profile first.".into());
    }
    Ok(account)
}

/// `require_role` for actions open to every signed-in user.
pub fn require_user(ctx: &ReducerContext) -> Result<UserAccount, String> {
    require_role(ctx, &Role::ALL)
}

/// The signed-in account inside a view, or `None`. Views return nothing instead of an error.
pub fn viewer(ctx: &ViewContext) -> Option<UserAccount> {
    let session = ctx.db.login_session().identity().find(ctx.sender())?;
    let account = ctx.db.user_account().id().find(session.user_id)?;
    (account.status == AccountStatus::Active).then_some(account)
}

/// argon2id with the settings measured in docs/spikes.md (about 65 ms per hash).
fn argon() -> Argon2<'static> {
    let params = Params::new(19_456, 2, 1, None).expect("fixed parameters are valid");
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
}

/// Turn the site's `CODE_SECRET` setting into a code nobody can guess without it. `purpose`
/// must be different every time.
pub fn code_from_secret(site_secret: &str, purpose: &str) -> Result<String, String> {
    let mut code = [0u8; 24];
    argon()
        .hash_password_into(site_secret.as_bytes(), purpose.as_bytes(), &mut code)
        .map_err(|e| e.to_string())?;
    Ok(code.iter().map(|byte| format!("{byte:02x}")).collect())
}

/// Hash a password with a fresh random salt. The salt is stored inside the result.
pub fn hash_password(ctx: &ReducerContext, password: &str) -> Result<String, String> {
    let mut bytes = [0u8; 16];
    ctx.rng().fill_bytes(&mut bytes);
    let salt = SaltString::encode_b64(&bytes).map_err(|e| e.to_string())?;
    let hash = argon()
        .hash_password(password.as_bytes(), &salt)
        .map_err(|e| e.to_string())?;
    Ok(hash.to_string())
}

pub fn password_matches(hash: &str, password: &str) -> bool {
    PasswordHash::new(hash).is_ok_and(|parsed| {
        argon()
            .verify_password(password.as_bytes(), &parsed)
            .is_ok()
    })
}

/// Insert an account and its empty profile. Used by `register`, provider sign-in and import.
pub fn create_account(
    ctx: &ReducerContext,
    email: String,
    password_hash: Option<String>,
    role: Role,
    display_name: String,
    level: Level,
) -> Result<UserAccount, String> {
    if ctx.db.user_account().email().find(&email).is_some() {
        return Err("Email already registered.".into());
    }
    let account = ctx.db.user_account().insert(UserAccount {
        id: 0,
        email,
        password_hash,
        role,
        status: AccountStatus::Active,
        failed_logins: 0,
        locked_until: None,
        created_at: ctx.timestamp,
    });
    create_profile(ctx, account.id, role, display_name, level);
    Ok(account)
}

/// Link `identity` to an account, replacing whoever was signed in there.
pub fn start_session(ctx: &ReducerContext, identity: Identity, user_id: u64) {
    ctx.db.login_session().identity().delete(identity);
    ctx.db.login_session().insert(LoginSession {
        identity,
        user_id,
        created_at: ctx.timestamp,
        last_seen: ctx.timestamp,
    });
}

/// Whether this email is the site owner's, from the `ADMIN_EMAIL` setting.
pub fn is_admin_email(ctx: &ReducerContext, email: &str) -> bool {
    ctx.env
        .get("ADMIN_EMAIL")
        .is_some_and(|admin| admin.trim().eq_ignore_ascii_case(email))
}

/// Create an account, its profile and a session.
///
/// Password registration at the reserved address requires the configured bootstrap password.
#[spacetimedb::reducer]
pub fn register(
    ctx: &ReducerContext,
    email: String,
    password: String,
    role: Role,
    display_name: String,
    level: Level,
) -> Result<(), String> {
    let email = check::email(&email)?;
    check::password(&password)?;
    let display_name = check::text("Name", &display_name, 1, 60)?;
    let is_admin = is_admin_email(ctx, &email);
    if is_admin
        && !ctx
            .env
            .get("ADMIN_SETUP_HASH")
            .is_some_and(|hash| password_matches(&hash, &password))
    {
        return Err("This address is reserved. Use the configured administrator sign-in.".into());
    }
    if role == Role::Admin && !is_admin {
        return Err("Choose Student, Mentor or Company.".into());
    }
    let role = if is_admin { Role::Admin } else { role };
    let hash = hash_password(ctx, &password)?;
    let account = create_account(ctx, email, Some(hash), role, display_name, level)?;
    start_session(ctx, ctx.sender(), account.id);
    Ok(())
}

/// Check a login and start a session. A wrong password adds one to `failed_logins`.
///
/// The error is a value here, not a rollback: see `login`.
pub fn try_login(ctx: &ReducerContext, email: &str, password: &str) -> Result<(), String> {
    let email = email.trim().to_lowercase();
    let Some(mut account) = ctx.db.user_account().email().find(&email) else {
        // Do the same slow work as a real check, so timing doesn't reveal who has an account.
        hash_password(ctx, password)?;
        return Err(WRONG_LOGIN.into());
    };
    if account
        .locked_until
        .is_some_and(|until| ctx.timestamp < until)
    {
        return Err("Too many tries. Wait 15 minutes, then try again.".into());
    }
    let matches = match &account.password_hash {
        Some(hash) => password_matches(hash, password),
        None => false,
    };
    if !matches {
        account.failed_logins += 1;
        if account.failed_logins >= MAX_FAILED_LOGINS {
            account.failed_logins = 0;
            account.locked_until = Some(ctx.timestamp + LOCKOUT);
        }
        ctx.db.user_account().id().update(account);
        return Err(WRONG_LOGIN.into());
    }
    if account.status == AccountStatus::Suspended {
        return Err("This account is suspended.".into());
    }
    let user_id = account.id;
    account.failed_logins = 0;
    account.locked_until = None;
    ctx.db.user_account().id().update(account);
    start_session(ctx, ctx.sender(), user_id);
    Ok(())
}

/// Sign this browser in.
///
/// This is a procedure, not a reducer, because a reducer that returns `Err` rolls back every
/// write, and that would erase the failed-login count. Here the count is saved, and the error
/// goes back as an ordinary return value.
#[spacetimedb::procedure]
pub fn login(ctx: &mut ProcedureContext, email: String, password: String) -> Result<(), String> {
    ctx.with_tx(|tx| try_login(tx, &email, &password))
}

/// Sign this browser out by deleting its session row.
#[spacetimedb::reducer]
pub fn logout(ctx: &ReducerContext) -> Result<(), String> {
    ctx.db.login_session().identity().delete(ctx.sender());
    Ok(())
}

/// Sign the caller out everywhere except here, for a shared or lost computer.
#[spacetimedb::reducer]
pub fn logout_others(ctx: &ReducerContext) -> Result<(), String> {
    let me = require_user(ctx)?;
    end_sessions(ctx, me.id);
    start_session(ctx, ctx.sender(), me.id);
    Ok(())
}

/// Change the caller's password and sign out their other browsers.
///
/// Someone who signed up with Google or Apple has no old password, so they can set a first one.
#[spacetimedb::reducer]
pub fn change_password(
    ctx: &ReducerContext,
    old_password: String,
    new_password: String,
) -> Result<(), String> {
    let me = require_user(ctx)?;
    if let Some(hash) = &me.password_hash {
        if !password_matches(hash, &old_password) {
            return Err("Your current password is wrong.".into());
        }
    }
    set_password(ctx, me, &new_password)
}

/// Save a new password and sign in here. Every other browser is logged out, and any unused
/// invite or reset link stops working. The caller must have proved who they are first.
pub fn set_password(
    ctx: &ReducerContext,
    mut account: UserAccount,
    password: &str,
) -> Result<(), String> {
    if account.status == AccountStatus::Suspended {
        return Err("This account is suspended.".into());
    }
    check::password(password)?;
    let user_id = account.id;
    account.password_hash = Some(hash_password(ctx, password)?);
    account.failed_logins = 0;
    account.locked_until = None;
    ctx.db.user_account().id().update(account);
    ctx.db.mentor_invite().user_id().delete(user_id);
    ctx.db.password_reset().user_id().delete(user_id);
    end_sessions(ctx, user_id);
    start_session(ctx, ctx.sender(), user_id);
    Ok(())
}

/// Sign an account out everywhere.
pub fn end_sessions(ctx: &ReducerContext, user_id: u64) {
    ctx.db.login_session().user_id().delete(user_id);
}

/// Runs each time a browser connects: note the visit, or end a session that went stale.
#[spacetimedb::reducer(client_connected)]
pub fn client_connected(ctx: &ReducerContext) {
    if let Some(mut session) = ctx.db.login_session().identity().find(ctx.sender()) {
        if ctx.timestamp > session.last_seen + SESSION_LIFETIME {
            ctx.db.login_session().identity().delete(ctx.sender());
        } else {
            session.last_seen = ctx.timestamp;
            ctx.db.login_session().identity().update(session);
        }
    }
}

/// The caller's account, or nothing when signed out.
#[spacetimedb::view(accessor = my_account, public)]
pub fn my_account(ctx: &ViewContext) -> Option<MyAccount> {
    viewer(ctx).map(|me| MyAccount {
        id: me.id,
        email: me.email,
        role: me.role,
        status: me.status,
        has_password: me.password_hash.is_some(),
        created_at: me.created_at,
    })
}
