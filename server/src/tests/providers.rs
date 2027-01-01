//! Google and Apple sign-in, including the ways someone might try to cheat it.

use super::*;
use crate::providers::{begin_provider_sign_in, disconnect_provider, finish_provider_sign_in};
use crate::providers::{my_providers, Provider};
use serde_json::{json, Value};

const NONCE: &str = "0123456789abcdef0123456789abcdef";

fn world() -> World {
    let world = World::new();
    world.ctx.set_env("GOOGLE_CLIENT_ID", "our-site").unwrap();
    world.ctx.set_env("APPLE_CLIENT_ID", "our-site").unwrap();
    world
}

fn google() -> Value {
    json!({
        "iss": "https://accounts.google.com", "sub": "g-1", "aud": "our-site",
        "email": "ana@gmail.com", "email_verified": true, "name": "Ana Lopez", "nonce": NONCE,
    })
}

fn begin(world: &World, browser: &str) {
    begin_with(world, browser, NONCE);
}

fn begin_with(world: &World, browser: &str, nonce: &str) {
    world
        .run(browser, |ctx| begin_provider_sign_in(ctx, nonce.into()))
        .unwrap();
}

fn finish(world: &World, claims: Value) -> Result<(), String> {
    world.ctx.with_reducer_tx(token(claims), |ctx| {
        finish_provider_sign_in(ctx, String::new())
    })
}

#[test]
fn a_new_google_user_gets_an_account_in_the_browser_that_asked() {
    let world = world();
    begin(&world, "laptop");
    finish(&world, google()).unwrap();
    let me = world.see("laptop", my_account).unwrap();
    assert_eq!(me.email, "ana@gmail.com");
    assert!(!me.has_password);
    // Coming back later signs in to the same account.
    begin(&world, "phone");
    finish(&world, google()).unwrap();
    assert_eq!(world.see("phone", my_account).unwrap().id, me.id);
}

#[test]
fn a_token_works_only_once() {
    let world = world();
    begin(&world, "laptop");
    finish(&world, google()).unwrap();
    assert!(finish(&world, google()).unwrap_err().contains("expired"));
}

#[test]
fn an_old_attempt_expires() {
    let world = world();
    begin(&world, "laptop");
    world.wait(11 * 60);
    assert!(finish(&world, google()).unwrap_err().contains("expired"));
}

#[test]
fn tokens_for_other_sites_or_companies_are_refused() {
    let world = world();
    begin(&world, "laptop");
    let changes = [
        ("aud", json!("another-site")),
        ("iss", json!("https://evil.example")),
        ("nonce", json!("ffffffffffffffffffffffffffffffff")),
        ("email_verified", json!(false)),
    ];
    for (claim, value) in changes {
        let mut claims = google();
        claims[claim] = value;
        assert!(finish(&world, claims).is_err(), "{claim}");
        assert!(world.see("laptop", my_account).is_none(), "{claim}");
    }
}

#[test]
fn a_matching_email_never_takes_over_a_password_account() {
    let world = world();
    world
        .run("ana", |ctx| {
            let email = "ana@gmail.com".to_string();
            register(
                ctx,
                email,
                PASSWORD.into(),
                Role::Student,
                "Ana".into(),
                Level::College,
            )
        })
        .unwrap();
    begin(&world, "laptop");
    assert!(finish(&world, google())
        .unwrap_err()
        .contains("already has an account"));
    // Signed in with the password first, the same steps connect Google instead.
    let nonce = "another-nonce-another-nonce-1234";
    begin_with(&world, "ana", nonce);
    let mut claims = google();
    claims["nonce"] = json!(nonce);
    finish(&world, claims).unwrap();
    assert_eq!(world.see("ana", my_providers).len(), 1);
}

#[test]
fn apple_sends_verified_as_text() {
    let world = world();
    begin(&world, "laptop");
    let mut claims = google();
    claims["iss"] = json!("https://appleid.apple.com");
    claims["email_verified"] = json!("true");
    finish(&world, claims).unwrap();
    assert!(world.see("laptop", my_providers)[0].provider == Provider::Apple);
}

#[test]
fn the_only_way_in_cannot_be_removed() {
    let world = world();
    begin(&world, "laptop");
    finish(&world, google()).unwrap();
    let remove = |ctx: &ReducerContext| disconnect_provider(ctx, Provider::Google);
    assert!(world.run("laptop", remove).is_err());
    world
        .run("laptop", |ctx| {
            crate::auth::change_password(ctx, String::new(), PASSWORD.into())
        })
        .unwrap();
    world.run("laptop", remove).unwrap();
    assert_eq!(world.see("laptop", my_providers).len(), 0);
}

#[test]
fn connecting_a_taken_google_account_does_not_switch_accounts() {
    let world = world();
    begin(&world, "laptop");
    finish(&world, google()).unwrap();
    world.join("ben", Role::Student);
    begin(&world, "ben");
    assert!(finish(&world, google())
        .unwrap_err()
        .contains("different MentorshipMatch account"));
    assert_eq!(
        world.see("ben", my_account).unwrap().email,
        "ben@example.com"
    );
    assert_eq!(world.see("ben", my_providers).len(), 0);
}

#[test]
fn the_site_owner_can_start_with_google() {
    let world = world();
    world.ctx.set_env("ADMIN_EMAIL", "Ana@gmail.com").unwrap();
    begin(&world, "laptop");
    finish(&world, google()).unwrap();
    assert!(world.see("laptop", my_account).unwrap().role == Role::Admin);
}
