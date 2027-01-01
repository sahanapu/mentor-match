//! Views that show people their own things, and the small actions behind them.

use super::programs::challenge;
use super::*;
use crate::admin::{admin_audit, admin_edit_profile};
use crate::booking::my_student_proposals;
use crate::chat::{my_direct_chats, send_direct};
use crate::competitions::{competition__view, competition_judge__view, create_judged_competition};
use crate::directory::faculty_sources;
use crate::profiles::*;

/// The smallest text that passes for a JPEG.
const PHOTO: &str = "data:image/jpeg;base64,/9j/AAAA";

#[test]
fn a_resume_is_only_for_its_owner() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    let save = |text: &str| world.run("ana", |ctx| save_resume(ctx, "ana.pdf".into(), text.into()));
    save("* Hit every goal in 2026\n*** Skills ***\nRust, CAD").unwrap();
    assert!(world.see("ana", my_resume).unwrap().text.contains("CAD"));
    assert!(world.see("ben", my_resume).is_none());
    assert!(world.see("stranger", my_resume).is_none());
    // In a long text, the error says which line to fix.
    let error = save("Built a robot arm\nThis sh1t works").unwrap_err();
    assert!(error.contains("\"This sh1t works\""), "{error}");
    save("").unwrap();
    assert!(world.see("ana", my_resume).is_none());
}

#[test]
fn logos_and_portfolios_belong_to_mentors() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("max", Role::Mentor);
    let logo = |name: &str, image: &str| world.run(name, |ctx| set_mentor_logo(ctx, image.into()));
    assert!(logo("ana", PHOTO).is_err());
    assert!(logo("max", "https://example.com/logo.jpg").is_err());
    logo("max", PHOTO).unwrap();
    assert_eq!(world.see("ana", mentor_logos)[0].image, PHOTO);
    assert!(world.see("stranger", mentor_logos).is_empty());
    logo("max", "").unwrap();
    assert!(world.see("ana", mentor_logos).is_empty());

    let save = |name: &str, link: &str| {
        world.run(name, |ctx| {
            save_mentor_portfolio(
                ctx,
                "Short weekly calls".into(),
                "Robot Co, engineer, 2020 to 2026".into(),
                link.into(),
                6,
            )
        })
    };
    assert!(save("ana", "").is_err());
    assert!(save("max", "javascript:alert(1)").is_err());
    save("max", "https://example.com/papers").unwrap();
    assert_eq!(world.see("ana", mentor_portfolios)[0].years_experience, 6);
    assert!(world.see("stranger", mentor_portfolios).is_empty());
}

#[test]
fn a_direct_chat_shows_up_for_its_two_people() {
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("eve", Role::Student);
    let max = world.join("max", Role::Mentor);
    world
        .run("ana", |ctx| send_direct(ctx, max, "Hi Max".into()))
        .unwrap();
    assert_eq!(world.see("ana", my_direct_chats).len(), 1);
    assert_eq!(world.see("max", my_direct_chats).len(), 1);
    assert!(world.see("eve", my_direct_chats).is_empty());
}

#[test]
fn a_suggested_time_knows_who_asked() {
    let world = World::new();
    let (request, max) = world.matched();
    let slots = [5, 9].map(|hours| world.open_slot("max", max, hours));
    for (name, slot) in [("ana", slots[0]), ("max", slots[1])] {
        world
            .run(name, |ctx| {
                book_session(ctx, request, slot, SessionMode::Chat, "Plan".into())
            })
            .unwrap();
    }
    let asked = world.see("max", my_student_proposals);
    assert_eq!(asked.len(), 1);
    let booking = world.see("ana", my_bookings);
    let hers = booking.iter().find(|b| b.slot_id == slots[0]).unwrap();
    assert_eq!(asked[0].booking_id, hers.id);
    assert!(world.see("stranger", my_student_proposals).is_empty());
}

#[test]
fn an_admin_can_correct_a_profile() {
    let world = World::new();
    world.join("admin", Role::Student);
    let ana = world.join("ana", Role::Student);
    let edit = |name: &str, new_name: &str| {
        world.run(name, |ctx| {
            admin_edit_profile(
                ctx,
                ana,
                new_name.into(),
                "Builds robots".into(),
                "Engineering".into(),
                "Example High".into(),
            )
        })
    };
    assert!(edit("ana", "Ana B").is_err());
    assert!(edit("admin", "").is_err());
    edit("admin", "Ana B").unwrap();
    let seen = world.see("ana", profiles);
    assert!(seen.iter().any(|p| p.display_name == "Ana B"));
    let log = world.see("admin", admin_audit);
    assert!(log.iter().any(|line| line.action == "Edited profile"));
}

#[test]
fn a_competition_can_start_with_its_judges() {
    let world = World::new();
    let max = world.join("max", Role::Mentor);
    let eve = world.join("eve", Role::Mentor);
    let ana = world.join("ana", Role::Student);
    let start = |judges: Vec<u64>| {
        let input = challenge(world.later(24 * HOUR), 1);
        world.run("max", |ctx| create_judged_competition(ctx, input, judges))
    };
    // A student can't judge, and then the competition isn't made either.
    assert!(start(vec![eve, ana]).is_err());
    start(vec![eve]).unwrap();
    world.see("max", |ctx| {
        let hosted: Vec<_> = ctx.db.competition().host_id().filter(max).collect();
        assert_eq!(hosted.len(), 1);
        let judges = ctx.db.competition_judge().competition_id();
        assert!(judges.filter(hosted[0].id).all(|row| row.judge_id == eve));
    });
}

#[test]
fn a_professor_can_have_a_website() {
    let world = World::new();
    super::admin::add_professor(&world);
    let sources = world.see("admin", faculty_sources);
    assert_eq!(sources[0].website, "https://example.edu/people/example");
    assert!(world.see("stranger", faculty_sources).is_empty());
}
