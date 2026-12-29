//! Things one member must not be able to do to another, or to the site.

use super::*;
use crate::admin::*;
use crate::auth::AccountStatus;
use crate::booking::{
    availability_slot__view, cancel_booking, mentor_settings__view, save_notes, BookingStatus,
};
use crate::chat::{my_messages, send_message};
use crate::competitions::*;
use crate::directory::{admin_add_user, admin_invites, claim_invite};
use crate::externships::post_externship;
use crate::forum::{create_post, create_reply, posts};
use crate::notify::{compose, email_job__view, EmailKind};
use crate::profiles::{interest__view, profiles, visible_profile_details};
use crate::removal::admin_delete_content;
use crate::requests::{withdraw_request, RequestStatus};
use crate::reviews::leave_review;

fn contest(deadline: Timestamp, spots: u8) -> CompetitionInput {
    CompetitionInput {
        title: "Robot arm".into(),
        category: "Prototype".into(),
        prompt: "Build an arm that can lift a cup of water.".into(),
        requirements: "A video".into(),
        judging: "Does it work?".into(),
        field: "Engineering".into(),
        prize_kind: PrizeKind::Mentorship,
        prize_text: "A month of mentoring".into(),
        spots,
        deadline,
    }
}

fn host(world: &World, name: &str, deadline: Timestamp, spots: u8) -> Result<(), String> {
    world.run(name, |ctx| {
        create_competition(ctx, contest(deadline, spots))
    })
}

fn ask(world: &World, student: &str, mentor: u64) -> Result<(), String> {
    world.run(student, |ctx| {
        send_request(ctx, mentor, "A robot arm".into(), NOTE.into())
    })
}

fn talk(world: &World, name: &str, title: &str) -> Result<(), String> {
    let body = "I need a small motor for an arm.".to_string();
    world.run(name, |ctx| {
        create_post(ctx, "Engineering".into(), title.into(), body)
    })
}

/// Register without finishing setup.
fn half_join(world: &World, name: &str, role: Role) {
    let email = format!("{name}@example.com");
    world
        .run(name, |ctx| {
            register(
                ctx,
                email,
                PASSWORD.into(),
                role,
                name.into(),
                Level::HighSchool,
            )
        })
        .unwrap();
}

#[test]
fn dates_that_would_break_the_page_are_refused() {
    let world = World::new();
    world.join("max", Role::Mentor);
    world.join("acme", Role::Company);
    let year = 366 * 24 * HOUR;
    let end = Timestamp::from_micros_since_unix_epoch(i64::MAX);
    for bad in [end, world.later(year + HOUR), world.later(-1)] {
        assert!(host(&world, "max", bad, 0).is_err());
        assert!(world.add_slot("max", bad, bad).is_err());
        let text = "Help our team test robot arms.".to_string();
        assert!(world
            .run("acme", |ctx| post_externship(
                ctx,
                "Testing".into(),
                text,
                "Engineering".into(),
                4,
                true,
                bad
            ))
            .is_err());
    }
    host(&world, "max", world.later(year - HOUR), 0).unwrap();
}

#[test]
fn nobody_acts_before_their_profile_is_finished() {
    let world = World::new();
    half_join(&world, "ana", Role::Student);
    half_join(&world, "max", Role::Mentor);
    let leo = world.join("leo", Role::Mentor);
    let tomorrow = world.later(24 * HOUR);
    let needs_setup = "Finish setting up your profile first.";
    assert_eq!(host(&world, "max", tomorrow, 1).unwrap_err(), needs_setup);
    assert_eq!(ask(&world, "ana", leo).unwrap_err(), needs_setup);
    assert_eq!(
        talk(&world, "ana", "Which motor?").unwrap_err(),
        needs_setup
    );
    // Setup itself asks a mentor for their first times.
    world
        .add_slot("max", tomorrow, world.later(25 * HOUR))
        .unwrap();
}

