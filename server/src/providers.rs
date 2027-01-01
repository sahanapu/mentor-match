//! "Continue with Google" and "Continue with Apple".
//!
//! 1. The page makes a random `nonce` and saves it here from the browser's normal connection.
//! 2. Google or Apple signs a token that contains the person's email and that same nonce.
//! 3. The page opens a second, short connection with that token. SpacetimeDB checks the
//!    signature against the provider's public keys before any of our code runs.
//! 4. `finish_provider_sign_in` reads the token, finds the browser that owns the nonce, and
//!    signs that browser in. A stolen or replayed token fails, because its nonce is gone.

use crate::auth::{create_account, is_admin_email, require_user, start_session};
use crate::auth::{login_session, user_account, AccountStatus};
use crate::{check, Level, Role};
use spacetimedb::{Identity, ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};
use std::time::Duration;

const ATTEMPT_LIFETIME: Duration = Duration::from_secs(10 * 60);

/// A company whose sign-in we accept.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Provider {
    Google,
    Apple,
}

/// Links an outside login to an account. Private.
#[spacetimedb::table(accessor = provider_login)]
pub struct ProviderLogin {
    /// The provider and its permanent id for this person, such as `Google:1093`.
    #[primary_key]
    pub key: String,
    #[index(btree)]
    pub user_id: u64,
    pub provider: Provider,
    pub created_at: Timestamp,
}

/// A sign-in that has started but not finished. Private, deleted when used.
#[spacetimedb::table(accessor = provider_attempt)]
pub struct ProviderAttempt {
    #[primary_key]
    pub nonce: String,
    #[index(btree)]
    pub browser: Identity,
    pub created_at: Timestamp,
}

/// Remember which browser is about to sign in with a provider.
#[spacetimedb::reducer]
pub fn begin_provider_sign_in(ctx: &ReducerContext, nonce: String) -> Result<(), String> {
    let nonce = check::bounded("Nonce", &nonce, 32, 128)?;
    // One attempt per browser, so old ones never pile up.
    ctx.db.provider_attempt().browser().delete(ctx.sender());
    ctx.db
        .provider_attempt()
        .try_insert(ProviderAttempt {
            nonce,
            browser: ctx.sender(),
            created_at: ctx.timestamp,
        })
        .map_err(|_| "Try again.")?;
    Ok(())
}

/// Finish a sign-in. Called from a connection that was opened with the provider's token.
#[spacetimedb::reducer]
pub fn finish_provider_sign_in(ctx: &ReducerContext, display_name: String) -> Result<(), String> {
    let token = ctx.sender_auth().jwt().ok_or("Sign in was not finished.")?;
    let (provider, client_id) = match token.issuer() {
        "https://accounts.google.com" => (Provider::Google, ctx.env.get("GOOGLE_CLIENT_ID")),
        "https://appleid.apple.com" => (Provider::Apple, ctx.env.get("APPLE_CLIENT_ID")),
        _ => return Err("Use Google or Apple to sign in.".into()),
    };
    // The token must have been made for our site, not for some other app.
    let client_id = client_id.ok_or("This sign-in is not set up yet.")?;
    if !token.audience().contains(&client_id) {
        return Err("That sign-in was meant for a different site.".into());
    }
    let claims: serde_json::Value =
        serde_json::from_str(token.raw_payload()).map_err(|_| "Sign in was not finished.")?;
    let claim = |name: &str| claims[name].as_str().unwrap_or("").to_string();

    let attempt = ctx
        .db
        .provider_attempt()
        .nonce()
        .find(claim("nonce"))
        .filter(|attempt| ctx.timestamp < attempt.created_at + ATTEMPT_LIFETIME)
        .ok_or("That sign-in expired. Try again.")?;
    ctx.db.provider_attempt().nonce().delete(&attempt.nonce);

    let key = format!("{provider:?}:{}", token.subject());
    let session = ctx.db.login_session().identity().find(attempt.browser);
    let user_id = match ctx.db.provider_login().key().find(&key) {
        // Connecting it in Settings must not quietly switch to the other account.
        Some(known) if session.as_ref().is_some_and(|s| s.user_id != known.user_id) => {
            return Err(format!(
                "That {provider:?} account is connected to a different MentorshipMatch account."
            ));
        }
        Some(known) => known.user_id,
        None => {
            let user_id = match session {
                // Already signed in with a password: connect the provider to that account.
                Some(session) => session.user_id,
                None => {
                    // Apple sends "true" as text and Google sends a real true.
                    let verified = &claims["email_verified"];
                    if verified != &serde_json::json!(true)
                        && verified != &serde_json::json!("true")
                    {
                        return Err("Verify your email with that provider first.".into());
                    }
                    let email = check::email(&claim("email"))?;
                    // Never merge into an existing account on a matching email alone. We don't
                    // verify emails, so a stranger could have registered it first.
                    if ctx.db.user_account().email().find(&email).is_some() {
                        return Err("That email already has an account. Log in with your password, then connect this in Settings.".into());
                    }
                    // Google puts the name in the token. Apple gives it to the page, once.
                    let name = [claim("name"), display_name, "New member".into()]
                        .into_iter()
                        .find(|name| !name.trim().is_empty())
                        .unwrap_or_default();
                    let name: String = name.trim().chars().take(60).collect();
                    // Onboarding asks everyone but the admin for their real role and level.
                    let role = if is_admin_email(ctx, &email) {
                        Role::Admin
                    } else {
                        Role::Student
                    };
                    create_account(
                        ctx,
                        email,
                        None,
                        role,
                        check::text("Name", &name, 1, 60)?,
                        Level::HighSchool,
                    )?
                    .id
                }
            };
            ctx.db.provider_login().insert(ProviderLogin {
                key,
                user_id,
                provider,
                created_at: ctx.timestamp,
            });
            user_id
        }
    };
    let account = ctx.db.user_account().id().find(user_id);
    if account.is_none_or(|account| account.status == AccountStatus::Suspended) {
        return Err("This account is suspended.".into());
    }
    start_session(ctx, attempt.browser, user_id);
    Ok(())
}

/// Disconnect a provider. Refused when it is the only way into the account.
#[spacetimedb::reducer]
pub fn disconnect_provider(ctx: &ReducerContext, provider: Provider) -> Result<(), String> {
    let me = require_user(ctx)?;
    let logins: Vec<_> = ctx.db.provider_login().user_id().filter(me.id).collect();
    let stays = logins.iter().any(|login| login.provider != provider);
    if me.password_hash.is_none() && !stays {
        return Err("Set a password first, or you won't be able to log in.".into());
    }
    for login in logins.iter().filter(|login| login.provider == provider) {
        ctx.db.provider_login().key().delete(&login.key);
    }
    Ok(())
}

/// One provider connected to the caller's account.
#[derive(SpacetimeType)]
pub struct ConnectedProvider {
    pub provider: Provider,
}

/// Providers connected to the caller's account, for Settings.
#[spacetimedb::view(accessor = my_providers, public)]
pub fn my_providers(ctx: &ViewContext) -> Vec<ConnectedProvider> {
    let Some(me) = crate::auth::viewer(ctx) else {
        return Vec::new();
    };
    let logins = ctx.db.provider_login().user_id().filter(me.id);
    logins
        .map(|login| ConnectedProvider {
            provider: login.provider,
        })
        .collect()
}
