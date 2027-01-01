//! Admin actions, flags, reports, imports and invites.

use super::*;
use crate::admin::*;
use crate::auth::AccountStatus;
use crate::booking::complete_booking;
use crate::directory::*;
use crate::outreach::professors;
use crate::profiles::profiles;
use crate::removal::admin_delete_content;
use crate::reports::{admin_reports, week_start};
use crate::reviews::leave_review;

fn mentor_row(name: &str, code: &str) -> MentorRow {
    MentorRow {
        email: format!("{name}@example.org"),
        name: name.into(),
        field: "Healthcare".into(),
        org: "City Hospital".into(),
        career: "Nurse".into(),
        bio: "Works nights.".into(),
        interests: vec!["public health".into(), "biology".into(), "medicine".into()],
        skills: vec!["triage".into()],
        format: MeetingFormat::Remote,
        photo_url: "/mentor0.jpg".into(),
        invite_code: code.into(),
    }
}

pub fn add_professor(world: &World) {
    world.join("admin", Role::Student);
    let row = ProfessorRow {
        name: "Dr. Example".into(),
        org: "Example University".into(),
        field: "Engineering".into(),
        topic: "Soft robotics".into(),
        skills: "python".into(),
        career: "Engineer".into(),
        bio: String::new(),
        email: String::new(),
        format: MeetingFormat::Remote,
        website: "https://example.edu/people/example".into(),
    };
    world
        .run("admin", |ctx| admin_import_professors(ctx, vec![row]))
        .unwrap();
}

#[test]
fn admin_screens_are_empty_for_everyone_else() {
    let world = World::new();
    let max = world.join("max", Role::Mentor);
    world.join("admin", Role::Student);
    for outsider in ["max", "stranger"] {
        assert_eq!(world.see(outsider, admin_users).len(), 0);
        assert_eq!(world.see(outsider, admin_flags).len(), 0);
        assert_eq!(world.see(outsider, admin_audit).len(), 0);
        assert_eq!(world.see(outsider, admin_invites).len(), 0);
        assert!(world.see(outsider, admin_reports).is_none());
        assert!(world
            .run(outsider, |ctx| admin_set_role(ctx, max, Role::Admin))
            .is_err());
    }
    assert_eq!(world.see("admin", admin_users).len(), 2);
}

#[test]
fn suspending_signs_someone_out_and_hides_them() {
    let world = World::new();
    world.join("admin", Role::Student);
    world.join("ana", Role::Student);
    let max = world.join("max", Role::Mentor);
    let set = |status| world.run("admin", |ctx| admin_set_user_status(ctx, max, status));
    set(AccountStatus::Suspended).unwrap();
    assert!(world.see("max", my_account).is_none());
    assert!(world
        .see("ana", profiles)
        .iter()
        .all(|profile| profile.user_id != max));
    let mut ctx = world.ctx.procedure_context(person("max"));
    let login = crate::auth::login(&mut ctx, "max@example.com".into(), PASSWORD.into());
    assert_eq!(login.unwrap_err(), "This account is suspended.");
    set(AccountStatus::Active).unwrap();
    assert_eq!(world.see("admin", admin_audit).len(), 2);
}

#[test]
fn admins_cannot_lock_themselves_out() {
    let world = World::new();
    let admin = world.join("admin", Role::Student);
    let suspended = AccountStatus::Suspended;
    assert!(world
        .run("admin", |ctx| admin_set_user_status(ctx, admin, suspended))
        .is_err());
    assert!(world
        .run("admin", |ctx| admin_set_role(ctx, admin, Role::Student))
        .is_err());
}

#[test]
fn you_can_only_flag_what_you_can_see() {
    let world = World::new();
    let (request, _) = world.matched();
    world.join("eve", Role::Student);
    world.join("admin", Role::Student);
    world
        .run("max", |ctx| {
            crate::chat::send_message(ctx, request, "Rude words".into())
        })
        .unwrap();
    let message = world.see("ana", crate::chat::my_messages)[0].id;
    let flag = |name: &str| {
        world.run(name, |ctx| {
            flag_content(ctx, TargetKind::Message, message, "This is rude".into())
        })
    };
    assert_eq!(flag("eve").unwrap_err(), "You can't report that.");
    flag("ana").unwrap();
    assert!(flag("ana").is_err());
    let report = world.see("admin", admin_flags).remove(0);
    assert_eq!(report.snapshot, "Rude words");
    let remove = |ctx: &ReducerContext| admin_delete_content(ctx, TargetKind::Message, message);
    assert!(world.run("ana", remove).is_err());
    world.run("admin", remove).unwrap();
    world
        .run("admin", |ctx| {
            admin_resolve_flag(ctx, report.id, FlagStatus::Resolved)
        })
        .unwrap();
    assert_eq!(world.see("ana", crate::chat::my_messages).len(), 0);
    assert_eq!(world.see("admin", admin_reports).unwrap().open_flags, 0);
}