#[test]
fn suspending_someone_ends_what_they_had_going() {
    let world = World::new();
    world.join("admin", Role::Student);
    let (request, max) = world.matched();
    let slot = world.open_slot("max", max, 5);
    world
        .run("ana", |ctx| {
            book_session(ctx, request, slot, SessionMode::Video, "Chat".into())
        })
        .unwrap();
    world.join("ben", Role::Student);
    ask(&world, "ben", max).unwrap();
    host(&world, "max", world.later(24 * HOUR), 1).unwrap();
    let set = |status| world.run("admin", |ctx| admin_set_user_status(ctx, max, status));
    set(AccountStatus::Suspended).unwrap();

    assert_eq!(
        world.see("ana", my_requests)[0].status,
        RequestStatus::Ended
    );
    assert_eq!(
        world.see("ben", my_requests)[0].status,
        RequestStatus::Declined
    );
    assert!(world.see("ana", my_bookings)[0].status == BookingStatus::Cancelled);
    assert!(world
        .run("ana", |ctx| send_message(ctx, request, "Hi".into()))
        .is_err());
    let contest = world.see("ana", |ctx| ctx.db.competition().id().find(1_u64));
    assert!(contest.unwrap().status == CompetitionStatus::Closed);
    // Coming back gives the account, not the old mentorships.
    set(AccountStatus::Active).unwrap();
    assert_eq!(
        world.see("ana", my_requests)[0].status,
        RequestStatus::Ended
    );
}

#[test]
fn a_new_role_takes_away_the_old_powers() {
    let world = World::new();
    world.join("admin", Role::Student);
    let (_, max) = world.matched();
    world.open_slot("max", max, 5);
    world
        .run("admin", |ctx| admin_set_role(ctx, max, Role::Student))
        .unwrap();
    assert_eq!(
        world.see("ana", my_requests)[0].status,
        RequestStatus::Ended
    );
    assert!(world.see("ana", |ctx| {
        let slots = ctx.db.availability_slot().mentor_id().filter(max);
        slots.count() == 0 && ctx.db.mentor_settings().user_id().find(max).is_none()
    }));
    assert_eq!(ask(&world, "ana", max).unwrap_err(), "Mentor not found.");
}

#[test]
fn an_invitation_does_not_open_private_goals() {
    let world = World::new();
    let ana = world.join("ana", Role::Student);
    world.join("max", Role::Mentor);
    host(&world, "max", world.later(24 * HOUR), 1).unwrap();
    world.run("ana", |ctx| register_entry(ctx, 1)).unwrap();
    let link = "https://example.com/arm".to_string();
    world
        .run("ana", |ctx| {
            submit_entry(ctx, 1, link, "It lifts a cup.".into())
        })
        .unwrap();
    world
        .run("max", |ctx| score_submission(ctx, 1, 90, "Good".into()))
        .unwrap();
    world.run("max", |ctx| invite_entrant(ctx, 1)).unwrap();
    let goals = || {
        let details = world.see("max", visible_profile_details);
        let ana = details.into_iter().find(|detail| detail.user_id == ana);
        ana.unwrap().career_goals
    };
    assert_eq!(goals(), None);
    let request = world.see("ana", my_requests).remove(0);
    assert!(request.invited);
    world
        .run("ana", |ctx| respond_request(ctx, request.id, true))
        .unwrap();
    assert!(goals().is_some());
    // An answered invitation still isn't a request that a student sent.
    world.join("admin", Role::Student);
    let weeks = world
        .see("admin", crate::reports::admin_reports)
        .unwrap()
        .weeks;
    assert_eq!(weeks.iter().map(|week| week.requests_sent).sum::<u32>(), 0);
    // The news goes to the mentor, because the student is the one who answered.
    world
        .run("max", |ctx| {
            let (to, _, _) = compose(ctx, EmailKind::RequestAccepted, request.id).unwrap();
            assert_eq!(to, "max@example.com");
            Ok(())
        })
        .unwrap();
}

