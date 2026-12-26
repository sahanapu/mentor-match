//! The match scores.

use super::*;
use crate::matching::{mentor_recommendations, reason, score, Guide, Seeker};

fn seeker() -> Seeker {
    Seeker {
        resume: "Built a Python robot and won a regional fair".into(),
        skills: "python".into(),
        interests: "robotics, machine learning".into(),
        goals: "I want to be a research engineer".into(),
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
fn the_reason_names_what_you_share() {
    assert_eq!(reason(&seeker(), &guide()), "Shared interests: robotics");
    let no_topic = Guide {
        interests: "chess".into(),
        ..guide()
    };
    assert_eq!(reason(&seeker(), &no_topic), "Shared skills: Python");
    let only_topic = Guide {
        interests: "learning science".into(),
        ..Guide::default()
    };
    assert_eq!(
        reason(&seeker(), &only_topic),
        "Close to your interests: learning science"
    );
    assert_eq!(
        reason(&Seeker::default(), &guide()),
        "Different from your usual areas"
    );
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