#[test]
fn an_imported_mentor_is_hidden_until_they_use_their_invite() {
    let world = World::new();
    world.join("admin", Role::Student);
    world.join("ana", Role::Student);
    let code = "a-long-random-invite-code-1";
    world
        .run("admin", |ctx| {
            admin_import_mentors(ctx, vec![mentor_row("Noor", code)])
        })
        .unwrap();
    assert_eq!(
        world
            .see("ana", profiles)
            .iter()
            .filter(|p| p.role == Role::Mentor)
            .count(),
        0
    );
    assert_eq!(world.see("admin", admin_invites).len(), 1);
    let claim = |code: &str| {
        world.run("noor", |ctx| {
            claim_invite(ctx, code.into(), PASSWORD.into())
        })
    };
    assert!(claim("a-wrong-invite-code-123456").is_err());
    claim(code).unwrap();
    assert!(claim(code).is_err());
    world.run("noor", finish_onboarding).unwrap();
    let seen = world.see("ana", profiles);
    assert_eq!(
        seen.iter().find(|p| p.role == Role::Mentor).unwrap().career,
        "Nurse"
    );
}

#[test]
fn one_bad_row_cancels_the_whole_import() {
    let world = World::new();
    world.join("admin", Role::Student);
    let mut bad = mentor_row("Bad", "a-long-random-invite-code-2");
    bad.photo_url = "http://example.com/a.jpg".into();
    let rows = vec![mentor_row("Good", "a-long-random-invite-code-3"), bad];
    let error = world
        .run("admin", |ctx| admin_import_mentors(ctx, rows))
        .unwrap_err();
    assert!(error.starts_with("Row 2:"), "{error}");
    assert_eq!(world.see("admin", admin_users).len(), 1);
}

#[test]
fn professors_are_for_signed_in_people() {
    let world = World::new();
    add_professor(&world);
    assert_eq!(world.see("admin", professors).len(), 1);
    assert_eq!(world.see("stranger", professors).len(), 0);
}

#[test]
fn weeks_start_on_monday() {
    let day = 24 * HOUR * 1_000_000;
    let at = |days: i64| Timestamp::from_micros_since_unix_epoch(days * day);
    // Jan 1, 1970 was a Thursday, so its week began on Dec 29 and the next on Jan 5.
    assert_eq!(week_start(at(0)), at(-3));
    assert_eq!(week_start(at(3)), at(-3));
    assert_eq!(week_start(at(4)), at(4));
}

#[test]
fn reports_put_everything_in_the_week_it_happened() {
    let world = World::new();
    world.join("admin", Role::Student);
    let booking = world.booked();
    let first = week_start(world.later(0));
    world.wait(2 * HOUR);
    world
        .run("ana", |ctx| complete_booking(ctx, booking))
        .unwrap();
    // A week later: one more student, a request nobody answered, and two reviews.
    world.wait(7 * 24 * HOUR);
    let second = week_start(world.later(0));
    world.join("eve", Role::Student);
    let max = world.see("max", my_account).unwrap().id;
    world
        .run("eve", |ctx| {
            send_request(ctx, max, "A drone".into(), NOTE.into())
        })
        .unwrap();
    let request = world.see("ana", my_bookings)[0].request_id;
    for (name, stars) in [("ana", 5), ("max", 4)] {
        world
            .run(name, |ctx| {
                crate::chat::send_message(ctx, request, "Thank you".into())?;
                leave_review(ctx, booking, stars, "Good".into(), Visibility::Private)
            })
            .unwrap();
    }
    let report = world.see("admin", admin_reports).unwrap();
    assert_eq!(report.sessions_upcoming, 0);
    let [one, two] = &report.weeks[..] else {
        panic!("{} weeks", report.weeks.len());
    };
    // The admin account isn't a sign-up of a student, a mentor or a company.
    assert_eq!((one.week_start, two.week_start), (first, second));
    assert_eq!((one.students, one.mentors, one.companies), (1, 1, 0));
    assert_eq!((one.requests_sent, one.requests_accepted), (1, 1));
    assert_eq!((one.sessions_completed, two.sessions_completed), (1, 0));
    assert_eq!((two.students, two.mentors), (1, 0));
    assert_eq!((two.requests_sent, two.requests_accepted), (1, 0));
    assert_eq!(one.ratings, [0, 0, 0, 0, 0]);
    assert_eq!(two.ratings, [0, 0, 0, 1, 1]);
}
