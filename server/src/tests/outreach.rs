//! Emails to professors: the outbox, the admin's review, and sending.

use super::{person, World, PASSWORD};
use crate::admin::admin_audit;
use crate::auth::register;
use crate::outreach::{
    admin_outreach_queue, approve_outreach, delete_draft, mark_draft_opened, my_drafts,
    my_mail_decisions, my_outreach_reviews, professors, reject_outreach, save_draft,
    submit_outreach_review, withdraw_outreach_review,
};
use crate::{Level, Role};
use spacetimedb::http::{Error, Request, Response};
use std::cell::RefCell;
use std::rc::Rc;

const BODY: &str = "I read your paper on robot hands and would like to help in your lab.";

/// Ana is a student, and there is one professor. Returns the professor's id.
fn ready() -> (World, u64) {
    let world = World::new();
    super::admin::add_professor(&world);
    world.join("ana", Role::Student);
    let professor = world.see("ana", professors)[0].id;
    (world, professor)
}

fn submit(world: &World, professor: u64) -> Result<(), String> {
    world.run("ana", |ctx| {
        submit_outreach_review(
            ctx,
            professor,
            "lee@example.edu".into(),
            "Helping in your lab".into(),
            BODY.into(),
        )
    })
}

/// Ana's newest email.
fn latest(world: &World) -> u64 {
    let drafts = world.see("ana", my_drafts);
    drafts.iter().map(|draft| draft.id).max().unwrap()
}

/// Approve as `name`. The email service answers with `status`. Returns what it was sent.
fn approve(
    world: &World,
    name: &str,
    draft: u64,
    status: u16,
) -> (Result<(), String>, Vec<String>) {
    let sent = Rc::new(RefCell::new(Vec::new()));
    let log = sent.clone();
    let mut ctx = world
        .ctx
        .procedure_context_builder(person(name))
        .http(move |_, request: Request| -> Result<Response, Error> {
            let body = request.into_body().into_string().unwrap();
            log.borrow_mut().push(body);
            Ok(Response::builder()
                .status(status)
                .body("{}".into())
                .unwrap())
        })
        .build();
    let result = approve_outreach(&mut ctx, draft);
    let sent = sent.borrow().clone();
    (result, sent)
}

fn set_up_email(world: &World) {
    world.ctx.set_env("RESEND_API_KEY", "test").unwrap();
    world.ctx.set_env("MAIL_FROM", "atria@example.com").unwrap();
}

fn audited(world: &World, action: &str) -> bool {
    let log = world.see("admin", admin_audit);
    log.iter().any(|line| line.action == action)
}

#[test]
fn an_approved_email_goes_out_once_and_replies_reach_the_student() {
    let (world, professor) = ready();
    set_up_email(&world);
    submit(&world, professor).unwrap();
    let draft = latest(&world);
    assert_eq!(world.see("admin", admin_outreach_queue).len(), 1);

    let (result, sent) = approve(&world, "admin", draft, 200);
    result.unwrap();
    assert_eq!(sent.len(), 1);
    let email: serde_json::Value = serde_json::from_str(&sent[0]).unwrap();
    assert_eq!(email["to"][0], "lee@example.edu");
    assert_eq!(email["from"], "atria@example.com");
    assert_eq!(email["reply_to"], "ana@example.com");
    assert_eq!(email["text"], BODY);

    assert!(world.see("ana", my_outreach_reviews)[0].sent);
    assert!(!world.see("ana", my_mail_decisions)[0].sending);
    assert!(world.see("admin", admin_outreach_queue).is_empty());
    assert!(audited(&world, "Sent email"));
    let (again, sent) = approve(&world, "admin", draft, 200);
    assert!(again.is_err() && sent.is_empty());
}

