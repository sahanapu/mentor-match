//! Competitions, externships, skill tracks, outreach and the forum.

use super::*;
use crate::competitions::*;
use crate::curriculum::*;
use crate::entries::*;
use crate::externships::*;
use crate::forum::{create_post, create_reply, delete_post, posts, replies};
use crate::outreach::{delete_draft, my_drafts, my_saved, save_draft, set_saved, PersonKind};
use crate::requests::RequestStatus;

pub fn challenge(deadline: Timestamp, spots: u8) -> CompetitionInput {
    CompetitionInput {
        title: "Robot Arm Challenge".into(),
        category: "Hackathon".into(),
        prompt: "Build an arm that can pick up a cup.".into(),
        requirements: "A video link".into(),
        judging: "Creativity".into(),
        field: "Engineering".into(),
        prize_kind: PrizeKind::Mentorship,
        prize_text: "Three months of mentorship".into(),
        spots,
        deadline,
    }
}

pub fn project(link: &str) -> ProjectInput {
    ProjectInput {
        title: "Cup picker".into(),
        link: link.into(),
        summary: "My robot arm picks up a cup.".into(),
        evidence: String::new(),
        answers: vec![EntryAnswer {
            question: "What broke first?".into(),
            answer: "The wrist motor.".into(),
        }],
    }
}

pub fn enter(world: &World, name: &str, competition: u64) {
    world
        .run(name, |ctx| register_entry(ctx, competition))
        .unwrap();
    world
        .run(name, |ctx| {
            submit_entry(ctx, competition, project("https://example.com/a"))
        })
        .unwrap();
}

/// Max hosts a challenge that Ana and Ben enter. Returns the competition id.
pub fn hosted(world: &World, spots: u8) -> u64 {
    world.join("max", Role::Mentor);
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    world
        .run("max", |ctx| {
            create_competition(ctx, challenge(world.later(24 * HOUR), spots))
        })
        .unwrap();
    let id = world.see("max", |ctx| {
        let max = my_account(ctx).unwrap().id;
        ctx.db
            .competition()
            .host_id()
            .filter(max)
            .next()
            .unwrap()
            .id
    });
    enter(world, "ana", id);
    enter(world, "ben", id);
    id
}

pub fn score(world: &World, name: &str, entry: u64, points: u8) -> Result<(), String> {
    world.run(name, |ctx| {
        score_submission(ctx, entry, points, "Nice work".into())
    })
}

#[test]
fn entries_need_a_safe_link_and_an_open_competition() {
    let world = World::new();
    let id = hosted(&world, 1);
    world.join("cam", Role::Student);
    let submit = |link: &str| world.run("cam", |ctx| submit_entry(ctx, id, project(link)));
    assert_eq!(
        submit("https://example.com").unwrap_err(),
        "Register first."
    );
    world.run("cam", |ctx| register_entry(ctx, id)).unwrap();
    assert!(world.run("cam", |ctx| register_entry(ctx, id)).is_err());
    for bad in ["javascript:alert(1)", "http://example.com", "https://", ""] {
        assert!(submit(bad).is_err(), "{bad}");
    }
    world.wait(25 * HOUR);
    assert_eq!(
        submit("https://example.com").unwrap_err(),
        "This competition is closed."
    );
}

#[test]
fn only_the_host_sees_and_scores_entries() {
    let world = World::new();
    hosted(&world, 1);
    world.join("eve", Role::Mentor);
    let entry = world.see("max", host_submissions)[0].id;
    assert_eq!(world.see("eve", host_submissions).len(), 0);
    assert_eq!(world.see("ana", my_submissions).len(), 1);
    assert!(score(&world, "eve", entry, 90).is_err());
    assert!(score(&world, "max", entry, 101).is_err());
    score(&world, "max", entry, 90).unwrap();
    assert_eq!(world.see("ana", my_submissions)[0].score, Some(90));
}

