//! Competitions run by mentors and companies. TASK-046.

use crate::auth::{require_ready, require_role, viewer};
use crate::curriculum::{award_badge, BadgeKind};
use crate::requests::{create_request, live_request, RequestStatus};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// What the winner gets.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum PrizeKind {
    Internship,
    LabSpot,
    Other,
    Mentorship,
}

/// Where a competition stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum CompetitionStatus {
    Open,
    Closed,
}

/// A challenge students can enter.
#[spacetimedb::table(accessor = competition, public)]
pub struct Competition {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub host_id: u64,
    pub title: String,
    /// Such as "Hackathon" or "Design challenge".
    pub category: String,
    pub prompt: String,
    /// What to hand in, one item per line.
    pub requirements: String,
    /// What the host looks at when scoring.
    pub judging: String,
    pub field: String,
    pub prize_kind: PrizeKind,
    pub prize_text: String,
    /// How many entrants the host may invite to mentorship.
    pub spots: u8,
    pub deadline: Timestamp,
    pub status: CompetitionStatus,
    pub created_at: Timestamp,
}

/// Everything the "New challenge" form sends.
#[derive(SpacetimeType, Clone)]
pub struct CompetitionInput {
    pub title: String,
    pub category: String,
    pub prompt: String,
    pub requirements: String,
    pub judging: String,
    pub field: String,
    pub prize_kind: PrizeKind,
    pub prize_text: String,
    pub spots: u8,
    pub deadline: Timestamp,
}

/// A student's entry. Private: seen by the student and the host.
#[spacetimedb::table(accessor = submission)]
pub struct Submission {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub competition_id: u64,
    #[index(btree)]
    pub student_id: u64,
    /// `None` while the student has registered but not handed anything in.
    pub link: Option<String>,
    pub summary: String,
    pub score: Option<u8>,
    pub feedback: String,
    /// True once the host invited this student to mentorship.
    pub selected: bool,
    /// 1, 2 or 3 after closing, for the top three.
    pub placement: Option<u8>,
    pub created_at: Timestamp,
}

/// Start a competition.
#[spacetimedb::reducer]
pub fn create_competition(ctx: &ReducerContext, input: CompetitionInput) -> Result<(), String> {
    create_judged_competition(ctx, input, Vec::new())
}

#[spacetimedb::reducer]
pub fn create_judged_competition(
    ctx: &ReducerContext,
    input: CompetitionInput,
    judge_ids: Vec<u64>,
) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Mentor, Role::Company])?;
    check::upcoming("deadline", ctx.timestamp, input.deadline)?;
    let hosted = ctx.db.competition().host_id().filter(me.id);
    let open = hosted.filter(|contest| contest.status == CompetitionStatus::Open);
    check::limit(
        open.count(),
        10,
        "Close one of your 10 open competitions first.",
    )?;
    if input.spots > 10 {
        return Err("Offer 10 mentorship spots at most.".into());
    }
    if input.spots > 0 && me.role != Role::Mentor {
        return Err("Only mentors can offer mentorship spots.".into());
    }
    let contest = ctx.db.competition().insert(Competition {
        id: 0,
        host_id: me.id,
        title: check::text("Title", &input.title, 3, 80)?,
        category: check::text("Type", &input.category, 3, 40)?,
        prompt: check::text("Brief", &input.prompt, 20, 1_500)?,
        requirements: check::text("Requirements", &input.requirements, 5, 1_000)?,
        judging: check::text("Judging", &input.judging, 3, 300)?,
        field: check::text("Field", &input.field, 2, 60)?,
        prize_kind: input.prize_kind,
        prize_text: check::text("Prize", &input.prize_text, 3, 640)?,
        spots: input.spots,
        deadline: input.deadline,
        status: CompetitionStatus::Open,
        created_at: ctx.timestamp,
    });
    for judge in judge_ids {
        set_judge(ctx, contest.id, judge, true)?;
    }
    Ok(())
}

/// Load a competition students can still enter.
fn open_competition(ctx: &ReducerContext, id: u64) -> Result<Competition, String> {
    let competition = ctx
        .db
        .competition()
        .id()
        .find(id)
        .ok_or("Competition not found.")?;
    if competition.status != CompetitionStatus::Open || competition.deadline <= ctx.timestamp {
        return Err("This competition is closed.".into());
    }
    Ok(competition)
}

