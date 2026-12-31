//! Résumé reviews.

use super::{World, PASSWORD};
use crate::admin::{admin_flags, admin_set_user_status, flag_content, TargetKind};
use crate::auth::AccountStatus;
use crate::booking::set_mentor_settings;
use crate::notify::{compose, EmailKind};
use crate::profiles::save_resume;
use crate::removal::{admin_delete_content, delete_my_account};
use crate::resume_reviews::{
    answer_resume_review, ask_resume_review, decline_resume_review, my_resume_reviews,
    withdraw_resume_review, ResumeReviewStatus as Status,
};
use crate::Role;

const QUESTION: &str = "Which project should come first?";
const FEEDBACK: &str = "Lead with the robot arm, and say what it can lift.";

/// Ana saves a résumé. Max is a mentor who takes requests. Returns Max's account id.
fn ready() -> (World, u64) {
    let world = World::new();
    world.join("ana", Role::Student);
    let max = mentor(&world, "max");
    world
        .run("ana", |ctx| {
            save_resume(ctx, "ana.pdf".into(), "Built a robot arm".into())
        })
        .unwrap();
    (world, max)
}

fn mentor(world: &World, name: &str) -> u64 {
    let id = world.join(name, Role::Mentor);
    world
        .run(name, |ctx| set_mentor_settings(ctx, true, 5))
        .unwrap();
    id
}

fn ask(world: &World, mentor_id: u64) -> Result<(), String> {
    world.run("ana", |ctx| {
        ask_resume_review(ctx, mentor_id, QUESTION.into())
    })
}

#[test]
fn a_mentor_reads_the_resume_and_the_student_reads_the_feedback() {
    let (world, max) = ready();
    ask(&world, max).unwrap();
    let asked = world.see("max", my_resume_reviews).remove(0);
    assert_eq!(asked.resume_text, "Built a robot arm");
    assert_eq!(asked.question, QUESTION);
    world
        .run("max", |ctx| {
            answer_resume_review(ctx, asked.id, FEEDBACK.into())
        })
        .unwrap();
    let done = world.see("ana", my_resume_reviews).remove(0);
    assert_eq!(done.status, Status::Answered);
    assert_eq!(done.feedback, FEEDBACK);
    // The mentor's copy is gone, and a second answer can't replace the first.
    assert_eq!(world.see("max", my_resume_reviews)[0].resume_text, "");
    let again = world.run("max", |ctx| {
        answer_resume_review(ctx, asked.id, FEEDBACK.into())
    });
    assert!(again.is_err());
    // The student may ask the same mentor again later.
    ask(&world, max).unwrap();
}

#[test]
fn the_copy_does_not_change_when_the_student_edits_their_profile() {
    let (world, max) = ready();
    ask(&world, max).unwrap();
    world
        .run("ana", |ctx| save_resume(ctx, String::new(), String::new()))
        .unwrap();
    let asked = world.see("max", my_resume_reviews).remove(0);
    assert_eq!(asked.resume_text, "Built a robot arm");
}

#[test]
fn only_the_two_people_can_see_or_answer_a_review() {
    let (world, max) = ready();
    mentor(&world, "eve");
    world.join("bo", Role::Student);
    ask(&world, max).unwrap();
    let id = world.see("ana", my_resume_reviews)[0].id;
    for name in ["eve", "bo", "nobody"] {
        assert!(world.see(name, my_resume_reviews).is_empty());
        let answer = world.run(name, |ctx| answer_resume_review(ctx, id, FEEDBACK.into()));
        assert!(answer.is_err());
        assert!(world
            .run(name, |ctx| decline_resume_review(ctx, id))
            .is_err());
        assert!(world
            .run(name, |ctx| withdraw_resume_review(ctx, id))
            .is_err());
    }
    // The student can't write their own feedback either.
    let own = world.run("ana", |ctx| answer_resume_review(ctx, id, FEEDBACK.into()));
    assert!(own.is_err());
}