#[test]
fn asking_over_and_over_sends_one_email() {
    let world = World::new();
    world.ctx.set_env("RESEND_API_KEY", "test").unwrap();
    world.join("ana", Role::Student);
    let max = world.join("max", Role::Mentor);
    let queued = || world.see("ana", |ctx| ctx.db.email_job().count());
    for _ in 0..3 {
        ask(&world, "ana", max).unwrap();
        let requests = world.see("ana", my_requests);
        let open = requests.iter().find(|r| r.status == RequestStatus::Pending);
        let id = open.unwrap().id;
        world.run("ana", |ctx| withdraw_request(ctx, id)).unwrap();
    }
    assert_eq!(queued(), 1);
    world.wait(HOUR);
    ask(&world, "ana", max).unwrap();
    assert_eq!(queued(), 2);
    // Nothing the student wrote is in it, and a suspended person gets none.
    world.join("admin", Role::Student);
    world
        .run("admin", |ctx| {
            let (to, _, text) = compose(ctx, EmailKind::RequestSent, 1).unwrap();
            assert_eq!(to, "max@example.com");
            assert!(!text.contains(NOTE));
            admin_set_user_status(ctx, max, AccountStatus::Suspended)?;
            assert!(compose(ctx, EmailKind::RequestSent, 1).is_none());
            Ok(())
        })
        .unwrap();
}

#[test]
fn a_report_names_the_writer_and_closes_when_the_thing_is_deleted() {
    let world = World::new();
    world.join("admin", Role::Student);
    let (request, max) = world.matched();
    world
        .run("max", |ctx| send_message(ctx, request, "Rude".into()))
        .unwrap();
    let message = world.see("ana", my_messages)[0].id;
    world
        .run("ana", |ctx| {
            flag_content(ctx, TargetKind::Message, message, "This is rude".into())
        })
        .unwrap();
    talk(&world, "ana", "Which motor?").unwrap();
    let post = world.see("max", posts)[0].id;
    for name in ["max", "admin"] {
        world
            .run(name, |ctx| {
                flag_content(ctx, TargetKind::Post, post, "This is spam".into())
            })
            .unwrap();
    }
    assert_eq!(world.see("admin", admin_flags)[0].author_id, Some(max));
    world
        .run("admin", |ctx| {
            admin_delete_content(ctx, TargetKind::Post, post)
        })
        .unwrap();
    let flags = world.see("admin", admin_flags);
    let open = flags.iter().filter(|flag| flag.status == FlagStatus::Open);
    assert_eq!(open.count(), 1);
}

#[test]
fn a_started_session_can_only_be_finished() {
    let world = World::new();
    let booking = world.booked();
    world.wait(HOUR + 60);
    let cancel = world.run("max", |ctx| cancel_booking(ctx, booking));
    assert!(cancel.unwrap_err().contains("already started"));
    let request = world.see("ana", my_requests)[0].id;
    world
        .run("ana", |ctx| crate::requests::end_mentorship(ctx, request))
        .unwrap();
    let world_id = world.see("ana", my_bookings)[0].mentor_id;
    world
        .run("ana", |ctx| {
            crate::chat::send_direct(ctx, world_id, "Thanks".into())
        })
        .unwrap();
    // It counts as done, so Ana can still review it. The notes are closed.
    world
        .run("ana", |ctx| {
            leave_review(ctx, booking, 2, "Late".into(), Visibility::Private)
        })
        .unwrap();
    assert!(world
        .run("max", |ctx| save_notes(ctx, booking, "Call me".into()))
        .is_err());
    // Nobody can work out a private rating from the average.
    let max = world.see("ana", profiles);
    let max = max.iter().find(|p| p.role == Role::Mentor).unwrap();
    assert_eq!(max.avg_rating_x10, 0);
}

#[test]
fn repeated_times_are_saved_together_or_not_at_all() {
    let world = World::new();
    let max = world.join("max", Role::Mentor);
    let week = 7 * 24 * HOUR;
    let time = |week_number: i64| SlotTime {
        starts_at: world.later(HOUR + week * week_number),
        ends_at: world.later(2 * HOUR + week * week_number),
    };
    let add = |times: Vec<SlotTime>| world.run("max", |ctx| add_slots(ctx, times));
    let count = || {
        world.see("max", |ctx| {
            ctx.db.availability_slot().mentor_id().filter(max).count()
        })
    };
    add(vec![time(2)]).unwrap();
    assert!(add((0..4).map(time).collect()).is_err());
    assert_eq!(count(), 1);
    assert!(add(Vec::new()).is_err());
    assert!(add((3..16).map(time).collect()).is_err());
    add(vec![time(0), time(1), time(3)]).unwrap();
    assert_eq!(count(), 4);
}

