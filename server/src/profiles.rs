//! Profiles, interests, skills and résumés, and who can see what. TASK-015.

use crate::auth::{require_role, require_user, viewer, AccountStatus};
use crate::auth::{user_account, user_account__view};
use crate::booking::{mentor_settings, MentorSettings};
use crate::requests::mentor_request__view;
use crate::{check, Level, Role, Visibility};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

const MAX_TAGS: usize = 8;

/// How a mentor likes to meet.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum MeetingFormat {
    Remote,
    Hybrid,
    InPerson,
}

/// The part of a profile that every signed-in user can see. Private: read through `profiles`,
/// so students' names never reach someone who is not logged in.
#[spacetimedb::table(accessor = profile)]
#[derive(Clone)]
pub struct Profile {
    #[primary_key]
    pub user_id: u64,
    pub display_name: String,
    pub headline: String,
    pub level: Level,
    pub field: String,
    pub org: String,
    /// Job title, matched against students' career goals.
    pub career: String,
    pub format: MeetingFormat,
    pub photo_url: String,
    #[index(btree)]
    pub role: Role,
    /// Average rating times ten (47 means 4.7). Zero means no reviews yet.
    pub avg_rating_x10: u16,
    /// False until the person finishes the setup steps. Unfinished mentors are not listed.
    pub onboarded: bool,
}

/// Profile text with a visibility setting. Private: read through `visible_profile_details`.
#[spacetimedb::table(accessor = profile_detail)]
pub struct ProfileDetail {
    #[primary_key]
    pub user_id: u64,
    pub bio: String,
    pub career_goals: String,
    /// What a student is making or studying. Starts their note to a mentor.
    pub project: String,
    pub bio_visibility: Visibility,
    /// Covers `career_goals` and `project`.
    pub goals_visibility: Visibility,
}

/// One interest or skill name, stored once and shared by every profile that has it.
#[spacetimedb::table(accessor = interest, public)]
pub struct Interest {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    /// The name in lowercase, so "python" and "Python" are the same entry.
    #[unique]
    pub key: String,
    /// The name as the first person who added it wrote it.
    pub name: String,
}

/// Whether a name on a profile is something they like or something they can do.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum TagKind {
    Interest,
    Skill,
}

/// Links a profile to an interest or skill (many to many).
#[spacetimedb::table(accessor = profile_interest, public)]
pub struct ProfileInterest {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub user_id: u64,
    #[index(btree)]
    pub interest_id: u64,
    pub kind: TagKind,
}

/// A student's résumé as text. Private to the student; used only to score matches.
#[spacetimedb::table(accessor = resume)]
pub struct Resume {
    #[primary_key]
    pub user_id: u64,
    pub file_name: String,
    pub text: String,
    pub updated_at: Timestamp,
}

/// Profile text the caller may read. A hidden field is `None`.
#[derive(SpacetimeType)]
pub struct VisibleProfileDetail {
    pub user_id: u64,
    pub bio: Option<String>,
    pub career_goals: Option<String>,
    pub project: Option<String>,
    /// The settings themselves go only to the owner, for the edit form.
    pub bio_visibility: Option<Visibility>,
    pub goals_visibility: Option<Visibility>,
}

/// Everything the edit form saves at once.
#[derive(SpacetimeType, Clone)]
pub struct ProfileInput {
    pub display_name: String,
    pub headline: String,
    pub field: String,
    pub org: String,
    pub career: String,
    pub format: MeetingFormat,
    pub bio: String,
    pub career_goals: String,
    pub project: String,
    pub bio_visibility: Visibility,
    pub goals_visibility: Visibility,
}

/// Insert the rows a new account starts with.
pub fn create_profile(
    ctx: &ReducerContext,
    user_id: u64,
    role: Role,
    display_name: String,
    level: Level,
) {
    ctx.db.profile().insert(Profile {
        user_id,
        display_name,
        headline: String::new(),
        level,
        field: String::new(),
        org: String::new(),
        career: String::new(),
        format: MeetingFormat::Remote,
        photo_url: String::new(),
        role,
        avg_rating_x10: 0,
        // Admins have nothing to set up.
        onboarded: role == Role::Admin,
    });
    ctx.db.profile_detail().insert(ProfileDetail {
        user_id,
        bio: String::new(),
        career_goals: String::new(),
        project: String::new(),
        bio_visibility: Visibility::Public,
        // Students choose to share their goals, never the other way around.
        goals_visibility: Visibility::Private,
    });
    if role == Role::Mentor {
        ctx.db.mentor_settings().insert(MentorSettings {
            user_id,
            accepting: true,
            max_open_requests: 5,
        });
    }
}