#[test]
fn an_invited_winner_accepts_like_any_request() {
    let world = World::new();
    hosted(&world, 1);
    let entries = world.see("max", host_submissions);
    let invite = |entry: u64| world.run("max", |ctx| invite_entrant(ctx, entry));
    assert_eq!(
        invite(entries[0].id).unwrap_err(),
        "Score this entry first."
    );
    score(&world, "max", entries[0].id, 90).unwrap();
    score(&world, "max", entries[1].id, 80).unwrap();
    invite(entries[0].id).unwrap();
    assert_eq!(
        invite(entries[1].id).unwrap_err(),
        "Every mentorship spot is taken."
    );
    let request = world.see("ana", my_requests).remove(0);
    assert_eq!(request.status, RequestStatus::Invited);
    assert!(world
        .run("max", |ctx| respond_request(ctx, request.id, true))
        .is_err());
    world
        .run("ana", |ctx| respond_request(ctx, request.id, true))
        .unwrap();
}

#[test]
fn closing_ranks_entries_and_gives_badges() {
    let world = World::new();
    let id = hosted(&world, 1);
    let entries = world.see("max", host_submissions);
    score(&world, "max", entries[0].id, 70).unwrap();
    score(&world, "max", entries[1].id, 95).unwrap();
    assert!(world.run("ana", |ctx| close_competition(ctx, id)).is_err());
    world.run("max", |ctx| close_competition(ctx, id)).unwrap();
    assert_eq!(world.see("ben", my_submissions)[0].placement, Some(1));
    assert_eq!(world.see("ana", my_submissions)[0].placement, Some(2));
    assert!(score(&world, "max", entries[0].id, 99).is_err());
}

#[test]
fn a_company_cannot_offer_mentorship_spots() {
    let world = World::new();
    world.join("acme", Role::Company);
    let make = |spots: u8| {
        world.run("acme", |ctx| {
            create_competition(ctx, challenge(world.later(24 * HOUR), spots))
        })
    };
    assert!(make(1).is_err());
    make(0).unwrap();
}

#[test]
fn externship_applications_stay_with_the_company() {
    let world = World::new();
    world.join("acme", Role::Company);
    world.join("rival", Role::Company);
    world.join("ana", Role::Student);
    let deadline = world.later(24 * HOUR);
    let post = |name: &str| {
        world.run(name, |ctx| {
            let text = "Help our team test robot arms.".to_string();
            post_externship(
                ctx,
                "Robot testing".into(),
                text,
                "Engineering".into(),
                4,
                true,
                deadline,
            )
        })
    };
    assert!(post("ana").is_err());
    post("acme").unwrap();
    let id = world.see("acme", |ctx| {
        let acme = my_account(ctx).unwrap().id;
        ctx.db
            .externship()
            .company_id()
            .filter(acme)
            .next()
            .unwrap()
            .id
    });
    let apply = |text: &str| world.run("ana", |ctx| apply_externship(ctx, id, text.into()));
    assert!(apply("Too short").is_err());
    let statement = "I have built three robot arms at school and want to learn how companies test.";
    apply(statement).unwrap();
    assert_eq!(apply(statement).unwrap_err(), "You already applied.");
    let application = world.see("acme", company_applications)[0].id;
    assert_eq!(world.see("rival", company_applications).len(), 0);
    let emails = |name: &str| -> Vec<String> {
        let contacts = world.see(name, application_contacts);
        contacts.into_iter().map(|contact| contact.email).collect()
    };
    assert!(emails("acme").is_empty() && emails("ana").is_empty());
    let decide = |name: &str| world.run(name, |ctx| decide_application(ctx, application, true));
    assert!(decide("rival").is_err());
    decide("acme").unwrap();
    assert_eq!(emails("acme"), ["ana@example.com"]);
    assert_eq!(emails("ana"), ["acme@example.com"]);
    assert!(emails("rival").is_empty());
    assert!(decide("acme").is_err());
    assert!(world.see("ana", my_applications)[0].status == ApplicationStatus::Accepted);
}

