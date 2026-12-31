//! The match scores.

use super::*;
use crate::matching::{mentor_recommendations, reasons, score, Guide, Seeker};

fn seeker() -> Seeker {
    Seeker {
        resume: "Built a Python robot and won a regional fair".into(),
        skills: "python".into(),
        interests: "robotics, machine learning".into(),
        goals: "I want to be a research engineer".into(),
        ..Seeker::default()
    }
}

fn guide() -> Guide {
    Guide {
        field: "Robotics".into(),
        skills: "Python, control".into(),
        interests: "robotics".into(),
        career: "Research Engineer".into(),
    }
}

#[test]
fn scores_are_the_share_of_their_words_you_also_have() {
    // Skills: 1 of 2. Field and skills: robotics and python of 3. Topic: 1 of 1. Career: 2 of 2.
    assert_eq!(score(&seeker(), &guide()), [50, 66, 100, 100, 79]);
}

#[test]
fn empty_profiles_score_zero() {
    assert_eq!(score(&Seeker::default(), &guide()), [0; 5]);
    assert_eq!(score(&seeker(), &Guide::default()), [0; 5]);
}

#[test]
fn common_words_do_not_count() {
    let you = Seeker {
        interests: "the art of the deal".into(),
        ..Seeker::default()
    };
    let them = Guide {
        interests: "the history of the world".into(),
        ..Guide::default()
    };
    assert_eq!(score(&you, &them)[2], 0);
}

#[test]
fn the_reasons_name_what_you_share_strongest_first() {
    assert_eq!(
        reasons(&seeker(), &guide()),
        [
            "Shared interests: robotics",
            "Shared skills: Python",
            "Close to the career you want: Research Engineer",
        ]
    );
    let no_topic = Guide {
        interests: "chess".into(),
        ..guide()
    };
    assert_eq!(reasons(&seeker(), &no_topic)[0], "Shared skills: Python");
    let only_topic = Guide {
        interests: "learning science".into(),
        ..Guide::default()
    };
    assert_eq!(
        reasons(&seeker(), &only_topic),
        ["Close to your interests: learning science"]
    );
}

#[test]
fn nothing_in_common_gives_no_reason() {
    assert!(reasons(&Seeker::default(), &guide()).is_empty());
}

#[test]
fn mentors_are_sorted_best_first_and_only_for_signed_in_people() {
    let world = World::new();
    world.join("ana", Role::Student);
    let far = world.join("far", Role::Mentor);
    let near = world.join("near", Role::Mentor);
    world
        .run("far", |ctx| {
            set_tags(ctx, TagKind::Interest, vec!["poetry".into()])
        })
        .unwrap();
    let order: Vec<u64> = world
        .see("ana", mentor_recommendations)
        .iter()
        .map(|m| m.target_id)
        .collect();
    assert_eq!(order, [near, far]);
    assert_eq!(world.see("stranger", mentor_recommendations).len(), 0);
}

#[test]
fn onboarding_answers_change_live_mentor_scores_without_a_resume() {
    let world = World::new();
    world.join("ana", Role::Student);
    let general = world.join("general", Role::Mentor);
    let phd = world.join("phd", Role::Mentor);
    world
        .run("phd", |ctx| {
            update_profile(
                ctx,
                ProfileInput {
                    field: "Astrophysics".into(),
                    career: "Astronomer".into(),
                    ..profile_input("phd")
                },
            )?;
            set_tags(ctx, TagKind::Interest, vec!["PhD applications".into()])?;
            set_tags(ctx, TagKind::Skill, vec!["Spectroscopy".into()])
        })
        .unwrap();
    assert_eq!(
        world.see("ana", mentor_recommendations)[0].target_id,
        general
    );

    world
        .run("ana", |ctx| {
            set_tags(ctx, TagKind::Interest, vec!["PhD applications".into()])
        })
        .unwrap();
    let topic_match = world
        .see("ana", mentor_recommendations)
        .into_iter()
        .find(|entry| entry.target_id == phd)
        .unwrap();
    assert_eq!(
        (topic_match.topic, topic_match.expertise, topic_match.career),
        (100, 0, 0)
    );

    world
        .run("ana", |ctx| {
            set_tags(ctx, TagKind::Interest, vec!["Space science".into()])?;
            set_tags(ctx, TagKind::Skill, vec!["Spectroscopy".into()])?;
            update_profile(
                ctx,
                ProfileInput {
                    field: "Astrophysics".into(),
                    career_goals: "Become an astronomer".into(),
                    project: "Preparing PhD applications".into(),
                    ..profile_input("ana")
                },
            )
        })
        .unwrap();
    let matches = world.see("ana", mentor_recommendations);
    let best = &matches[0];
    assert_eq!(best.target_id, phd);
    assert_eq!(
        (
            best.expertise,
            best.topic,
            best.career,
            best.resume,
            best.total
        ),
        (100, 100, 100, 0, 100)
    );
}

#[test]
fn saved_filters_are_private_and_a_name_is_used_once() {
    use crate::filters::*;
    let world = World::new();
    world.join("ana", Role::Student);
    world.join("ben", Role::Student);
    let save = |name: &str, pick: &str| {
        let groups = vec![FilterGroup {
            name: "Format".into(),
            picks: vec![pick.to_string()],
        }];
        world.run("ana", |ctx| save_filter(ctx, name.into(), groups))
    };
    save("Near me", "Remote").unwrap();
    save("Near me", "In person").unwrap();
    assert!(save(" ", "Remote").is_err());
    let mine = world.see("ana", my_saved_filters);
    assert_eq!(mine.len(), 1);
    assert_eq!(mine[0].groups[0].picks, ["In person"]);
    assert!(world.see("ben", my_saved_filters).is_empty());

    let id = mine[0].id;
    assert!(world.run("ben", |ctx| remove_filter(ctx, id)).is_err());
    world.run("ana", |ctx| remove_filter(ctx, id)).unwrap();
    assert!(world.see("ana", my_saved_filters).is_empty());
}