/// Check and save the profile form for one user. Shared with the mentor import.
pub fn save_profile(ctx: &ReducerContext, user_id: u64, input: ProfileInput) -> Result<(), String> {
    let mut profile = ctx
        .db
        .profile()
        .user_id()
        .find(user_id)
        .ok_or("No profile found.")?;
    profile.display_name = check::text("Name", &input.display_name, 1, 60)?;
    profile.headline = check::text("Headline", &input.headline, 0, 80)?;
    profile.field = check::text("Field", &input.field, 0, 60)?;
    profile.org = check::text("Organization", &input.org, 0, 80)?;
    profile.career = check::text("Job title", &input.career, 0, 60)?;
    profile.format = input.format;
    let detail = ProfileDetail {
        user_id,
        bio: check::text("Bio", &input.bio, 0, 1_000)?,
        career_goals: check::text("Career goals", &input.career_goals, 0, 500)?,
        project: check::text("Project", &input.project, 0, 800)?,
        bio_visibility: input.bio_visibility,
        goals_visibility: input.goals_visibility,
    };
    ctx.db.profile().user_id().update(profile);
    ctx.db.profile_detail().user_id().update(detail);
    Ok(())
}

/// Drop repeats, ignoring capitals, and check the count and lengths.
pub fn clean_tags(names: &[String]) -> Result<Vec<String>, String> {
    let mut clean: Vec<String> = Vec::new();
    for name in names {
        let name = check::text("Each entry", name, 2, 40)?;
        let key = name.to_lowercase();
        if !clean.iter().any(|other| other.to_lowercase() == key) {
            clean.push(name);
        }
    }
    if clean.len() > MAX_TAGS {
        return Err(format!("Choose {MAX_TAGS} at most."));
    }
    Ok(clean)
}

/// Replace one user's interests or skills, adding any name nobody has used before.
pub fn save_tags(
    ctx: &ReducerContext,
    user_id: u64,
    kind: TagKind,
    names: &[String],
) -> Result<(), String> {
    let names = clean_tags(names)?;
    let links = ctx.db.profile_interest().user_id().filter(user_id);
    let old: Vec<_> = links.filter(|link| link.kind == kind).collect();
    for link in &old {
        ctx.db.profile_interest().id().delete(link.id);
    }
    for name in names {
        let key = name.to_lowercase();
        let interest = match ctx.db.interest().key().find(&key) {
            Some(interest) => interest,
            None => ctx.db.interest().insert(Interest { id: 0, key, name }),
        };
        ctx.db.profile_interest().insert(ProfileInterest {
            id: 0,
            user_id,
            interest_id: interest.id,
            kind,
        });
    }
    forget_unused(ctx, &old);
    Ok(())
}

/// Delete names that nobody uses anymore. Everyone downloads the list, so it has to stay short.
fn forget_unused(ctx: &ReducerContext, removed: &[ProfileInterest]) {
    for link in removed {
        let mut others = ctx
            .db
            .profile_interest()
            .interest_id()
            .filter(link.interest_id);
        if others.next().is_none() {
            ctx.db.interest().id().delete(link.interest_id);
        }
    }
}

/// Remove every interest and skill of someone whose account is being deleted.
pub fn remove_tags(ctx: &ReducerContext, user_id: u64) {
    let links = ctx.db.profile_interest().user_id().filter(user_id);
    let old: Vec<_> = links.collect();
    ctx.db.profile_interest().user_id().delete(user_id);
    forget_unused(ctx, &old);
}

/// Edit the caller's profile.
#[spacetimedb::reducer]
pub fn update_profile(ctx: &ReducerContext, input: ProfileInput) -> Result<(), String> {
    let me = require_user(ctx)?;
    save_profile(ctx, me.id, input)
}

/// Replace the caller's interests or skills: 8 names at most, 2-40 characters each. Interests
/// can't be empty, because matching needs them.
#[spacetimedb::reducer]
pub fn set_tags(ctx: &ReducerContext, kind: TagKind, names: Vec<String>) -> Result<(), String> {
    let me = require_user(ctx)?;
    if names.is_empty() && kind == TagKind::Interest {
        return Err("Add at least one interest.".into());
    }
    save_tags(ctx, me.id, kind, &names)
}