/// The caller's entry in a competition, if they registered.
fn entry_of(ctx: &ReducerContext, competition_id: u64, student_id: u64) -> Option<Submission> {
    let entries = ctx.db.submission().competition_id().filter(competition_id);
    entries
        .into_iter()
        .find(|entry| entry.student_id == student_id)
}

/// Sign up for a competition before the deadline.
#[spacetimedb::reducer]
pub fn register_entry(ctx: &ReducerContext, competition_id: u64) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Student])?;
    open_competition(ctx, competition_id)?;
    if entry_of(ctx, competition_id, me.id).is_some() {
        return Err("You already registered.".into());
    }
    ctx.db.submission().insert(Submission {
        id: 0,
        competition_id,
        student_id: me.id,
        link: None,
        summary: String::new(),
        score: None,
        feedback: String::new(),
        selected: false,
        placement: None,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// Hand in a project. One entry per student, and it can't be changed after.
#[spacetimedb::reducer]
pub fn submit_entry(
    ctx: &ReducerContext,
    competition_id: u64,
    link: String,
    summary: String,
) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    open_competition(ctx, competition_id)?;
    let mut entry = entry_of(ctx, competition_id, me.id).ok_or("Register first.")?;
    if entry.link.is_some() {
        return Err("You already submitted a project.".into());
    }
    entry.link = Some(check::https_link("Project link", &link)?);
    entry.summary = check::text("Description", &summary, 10, 1_000)?;
    ctx.db.submission().id().update(entry);
    Ok(())
}

/// Load an entry and its competition, and check that the caller hosts it.
fn hosted_entry(
    judging: bool,
    ctx: &ReducerContext,
    submission_id: u64,
) -> Result<(Submission, Competition), String> {
    let me = require_role(ctx, &[Role::Mentor, Role::Company])?;
    let entry = ctx
        .db
        .submission()
        .id()
        .find(submission_id)
        .ok_or("Entry not found.")?;
    let competition = ctx
        .db
        .competition()
        .id()
        .find(entry.competition_id)
        .ok_or("Competition not found.")?;
    if competition.host_id != me.id
        && !(judging
            && me.role == Role::Mentor
            && ctx
                .db
                .competition_judge()
                .competition_id()
                .filter(competition.id)
                .any(|r| r.judge_id == me.id))
    {
        return Err("Only the host can do that.".into());
    }
    Ok((entry, competition))
}

/// Score an entry from 0 to 100 and write feedback.
#[spacetimedb::reducer]
pub fn score_submission(
    ctx: &ReducerContext,
    submission_id: u64,
    score: u8,
    feedback: String,
) -> Result<(), String> {
    let (mut entry, competition) = hosted_entry(true, ctx, submission_id)?;
    if competition.status == CompetitionStatus::Closed {
        return Err("Scores are final once the competition is closed.".into());
    }
    if entry.link.is_none() {
        return Err("This student hasn't submitted yet.".into());
    }
    if score > 100 {
        return Err("Score from 0 to 100.".into());
    }
    entry.score = Some(score);
    entry.feedback = check::text("Feedback", &feedback, 1, 1_000)?;
    ctx.db.submission().id().update(entry);
    Ok(())
}

/// Invite a scored entrant to mentorship. The student answers it like any request.
#[spacetimedb::reducer]
pub fn invite_entrant(ctx: &ReducerContext, submission_id: u64) -> Result<(), String> {
    let (mut entry, competition) = hosted_entry(false, ctx, submission_id)?;
    if entry.score.is_none() {
        return Err("Score this entry first.".into());
    }
    if entry.selected {
        return Err("You already invited this student.".into());
    }
    let entries = ctx.db.submission().competition_id().filter(competition.id);
    let used = entries.filter(|other| other.selected).count();
    if used >= competition.spots as usize {
        return Err("Every mentorship spot is taken.".into());
    }
    if live_request(ctx, entry.student_id, competition.host_id).is_some() {
        return Err("You and this student already have a request.".into());
    }
    create_request(
        ctx,
        entry.student_id,
        competition.host_id,
        entry.summary.clone(),
        format!("Invited after \"{}\".", competition.title),
        RequestStatus::Invited,
    );
    entry.selected = true;
    ctx.db.submission().id().update(entry);
    Ok(())
}

/// Close a competition and give badges to the top three scores. Ties go to whoever
/// registered first.
#[spacetimedb::reducer]
pub fn close_competition(ctx: &ReducerContext, competition_id: u64) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Mentor, Role::Company])?;
    let mut competition = ctx
        .db
        .competition()
        .id()
        .find(competition_id)
        .ok_or("Competition not found.")?;
    if competition.host_id != me.id {
        return Err("Only the host can do that.".into());
    }
    if competition.status == CompetitionStatus::Closed {
        return Err("This competition is already closed.".into());
    }
    let entries = ctx.db.submission().competition_id().filter(competition_id);
    let mut scored: Vec<_> = entries.filter(|entry| entry.score.is_some()).collect();
    scored.sort_by_key(|entry| (std::cmp::Reverse(entry.score), entry.id));
    for (index, mut entry) in scored.into_iter().take(3).enumerate() {
        let label = format!(
            "{} place, {}",
            ["1st", "2nd", "3rd"][index],
            competition.title
        );
        award_badge(
            ctx,
            entry.student_id,
            BadgeKind::CompetitionPlacement,
            competition_id,
            label,
        );
        entry.placement = Some(index as u8 + 1);
        ctx.db.submission().id().update(entry);
    }
    competition.status = CompetitionStatus::Closed;
    ctx.db.competition().id().update(competition);
    Ok(())
}

