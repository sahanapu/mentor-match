//! Requests, sessions, chat, calls and reviews.

use super::*;
use crate::booking::BookingStatus;
use crate::booking::{availability_slot__view, cancel_booking, complete_booking, remove_slot};
use crate::booking::{create_video_room, respond_proposal, save_notes, set_mentor_settings};
use crate::calls::{my_call_signals, send_signal, SignalKind};
use crate::chat::{my_messages, send_message};
use crate::profiles::{profiles, visible_profile_details};
use crate::requests::{end_mentorship, withdraw_request, RequestStatus};
use crate::reviews::{leave_review, visible_reviews};

fn ask(world: &World, student: &str, mentor: u64) -> Result<(), String> {
    world.run(student, |ctx| {
        send_request(ctx, mentor, String::new(), NOTE.into())
    })
}

fn book(world: &World, name: &str, request: u64, slot: u64) -> Result<(), String> {
    world.run(name, |ctx| {
        book_session(ctx, request, slot, SessionMode::Video, "Plan".into())
    })
}

#[test]
fn only_the_mentor_can_answer_a_request() {
    let world = World::new();
    world.join("ana", Role::Student);
    let max = world.join("max", Role::Mentor);
    world.join("eve", Role::Mentor);
    ask(&world, "ana", max).unwrap();
    let request = world.see("ana", my_requests)[0].id;
    assert_eq!(world.see("eve", my_requests).len(), 0);
    for outsider in ["ana", "eve", "stranger"] {
        assert!(world
            .run(outsider, |ctx| respond_request(ctx, request, true))
            .is_err());
    }
    world
        .run("max", |ctx| respond_request(ctx, request, true))
        .unwrap();
    assert_eq!(
        world.see("ana", my_requests)[0].status,
        RequestStatus::Accepted
    );
    assert!(world
        .run("max", |ctx| respond_request(ctx, request, false))
        .is_err());
}

#[test]
fn asking_twice_or_a_full_or_paused_mentor_is_refused() {
    let world = World::new();
    let max = world.join("max", Role::Mentor);
    for student in ["ana", "ben", "cam"] {
        world.join(student, Role::Student);
    }
    world
        .run("max", |ctx| set_mentor_settings(ctx, true, 2))
        .unwrap();
    assert!(world
        .run("max", |ctx| set_mentor_settings(ctx, true, 0))
        .is_err());
    ask(&world, "ana", max).unwrap();
    assert_eq!(
        ask(&world, "ana", max).unwrap_err(),
        "You already asked this mentor."
    );
    ask(&world, "ben", max).unwrap();
    assert_eq!(
        ask(&world, "cam", max).unwrap_err(),
        "This mentor just filled up."
    );
    let request = world.see("ana", my_requests)[0].id;
    world
        .run("ana", |ctx| withdraw_request(ctx, request))
        .unwrap();
    ask(&world, "cam", max).unwrap();
    world
        .run("max", |ctx| set_mentor_settings(ctx, false, 20))
        .unwrap();
    assert!(ask(&world, "ana", max)
        .unwrap_err()
        .contains("isn't taking"));
}

#[test]
fn two_students_cannot_book_the_same_slot() {
    let world = World::new();
    let (request, max) = world.matched();
    world.join("ben", Role::Student);
    ask(&world, "ben", max).unwrap();
    let other = world.see("ben", my_requests)[0].id;
    world
        .run("max", |ctx| respond_request(ctx, other, true))
        .unwrap();
    let slot = world.open_slot("max", max, 1);
    book(&world, "ana", request, slot).unwrap();
    assert_eq!(
        book(&world, "ben", other, slot).unwrap_err(),
        "That time was just taken."
    );
    // Nobody can book through someone else's mentorship either.
    let next = world.open_slot("max", max, 3);
    assert!(book(&world, "ben", request, next).is_err());
}