/// Save a small square photo made in the browser, or remove it when `photo` is empty.
#[spacetimedb::reducer]
pub fn set_photo(ctx: &ReducerContext, photo: String) -> Result<(), String> {
    let me = require_user(ctx)?;
    if !photo.is_empty() {
        check::small_jpeg(&photo)?;
    }
    let mut profile = ctx
        .db
        .profile()
        .user_id()
        .find(me.id)
        .ok_or("No profile found.")?;
    profile.photo_url = photo;
    ctx.db.profile().user_id().update(profile);
    Ok(())
}

/// Save the caller's résumé text, or delete it when `text` is empty.
#[spacetimedb::reducer]
pub fn save_resume(ctx: &ReducerContext, file_name: String, text: String) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    let text = check::text("Résumé", &text, 0, 16_000)?;
    let file_name = check::text("File name", &file_name, 0, 120)?;
    ctx.db.resume().user_id().delete(me.id);
    if !text.is_empty() {
        ctx.db.resume().insert(Resume {
            user_id: me.id,
            file_name,
            text,
            updated_at: ctx.timestamp,
        });
    }
    Ok(())
}

/// Pick a role and level during setup. Google and Apple accounts start as students, so this
/// is where a mentor or company says so. Fixed once setup is finished.
#[spacetimedb::reducer]
pub fn choose_role(ctx: &ReducerContext, role: Role, level: Level) -> Result<(), String> {
    let mut me = require_user(ctx)?;
    let mut profile = ctx
        .db
        .profile()
        .user_id()
        .find(me.id)
        .ok_or("No profile found.")?;
    if profile.onboarded {
        return Err("Your account type is already set. Ask an admin to change it.".into());
    }
    if role == Role::Admin || me.role == Role::Admin {
        return Err("Choose Student, Mentor or Company.".into());
    }
    let user_id = me.id;
    me.role = role;
    ctx.db.user_account().id().update(me);
    profile.role = role;
    profile.level = level;
    ctx.db.profile().user_id().update(profile);
    let has_settings = ctx.db.mentor_settings().user_id().find(user_id).is_some();
    if role == Role::Mentor && !has_settings {
        ctx.db.mentor_settings().insert(MentorSettings {
            user_id,
            accepting: true,
            max_open_requests: 5,
        });
    } else if role != Role::Mentor && has_settings {
        ctx.db.mentor_settings().user_id().delete(user_id);
    }
    Ok(())
}

/// Mark setup as done. Checks that the matching has something to work with.
#[spacetimedb::reducer]
pub fn finish_onboarding(ctx: &ReducerContext) -> Result<(), String> {
    let me = require_user(ctx)?;
    let mut profile = ctx
        .db
        .profile()
        .user_id()
        .find(me.id)
        .ok_or("No profile found.")?;
    let interest_count = ctx
        .db
        .profile_interest()
        .user_id()
        .filter(me.id)
        .filter(|link| link.kind == TagKind::Interest)
        .count();
    if me.role != Role::Company && interest_count < 3 {
        return Err("Add at least three interests.".into());
    }
    if me.role == Role::Mentor && (profile.field.is_empty() || profile.career.is_empty()) {
        return Err("Add your field and job title.".into());
    }
    profile.onboarded = true;
    ctx.db.profile().user_id().update(profile);
    Ok(())
}

/// Every profile a signed-in user may see. Suspended people and unfinished sign-ups are
/// hidden from everyone but admins and themselves.
#[spacetimedb::view(accessor = profiles, public)]
pub fn profiles(ctx: &ViewContext) -> Vec<Profile> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    let is_active = |user_id: u64| {
        let account = ctx.db.user_account().id().find(user_id);
        account.is_some_and(|account| account.status == AccountStatus::Active)
    };
    Role::ALL
        .into_iter()
        .flat_map(|role| ctx.db.profile().role().filter(role))
        .filter(|profile| {
            me.role == Role::Admin
                || profile.user_id == me.id
                || (profile.onboarded && is_active(profile.user_id))
        })
        .collect()
}

