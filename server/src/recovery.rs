//! Getting back in after a forgotten password.
//!
//! 1. Someone types their email, or an admin makes a link for them.
//! 2. `save_code` saves only the hash of a secret code. The code itself goes into the link:
//!    `/reset#12.9f3c...` (the account id, then the code). For an email the server makes the
//!    code with `CODE_SECRET`. For an admin's link, the admin's browser makes it.
//! 3. `reset_password` checks the code against the hash and saves the new password.
//!
//! A link works once and for one hour. Asking for a new one replaces the old one.

use crate::admin::{audit, TargetKind};
use crate::auth::{code_from_secret, hash_password, password_matches, require_role, set_password};
use crate::auth::{user_account, AccountStatus};
use crate::notify::{queue_email, EmailKind};
use crate::{check, Role};
use spacetimedb::{ReducerContext, Table, Timestamp};
use std::time::Duration;

const LINK_LIFETIME: Duration = Duration::from_secs(60 * 60);
/// How long until the same person can be emailed another link.
const EMAIL_WAIT: Duration = Duration::from_secs(5 * 60);

/// An unused reset link. Private, and useless if leaked, because the code is hashed.
#[spacetimedb::table(accessor = password_reset)]
pub struct PasswordReset {
    #[primary_key]
    pub user_id: u64,
    pub code_hash: String,
    pub created_at: Timestamp,
}

/// The site's secret setting, when it is set and long enough.
fn site_secret(ctx: &ReducerContext) -> Option<String> {
    ctx.env
        .get("CODE_SECRET")
        .filter(|secret| secret.len() >= 32)
}

/// Save the hash of a new reset code for an account, replacing any older one.
fn save_code(ctx: &ReducerContext, user_id: u64, secret: &str) -> Result<(), String> {
    let code_hash = hash_password(ctx, secret)?;
    ctx.db.password_reset().user_id().delete(user_id);
    ctx.db.password_reset().insert(PasswordReset {
        user_id,
        code_hash,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// The link for a reset email, or `None` when this person was sent one a moment ago.
pub fn email_link(ctx: &ReducerContext, user_id: u64) -> Option<String> {
    let site = ctx.env.get("SITE_URL")?;
    let last = ctx.db.password_reset().user_id().find(user_id);
    if last.is_some_and(|last| ctx.timestamp < last.created_at + EMAIL_WAIT) {
        return None;
    }
    let now = ctx.timestamp.to_micros_since_unix_epoch();
    let code = code_from_secret(&site_secret(ctx)?, &format!("reset {user_id} {now}")).ok()?;
    save_code(ctx, user_id, &code).ok()?;
    let site = site.trim_end_matches('/');
    Some(format!("{site}/reset#{user_id}.{code}"))
}

/// Email a reset link. The answer is the same whether or not the email has an account, so
/// nobody can use this to find out who is on the site.
#[spacetimedb::reducer]
pub fn request_password_reset(ctx: &ReducerContext, email: String) -> Result<(), String> {
    let ready = ["RESEND_API_KEY", "SITE_URL"]
        .into_iter()
        .all(|name| ctx.env.get(name).is_some());
    if !ready || site_secret(ctx).is_none() {
        return Err("This site can't send email yet. Ask an admin for a reset link.".into());
    }
    let email = email.trim().to_lowercase();
    if let Some(account) = ctx.db.user_account().email().find(&email) {
        if account.status == AccountStatus::Active {
            queue_email(ctx, EmailKind::PasswordReset, account.id);
        }
    }
    Ok(())
}

/// Save a reset code that an admin's browser made, for an admin to pass on. For sites without
/// email. Written to the audit log.
#[spacetimedb::reducer]
pub fn admin_save_reset_code(
    ctx: &ReducerContext,
    user_id: u64,
    secret: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    if admin.id == user_id {
        return Err("Change your own password in Settings.".into());
    }
    let account = ctx
        .db
        .user_account()
        .id()
        .find(user_id)
        .ok_or("User not found.")?;
    save_code(ctx, user_id, &check::secret(&secret)?)?;
    audit(
        ctx,
        admin.id,
        "Made a password reset link",
        TargetKind::User,
        user_id,
        account.email,
    );
    Ok(())
}

/// Use a reset link: save the new password, log out every other browser, and sign in here.
#[spacetimedb::reducer]
pub fn reset_password(ctx: &ReducerContext, code: String, password: String) -> Result<(), String> {
    let expired = "That reset link expired or was already used. Ask for a new one.";
    let (user_id, secret) = code.trim().split_once('.').ok_or(expired)?;
    let user_id: u64 = user_id.parse().map_err(|_| expired)?;
    let reset = ctx
        .db
        .password_reset()
        .user_id()
        .find(user_id)
        .filter(|reset| ctx.timestamp < reset.created_at + LINK_LIFETIME)
        .ok_or(expired)?;
    if !password_matches(&reset.code_hash, secret) {
        return Err(expired.into());
    }
    let account = ctx.db.user_account().id().find(user_id).ok_or(expired)?;
    set_password(ctx, account, &password)
}
