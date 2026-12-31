//! Calling off a session, and the emails around it.

use super::{World, HOUR};
use crate::auth::{user_account__view, AccountStatus};
use crate::booking::{book_session, cancel_booking, my_bookings, respond_proposal, SessionMode};
use crate::cancellations::my_cancellations;
use crate::notify::{compose, email_job__view, EmailKind};
use crate::requests::end_mentorship;
use crate::Role;
use spacetimedb::ScheduleAt;

/// The person an email goes to, and its subject. `None` when it should not be sent.
fn email(world: &World, kind: EmailKind, id: u64) -> Option<(String, String)> {
    let mut found = None;
    world
        .run("ana", |ctx| {
            found = compose(ctx, kind, id).map(|(to, subject, _)| (to, subject));
            Ok(())
        })
        .unwrap();
    found
}

/// Ana suggests a time that starts in `hours`, and Max hasn't answered. Returns the booking id.
fn asked(world: &World, hours: i64) -> u64 {
    let (request, max) = world.matched();
    let slot = world.open_slot("max", max, hours);
    world
        .run("ana", |ctx| {
            book_session(ctx, request, slot, SessionMode::Video, "Plan".into())
        })
        .unwrap();
    world.see("ana", my_bookings)[0].id
}

#[test]
fn both_people_see_who_cancelled_and_the_other_one_gets_the_email() {
    let world = World::new();
    let id = world.booked();
    let ana = world.see("ana", crate::auth::my_account).unwrap().id;
    world.run("ana", |ctx| cancel_booking(ctx, id)).unwrap();
    for name in ["ana", "max"] {
        let off = world.see(name, my_cancellations);
        assert_eq!((off[0].booking_id, off[0].by_id), (id, ana));
        assert!(off[0].confirmed);
    }
    let (to, subject) = email(&world, EmailKind::MeetingOff, id).unwrap();
    assert_eq!(to, "max@example.com");
    assert_eq!(subject, "Your session with ana was cancelled");
    // Nobody else can see it.
    world.join("bo", Role::Student);
    assert!(world.see("bo", my_cancellations).is_empty());
}

#[test]
fn declining_a_time_tells_the_person_who_suggested_it() {
    let world = World::new();
    let id = asked(&world, 3);
    let (to, subject) = email(&world, EmailKind::MeetingAsked, id).unwrap();
    assert_eq!(
        (to.as_str(), subject.as_str()),
        ("max@example.com", "ana asked to meet")
    );
    world
        .run("max", |ctx| respond_proposal(ctx, id, false))
        .unwrap();
    assert!(!world.see("ana", my_cancellations)[0].confirmed);
    let (to, subject) = email(&world, EmailKind::MeetingOff, id).unwrap();
    assert_eq!(to, "ana@example.com");
    assert_eq!(subject, "max can't make the time you suggested");
    // The invitation to answer is no longer true, so it is not sent.
    assert!(email(&world, EmailKind::MeetingAsked, id).is_none());
}

#[test]
fn taking_back_your_own_suggestion_tells_nobody() {
    let world = World::new();
    let id = asked(&world, 3);
    world.run("ana", |ctx| cancel_booking(ctx, id)).unwrap();
    assert!(world.see("max", my_cancellations).is_empty());
    assert!(email(&world, EmailKind::MeetingOff, id).is_none());
}

#[test]
fn ending_a_mentorship_cancels_its_sessions_and_says_who_did() {
    let world = World::new();
    let id = world.booked();
    let request = world.see("ana", my_bookings)[0].request_id;
    world
        .run("max", |ctx| end_mentorship(ctx, request))
        .unwrap();
    let max = world.see("max", crate::auth::my_account).unwrap().id;
    assert_eq!(world.see("ana", my_cancellations)[0].by_id, max);
    let (to, _) = email(&world, EmailKind::MeetingOff, id).unwrap();
    assert_eq!(to, "ana@example.com");
}

#[test]
fn reminders_wait_until_an_hour_before_and_stop_if_the_session_is_off() {
    let world = World::new();
    world.ctx.set_env("RESEND_API_KEY", "test").unwrap();
    let id = asked(&world, 5);
    world
        .run("max", |ctx| respond_proposal(ctx, id, true))
        .unwrap();
    let hour_before = ScheduleAt::Time(world.later(4 * HOUR));
    let reminders = world.see("ana", |ctx| {
        [EmailKind::RemindStudent, EmailKind::RemindMentor].map(|kind| {
            let mut jobs = (1..=20).filter_map(|n| ctx.db.email_job().scheduled_id().find(n));
            jobs.find(|job| job.kind == kind).unwrap().scheduled_at
        })
    });
    assert_eq!(reminders, [hour_before, hour_before]);
    let (to, subject) = email(&world, EmailKind::RemindStudent, id).unwrap();
    assert_eq!(to, "ana@example.com");
    assert_eq!(subject, "Your session with max starts in an hour");
    let (to, _) = email(&world, EmailKind::RemindMentor, id).unwrap();
    assert_eq!(to, "max@example.com");
    world.run("max", |ctx| cancel_booking(ctx, id)).unwrap();
    assert!(email(&world, EmailKind::RemindStudent, id).is_none());
}

#[test]
fn a_session_within_the_hour_gets_no_reminder() {
    let world = World::new();
    world.ctx.set_env("RESEND_API_KEY", "test").unwrap();
    let id = asked(&world, 1);
    let queued = || world.see("ana", |ctx| ctx.db.email_job().count());
    let before = queued();
    world
        .run("max", |ctx| respond_proposal(ctx, id, true))
        .unwrap();
    // Only the confirmation.
    assert_eq!(queued(), before + 1);
}

#[test]
fn suspending_someone_calls_off_their_sessions() {
    let world = World::new();
    let id = world.booked();
    world.join("admin", Role::Student);
    let max = world.see("max", crate::auth::my_account).unwrap().id;
    world
        .run("admin", |ctx| {
            crate::admin::admin_set_user_status(ctx, max, AccountStatus::Suspended)
        })
        .unwrap();
    assert_eq!(world.see("ana", my_cancellations)[0].booking_id, id);
    let status = world.see("admin", |ctx| {
        ctx.db.user_account().id().find(max).unwrap().status
    });
    assert_eq!(status, AccountStatus::Suspended);
}
