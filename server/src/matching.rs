//! How well each mentor and professor fits the caller. TASK-023.
//!
//! Every score is the share of their words that is also in yours. Professors list whole research
//! areas, so theirs weighs the closest area with how many areas fit.
//!
//! | Score     | Their words        | Your words               |
//! |-----------|--------------------|--------------------------|
//! | résumé    | skills             | résumé                   |
//! | expertise | field and skills   | field, skills, interests |
//! | topic     | mentoring topics   | interests and project    |
//! | career    | job title          | career goals             |
//!
//! The total averages the scores with information on both sides. An omitted résumé or
//! career goal does not lower the total. A mentor's field is used if they have no topics.

use crate::auth::viewer;
use crate::booking::mentor_settings__view;
use crate::outreach::{professors, PersonKind};
use crate::profiles::{interest__view, profile__view, profile_detail__view};
use crate::profiles::{profile_interest__view, resume__view, TagKind};
use crate::requests::{mentor_request__view, RequestStatus};
use crate::Role;
use spacetimedb::{SpacetimeType, ViewContext};
use std::collections::BTreeSet;

/// A mentor with this many requests and mentees is marked "Highly requested".
const POPULAR_AT: usize = 3;
const COMMON_WORDS: [&str; 12] = [
    "a", "an", "and", "at", "for", "in", "my", "of", "on", "or", "the", "to",
];

/// One suggested person and why they were suggested.
#[derive(SpacetimeType)]
pub struct Recommendation {
    pub kind: PersonKind,
    pub target_id: u64,
    pub total: u32,
    pub resume: u32,
    pub expertise: u32,
    pub topic: u32,
    pub career: u32,
    /// What the two have in common, strongest first. Empty when nothing matches.
    pub reasons: Vec<String>,
    pub popular: bool,
    /// True when the mentor is not taking requests or has too many waiting.
    pub full: bool,
}

/// The student's side of the match.
#[derive(Default)]
pub struct Seeker {
    pub resume: String,
    pub field: String,
    pub skills: String,
    pub interests: String,
    pub project: String,
    pub goals: String,
}

/// The mentor's or professor's side of the match.
#[derive(Default)]
pub struct Guide {
    pub field: String,
    pub skills: String,
    pub interests: String,
    pub career: String,
}

/// The different words in a text, lowercase, without common ones such as "and".
fn words(text: &str) -> BTreeSet<String> {
    text.to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty() && !COMMON_WORDS.contains(word))
        .map(String::from)
        .collect()
}

/// The percentage of `theirs` that also appears in `yours`, when both sides have words.
fn overlap(yours: &str, theirs: &str) -> Option<u32> {
    let (yours, theirs) = (words(yours), words(theirs));
    (!yours.is_empty() && !theirs.is_empty())
        .then(|| (100 * theirs.intersection(&yours).count() / theirs.len()) as u32)
}

fn coverage(yours: &str, theirs: &str) -> u32 {
    overlap(yours, theirs).unwrap_or(0)
}

fn guide_topics(guide: &Guide) -> &str {
    if guide.interests.trim().is_empty() {
        &guide.field
    } else {
        &guide.interests
    }
}

fn research_words(text: &str) -> BTreeSet<String> {
    words(
        &text
            .to_lowercase()
            .replace("artificial intelligence", "ai")
            .replace("machine learning", "ml")
            .replace("computer science", "computing"),
    )
}

/// Balance the best individual match with coverage across the listed areas.
/// Topic emphasizes one shared project area. Expertise weighs breadth equally.
fn research_fit(known: &BTreeSet<String>, areas: &str, best_weight: u32) -> Option<(u32, String)> {
    if known.is_empty() {
        return None;
    }
    let domains = [
        ("technology computing software programming coding", "software computing computer networks networking programming systems security databases ai ml graphics robotics algorithms"),
        ("engineering robotics electronics", "architecture robotics electronics circuits devices electrical control energy hardware engineering"),
        ("science research", "physics materials biology quantum computational sciences statistics theory chemistry"),
        ("data statistics ai ml", "statistics inference learning ai ml data intelligence computational algorithms"),
        ("healthcare medicine biology", "medical health healthcare biological biology biomedical clinical"),
        ("design arts", "graphics design interaction visualization media fabrication"),
        ("business economics", "economics policy markets management entrepreneurship"),
        ("education teaching", "educational teaching education learning"),
    ];
    let mut best = 0;
    let mut label = "";
    let mut sum = 0;
    let mut count = 0;
    for area in areas.split(';').map(str::trim) {
        let terms = research_words(area);
        if terms.is_empty() {
            continue;
        }
        let mut credit = 0;
        for term in &terms {
            if known.contains(term) {
                credit += 100;
            } else if domains.iter().any(|(inputs, outputs)| {
                outputs.split_whitespace().any(|w| w == term)
                    && inputs.split_whitespace().any(|w| known.contains(w))
            }) {
                credit += 40;
            }
        }
        let points = credit / terms.len() as u32;
        if points > best {
            best = points;
            label = area;
        }
        sum += points;
        count += 1;
    }
    if count == 0 {
        return None;
    }
    let weighted = best_weight * best * count + (100 - best_weight) * sum;
    Some(((weighted + 50 * count) / (100 * count), label.to_owned()))
}

