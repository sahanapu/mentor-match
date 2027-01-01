//! What happens to everyone else when someone leaves, changes role or says no.

use super::programs::{hosted, score};
use super::*;
use crate::admin::{admin_flags, admin_set_role, flag_content, FlagStatus, TargetKind};
use crate::booking::{
    complete_booking, mentor_settings__view, my_weekly_hours, publish_hours, HoursRange,
};
use crate::competitions::{host_submissions, invite_entrant, my_submissions, set_judge};
use crate::externships::*;
use crate::forum::{create_post, create_reply, posts, replies};
use crate::notify::{compose, email_job__view, EmailKind};
use crate::removal::{admin_delete_content, delete_my_account};
use crate::requests::end_mentorship;
use crate::reviews::leave_review;

/// Acme posts an externship and Ana applies. Returns Acme's account id.
fn applied(world: &World) -> u64 {
    let acme = world.join("acme", Role::Company);
    world.join("ana", Role::Student);
    let deadline = world.later(24 * HOUR);
    world
        .run("acme", |ctx| {
            post_externship(
                ctx,
                "Robot testing".into(),
                "Help our team test robot arms.".into(),
                "Engineering".into(),
                4,
                true,
                deadline,
            )
        })
        .unwrap();
    let id = world.see("acme", |ctx| {
        let mut posted = ctx.db.externship().company_id().filter(acme);
        posted.next().unwrap().id
    });
    let statement = "I have built three robot arms at school and want to learn how you test.";
    world
        .run("ana", |ctx| apply_externship(ctx, id, statement.into()))
        .unwrap();
    acme
}

#[test]
fn closing_an_externship_stops_new_applications_only() {
    let world = World::new();
    let acme = applied(&world);
    world.join("rival", Role::Company);
    world.join("ben", Role::Student);
    let id = world.see("acme", |ctx| {
        let mut posted = ctx.db.externship().company_id().filter(acme);
        posted.next().unwrap().id
    });
    let close = |name: &str| world.run(name, |ctx| close_externship(ctx, id));
    assert!(close("rival").is_err() && close("ana").is_err());
    close("acme").unwrap();
    let statement = "I have built three robot arms at school and want to learn how you test.";
    assert!(world
        .run("ben", |ctx| apply_externship(ctx, id, statement.into()))
        .is_err());
    // Ana applied in time, so she still gets an answer.
    let application = world.see("acme", company_applications)[0].id;
    world
        .run("acme", |ctx| decide_application(ctx, application, true))
        .unwrap();
}

#[test]
fn a_company_that_changes_role_answers_nobody_and_reads_nothing() {
    let world = World::new();
    let acme = applied(&world);
    world.join("admin", Role::Student);
    world
        .run("admin", |ctx| admin_set_role(ctx, acme, Role::Student))
        .unwrap();
    assert!(world.see("acme", company_applications).is_empty());
    assert!(world.see("acme", application_contacts).is_empty());
    let status = world.see("ana", my_applications)[0].status;
    assert_eq!(status, ApplicationStatus::Declined);
}

#[test]
fn a_host_who_changes_role_stops_seeing_entries() {
    let world = World::new();
    hosted(&world, 1);
    world.join("admin", Role::Student);
    let max = world.see("max", my_account).unwrap().id;
    assert_eq!(world.see("max", host_submissions).len(), 2);
    world
        .run("admin", |ctx| admin_set_role(ctx, max, Role::Student))
        .unwrap();
    assert!(world.see("max", host_submissions).is_empty());
}

#[test]
fn a_new_mentor_opens_up_when_they_are_ready() {
    let world = World::new();
    world.join("admin", Role::Student);
    let ana = world.join("ana", Role::Student);
    let role = |role: Role| world.run("admin", |ctx| admin_set_role(ctx, ana, role));
    role(Role::Mentor).unwrap();
    let accepting = world.see("ana", |ctx| {
        ctx.db
            .mentor_settings()
            .user_id()
            .find(ana)
            .unwrap()
            .accepting
    });
    assert!(!accepting);
    world
        .run("ana", |ctx| {
            let monday = HoursRange {
                day: 1,
                start: 540,
                end: 660,
            };
            publish_hours(
                ctx,
                vec![monday],
                60,
                1,
                "America/Chicago".into(),
                vec![],
                0,
            )
        })
        .unwrap();
    assert!(world.see("ana", my_weekly_hours).is_some());
    role(Role::Student).unwrap();
    assert!(world.see("ana", my_weekly_hours).is_none());
}