/// Stop taking entries, without scoring or badges. For a host who was suspended or changed role.
pub fn stop_hosting(ctx: &ReducerContext, host_id: u64) {
    let hosted: Vec<_> = ctx.db.competition().host_id().filter(host_id).collect();
    for mut contest in hosted {
        contest.status = CompetitionStatus::Closed;
        ctx.db.competition().id().update(contest);
    }
}

/// The caller's own entries.
#[spacetimedb::view(accessor = my_submissions, public)]
pub fn my_submissions(ctx: &ViewContext) -> Vec<Submission> {
    match viewer(ctx) {
        Some(me) => ctx.db.submission().student_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}

/// Entries in competitions the caller hosts.
#[spacetimedb::view(accessor = host_submissions, public)]
pub fn host_submissions(ctx: &ViewContext) -> Vec<Submission> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    ctx.db
        .competition()
        .host_id()
        .filter(me.id)
        .map(|c| c.id)
        .chain(
            ctx.db
                .competition_judge()
                .judge_id()
                .filter(me.id)
                .filter(|_| me.role == Role::Mentor)
                .map(|r| r.competition_id),
        )
        .flat_map(|id| ctx.db.submission().competition_id().filter(id))
        .collect()
}

#[spacetimedb::table(accessor = competition_judge, public)]
pub struct CompetitionJudge {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub competition_id: u64,
    #[index(btree)]
    pub judge_id: u64,
}

#[spacetimedb::reducer]
pub fn set_judge(
    ctx: &ReducerContext,
    competition_id: u64,
    judge_id: u64,
    assigned: bool,
) -> Result<(), String> {
    use crate::auth::{user_account, AccountStatus};
    use crate::profiles::profile;
    let me = require_role(ctx, &[Role::Mentor])?;
    let contest = ctx
        .db
        .competition()
        .id()
        .find(competition_id)
        .ok_or("Competition unavailable.")?;
    if contest.host_id != me.id || contest.status != CompetitionStatus::Open {
        return Err("Only the host can manage judges on an open competition.".into());
    }
    let judges = ctx
        .db
        .competition_judge()
        .competition_id()
        .filter(competition_id);
    if let Some(row) = judges.filter(|r| r.judge_id == judge_id).next() {
        if !assigned {
            ctx.db.competition_judge().id().delete(row.id);
        }
        return Ok(());
    }
    if !assigned {
        return Ok(());
    }
    if judge_id == me.id
        || !ctx
            .db
            .user_account()
            .id()
            .find(judge_id)
            .is_some_and(|u| u.role == Role::Mentor && u.status == AccountStatus::Active)
        || !ctx
            .db
            .profile()
            .user_id()
            .find(judge_id)
            .is_some_and(|p| p.onboarded)
    {
        return Err("Choose another active mentor.".into());
    }
    ctx.db.competition_judge().insert(CompetitionJudge {
        id: 0,
        competition_id,
        judge_id,
    });
    Ok(())
}