#[test]
fn asking_needs_a_resume_a_free_mentor_and_patience() {
    let (world, max) = ready();
    world.join("bo", Role::Student);
    let empty = world.run("bo", |ctx| ask_resume_review(ctx, max, QUESTION.into()));
    assert_eq!(empty.unwrap_err(), "Add your résumé first.");
    let bo = world.see("bo", crate::auth::my_account).unwrap().id;
    assert!(ask(&world, bo).is_err(), "a student is not a mentor");
    ask(&world, max).unwrap();
    assert!(ask(&world, max).unwrap_err().contains("already reading"));
    for name in ["m2", "m3", "m4", "m5"] {
        let id = mentor(&world, name);
        ask(&world, id).unwrap();
    }
    let sixth = mentor(&world, "m6");
    assert!(ask(&world, sixth).unwrap_err().starts_with("Five mentors"));
    // Taking one back makes room, and removes it for the mentor too.
    let waiting = world.see("max", my_resume_reviews)[0].id;
    world
        .run("ana", |ctx| withdraw_resume_review(ctx, waiting))
        .unwrap();
    assert!(world.see("max", my_resume_reviews).is_empty());
    world
        .run("m6", |ctx| set_mentor_settings(ctx, false, 5))
        .unwrap();
    assert!(ask(&world, sixth).unwrap_err().contains("isn't taking"));
}

#[test]
fn declining_erases_the_copy() {
    let (world, max) = ready();
    ask(&world, max).unwrap();
    let id = world.see("max", my_resume_reviews)[0].id;
    world
        .run("max", |ctx| decline_resume_review(ctx, id))
        .unwrap();
    let declined = world.see("ana", my_resume_reviews).remove(0);
    assert_eq!(declined.status, Status::Declined);
    assert_eq!(declined.resume_text, "");
}

#[test]
fn reports_go_to_whoever_wrote_the_words() {
    let (world, max) = ready();
    world.join("admin", Role::Student);
    let ana = world.see("ana", crate::auth::my_account).unwrap().id;
    ask(&world, max).unwrap();
    let id = world.see("ana", my_resume_reviews)[0].id;
    let report = |name: &str| {
        world.run(name, |ctx| {
            flag_content(ctx, TargetKind::ResumeReview, id, "Not okay".into())
        })
    };
    assert!(report("ana").is_err(), "nobody reports their own question");
    report("max").unwrap();
    world
        .run("max", |ctx| answer_resume_review(ctx, id, FEEDBACK.into()))
        .unwrap();
    report("ana").unwrap();
    let flags = world.see("admin", admin_flags);
    let about = |author: u64| flags.iter().find(|f| f.author_id == Some(author)).unwrap();
    assert_eq!(about(ana).snapshot, QUESTION);
    assert_eq!(about(max).snapshot, FEEDBACK);
    assert!(flags
        .iter()
        .all(|f| !f.snapshot.contains("robot arm") || f.snapshot == FEEDBACK));
    world
        .run("admin", |ctx| {
            admin_delete_content(ctx, TargetKind::ResumeReview, id)
        })
        .unwrap();
    assert!(world.see("ana", my_resume_reviews).is_empty());
}

#[test]
fn suspending_or_deleting_someone_clears_their_reviews() {
    let (world, max) = ready();
    world.join("admin", Role::Student);
    let kim = mentor(&world, "kim");
    ask(&world, max).unwrap();
    ask(&world, kim).unwrap();
    world
        .run("admin", |ctx| {
            admin_set_user_status(ctx, max, AccountStatus::Suspended)
        })
        .unwrap();
    let rows = world.see("ana", my_resume_reviews);
    let from_max = rows.iter().find(|r| r.mentor_id == max).unwrap();
    assert_eq!(from_max.status, Status::Declined);
    assert_eq!(from_max.resume_text, "");
    world
        .run("ana", |ctx| delete_my_account(ctx, PASSWORD.into()))
        .unwrap();
    assert!(world.see("kim", my_resume_reviews).is_empty());
}

#[test]
fn emails_carry_no_words_from_the_resume() {
    let (world, max) = ready();
    ask(&world, max).unwrap();
    let id = world.see("ana", my_resume_reviews)[0].id;
    world
        .run("ana", |ctx| {
            let (to, _, text) = compose(ctx, EmailKind::ResumeAsked, id).unwrap();
            assert_eq!(to, "max@example.com");
            assert!(!text.contains(QUESTION) && !text.contains("robot"));
            Ok(())
        })
        .unwrap();
    world
        .run("max", |ctx| {
            answer_resume_review(ctx, id, FEEDBACK.into())?;
            let (to, _, text) = compose(ctx, EmailKind::ResumeAnswered, id).unwrap();
            assert_eq!(to, "ana@example.com");
            assert!(!text.contains(FEEDBACK));
            assert!(compose(ctx, EmailKind::ResumeAsked, id).is_none());
            Ok(())
        })
        .unwrap();
}