#[test]
fn a_declined_invitation_gives_the_spot_back() {
    let world = World::new();
    hosted(&world, 1);
    let entries = world.see("max", host_submissions);
    for entry in &entries {
        score(&world, "max", entry.id, 80).unwrap();
    }
    let invite = |entry: u64| world.run("max", |ctx| invite_entrant(ctx, entry));
    invite(entries[0].id).unwrap();
    assert!(invite(entries[1].id).is_err());
    let asked = world.see("ana", my_requests)[0].id;
    world
        .run("ana", |ctx| respond_request(ctx, asked, false))
        .unwrap();
    // Ana said no, so she isn't asked again, and Ben can have the spot.
    assert!(invite(entries[0].id).is_err());
    invite(entries[1].id).unwrap();
    assert!(world.see("ben", my_submissions)[0].selected);
}

#[test]
fn a_judge_can_report_an_entry() {
    let world = World::new();
    let contest = hosted(&world, 0);
    let eve = world.join("eve", Role::Mentor);
    let entry = world.see("max", host_submissions)[0].id;
    let report = || {
        world.run("eve", |ctx| {
            flag_content(ctx, TargetKind::Submission, entry, "Copied work".into())
        })
    };
    assert!(report().is_err());
    world
        .run("max", |ctx| set_judge(ctx, contest, eve, true))
        .unwrap();
    report().unwrap();
}

#[test]
fn a_mentor_can_review_after_the_student_ends_it() {
    let world = World::new();
    let booking = world.booked();
    world.wait(2 * HOUR);
    world
        .run("ana", |ctx| complete_booking(ctx, booking))
        .unwrap();
    let review = || {
        world.run("max", |ctx| {
            leave_review(ctx, booking, 5, "Came prepared".into(), Visibility::Public)
        })
    };
    // While the chat is open, they say something first.
    assert!(review().is_err());
    let request = world.see("ana", my_requests)[0].id;
    world
        .run("ana", |ctx| end_mentorship(ctx, request))
        .unwrap();
    review().unwrap();
}

#[test]
fn ending_a_mentorship_calls_off_separate_meetings() {
    let world = World::new();
    world.join("ana", Role::Student);
    let max = world.join("max", Role::Mentor);
    let slot = world.open_slot("max", max, 30);
    world
        .run("ana", |ctx| {
            book_session(ctx, 0, slot, SessionMode::Video, "Quick question".into())
        })
        .unwrap();
    world
        .run("ana", |ctx| {
            send_request(ctx, max, "A robot arm".into(), NOTE.into())
        })
        .unwrap();
    let request = world.see("max", my_requests)[0].id;
    world
        .run("max", |ctx| respond_request(ctx, request, true))
        .unwrap();
    world
        .run("max", |ctx| end_mentorship(ctx, request))
        .unwrap();
    assert!(world.see("ana", my_bookings).iter().all(|b| !b.is_open()));
}

#[test]
fn deleting_an_account_tells_the_people_they_were_meeting() {
    let world = World::new();
    world.ctx.set_env("RESEND_API_KEY", "test").unwrap();
    world.booked();
    let max = world.see("max", my_account).unwrap().id;
    world
        .run("ana", |ctx| delete_my_account(ctx, PASSWORD.into()))
        .unwrap();
    let told: Vec<u64> = world.see("max", |ctx| {
        (1..=20)
            .filter_map(|n| ctx.db.email_job().scheduled_id().find(n))
            .filter(|job| job.kind == EmailKind::AccountClosed)
            .map(|job| job.ref_id)
            .collect()
    });
    assert_eq!(told, [max]);
    let (to, _, _) = world
        .ctx
        .with_reducer_tx(person("max"), |ctx| {
            compose(ctx, EmailKind::AccountClosed, max).ok_or("nothing to send")
        })
        .unwrap();
    assert_eq!(to, "max@example.com");
}

#[test]
fn deleting_a_discussion_closes_reports_about_its_replies() {
    let world = World::new();
    world.join("admin", Role::Student);
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    world
        .run("ana", |ctx| {
            create_post(
                ctx,
                "Engineering".into(),
                "Robot arms".into(),
                "Which motor do you use?".into(),
            )
        })
        .unwrap();
    let post = world.see("ana", posts)[0].id;
    world
        .run("ben", |ctx| {
            create_reply(ctx, post, "Any servo works.".into())
        })
        .unwrap();
    let reply = world.see("ana", replies)[0].id;
    world
        .run("ana", |ctx| {
            flag_content(ctx, TargetKind::Reply, reply, "Not helpful".into())
        })
        .unwrap();
    world
        .run("admin", |ctx| {
            admin_delete_content(ctx, TargetKind::Post, post)
        })
        .unwrap();
    assert_eq!(
        world.see("admin", admin_flags)[0].status,
        FlagStatus::Resolved
    );
}
