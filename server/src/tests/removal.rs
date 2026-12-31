//! Deleting accounts and workshops.

use super::*;
use crate::admin::{admin_audit, admin_users, TargetKind};
use crate::auth::{try_login, user_account};
use crate::booking::{availability_slot, booking, complete_booking, mentor_settings};
use crate::chat::{chat_seen, mark_chat_seen, message, send_message};
use crate::competitions::*;
use crate::curriculum::*;
use crate::entries::*;
use crate::filters::{save_filter, saved_filter};
use crate::forum::{create_post, create_reply, forum_post, forum_reply, like_reply, reply_like};
use crate::outreach::{my_saved, set_saved, PersonKind};
use crate::profiles::{profile, profile_detail, profile_interest, profiles, resume, save_resume};
use crate::progress::{add_marks, progress_mark, MarkKind};
use crate::removal::*;
use crate::requests::mentor_request;
use crate::reviews::{leave_review, review};
use spacetimedb::Table;

/// Ana and Max with a mentorship, a chat, a finished and reviewed session, and a booked one.
fn busy(world: &World) -> (u64, u64) {
    let first = world.booked();
    let (ana, max) = (
        world.see("ana", my_account).unwrap().id,
        world.see("max", my_account).unwrap().id,
    );
    let request = world.see("ana", my_requests)[0].id;
    let run = |name: &str, action: &dyn Fn(&ReducerContext) -> Result<(), String>| {
        world.run(name, |ctx| action(ctx)).unwrap()
    };
    run("ana", &|ctx| send_message(ctx, request, "Hello".into()));
    world.wait(2 * HOUR);
    run("ana", &|ctx| complete_booking(ctx, first));
    run("ana", &|ctx| {
        leave_review(ctx, first, 5, "Great".into(), Visibility::Public)
    });
    let slot = world.open_slot("max", max, 5);
    run("ana", &|ctx| {
        book_session(ctx, request, slot, SessionMode::Video, "Next".into())
    });
    run("ana", &|ctx| {
        create_post(
            ctx,
            "Engineering".into(),
            "Which motor?".into(),
            "I need a small motor for an arm.".into(),
        )
    });
    let post = world.see("ana", crate::forum::posts)[0].id;
    run("max", &|ctx| create_reply(ctx, post, "A servo.".into()));
    let reply = world.see("ana", crate::forum::replies)[0].id;
    run("ana", &|ctx| like_reply(ctx, reply, true));
    run("max", &|ctx| mark_chat_seen(ctx, request));
    run("ana", &|ctx| {
        add_marks(ctx, MarkKind::Objective, vec!["0-0".into()])
    });
    let deadline = world.later(24 * HOUR);
    run("max", &|ctx| {
        create_competition(ctx, super::programs::challenge(deadline, 1))
    });
    run("ana", &|ctx| save_competition(ctx, 1, true));
    run("ana", &|ctx| save_filter(ctx, "Mine".into(), Vec::new()));
    run("ana", &|ctx| register_entry(ctx, 1));
    run("ana", &|ctx| {
        save_entry_draft(ctx, 1, super::programs::project(""))
    });
    run("ana", &|ctx| {
        save_resume(ctx, "me.txt".into(), "I build robot arms.".into())
    });
    run("ana", &|ctx| set_saved(ctx, PersonKind::Mentor, max, true));
    (ana, max)
}

#[test]
fn a_deleted_student_leaves_nothing_behind() {
    let world = World::new();
    world.join("admin", Role::Student);
    let (ana, max) = busy(&world);
    let remove = |name: &str, id: u64| world.run(name, |ctx| admin_delete_user(ctx, id));
    assert!(remove("max", ana).is_err());
    assert!(remove("stranger", ana).is_err());
    remove("admin", ana).unwrap();
    assert!(world.see("ana", my_account).is_none());
    world
        .run("admin", |ctx| {
            assert_eq!(ctx.db.mentor_request().iter().count(), 0);
            assert_eq!(ctx.db.message().iter().count(), 0);
            assert_eq!(ctx.db.booking().iter().count(), 0);
            assert_eq!(ctx.db.review().iter().count(), 0);
            assert_eq!(ctx.db.forum_post().iter().count(), 0);
            assert_eq!(ctx.db.forum_reply().iter().count(), 0);
            assert_eq!(ctx.db.reply_like().iter().count(), 0);
            assert_eq!(ctx.db.chat_seen().iter().count(), 0);
            assert_eq!(ctx.db.progress_mark().iter().count(), 0);
            assert_eq!(ctx.db.saved_competition().iter().count(), 0);
            assert_eq!(ctx.db.saved_filter().iter().count(), 0);
            assert_eq!(ctx.db.submission().iter().count(), 0);
            assert_eq!(ctx.db.entry_project().iter().count(), 0);
            assert_eq!(ctx.db.resume().iter().count(), 0);
            assert!(ctx.db.profile().user_id().find(ana).is_none());
            assert!(ctx.db.profile_detail().user_id().find(ana).is_none());
            assert_eq!(ctx.db.profile_interest().user_id().filter(ana).count(), 0);
            assert!(ctx.db.user_account().id().find(ana).is_none());
            // Max gets the booked time back, and the rating from the deleted review is gone.
            let slots = ctx.db.availability_slot().mentor_id().filter(max);
            assert_eq!(slots.filter(|slot| slot.booked).count(), 1);
            let max = ctx.db.profile().user_id().find(max).unwrap();
            assert_eq!(max.avg_rating_x10, 0);
            Ok(())
        })
        .unwrap();
    assert_eq!(world.see("admin", admin_audit)[0].detail, "ana");
    assert!(remove("admin", ana).is_err());
}

