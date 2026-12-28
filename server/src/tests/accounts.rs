//! Registering, logging in, sessions, and who can read a profile.

use super::*;
use crate::auth::{
    change_password, client_connected, login, logout, logout_others, user_account__view,
};
use crate::profiles::{
    choose_role, clean_tags, interest__view, profiles, set_photo, visible_profile_details,
};

fn try_login(world: &World, browser: &str, email: &str, password: &str) -> Result<(), String> {
    let mut ctx = world.ctx.procedure_context(person(browser));
    login(&mut ctx, email.into(), password.into())
}

fn sign_up(
    world: &World,
    name: &str,
    email: &str,
    password: &str,
    role: Role,
) -> Result<(), String> {
    world.run(name, |ctx| {
        register(
            ctx,
            email.into(),
            password.into(),
            role,
            name.into(),
            Level::College,
        )
    })
}

#[test]
fn registering_signs_you_in_and_hides_the_password() {
    let world = World::new();
    sign_up(&world, "ana", "  Ana@Example.com ", PASSWORD, Role::Student).unwrap();
    let me = world.see("ana", my_account).unwrap();
    assert_eq!(me.email, "ana@example.com");
    assert_eq!(me.role, Role::Student);
    let stored = world
        .see("ana", |ctx| ctx.db.user_account().id().find(me.id))
        .unwrap();
    let hash = stored.password_hash.unwrap();
    assert!(hash.starts_with("$argon2id$"));
    assert!(!hash.contains(PASSWORD));
    assert!(world.see("stranger", my_account).is_none());
}

#[test]
fn the_same_password_gets_a_different_hash_each_time() {
    let world = World::new();
    sign_up(&world, "ana", "ana@example.com", PASSWORD, Role::Student).unwrap();
    sign_up(&world, "ben", "ben@example.com", PASSWORD, Role::Student).unwrap();
    let hash = |email: &str| {
        let email = email.to_string();
        world.see("ana", |ctx| {
            ctx.db
                .user_account()
                .email()
                .find(&email)
                .unwrap()
                .password_hash
        })
    };
    assert_ne!(hash("ana@example.com"), hash("ben@example.com"));
}

#[test]
fn bad_sign_ups_are_refused() {
    let world = World::new();
    let weak = ["short1", "nodigitsatall", "1234567890123"];
    for password in weak {
        assert!(sign_up(&world, "ana", "ana@example.com", password, Role::Student).is_err());
    }
    for email in [
        "",
        "ana",
        "ana@",
        "@example.com",
        "ana@example",
        "a na@example.com",
    ] {
        assert!(
            sign_up(&world, "ana", email, PASSWORD, Role::Student).is_err(),
            "{email}"
        );
    }
    sign_up(&world, "ana", "ana@example.com", PASSWORD, Role::Student).unwrap();
    let again = sign_up(&world, "ben", "ANA@example.com", PASSWORD, Role::Student);
    assert_eq!(again.unwrap_err(), "Email already registered.");
}

#[test]
fn only_the_admin_email_becomes_admin() {
    let world = World::new();
    assert!(sign_up(&world, "eve", "eve@example.com", PASSWORD, Role::Admin).is_err());
    assert!(sign_up(
        &world,
        "eve",
        "admin@example.com",
        "wrong password 123",
        Role::Student
    )
    .is_err());
    sign_up(&world, "boss", "admin@example.com", PASSWORD, Role::Student).unwrap();
    assert_eq!(world.see("boss", my_account).unwrap().role, Role::Admin);
}

#[test]
fn logging_out_and_back_in_works_from_another_browser() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.run("ana", logout).unwrap();
    assert!(world.see("ana", my_account).is_none());
    try_login(&world, "phone", "ANA@example.com", PASSWORD).unwrap();
    assert_eq!(
        world.see("phone", my_account).unwrap().email,
        "ana@example.com"
    );
}

#[test]
fn a_wrong_password_and_an_unknown_email_look_the_same() {
    let world = World::new();
    world.join("ana", Role::Student);
    let wrong = try_login(&world, "phone", "ana@example.com", "wrong password 1").unwrap_err();
    let unknown = try_login(&world, "phone", "nobody@example.com", PASSWORD).unwrap_err();
    assert_eq!(wrong, unknown);
}

#[test]
fn five_wrong_passwords_lock_the_account_for_15_minutes() {
    let world = World::new();
    world.join("ana", Role::Student);
    for _ in 0..5 {
        try_login(&world, "phone", "ana@example.com", "wrong password 1").unwrap_err();
    }
    let locked = try_login(&world, "phone", "ana@example.com", PASSWORD).unwrap_err();
    assert!(locked.contains("15 minutes"), "{locked}");
    world.wait(15 * 60);
    try_login(&world, "phone", "ana@example.com", PASSWORD).unwrap();
}

#[test]
fn changing_a_password_signs_out_other_browsers() {
    let world = World::new();
    world.join("ana", Role::Student);
    try_login(&world, "phone", "ana@example.com", PASSWORD).unwrap();
    let new = "another secret 9";
    assert!(world
        .run("ana", |ctx| change_password(ctx, "nope".into(), new.into()))
        .is_err());
    world
        .run("ana", |ctx| {
            change_password(ctx, PASSWORD.into(), new.into())
        })
        .unwrap();
    assert!(world.see("ana", my_account).is_some());
    assert!(world.see("phone", my_account).is_none());
    assert!(try_login(&world, "phone", "ana@example.com", PASSWORD).is_err());
    try_login(&world, "phone", "ana@example.com", new).unwrap();
}

