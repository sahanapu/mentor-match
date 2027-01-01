//! Loading a list of real mentors and professors, and letting mentors claim their account.
//!
//! An imported mentor gets an account with no password and a one-time invite code. They stay
//! hidden from students until they open the invite, set a password and finish setup, so
//! nobody is listed without agreeing to it.

use crate::admin::{admin_viewer, audit, TargetKind};
use crate::auth::{create_account, require_role, set_password, user_account};
use crate::outreach::{professor, Professor};
use crate::profiles::{profile, save_profile, save_tags, MeetingFormat, ProfileInput, TagKind};
use crate::{check, Level, Role, Visibility};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// A one-time code that lets an imported mentor take over their account. Private.
#[spacetimedb::table(accessor = mentor_invite)]
pub struct MentorInvite {
    #[primary_key]
    pub code: String,
    #[unique]
    pub user_id: u64,
    pub created_at: Timestamp,
    /// Lets the admin view list every row: views can only read through an index.
    #[index(btree)]
    pub open: bool,
}

/// One row of the mentor list an admin uploads.
#[derive(SpacetimeType, Clone)]
pub struct MentorRow {
    pub email: String,
    pub name: String,
    pub field: String,
    pub org: String,
    pub career: String,
    pub bio: String,
    pub interests: Vec<String>,
    pub skills: Vec<String>,
    pub format: MeetingFormat,
    pub photo_url: String,
    /// A long random code made in the admin's browser.
    pub invite_code: String,
}

/// One row of the professor list an admin uploads.
#[derive(SpacetimeType, Clone)]
pub struct ProfessorRow {
    pub name: String,
    pub org: String,
    pub field: String,
    pub topic: String,
    pub skills: String,
    pub career: String,
    pub bio: String,
    pub email: String,
    pub format: MeetingFormat,
    /// Their university page. Can be empty.
    pub website: String,
}

/// A photo from our own site (`/mentor0.jpg`) or a full https link. Empty is fine.
fn photo(value: &str) -> Result<String, String> {
    let value = value.trim();
    if value.is_empty() {
        return Ok(String::new());
    }
    let own_file = value.starts_with('/') && !value.starts_with("//") && value.len() <= 200;
    if own_file && !value.contains(char::is_whitespace) {
        return Ok(value.into());
    }
    check::https_link("Photo", value)
}

fn import_mentor(ctx: &ReducerContext, row: &MentorRow) -> Result<(), String> {
    let email = check::email(&row.email)?;
    let name = check::text("Name", &row.name, 1, 60)?;
    let code = check::bounded("Invite code", &row.invite_code, 24, 128)?;
    let photo_url = photo(&row.photo_url)?;
    let account = create_account(
        ctx,
        email,
        None,
        Role::Mentor,
        name.clone(),
        Level::Professional,
    )?;
    save_profile(
        ctx,
        account.id,
        ProfileInput {
            display_name: name,
            headline: String::new(),
            field: check::text("Field", &row.field, 2, 60)?,
            org: row.org.clone(),
            career: check::text("Job title", &row.career, 2, 60)?,
            format: row.format,
            bio: row.bio.clone(),
            career_goals: String::new(),
            project: String::new(),
            bio_visibility: Visibility::Public,
            goals_visibility: Visibility::Private,
        },
    )?;
    if let Some(mut profile) = ctx.db.profile().user_id().find(account.id) {
        profile.photo_url = photo_url;
        ctx.db.profile().user_id().update(profile);
    }
    save_tags(ctx, account.id, TagKind::Interest, &row.interests)?;
    save_tags(ctx, account.id, TagKind::Skill, &row.skills)?;
    save_invite(ctx, account.id, code)
}

fn save_invite(ctx: &ReducerContext, user_id: u64, code: String) -> Result<(), String> {
    let invite = MentorInvite {
        code,
        user_id,
        created_at: ctx.timestamp,
        open: true,
    };
    ctx.db
        .mentor_invite()
        .try_insert(invite)
        .map_err(|_| "That invite code is already used.")?;
    Ok(())
}