#[test]
fn slots_must_be_in_the_future_a_sane_length_and_apart() {
    let world = World::new();
    let max = world.join("max", Role::Mentor);
    world.join("ana", Role::Student);
    let add = |name: &str, from: i64, to: i64| {
        let (start, end) = (world.later(from), world.later(to));
        world.add_slot(name, start, end)
    };
    assert!(add("max", -60, HOUR).is_err());
    assert!(add("max", HOUR, HOUR + 60).is_err());
    assert!(add("max", HOUR, 4 * HOUR).is_err());
    assert!(add("max", 2 * HOUR, HOUR).is_err());
    assert!(add("ana", HOUR, 2 * HOUR).is_err());
    add("max", HOUR, 2 * HOUR).unwrap();
    assert!(add("max", HOUR + 1_800, 2 * HOUR + 1_800).is_err());
    // Back to back is fine.
    add("max", 2 * HOUR, 3 * HOUR).unwrap();
    assert_eq!(
        world.see("max", |ctx| ctx
            .db
            .availability_slot()
            .mentor_id()
            .filter(max)
            .count()),
        2
    );
}

#[test]
fn cancelling_frees_the_slot() {
    let world = World::new();
    let booking = world.booked();
    let session = world.see("ana", my_bookings).remove(0);
    assert!(world
        .run("max", |ctx| remove_slot(ctx, session.slot_id))
        .is_err());
    assert!(world
        .run("stranger", |ctx| cancel_booking(ctx, booking))
        .is_err());
    world
        .run("max", |ctx| cancel_booking(ctx, booking))
        .unwrap();
    assert!(world
        .run("max", |ctx| cancel_booking(ctx, booking))
        .is_err());
    book(&world, "ana", session.request_id, session.slot_id).unwrap();
}

#[test]
fn a_mentors_proposal_waits_for_the_student() {
    let world = World::new();
    let (request, max) = world.matched();
    let slot = world.open_slot("max", max, 1);
    book(&world, "max", request, slot).unwrap();
    let booking = world.see("ana", my_bookings).remove(0);
    assert_eq!(booking.status, BookingStatus::Proposed);
    assert!(world
        .run("max", |ctx| respond_proposal(ctx, booking.id, true))
        .is_err());
    world
        .run("ana", |ctx| respond_proposal(ctx, booking.id, false))
        .unwrap();
    book(&world, "max", request, slot).unwrap();
    let second = world
        .see("ana", my_bookings)
        .into_iter()
        .map(|b| b.id)
        .max()
        .unwrap();
    world
        .run("ana", |ctx| respond_proposal(ctx, second, true))
        .unwrap();
}

#[test]
fn notes_and_chat_stay_between_the_two_people() {
    let world = World::new();
    let booking = world.booked();
    world.join("eve", Role::Student);
    let request = world.see("ana", my_requests)[0].id;
    world
        .run("ana", |ctx| {
            save_notes(ctx, booking, "Bring the motor".into())
        })
        .unwrap();
    assert_eq!(world.see("max", my_bookings)[0].notes, "Bring the motor");
    world
        .run("max", |ctx| send_message(ctx, request, "Welcome!".into()))
        .unwrap();
    assert_eq!(world.see("ana", my_messages).len(), 1);
    assert_eq!(world.see("eve", my_messages).len(), 0);
    assert_eq!(world.see("eve", my_bookings).len(), 0);
    assert!(world
        .run("eve", |ctx| send_message(ctx, request, "Hi".into()))
        .is_err());
    assert!(world
        .run("eve", |ctx| save_notes(ctx, booking, "Hi".into()))
        .is_err());
    assert!(world
        .run("ana", |ctx| send_message(ctx, request, "   ".into()))
        .is_err());
}

#[test]
fn call_signals_reach_only_the_other_person_and_clear_on_rejoin() {
    let world = World::new();
    let booking = world.booked();
    world.join("eve", Role::Student);
    let send = |name: &str, kind: SignalKind| {
        world.run(name, |ctx| send_signal(ctx, booking, kind, "{}".into()))
    };
    assert!(send("eve", SignalKind::Join).is_err());
    send("ana", SignalKind::Join).unwrap();
    send("ana", SignalKind::Ice).unwrap();
    assert_eq!(world.see("max", my_call_signals).len(), 2);
    assert_eq!(world.see("ana", my_call_signals).len(), 0);
    send("ana", SignalKind::Join).unwrap();
    assert_eq!(world.see("max", my_call_signals).len(), 1);
}