/// Profile text the caller may see. Private goals go only to the owner and to mentors the
/// student is asking or working with. Taking back a request, or ending it, hides them again.
#[spacetimedb::view(accessor = visible_profile_details, public)]
pub fn visible_profile_details(ctx: &ViewContext) -> Vec<VisibleProfileDetail> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    profiles(ctx)
        .into_iter()
        .filter_map(|profile| ctx.db.profile_detail().user_id().find(profile.user_id))
        .map(|detail| {
            let mine = detail.user_id == me.id;
            let asked_me = ctx
                .db
                .mentor_request()
                .student_id()
                .filter(detail.user_id)
                .any(|request| request.mentor_id == me.id && request.is_chosen());
            let can_see =
                |visibility: Visibility| mine || asked_me || visibility == Visibility::Public;
            VisibleProfileDetail {
                user_id: detail.user_id,
                bio: can_see(detail.bio_visibility).then_some(detail.bio),
                career_goals: can_see(detail.goals_visibility).then_some(detail.career_goals),
                project: can_see(detail.goals_visibility).then_some(detail.project),
                bio_visibility: mine.then_some(detail.bio_visibility),
                goals_visibility: mine.then_some(detail.goals_visibility),
            }
        })
        .collect()
}

/// The caller's own résumé.
#[spacetimedb::view(accessor = my_resume, public)]
pub fn my_resume(ctx: &ViewContext) -> Option<Resume> {
    ctx.db.resume().user_id().find(viewer(ctx)?.id)
}

/// Optional portfolio details published by the mentor.
#[spacetimedb::table(accessor = mentor_portfolio)]
#[derive(Clone)]
pub struct MentorPortfolio {
    #[primary_key]
    pub mentor_id: u64,
    pub mentoring_style: String,
    pub work_history: String,
    pub publications: String,
    pub years_experience: u8,
}

/// Every mentor's portfolio, for people who are logged in.
#[spacetimedb::view(accessor = mentor_portfolios, public)]
pub fn mentor_portfolios(ctx: &ViewContext) -> Vec<MentorPortfolio> {
    if viewer(ctx).is_none() {
        return vec![];
    }
    profiles(ctx)
        .into_iter()
        .filter(|p| p.role == Role::Mentor)
        .filter_map(|p| ctx.db.mentor_portfolio().mentor_id().find(p.user_id))
        .collect()
}

/// Replace the caller's own portfolio. A line of work history can end with a small logo.
#[spacetimedb::reducer]
pub fn save_mentor_portfolio(
    ctx: &ReducerContext,
    mentoring_style: String,
    work_history: String,
    publications: String,
    years_experience: u8,
) -> Result<(), String> {
    let mentor_id = require_role(ctx, &[Role::Mentor])?.id;
    let mut text_length = 0;
    for line in work_history.lines() {
        let text = if let Some((entry, image)) = line.split_once(" | data:") {
            check::small_jpeg(&format!("data:{image}"))?;
            entry
        } else {
            line
        };
        check::text("Experience", text, 0, 2000)?;
        text_length += text.chars().count();
    }
    if text_length > 2000 || work_history.len() > 300_000 {
        return Err("Shorten your experience or remove a logo.".into());
    }
    let row = MentorPortfolio {
        mentor_id,
        mentoring_style: check::text("Mentoring style", &mentoring_style, 0, 500)?,
        work_history,
        publications: if publications.trim().is_empty() {
            String::new()
        } else {
            check::https_link(
                "Publications",
                &check::text("Publications", &publications, 1, 500)?,
            )?
        },
        years_experience,
    };
    ctx.db.mentor_portfolio().mentor_id().delete(mentor_id);
    ctx.db.mentor_portfolio().insert(row);
    Ok(())
}

/// The small logo next to a mentor's name, such as their company's.
#[spacetimedb::table(accessor = mentor_logo)]
pub struct MentorLogo {
    #[primary_key]
    pub mentor_id: u64,
    pub image: String,
}

/// The logo of each mentor whose profile the caller can see.
#[spacetimedb::view(accessor = mentor_logos, public)]
pub fn mentor_logos(ctx: &ViewContext) -> Vec<MentorLogo> {
    profiles(ctx)
        .into_iter()
        .filter(|p| p.role == Role::Mentor)
        .filter_map(|p| ctx.db.mentor_logo().mentor_id().find(p.user_id))
        .collect()
}

/// Change the caller's own logo. An empty image removes it.
#[spacetimedb::reducer]
pub fn set_mentor_logo(ctx: &ReducerContext, image: String) -> Result<(), String> {
    let mentor_id = require_role(ctx, &[Role::Mentor])?.id;
    if !image.is_empty() {
        check::small_jpeg(&image)?;
    }
    ctx.db.mentor_logo().mentor_id().delete(mentor_id);
    if !image.is_empty() {
        ctx.db.mentor_logo().insert(MentorLogo { mentor_id, image });
    }
    Ok(())
}