#[test]
fn a_failed_send_goes_back_in_the_queue() {
    let (world, professor) = ready();
    submit(&world, professor).unwrap();
    let draft = latest(&world);
    // Without the email settings nothing is sent and nothing changes.
    let (result, sent) = approve(&world, "admin", draft, 200);
    assert!(result.is_err() && sent.is_empty());

    set_up_email(&world);
    assert!(approve(&world, "admin", draft, 500).0.is_err());
    assert!(world.see("ana", my_mail_decisions).is_empty());
    assert_eq!(world.see("admin", admin_outreach_queue).len(), 1);
    assert!(!audited(&world, "Sent email"));
    approve(&world, "admin", draft, 200).0.unwrap();
}

#[test]
fn only_an_admin_decides() {
    let (world, professor) = ready();
    set_up_email(&world);
    submit(&world, professor).unwrap();
    let draft = latest(&world);
    let (result, sent) = approve(&world, "ana", draft, 200);
    assert!(result.is_err() && sent.is_empty());
    assert!(world
        .run("ana", |ctx| reject_outreach(ctx, draft, "No".into()))
        .is_err());
    assert!(world.see("ana", admin_outreach_queue).is_empty());
}

#[test]
fn a_turned_down_email_gives_a_reason_and_can_be_deleted() {
    let (world, professor) = ready();
    submit(&world, professor).unwrap();
    let draft = latest(&world);
    let reject =
        |reason: &str| world.run("admin", |ctx| reject_outreach(ctx, draft, reason.into()));
    assert!(reject("").is_err());
    reject("Say which paper you read.").unwrap();
    assert!(reject("Twice").is_err());
    assert!(audited(&world, "Turned down email"));
    assert!(world.see("admin", admin_outreach_queue).is_empty());
    let decision = &world.see("ana", my_mail_decisions)[0];
    assert_eq!(decision.reason, "Say which paper you read.");

    world.run("ana", |ctx| delete_draft(ctx, draft)).unwrap();
    assert!(world.see("ana", my_drafts).is_empty());
    assert!(world.see("ana", my_outreach_reviews).is_empty());
    assert!(world.see("ana", my_mail_decisions).is_empty());
}

#[test]
fn a_student_can_take_an_email_back_while_it_waits() {
    let (world, professor) = ready();
    submit(&world, professor).unwrap();
    let draft = latest(&world);
    // Waiting for review, it can't be deleted or opened in an email app.
    assert!(world.run("ana", |ctx| delete_draft(ctx, draft)).is_err());
    assert!(world
        .run("ana", |ctx| mark_draft_opened(ctx, draft))
        .is_err());
    world.join("eve", Role::Student);
    let take_back = |name: &str| world.run(name, |ctx| withdraw_outreach_review(ctx, draft));
    assert!(take_back("eve").is_err());
    take_back("ana").unwrap();
    assert!(take_back("ana").is_err());

    world
        .run("ana", |ctx| mark_draft_opened(ctx, draft))
        .unwrap();
    assert!(world.see("ana", my_drafts)[0].opened);
    assert!(world.run("eve", |ctx| delete_draft(ctx, draft)).is_err());
    world.run("ana", |ctx| delete_draft(ctx, draft)).unwrap();
}

#[test]
fn an_outbox_holds_50_and_empties_again() {
    let (world, professor) = ready();
    let save = || {
        world.run("ana", |ctx| {
            save_draft(
                ctx,
                professor,
                "lee@example.edu".into(),
                "Hello".into(),
                BODY.into(),
            )
        })
    };
    for _ in 0..50 {
        save().unwrap();
    }
    assert!(save().is_err());
    let draft = latest(&world);
    world.run("ana", |ctx| delete_draft(ctx, draft)).unwrap();
    save().unwrap();
}

#[test]
fn a_student_without_a_finished_profile_cannot_ask_for_review() {
    let (world, professor) = ready();
    world
        .run("new", |ctx| {
            register(
                ctx,
                "new@example.com".into(),
                PASSWORD.into(),
                Role::Student,
                "New".into(),
                Level::HighSchool,
            )
        })
        .unwrap();
    let result = world.run("new", |ctx| {
        submit_outreach_review(
            ctx,
            professor,
            "lee@example.edu".into(),
            "Hello".into(),
            BODY.into(),
        )
    });
    assert!(result.is_err());
}