#[test]
fn passing_every_quiz_earns_one_badge() {
    let world = World::new();
    world.join("admin", Role::Student);
    let ana = world.join("ana", Role::Student);
    let run = |reducer: &dyn Fn(&ReducerContext) -> Result<(), String>| {
        world.run("admin", reducer).unwrap()
    };
    run(&|ctx| {
        admin_create_track(
            ctx,
            "Interviews".into(),
            "Career".into(),
            "How to interview well.".into(),
        )
    });
    run(&|ctx| {
        admin_create_module(
            ctx,
            1,
            "Basics".into(),
            "Arrive early and bring questions.".into(),
        )
    });
    for correct in [0, 1] {
        let choices = vec!["Yes".to_string(), "No".to_string()];
        run(&|ctx| admin_create_question(ctx, 1, "Arrive early?".into(), choices.clone(), correct));
    }
    assert!(world
        .run("ana", |ctx| admin_create_track(
            ctx,
            "Mine".into(),
            "Art".into(),
            "A long one.".into()
        ))
        .is_err());
    assert_eq!(world.see("ana", quiz_prompts).len(), 2);
    assert_eq!(world.see("stranger", quiz_prompts).len(), 0);
    let badges = || world.see("ana", |ctx| ctx.db.badge().user_id().filter(ana).count());
    assert!(world
        .run("ana", |ctx| submit_quiz(ctx, 1, vec![0]))
        .is_err());
    world
        .run("ana", |ctx| submit_quiz(ctx, 1, vec![0, 0]))
        .unwrap();
    assert_eq!(
        (world.see("ana", my_quiz_attempts)[0].score, badges()),
        (50, 0)
    );
    world
        .run("ana", |ctx| submit_quiz(ctx, 1, vec![0, 1]))
        .unwrap();
    world
        .run("ana", |ctx| submit_quiz(ctx, 1, vec![0, 1]))
        .unwrap();
    assert_eq!(badges(), 1);
}

#[test]
fn quizzes_pass_at_80_percent() {
    assert_eq!(grade(&[0, 1, 2, 3, 0], &[0, 1, 2, 3, 1]), 80);
    assert_eq!(grade(&[0, 1, 2], &[0, 1, 0]), 66);
    assert_eq!(grade(&[], &[]), 0);
}

#[test]
fn saved_people_and_drafts_are_private() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    let max = world.join("max", Role::Mentor);
    let save = |on: bool| world.run("ana", |ctx| set_saved(ctx, PersonKind::Mentor, max, on));
    save(true).unwrap();
    save(true).unwrap();
    assert_eq!(world.see("ana", my_saved).len(), 1);
    save(false).unwrap();
    assert_eq!(world.see("ana", my_saved).len(), 0);
    assert!(world
        .run("ana", |ctx| set_saved(ctx, PersonKind::Professor, 99, true))
        .is_err());

    super::admin::add_professor(&world);
    let body = "I read your work on soft robots and have a question.";
    let draft = |to: &str| {
        world.run("ana", |ctx| {
            save_draft(ctx, 1, to.into(), "Your robots".into(), body.into())
        })
    };
    assert!(draft("not an email").is_err());
    draft("prof@example.edu").unwrap();
    let id = world.see("ana", my_drafts)[0].id;
    assert_eq!(world.see("ben", my_drafts).len(), 0);
    assert!(world.run("ben", |ctx| delete_draft(ctx, id)).is_err());
    world.run("ana", |ctx| delete_draft(ctx, id)).unwrap();
}

#[test]
fn only_the_author_can_delete_a_discussion() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    world
        .run("ana", |ctx| {
            create_post(
                ctx,
                "Engineering".into(),
                "Best motor?".into(),
                "For a small arm.".into(),
            )
        })
        .unwrap();
    let id = world.see("ben", posts)[0].id;
    world
        .run("ben", |ctx| create_reply(ctx, id, "Try a servo.".into()))
        .unwrap();
    assert_eq!(world.see("ana", replies).len(), 1);
    assert_eq!(world.see("stranger", posts).len(), 0);
    assert!(world.run("ben", |ctx| delete_post(ctx, id)).is_err());
    world.run("ana", |ctx| delete_post(ctx, id)).unwrap();
    assert_eq!(world.see("ben", replies).len(), 0);
}