/// Résumé, expertise, topic and career, then the average of the ones that could be compared.
fn averaged(scores: [Option<u32>; 4]) -> [u32; 5] {
    let total: u32 = scores.iter().flatten().sum();
    let compared = scores.iter().flatten().count() as u32;
    let [resume, expertise, topic, career] = scores.map(|score| score.unwrap_or(0));
    [resume, expertise, topic, career, total / compared.max(1)]
}

fn expertise(seeker: &Seeker, guide: &Guide) -> Option<u32> {
    overlap(
        &format!("{} {} {}", seeker.field, seeker.skills, seeker.interests),
        &format!("{} {}", guide.field, guide.skills),
    )
}

/// Score one mentor. Returns résumé, expertise, topic, career, and the total.
pub fn score(seeker: &Seeker, guide: &Guide) -> [u32; 5] {
    averaged([
        overlap(&seeker.resume, &guide.skills),
        expertise(seeker, guide),
        overlap(
            &format!("{} {}", seeker.interests, seeker.project),
            guide_topics(guide),
        ),
        overlap(&seeker.goals, &guide.career),
    ])
}

/// The same scores for a professor, whose research areas are separated by semicolons.
fn faculty_match(seeker: &Seeker, guide: &Guide) -> ([u32; 5], Vec<String>) {
    let areas = guide_topics(guide);
    let interests = research_words(&format!("{} {}", seeker.interests, seeker.project));
    let resume = research_fit(&research_words(&seeker.resume), areas, 60);
    let topic = research_fit(&interests, areas, 80);
    let career = research_fit(
        &research_words(&seeker.goals),
        &format!("{};{areas}", guide.career),
        70,
    );
    let mut why = reasons(seeker, guide);
    if why.is_empty() {
        let fits = [&topic, &resume, &career].into_iter().flatten();
        why.extend(
            fits.filter(|(points, _)| *points > 0)
                .max_by_key(|(points, _)| *points)
                .map(|(_, area)| format!("Related to your profile: {area}")),
        );
    }
    let points = |fit: Option<(u32, String)>| fit.map(|(points, _)| points);
    let scores = averaged([
        points(resume),
        expertise(seeker, guide),
        points(topic),
        points(career),
    ]);
    (scores, why)
}

/// The entries of a list such as "Python, Data science" that `yours` fully covers. Professors
/// separate theirs with semicolons.
fn shared(yours: &str, theirs: &str) -> String {
    let yours = words(yours);
    let entries = theirs.split([',', ';']).map(str::trim);
    let both: Vec<&str> = entries
        .filter(|entry| !entry.is_empty() && words(entry).is_subset(&yours))
        .take(3)
        .collect();
    both.join(", ")
}

/// Short lines naming what the two have in common, strongest first. Each kind appears once.
pub fn reasons(seeker: &Seeker, guide: &Guide) -> Vec<String> {
    let mut found = Vec::new();
    let interests = shared(&seeker.interests, &guide.interests);
    if !interests.is_empty() {
        found.push(format!("Shared interests: {interests}"));
    } else if coverage(&seeker.interests, &guide.interests) > 0 {
        found.push(format!(
            "Close to your interests: {}",
            first(&guide.interests)
        ));
    }
    let known = format!("{} {}", seeker.skills, seeker.resume);
    let skills = shared(&known, &guide.skills);
    if !skills.is_empty() {
        found.push(format!("Shared skills: {skills}"));
    }
    if coverage(&seeker.goals, &guide.career) > 0 {
        found.push(format!("Close to the career you want: {}", guide.career));
    }
    if interests.is_empty() && coverage(&seeker.project, guide_topics(guide)) > 0 {
        found.push(format!(
            "Can help with your project: {}",
            first(guide_topics(guide))
        ));
    }
    if found.is_empty() && coverage(&seeker.field, &guide.field) > 0 {
        found.push(format!("Works in your field: {}", guide.field));
    }
    found
}