#[test]
fn one_account_cannot_fill_the_site() {
    let world = World::new();
    world.join("max", Role::Mentor);
    let tomorrow = world.later(24 * HOUR);
    for _ in 0..10 {
        host(&world, "max", tomorrow, 0).unwrap();
        talk(&world, "max", "Another one").unwrap();
    }
    assert!(host(&world, "max", tomorrow, 0).is_err());
    assert!(talk(&world, "max", "Another one").is_err());
    world.run("max", |ctx| close_competition(ctx, 1)).unwrap();
    host(&world, "max", tomorrow, 0).unwrap();
    world.wait(24 * HOUR);
    talk(&world, "max", "A new day").unwrap();
    let post = world.see("max", posts)[0].id;
    world
        .run("max", |ctx| create_reply(ctx, post, "Hello".into()))
        .unwrap();

    // Names that nobody uses anymore don't pile up.
    for tag in ["first thing", "second thing", "third thing"] {
        world
            .run("max", |ctx| set_tags(ctx, TagKind::Skill, vec![tag.into()]))
            .unwrap();
    }
    let names = world.see("max", |ctx| {
        let known = |key: &str| ctx.db.interest().key().find(key.to_string()).is_some();
        [
            known("first thing"),
            known("third thing"),
            known("robotics"),
        ]
    });
    assert_eq!(names, [false, true, true]);
}

#[test]
fn an_admin_can_add_one_person_with_an_invite() {
    let world = World::new();
    world.join("admin", Role::Student);
    world.join("ana", Role::Student);
    let add = |name: &str, email: &str, code: &str| {
        world.run(name, |ctx| {
            admin_add_user(ctx, email.into(), "Acme".into(), Role::Company, code.into())
        })
    };
    assert!(add("ana", "acme@example.com", CODE).is_err());
    assert!(add("admin", "ana@example.com", CODE).is_err());
    assert!(add("admin", "acme@example.com", "1234").is_err());
    add("admin", "acme@example.com", CODE).unwrap();
    assert_eq!(world.see("admin", admin_invites).len(), 1);
    world
        .run("acme", |ctx| {
            claim_invite(ctx, CODE.into(), PASSWORD.into())
        })
        .unwrap();
    assert!(world.see("acme", my_account).unwrap().role == Role::Company);
    assert!(world.see("admin", admin_invites).is_empty());
}

#[test]
fn rejects_abusive_content_before_it_is_shared() {
    let world = World::new();
    let (request, _) = world.matched();
    let blocked = |result: Result<(), String>| assert!(result.unwrap_err().contains("profanity"));
    blocked(world.run("ana", |ctx| send_message(ctx, request, "sh1t".into())));
    assert!(world.see("max", my_messages).is_empty());
    blocked(world.run("ana", |ctx| {
        create_post(
            ctx,
            "Engineering".into(),
            "A bad title".into(),
            "This is f.u.c.k.i.n.g awful".into(),
        )
    }));
    assert!(world.see("ana", posts).is_empty());
    world
        .run("ana", |ctx| {
            create_post(
                ctx,
                "Engineering".into(),
                "Robotics".into(),
                "Can anyone assist our class?".into(),
            )
        })
        .unwrap();
    let id = world.see("ana", posts)[0].id;
    blocked(world.run("max", |ctx| create_reply(ctx, id, "b!tch".into())));
    let mut input = profile_input("Ana");
    input.bio = "f**k".into();
    blocked(world.run("ana", |ctx| update_profile(ctx, input)));
    for kind in [TagKind::Skill, TagKind::Interest] {
        blocked(world.run("ana", |ctx| set_tags(ctx, kind, vec!["shít".into()])));
    }
}