#[test]
fn mentor_content_is_moderated_before_publication() {
    let world = World::new();
    let id = hosted(&world, 1);
    let mut input = challenge(world.later(24 * HOUR), 1);
    input.judging = "sh1t".into();
    let blocked = |result: Result<(), String>| assert!(result.unwrap_err().contains("profanity"));
    blocked(world.run("max", |ctx| create_competition(ctx, input)));
    let entry = world
        .see("max", host_submissions)
        .into_iter()
        .find(|s| s.competition_id == id)
        .unwrap();
    blocked(world.run("max", |ctx| {
        score_submission(ctx, entry.id, 90, "f**k".into())
    }));
    blocked(world.run("max", |ctx| {
        crate::profiles::save_mentor_portfolio(
            ctx,
            String::new(),
            String::new(),
            "https://example.org/sh1t".into(),
            4,
        )
    }));
}

#[test]
fn assigned_judge_can_score_but_cannot_close_or_invite() {
    let world = World::new();
    let id = hosted(&world, 1);
    let judge = world.join("judge", Role::Mentor);
    world
        .run("max", |ctx| set_judge(ctx, id, judge, true))
        .unwrap();
    let entries = world.see("judge", host_submissions);
    assert_eq!(entries.len(), 2);
    let entry = entries[0].id;
    world
        .run("judge", |ctx| {
            score_submission(ctx, entry, 85, "Strong prototype".into())
        })
        .unwrap();
    assert!(world
        .run("judge", |ctx| invite_entrant(ctx, entry))
        .is_err());
    assert!(world
        .run("judge", |ctx| close_competition(ctx, id))
        .is_err());
    world
        .run("max", |ctx| set_judge(ctx, id, judge, false))
        .unwrap();
    assert!(world.see("judge", host_submissions).is_empty());
}

#[test]
fn direct_chats_are_private_and_moderated() {
    use crate::chat::{my_messages, send_direct};
    let world = World::new();
    let mentor = world.join("max", Role::Mentor);
    let student = world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    world
        .run("ana", |ctx| send_direct(ctx, mentor, "Hi Max".into()))
        .unwrap();
    world
        .run("max", |ctx| send_direct(ctx, student, "Hello Ana".into()))
        .unwrap();
    assert!(world
        .run("ana", |ctx| send_direct(ctx, mentor, "sh1t".into()))
        .is_err());
    assert_eq!(world.see("ana", my_messages).len(), 2);
    assert_eq!(world.see("max", my_messages).len(), 2);
    assert!(world.see("ben", my_messages).is_empty());
}

#[test]
fn reading_a_chat_is_remembered_for_that_person_only() {
    use crate::chat::{mark_chat_seen, my_chats_seen, my_messages, send_direct};
    let world = World::new();
    let (request, mentor) = world.matched();
    world.join("ben", Role::Student);
    world
        .run("ana", |ctx| send_direct(ctx, mentor, "Hi Max".into()))
        .unwrap();
    let direct = world.see("max", my_messages)[0].request_id;
    for chat in [request, direct] {
        assert!(world.run("ben", |ctx| mark_chat_seen(ctx, chat)).is_err());
        world.run("max", |ctx| mark_chat_seen(ctx, chat)).unwrap();
        world.wait(60);
        world.run("max", |ctx| mark_chat_seen(ctx, chat)).unwrap();
    }
    assert!(world.run("max", |ctx| mark_chat_seen(ctx, 999)).is_err());
    let seen = world.see("max", my_chats_seen);
    assert_eq!(seen.len(), 2);
    assert!(seen[0].seen_at > world.see("max", my_messages)[0].sent_at);
    assert!(world.see("ana", my_chats_seen).is_empty());
    assert!(world.see("stranger", my_chats_seen).is_empty());
}

