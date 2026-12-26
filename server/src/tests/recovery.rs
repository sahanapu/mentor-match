//! Reset links after a forgotten password.

use super::*;
use crate::auth::{login, user_account__view};
use crate::notify::email_job__view;
use crate::recovery::{admin_save_reset_code, email_link, password_reset__view};
use crate::recovery::{request_password_reset, reset_password};

const NEW: &str = "a brand new 42";

/// What an admin's browser does: make a code, have it saved, and build the link's last part.
fn code_for(world: &World, admin: &str, user_id: u64) -> Result<String, String> {
    use std::sync::atomic::{AtomicU32, Ordering};
    static MADE: AtomicU32 = AtomicU32::new(0);
    let secret = format!("{CODE}{}", MADE.fetch_add(1, Ordering::Relaxed));
    world.run(admin, |ctx| {
        admin_save_reset_code(ctx, user_id, secret.clone())
    })?;
    Ok(format!("{user_id}.{secret}"))
}

fn use_code(world: &World, browser: &str, code: &str, password: &str) -> Result<(), String> {
    world.run(browser, |ctx| {
        reset_password(ctx, code.into(), password.into())
    })
}

fn log_in(world: &World, browser: &str, email: &str, password: &str) -> Result<(), String> {
    let mut ctx = world.ctx.procedure_context(person(browser));
    login(&mut ctx, email.into(), password.into())
}

#[test]
fn a_reset_link_works_once_and_logs_out_other_browsers() {
    let world = World::new();
    world.join("admin", Role::Admin);
    let ana = world.join("ana", Role::Student);
    let code = code_for(&world, "admin", ana).unwrap();
    assert!(use_code(&world, "phone", &code, "short1").is_err());
    use_code(&world, "phone", &code, NEW).unwrap();
    assert_eq!(world.see("phone", my_account).unwrap().id, ana);
    assert!(world.see("ana", my_account).is_none());
    assert!(use_code(&world, "thief", &code, NEW).is_err());
    assert!(log_in(&world, "ana", "ana@example.com", PASSWORD).is_err());
    log_in(&world, "ana", "ana@example.com", NEW).unwrap();
}

#[test]
fn wrong_old_and_expired_codes_are_refused() {
    let world = World::new();
    world.join("admin", Role::Admin);
    let ana = world.join("ana", Role::Student);
    let ben = world.join("ben", Role::Student);
    let first = code_for(&world, "admin", ana).unwrap();
    let second = code_for(&world, "admin", ana).unwrap();
    let secret = second.split_once('.').unwrap().1;
    for wrong in [
        first.clone(),
        format!("{ben}.{secret}"),
        format!("{ana}."),
        format!("{ana}.wrong"),
        String::new(),
    ] {
        assert!(use_code(&world, "thief", &wrong, NEW).is_err());
    }
    world.wait(HOUR + 1);
    assert!(use_code(&world, "ana", &second, NEW)
        .unwrap_err()
        .contains("expired"));
}

#[test]
fn only_the_hash_of_a_code_is_stored() {
    let world = World::new();
    world.join("admin", Role::Admin);
    let ana = world.join("ana", Role::Student);
    let code = code_for(&world, "admin", ana).unwrap();
    let row = world
        .see("ana", |ctx| ctx.db.password_reset().user_id().find(ana))
        .unwrap();
    assert!(row.code_hash.starts_with("$argon2id$"));
    assert!(!row.code_hash.contains(code.split_once('.').unwrap().1));
}

#[test]
fn only_admins_make_links_and_not_for_themselves() {
    let world = World::new();
    let admin = world.join("admin", Role::Admin);
    let ana = world.join("ana", Role::Student);
    world.join("max", Role::Mentor);
    for name in ["ana", "max", "stranger"] {
        assert!(code_for(&world, name, ana).is_err());
    }
    assert!(code_for(&world, "admin", admin).is_err());
}

#[test]
fn changing_the_password_cancels_an_open_link() {
    let world = World::new();
    world.join("admin", Role::Admin);
    let ana = world.join("ana", Role::Student);
    let code = code_for(&world, "admin", ana).unwrap();
    world
        .run("ana", |ctx| {
            crate::auth::change_password(ctx, PASSWORD.into(), NEW.into())
        })
        .unwrap();
    assert!(use_code(&world, "thief", &code, PASSWORD).is_err());
}

#[test]
fn a_reset_unlocks_an_account_but_not_a_suspended_one() {
    use crate::admin::admin_set_user_status;
    use crate::auth::AccountStatus;
    let world = World::new();
    world.join("admin", Role::Admin);
    let ana = world.join("ana", Role::Student);
    for _ in 0..5 {
        assert!(log_in(&world, "ana", "ana@example.com", "wrong pass 1").is_err());
    }
    let code = code_for(&world, "admin", ana).unwrap();
    use_code(&world, "ana", &code, NEW).unwrap();
    let account = world.see("ana", |ctx| ctx.db.user_account().id().find(ana));
    assert!(account.unwrap().locked_until.is_none());

    let code = code_for(&world, "admin", ana).unwrap();
    world
        .run("admin", |ctx| {
            admin_set_user_status(ctx, ana, AccountStatus::Suspended)
        })
        .unwrap();
    assert!(use_code(&world, "ana", &code, NEW)
        .unwrap_err()
        .contains("suspended"));
}

#[test]
fn asking_by_email_never_says_who_has_an_account() {
    let world = World::new();
    let ana = world.join("ana", Role::Student);
    let ask = |email: &str| {
        let email = email.to_string();
        world.run("stranger", |ctx| request_password_reset(ctx, email))
    };
    assert!(ask("ana@example.com")
        .unwrap_err()
        .contains("can't send email"));
    world.ctx.set_env("RESEND_API_KEY", "test").unwrap();
    world
        .ctx
        .set_env("SITE_URL", "https://atria.example/")
        .unwrap();
    // Codes made from the clock could be guessed, so there is no email without a secret.
    assert!(ask("ana@example.com").is_err());
    world.ctx.set_env("CODE_SECRET", "too short").unwrap();
    assert!(ask("ana@example.com").is_err());
    world.ctx.set_env("CODE_SECRET", CODE).unwrap();
    assert_eq!(ask("nobody@example.com"), ask(" Ana@Example.com "));
    let queued = world.see("ana", |ctx| ctx.db.email_job().count());
    assert_eq!(queued, 1);

    // The link points at our own site, and a second email has to wait five minutes.
    let link = || {
        let mut link = None;
        world
            .run("ana", |ctx| {
                link = email_link(ctx, ana);
                Ok(())
            })
            .unwrap();
        link
    };
    let first = link().unwrap();
    let code = first.strip_prefix("https://atria.example/reset#").unwrap();
    assert!(link().is_none());
    use_code(&world, "ana", code, NEW).unwrap();
    assert!(link().is_some());
}