#[test]
fn without_a_daily_key_the_room_is_an_unguessable_link() {
    let world = World::new();
    let booking = world.booked();
    let open_with = |name: &str, code: &str| {
        let mut ctx = world.ctx.procedure_context(person(name));
        create_video_room(&mut ctx, booking, code.into())
    };
    let open = |name: &str| open_with(name, CODE);
    assert!(open("stranger").is_err());
    assert!(open_with("ana", "short").is_err());
    assert!(open_with("ana", "/../0123456789abcdef0123456789").is_err());
    open("ana").unwrap();
    let url = world.see("max", my_bookings)[0].video_url.clone().unwrap();
    assert!(url.starts_with("https://meet.jit.si/MentorshipMatch-"));
    open("max").unwrap();
    assert_eq!(world.see("max", my_bookings)[0].video_url, Some(url));
}

#[test]
fn reviews_need_a_finished_session_and_set_the_average() {
    let world = World::new();
    let booking = world.booked();
    let review = |name: &str, rating: u8, visibility: Visibility| {
        world.run(name, |ctx| {
            leave_review(ctx, booking, rating, "Great help".into(), visibility)
        })
    };
    assert!(world
        .run("ana", |ctx| complete_booking(ctx, booking))
        .is_err());
    assert!(review("ana", 5, Visibility::Public).is_err());
    world.wait(2 * HOUR);
    world
        .run("ana", |ctx| complete_booking(ctx, booking))
        .unwrap();
    assert!(review("ana", 6, Visibility::Public).is_err());
    assert!(review("ana", 4, Visibility::Public).is_err());
    let request = world.see("ana", my_bookings)[0].request_id;
    for name in ["ana", "max"] {
        world
            .run(name, |ctx| {
                send_message(ctx, request, "Thanks for meeting".into())
            })
            .unwrap();
    }
    assert!(world
        .run("ana", |ctx| leave_review(
            ctx,
            booking,
            4,
            "sh1t".into(),
            Visibility::Public
        ))
        .is_err());
    review("ana", 4, Visibility::Public).unwrap();
    assert!(review("ana", 5, Visibility::Public).is_err());
    review("max", 5, Visibility::Private).unwrap();
    let max = world
        .see("ana", profiles)
        .into_iter()
        .find(|p| p.role == Role::Mentor)
        .unwrap();
    assert_eq!(max.avg_rating_x10, 40);
    world.join("eve", Role::Student);
    assert_eq!(world.see("eve", visible_reviews).len(), 1);
    assert_eq!(world.see("ana", visible_reviews).len(), 2);
}

#[test]
fn ai_drafts_have_a_daily_limit() {
    use crate::drafts::{use_draft, DRAFTS_PER_DAY};
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("max", Role::Mentor);
    assert!(world.run("max", use_draft).is_err());
    assert!(world.run("stranger", use_draft).is_err());
    for _ in 0..DRAFTS_PER_DAY {
        world.run("ana", use_draft).unwrap();
    }
    assert!(world.run("ana", use_draft).is_err());
    world.wait(24 * HOUR);
    world.run("ana", use_draft).unwrap();
}