/// The first three entries of a list, so a long one stays readable.
fn first(list: &str) -> String {
    let entries: Vec<&str> = list.split([',', ';']).map(str::trim).take(3).collect();
    entries.join(", ")
}

/// One user's interests or skills as a list, such as "Python, Data science".
fn tags(ctx: &ViewContext, user_id: u64, kind: TagKind) -> String {
    let links = ctx.db.profile_interest().user_id().filter(user_id);
    let names: Vec<String> = links
        .filter(|link| link.kind == kind)
        .filter_map(|link| ctx.db.interest().id().find(link.interest_id))
        .map(|interest| interest.name)
        .collect();
    names.join(", ")
}

/// Every mentor and professor, scored for the caller, best first.
#[spacetimedb::view(accessor = mentor_recommendations, public)]
pub fn mentor_recommendations(ctx: &ViewContext) -> Vec<Recommendation> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    let (goals, project) = ctx
        .db
        .profile_detail()
        .user_id()
        .find(me.id)
        .map(|detail| (detail.career_goals, detail.project))
        .unwrap_or_default();
    let seeker = Seeker {
        resume: ctx
            .db
            .resume()
            .user_id()
            .find(me.id)
            .map(|r| r.text)
            .unwrap_or_default(),
        skills: tags(ctx, me.id, TagKind::Skill),
        interests: tags(ctx, me.id, TagKind::Interest),
        field: ctx
            .db
            .profile()
            .user_id()
            .find(me.id)
            .map(|profile| profile.field)
            .unwrap_or_default(),
        goals,
        project,
    };
    let build = |kind: PersonKind, target_id: u64, guide: Guide| {
        let ([resume, expertise, topic, career, total], reasons) = if kind == PersonKind::Professor
        {
            faculty_match(&seeker, &guide)
        } else {
            (score(&seeker, &guide), reasons(&seeker, &guide))
        };
        Recommendation {
            kind,
            target_id,
            total,
            resume,
            expertise,
            topic,
            career,
            reasons,
            popular: false,
            full: false,
        }
    };

    let mentors = ctx.db.profile().role().filter(Role::Mentor);
    let mut matches: Vec<Recommendation> = mentors
        .filter(|mentor| mentor.onboarded)
        .map(|mentor| {
            let guide = Guide {
                skills: tags(ctx, mentor.user_id, TagKind::Skill),
                interests: tags(ctx, mentor.user_id, TagKind::Interest),
                field: mentor.field,
                career: mentor.career,
            };
            let received = ctx.db.mentor_request().mentor_id().filter(mentor.user_id);
            let statuses: Vec<RequestStatus> = received.map(|request| request.status).collect();
            let count = |status| statuses.iter().filter(|s| **s == status).count();
            let waiting = count(RequestStatus::Pending);
            let settings = ctx.db.mentor_settings().user_id().find(mentor.user_id);
            Recommendation {
                popular: waiting + count(RequestStatus::Accepted) >= POPULAR_AT,
                full: settings
                    .is_none_or(|s| !s.accepting || waiting >= s.max_open_requests as usize),
                ..build(PersonKind::Mentor, mentor.user_id, guide)
            }
        })
        .collect();
    matches.extend(professors(ctx).into_iter().map(|professor| {
        let guide = Guide {
            field: professor.field,
            skills: professor.skills,
            interests: professor.topic,
            career: professor.career,
        };
        build(PersonKind::Professor, professor.id, guide)
    }));
    matches.sort_by_key(|m| std::cmp::Reverse(m.total));
    matches
}

#[cfg(test)]
mod faculty_tests {
    use super::*;

    #[test]
    fn a_professor_scores_only_on_what_you_share() {
        let guide = Guide {
            field: "Robotics".into(),
            skills: "Robotics, Computer vision".into(),
            interests: "Robotics; Computer vision".into(),
            ..Guide::default()
        };
        let robotics = research_words("Robotics");
        assert_eq!(research_fit(&robotics, &guide.interests, 80).unwrap().0, 90);
        let you = |interests: &str| Seeker {
            interests: interests.into(),
            ..Seeker::default()
        };
        let (scores, why) = faculty_match(&you("Robotics"), &guide);
        assert_eq!(scores[2], 90);
        assert_eq!(why, ["Shared interests: Robotics"]);
        let (scores, why) = faculty_match(&you("Poetry"), &guide);
        assert_eq!(scores, [0; 5]);
        assert!(why.is_empty());
    }
}