#[test]
fn a_draft_project_stays_private_until_it_is_handed_in() {
    let world = World::new();
    let id = hosted(&world, 1);
    world.join("cam", Role::Student);
    let save = |input: ProjectInput| world.run("cam", |ctx| save_entry_draft(ctx, id, input));
    assert_eq!(save(project("")).unwrap_err(), "Register first.");
    world.run("cam", |ctx| register_entry(ctx, id)).unwrap();
    let mut half = project("");
    half.title = String::new();
    half.answers[0].answer = String::new();
    save(half.clone()).unwrap();
    save(half.clone()).unwrap();
    assert_eq!(world.see("cam", entry_projects).len(), 1);
    assert_eq!(world.see("max", entry_projects).len(), 2, "Ana's and Ben's");
    assert_eq!(world.see("ana", entry_projects).len(), 1);

    let submit = |input: ProjectInput| world.run("cam", |ctx| submit_entry(ctx, id, input));
    half.link = "https://example.com/c".into();
    assert_eq!(submit(half.clone()).unwrap_err(), "Title is required.");
    half.title = "Cup picker".into();
    assert_eq!(submit(half.clone()).unwrap_err(), "Answer every question.");
    let mut bad = project("https://example.com/c");
    bad.evidence = "javascript:alert(1)".into();
    assert!(submit(bad).is_err());
    submit(project("https://example.com/c")).unwrap();
    assert_eq!(world.see("max", entry_projects).len(), 3);
    assert!(save(project("")).is_err(), "It can't change after");
    let entries = world.see("cam", my_submissions);
    assert_eq!(
        entries[0].summary,
        "Cup picker\n\nMy robot arm picks up a cup."
    );
}

#[test]
fn likes_and_bookmarks_count_each_person_once() {
    use crate::forum::{like_reply, reply_likes};
    let world = World::new();
    let id = hosted(&world, 1);
    let text = "For a small robot arm.".to_string();
    world
        .run("ana", |ctx| {
            create_post(ctx, "Engineering".into(), "Best motor?".into(), text)
        })
        .unwrap();
    let post = world.see("ana", posts)[0].id;
    world
        .run("ben", |ctx| create_reply(ctx, post, "Try a servo.".into()))
        .unwrap();
    let reply = world.see("ana", replies)[0].id;
    let like = |name: &str, on: bool| world.run(name, |ctx| like_reply(ctx, reply, on));
    like("ana", true).unwrap();
    like("ana", true).unwrap();
    like("max", true).unwrap();
    assert!(like("stranger", true).is_err());
    let seen = |name: &str| {
        let likes = world.see(name, reply_likes);
        likes.first().map(|l| (l.count, l.mine))
    };
    assert_eq!(seen("ana"), Some((2, true)));
    assert_eq!(seen("ben"), Some((2, false)));
    assert_eq!(seen("stranger"), None);
    like("ana", false).unwrap();
    assert_eq!(seen("ana"), Some((1, false)));

    let bookmark = |on: bool| world.run("ana", |ctx| save_competition(ctx, id, on));
    bookmark(true).unwrap();
    bookmark(true).unwrap();
    assert_eq!(world.see("ana", my_saved_competitions).len(), 1);
    assert!(world.see("ben", my_saved_competitions).is_empty());
    bookmark(false).unwrap();
    assert!(world.see("ana", my_saved_competitions).is_empty());
    assert!(world
        .run("ana", |ctx| save_competition(ctx, 999, true))
        .is_err());
}

#[test]
fn marks_are_private_and_never_double() {
    use crate::progress::{add_marks, my_marks, MarkKind};
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    let add = |keys: &[&str]| {
        let keys = keys.iter().map(|key| key.to_string()).collect();
        world.run("ana", |ctx| add_marks(ctx, MarkKind::Objective, keys))
    };
    add(&["0-1", "0-1", "2-0"]).unwrap();
    add(&["0-1"]).unwrap();
    assert_eq!(world.see("ana", my_marks).len(), 2);
    assert!(world.see("ben", my_marks).is_empty());
    assert!(add(&[""]).is_err());
}