#[test]
fn a_deleted_mentor_disappears_for_everyone() {
    let world = World::new();
    let admin = world.join("admin", Role::Student);
    let (_, max) = busy(&world);
    let remove = |id: u64| world.run("admin", |ctx| admin_delete_user(ctx, id));
    assert!(remove(admin).is_err());
    remove(max).unwrap();
    assert!(world.see("ana", my_requests).is_empty());
    assert!(world.see("ana", my_bookings).is_empty());
    assert!(world.see("ana", my_saved).is_empty());
    assert!(world.see("ana", profiles).iter().all(|p| p.user_id != max));
    world
        .run("admin", |ctx| {
            assert_eq!(ctx.db.availability_slot().iter().count(), 0);
            assert_eq!(ctx.db.mentor_settings().iter().count(), 0);
            // Ana's own discussion stays. Only the reply from Max is gone.
            assert_eq!(ctx.db.forum_post().iter().count(), 1);
            assert_eq!(ctx.db.forum_reply().iter().count(), 0);
            Ok(())
        })
        .unwrap();
}

#[test]
fn deleting_your_own_account_needs_your_password() {
    let world = World::new();
    world.join("admin", Role::Student);
    world.join("ana", Role::Student);
    let leave =
        |name: &str, password: &str| world.run(name, |ctx| delete_my_account(ctx, password.into()));
    assert!(leave("stranger", PASSWORD).is_err());
    assert_eq!(
        leave("ana", "wrong horse 7").unwrap_err(),
        "Your password is wrong."
    );
    assert!(leave("admin", PASSWORD).is_err());
    leave("ana", PASSWORD).unwrap();
    assert!(world.see("ana", my_account).is_none());
    assert!(world
        .run("ana", |ctx| try_login(ctx, "ana@example.com", PASSWORD))
        .is_err());
    assert_eq!(world.see("admin", admin_users).len(), 1);
    // The email is free again, and the new account starts empty.
    world.join("ana", Role::Mentor);
}

#[test]
fn workshops_can_be_corrected_and_deleted() {
    let world = World::new();
    world.join("admin", Role::Student);
    world.join("ana", Role::Student);
    let run = |action: &dyn Fn(&ReducerContext) -> Result<(), String>| {
        world.run("admin", |ctx| action(ctx))
    };
    let text = || "Arrive early and bring questions.".to_string();
    run(&|ctx| admin_create_track(ctx, "Interviews".into(), "Career".into(), text())).unwrap();
    for title in ["Basics", "Practice", "Follow up"] {
        run(&|ctx| admin_create_module(ctx, 1, title.into(), text())).unwrap();
    }
    let choices = || vec!["Yes".to_string(), "No".to_string()];
    run(&|ctx| admin_create_question(ctx, 1, "Arrive early?".into(), choices(), 0)).unwrap();
    world
        .run("ana", |ctx| submit_quiz(ctx, 1, vec![0]))
        .unwrap();
    run(&|ctx| admin_edit_track(ctx, 1, "Interview skills".into(), "Career".into(), text()))
        .unwrap();
    run(&|ctx| admin_edit_module(ctx, 2, "Practice aloud".into(), text())).unwrap();
    assert!(run(&|ctx| admin_edit_module(ctx, 2, "x".into(), text())).is_err());
    let delete = |kind: TargetKind, id: u64| run(&|ctx| admin_delete_content(ctx, kind, id));
    assert!(world
        .run("ana", |ctx| admin_delete_content(ctx, TargetKind::Track, 1))
        .is_err());
    delete(TargetKind::Lesson, 1).unwrap();
    assert!(delete(TargetKind::Lesson, 1).is_err());
    // A new lesson still goes last after an earlier one was deleted.
    run(&|ctx| admin_create_module(ctx, 1, "Thank you notes".into(), text())).unwrap();
    run(&|ctx| {
        let lessons = ctx.db.track_module().track_id().filter(1_u64);
        let mut lessons: Vec<_> = lessons.map(|m| (m.position, m.title)).collect();
        lessons.sort();
        assert_eq!(lessons[0], (2, "Practice aloud".into()));
        assert_eq!(lessons[2], (4, "Thank you notes".into()));
        assert_eq!(ctx.db.quiz_question().iter().count(), 0);
        assert_eq!(ctx.db.quiz_attempt().iter().count(), 0);
        Ok(())
    })
    .unwrap();
    delete(TargetKind::Track, 1).unwrap();
    run(&|ctx| {
        assert_eq!(ctx.db.track().iter().count(), 0);
        assert_eq!(ctx.db.track_module().iter().count(), 0);
        Ok(())
    })
    .unwrap();
}