#[test]
fn either_person_can_end_a_mentorship() {
    let world = World::new();
    let (request, max) = world.matched();
    world.join("eve", Role::Mentor);
    for outsider in ["eve", "stranger"] {
        assert!(world
            .run(outsider, |ctx| end_mentorship(ctx, request))
            .is_err());
    }
    let soon = world.open_slot("max", max, 1);
    let later = world.open_slot("max", max, 30);
    let proposed = world.open_slot("max", max, 50);
    book(&world, "ana", request, soon).unwrap();
    let id = world.see("ana", my_bookings)[0].id;
    world
        .run("max", |ctx| respond_proposal(ctx, id, true))
        .unwrap();
    book(&world, "ana", request, later).unwrap();
    book(&world, "max", request, proposed).unwrap();
    world
        .run("ana", |ctx| send_message(ctx, request, "Hello".into()))
        .unwrap();
    // The first session has started, and the other two haven't.
    world.wait(HOUR + 60);
    world
        .run("ana", |ctx| end_mentorship(ctx, request))
        .unwrap();

    let status = |slot: u64| {
        let bookings = world.see("max", my_bookings);
        bookings.iter().find(|b| b.slot_id == slot).unwrap().status
    };
    assert_eq!(status(soon), BookingStatus::Completed);
    assert_eq!(status(later), BookingStatus::Cancelled);
    assert_eq!(status(proposed), BookingStatus::Cancelled);
    let taken = world.see("max", |ctx| {
        let slots = ctx.db.availability_slot().mentor_id().filter(max);
        slots.filter(|slot| slot.booked).count()
    });
    assert_eq!(taken, 1, "only the session that happened keeps its time");

    // Nothing new can be sent or booked, and the old messages stay readable.
    assert!(world
        .run("max", |ctx| send_message(ctx, request, "Wait".into()))
        .is_err());
    assert!(book(&world, "max", request, later).is_err());
    assert_eq!(world.see("max", my_messages).len(), 1);
    assert!(world
        .run("max", |ctx| end_mentorship(ctx, request))
        .is_err());
    // The student can ask again.
    ask(&world, "ana", max).unwrap();
}

#[test]
fn private_goals_are_hidden_again_once_a_request_is_over() {
    let world = World::new();
    let (request, _) = world.matched();
    let ana = world.see("ana", my_account).unwrap().id;
    let goals = || {
        let details = world.see("max", visible_profile_details);
        let detail = details.into_iter().find(|d| d.user_id == ana);
        detail.unwrap().career_goals
    };
    assert!(goals().is_some());
    world
        .run("max", |ctx| end_mentorship(ctx, request))
        .unwrap();
    assert!(goals().is_none());
}

#[test]
fn weekly_hours_preserve_booked_and_individual_times() {
    use crate::booking::{my_weekly_hours, publish_hours, HoursRange, SlotTime};
    let world = World::new();
    let (request, mentor) = world.matched();
    let single = world.open_slot("max", mentor, 5);
    let publish = |revision| {
        world.run("max", |ctx| {
            publish_hours(
                ctx,
                vec![HoursRange {
                    day: 2,
                    start: 60,
                    end: 180,
                }],
                60,
                1,
                "UTC".into(),
                (1..=2)
                    .map(|n| SlotTime {
                        starts_at: world.later(n * HOUR),
                        ends_at: world.later((n + 1) * HOUR),
                    })
                    .collect(),
                revision,
            )
        })
    };
    publish(0).unwrap();
    let booked = world.see("max", my_weekly_hours).unwrap().slot_ids[0];
    book(&world, "ana", request, booked).unwrap();
    assert!(publish(0).is_err());
    publish(1).unwrap();
    let ids = world.see("max", my_weekly_hours).unwrap().slot_ids;
    assert!(ids.contains(&booked));
    assert_eq!(ids.len(), 2);
    assert!(world.see("max", |ctx| ctx
        .db
        .availability_slot()
        .id()
        .find(single)
        .is_some()));
}

#[test]
fn student_can_request_an_open_time_before_matching() {
    let world = World::new();
    world.join("ana", Role::Student);
    let max = world.join("max", Role::Mentor);
    let slot = world.open_slot("max", max, 1);
    book(&world, "ana", 0, slot).unwrap();
    let booking = &world.see("max", my_bookings)[0];
    assert_eq!(booking.status, BookingStatus::Proposed);
    assert!(world
        .run("ana", |ctx| respond_proposal(ctx, booking.id, true))
        .is_err());
    world
        .run("max", |ctx| respond_proposal(ctx, booking.id, true))
        .unwrap();
    assert_eq!(
        world.see("ana", my_bookings)[0].status,
        BookingStatus::Scheduled
    );
    assert!(world.see("ana", my_requests).is_empty());
    ask(&world, "ana", max).unwrap();
    assert_eq!(
        world.see("ana", my_requests)[0].status,
        RequestStatus::Pending
    );
}