#[test]
fn other_devices_can_be_logged_out_from_here() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    try_login(&world, "phone", "ana@example.com", PASSWORD).unwrap();
    assert!(world.run("stranger", logout_others).is_err());
    world.run("ana", logout_others).unwrap();
    assert!(world.see("ana", my_account).is_some());
    assert!(world.see("phone", my_account).is_none());
    assert!(world.see("ben", my_account).is_some());
}

#[test]
fn a_session_ends_after_30_days_away() {
    let world = World::new();
    world.join("ana", Role::Student);
    let connect = |ctx: &ReducerContext| {
        client_connected(ctx);
        Ok(())
    };
    world.wait(29 * 24 * HOUR);
    world.run("ana", connect).unwrap();
    assert!(world.see("ana", my_account).is_some());
    world.wait(31 * 24 * HOUR);
    world.run("ana", connect).unwrap();
    assert!(world.see("ana", my_account).is_none());
}

#[test]
fn signed_out_people_see_no_profiles() {
    let world = World::new();
    world.join("ana", Role::Student);
    assert_eq!(world.see("stranger", profiles).len(), 0);
    assert_eq!(world.see("stranger", visible_profile_details).len(), 0);
    assert!(world
        .run("stranger", |ctx| update_profile(ctx, profile_input("x")))
        .is_err());
}

#[test]
fn unfinished_sign_ups_stay_hidden_from_others() {
    let world = World::new();
    world.join("ana", Role::Student);
    sign_up(&world, "max", "max@example.com", PASSWORD, Role::Mentor).unwrap();
    assert_eq!(world.see("ana", profiles).len(), 1);
    assert_eq!(world.see("max", profiles).len(), 2);
    let early = world.run("max", finish_onboarding).unwrap_err();
    assert_eq!(early, "Add at least three interests.");
}

#[test]
fn private_goals_reach_only_a_mentor_the_student_asked() {
    let world = World::new();
    let ana = world.join("ana", Role::Student);
    let max = world.join("max", Role::Mentor);
    world.join("ben", Role::Student);
    let goals = |viewer: &str| {
        let details = world.see(viewer, visible_profile_details);
        details
            .into_iter()
            .find(|detail| detail.user_id == ana)
            .unwrap()
            .career_goals
    };
    assert!(goals("ana").is_some());
    assert!(goals("max").is_none());
    world
        .run("ana", |ctx| {
            send_request(ctx, max, String::new(), NOTE.into())
        })
        .unwrap();
    assert!(goals("max").is_some());
    assert!(goals("ben").is_none());
}

#[test]
fn a_role_is_fixed_once_setup_is_done() {
    let world = World::new();
    sign_up(&world, "max", "max@example.com", PASSWORD, Role::Student).unwrap();
    assert!(world
        .run("max", |ctx| choose_role(ctx, Role::Admin, Level::College))
        .is_err());
    world
        .run("max", |ctx| {
            choose_role(ctx, Role::Mentor, Level::Professional)
        })
        .unwrap();
    assert_eq!(world.see("max", my_account).unwrap().role, Role::Mentor);
    world.join("ana", Role::Student);
    assert!(world
        .run("ana", |ctx| choose_role(ctx, Role::Mentor, Level::College))
        .is_err());
}

#[test]
fn tags_are_cleaned_and_limited() {
    let tags =
        |names: &[&str]| clean_tags(&names.iter().map(|n| n.to_string()).collect::<Vec<_>>());
    assert_eq!(
        tags(&[" Robotics", "robotics", "AI"]).unwrap(),
        ["Robotics", "AI"]
    );
    assert!(tags(&["a"]).is_err());
    assert!(tags(&["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"]).is_err());
    // Someone else's spelling joins the same entry instead of making a second one.
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    for (name, tag) in [("ana", "Zoology"), ("ben", "zoology")] {
        let set = |ctx: &ReducerContext| set_tags(ctx, TagKind::Skill, vec![tag.into()]);
        world.run(name, set).unwrap();
    }
    world.see("ana", |ctx| {
        let entry = ctx.db.interest().key().find("zoology".to_string()).unwrap();
        assert_eq!(entry.name, "Zoology");
    });
}

#[test]
fn a_photo_must_be_a_small_jpeg() {
    let world = World::new();
    world.join("ana", Role::Student);
    let save = |photo: &str| world.run("ana", |ctx| set_photo(ctx, photo.into()));
    save("data:image/jpeg;base64,AAAA").unwrap();
    assert!(save("https://example.com/track.gif").is_err());
    assert!(save("data:image/svg+xml;base64,AAAA").is_err());
    assert!(save("data:image/jpeg;base64,AA\");x").is_err());
    let large = format!("data:image/jpeg;base64,{}", "A".repeat(24_001));
    assert!(save(&large).is_err());
    save("").unwrap();
}
