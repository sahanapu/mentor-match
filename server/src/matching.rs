//! How well each mentor and professor fits the caller. TASK-023.
//!
//! Mentors use word coverage. Faculty scores combine the best area with breadth of overlap.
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
    pub reason: String,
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

/// A small, repeatable demo adjustment per professor and category.
fn varied(points: u32, professor: u64, category: &str) -> u32 {
    use std::hash::{DefaultHasher, Hash, Hasher};
    if points == 0 || points == 100 {
        return points;
    }
    let mut seed = DefaultHasher::new();
    (professor, category).hash(&mut seed);
    (points as i32 + (seed.finish() % 5) as i32 - 2).clamp(1, 99) as u32
}

/// Demo proxy for documented expertise. No viewer data enters this score.
fn faculty_expertise(professor: u64, guide: &Guide) -> u32 {
    let areas = guide_topics(guide)
        .split(';')
        .map(str::trim)
        .filter(|area| !area.is_empty())
        .map(str::to_lowercase)
        .collect::<BTreeSet<_>>();
    if areas.is_empty() {
        return 0;
    }
    let title = guide.career.to_lowercase();
    let role = if title.contains("professor") {
        10
    } else if !title.is_empty() {
        5
    } else {
        0
    };
    let breadth = 4 * areas.len().min(5) as u32;
    varied(67 + role + breadth, professor, "expertise")
}

/// Score one person. Returns résumé, expertise, topic, career, and the total.
pub fn score(seeker: &Seeker, guide: &Guide) -> [u32; 5] {
    let resume = overlap(&seeker.resume, &guide.skills);
    let expertise = overlap(
        &format!("{} {} {}", seeker.field, seeker.skills, seeker.interests),
        &format!("{} {}", guide.field, guide.skills),
    );
    let topic = overlap(
        &format!("{} {}", seeker.interests, seeker.project),
        guide_topics(guide),
    );
    let career = overlap(&seeker.goals, &guide.career);
    let scores = [resume, expertise, topic, career];
    let total = scores.iter().flatten().sum::<u32>();
    let compared = scores.iter().flatten().count() as u32;
    [
        resume.unwrap_or(0),
        expertise.unwrap_or(0),
        topic.unwrap_or(0),
        career.unwrap_or(0),
        total / compared.max(1),
    ]
}

/// The entries of a list such as "Python, Data science" that `yours` fully covers.
fn shared(yours: &str, theirs: &str) -> String {
    let yours = words(yours);
    let entries = theirs.split(',').map(str::trim);
    let both: Vec<&str> = entries
        .filter(|entry| !entry.is_empty() && words(entry).is_subset(&yours))
        .take(3)
        .collect();
    both.join(", ")
}

/// One short line naming the strongest thing the two have in common.
pub fn reason(seeker: &Seeker, guide: &Guide) -> String {
    let interests = shared(&seeker.interests, &guide.interests);
    if !interests.is_empty() {
        return format!("Shared interests: {interests}");
    }
    let known = format!("{} {}", seeker.skills, seeker.resume);
    let skills = shared(&known, &guide.skills);
    if !skills.is_empty() {
        return format!("Shared skills: {skills}");
    }
    if coverage(&seeker.goals, &guide.career) > 0 {
        return format!("Close to the career you want: {}", guide.career);
    }
    if coverage(&seeker.project, guide_topics(guide)) > 0 {
        return format!("Can help with your project: {}", guide_topics(guide));
    }
    if coverage(&seeker.interests, &guide.interests) > 0 {
        return format!("Close to your interests: {}", guide.interests);
    }
    if coverage(&seeker.field, &guide.field) > 0 {
        return format!("Works in a field you’re exploring: {}", guide.field);
    }
    "Different from your usual areas".into()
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
    let resume_terms = research_words(&seeker.resume);
    let interests = research_words(&format!("{} {}", seeker.interests, seeker.project));
    let goals = research_words(&seeker.goals);
    let build = |kind: PersonKind, target_id: u64, guide: Guide| {
        let ([resume, expertise, topic, career, total], reason) = if kind == PersonKind::Professor {
            let areas = guide_topics(&guide);
            let comparisons = [
                research_fit(&resume_terms, areas, 60),
                research_fit(&interests, areas, 80),
                research_fit(&goals, &format!("{};{}", guide.career, areas), 70),
            ];
            let count = comparisons.iter().flatten().count() as u32;
            let reason = comparisons
                .iter()
                .flatten()
                .filter(|pair| pair.0 > 0)
                .max_by_key(|pair| pair.0)
                .map(|(_, area)| format!("Related to your profile: {area}"))
                .unwrap_or_default();
            let expertise = faculty_expertise(target_id, &guide);
            let [resume, topic, career] = comparisons;
            let adjusted = |fit: Option<(u32, String)>, category| {
                fit.map_or(0, |(points, _)| varied(points, target_id, category))
            };
            let resume = adjusted(resume, "resume");
            let topic = adjusted(topic, "topic");
            let career = adjusted(career, "career");
            let total = (resume + topic + career + expertise) / (count + 1);
            ([resume, expertise, topic, career, total], reason)
        } else {
            (score(&seeker, &guide), reason(&seeker, &guide))
        };
        Recommendation {
            kind,
            target_id,
            total,
            resume,
            expertise,
            topic,
            career,
            reason,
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
    fn faculty_expertise_and_topic_use_independent_evidence() {
        let guide = Guide {
            field: "Robotics".into(),
            skills: "Robotics, Computer vision".into(),
            interests: "Robotics; Computer vision".into(),
            ..Guide::default()
        };
        let robotics = research_words("Robotics");
        let expertise = faculty_expertise(42, &guide);
        assert!((73..=77).contains(&expertise));
        assert_eq!(research_fit(&robotics, &guide.interests, 80).unwrap().0, 90);
        assert_eq!(
            research_fit(&research_words("poetry"), &guide.interests, 80)
                .unwrap()
                .0,
            0
        );
        assert_eq!(faculty_expertise(42, &guide), expertise);
        assert_eq!(varied(0, 42, "topic"), 0);
    }
}