/// Add one person. They get an invite link, set their own password and fill in their profile.
#[spacetimedb::reducer]
pub fn admin_add_user(
    ctx: &ReducerContext,
    email: String,
    name: String,
    role: Role,
    invite_code: String,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let level = match role {
        Role::Student => Level::HighSchool,
        _ => Level::Professional,
    };
    let account = create_account(
        ctx,
        check::email(&email)?,
        None,
        role,
        check::text("Name", &name, 1, 60)?,
        level,
    )?;
    save_invite(ctx, account.id, check::secret(&invite_code)?)?;
    let detail = format!("{role:?}: {}", account.email);
    audit(
        ctx,
        admin.id,
        "Added user",
        TargetKind::User,
        account.id,
        detail,
    );
    Ok(())
}

/// Add a list of mentors. If one row is wrong, nothing is saved and the error says which row.
#[spacetimedb::reducer]
pub fn admin_import_mentors(ctx: &ReducerContext, rows: Vec<MentorRow>) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    if rows.is_empty() || rows.len() > 200 {
        return Err("Import from 1 to 200 mentors at a time.".into());
    }
    for (index, row) in rows.iter().enumerate() {
        import_mentor(ctx, row).map_err(|error| format!("Row {}: {error}", index + 1))?;
    }
    audit(
        ctx,
        admin.id,
        "Imported mentors",
        TargetKind::User,
        0,
        format!("{} mentors", rows.len()),
    );
    Ok(())
}

/// Add a list of professors to the directory. All rows are saved, or none.
#[spacetimedb::reducer]
pub fn admin_import_professors(
    ctx: &ReducerContext,
    rows: Vec<ProfessorRow>,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    if rows.is_empty() || rows.len() > 200 {
        return Err("Import from 1 to 200 professors at a time.".into());
    }
    for (index, row) in rows.iter().enumerate() {
        let professor = to_professor(row).map_err(|error| format!("Row {}: {error}", index + 1))?;
        let professor_id = ctx.db.professor().insert(professor).id;
        if !row.website.trim().is_empty() {
            let website = check::https_link("Website", &row.website)
                .map_err(|error| format!("Row {}: {error}", index + 1))?;
            ctx.db.faculty_source().insert(FacultySource {
                professor_id,
                portrait: String::new(),
                website,
            });
        }
    }
    audit(
        ctx,
        admin.id,
        "Imported professors",
        TargetKind::Professor,
        0,
        format!("{} professors", rows.len()),
    );
    Ok(())
}

fn to_professor(row: &ProfessorRow) -> Result<Professor, String> {
    Ok(Professor {
        id: 0,
        name: check::text("Name", &row.name, 1, 80)?,
        org: check::text("University", &row.org, 2, 80)?,
        field: check::text("Field", &row.field, 2, 60)?,
        topic: check::text("Research topic", &row.topic, 2, 200)?,
        skills: check::text("Skills", &row.skills, 0, 200)?,
        career: check::text("Career", &row.career, 0, 250)?,
        bio: check::text("Bio", &row.bio, 0, 1_000)?,
        email: if row.email.trim().is_empty() {
            String::new()
        } else {
            check::email(&row.email)?
        },
        format: row.format,
        listed: true,
    })
}

/// Use an invite: set a password and sign in. The code works once.
#[spacetimedb::reducer]
pub fn claim_invite(ctx: &ReducerContext, code: String, password: String) -> Result<(), String> {
    let invite = ctx
        .db
        .mentor_invite()
        .code()
        .find(code.trim().to_string())
        .ok_or("That invite link was already used or isn't right.")?;
    let account = ctx
        .db
        .user_account()
        .id()
        .find(invite.user_id)
        .ok_or("Account not found.")?;
    set_password(ctx, account, &password)
}

/// Invites nobody has used yet, so an admin can send each mentor their link.
#[spacetimedb::view(accessor = admin_invites, public)]
pub fn admin_invites(ctx: &ViewContext) -> Vec<MentorInvite> {
    match admin_viewer(ctx) {
        Some(_) => ctx.db.mentor_invite().open().filter(true).collect(),
        None => Vec::new(),
    }
}

/// Supplemental faculty data keyed by the directory id, never a user id.
#[spacetimedb::table(accessor = faculty_source)]
#[derive(Clone)]
pub struct FacultySource {
    #[primary_key]
    pub professor_id: u64,
    pub portrait: String,
    pub website: String,
}

/// The photo and website of each professor the caller can see.
#[spacetimedb::view(accessor = faculty_sources, public)]
pub fn faculty_sources(ctx: &ViewContext) -> Vec<FacultySource> {
    crate::outreach::professors(ctx)
        .into_iter()
        .filter_map(|p| ctx.db.faculty_source().professor_id().find(p.id))
        .collect()
}
