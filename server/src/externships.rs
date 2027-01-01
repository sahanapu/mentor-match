//! Externships posted by companies. TASK-049.

use crate::auth::{require_ready, require_role, user_account__view, viewer};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// Whether an externship takes applications.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ExternshipStatus {
    Open,
    Closed,
}

/// Where an application stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ApplicationStatus {
    Submitted,
    Accepted,
    Declined,
}

/// A short work experience offered by a company.
#[spacetimedb::table(accessor = externship, public)]
pub struct Externship {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub company_id: u64,
    pub title: String,
    pub description: String,
    pub field: String,
    pub weeks: u8,
    pub remote: bool,
    pub deadline: Timestamp,
    pub status: ExternshipStatus,
    pub created_at: Timestamp,
}

/// A student's application. Private: seen by the student and the company.
#[spacetimedb::table(accessor = application)]
pub struct Application {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub externship_id: u64,
    #[index(btree)]
    pub student_id: u64,
    pub statement: String,
    pub status: ApplicationStatus,
    pub created_at: Timestamp,
}

/// Post an externship.
#[spacetimedb::reducer]
#[allow(clippy::too_many_arguments)]
pub fn post_externship(
    ctx: &ReducerContext,
    title: String,
    description: String,
    field: String,
    weeks: u8,
    remote: bool,
    deadline: Timestamp,
) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Company])?;
    if !(1..=26).contains(&weeks) {
        return Err("An externship lasts from 1 to 26 weeks.".into());
    }
    check::upcoming("deadline", ctx.timestamp, deadline)?;
    let posted = ctx.db.externship().company_id().filter(me.id);
    let open = posted.filter(|post| post.status == ExternshipStatus::Open);
    check::limit(
        open.count(),
        20,
        "Close one of your 20 open externships first.",
    )?;
    ctx.db.externship().insert(Externship {
        id: 0,
        company_id: me.id,
        title: check::text("Title", &title, 3, 80)?,
        description: check::text("Description", &description, 20, 1_500)?,
        field: check::text("Field", &field, 2, 60)?,
        weeks,
        remote,
        deadline,
        status: ExternshipStatus::Open,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// Stop taking applications.
#[spacetimedb::reducer]
pub fn close_externship(ctx: &ReducerContext, externship_id: u64) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Company])?;
    let mut externship = ctx
        .db
        .externship()
        .id()
        .find(externship_id)
        .ok_or("Externship not found.")?;
    if externship.company_id != me.id {
        return Err("Only the company that posted this can do that.".into());
    }
    externship.status = ExternshipStatus::Closed;
    ctx.db.externship().id().update(externship);
    Ok(())
}

/// Stop taking applications everywhere, when a company is suspended or changes role. Nobody is
/// left to answer the ones that are waiting, so they are declined.
pub fn stop_offering(ctx: &ReducerContext, company_id: u64) {
    let posted: Vec<_> = ctx
        .db
        .externship()
        .company_id()
        .filter(company_id)
        .collect();
    for mut post in posted {
        let sent: Vec<_> = ctx
            .db
            .application()
            .externship_id()
            .filter(post.id)
            .collect();
        for mut application in sent {
            if application.status == ApplicationStatus::Submitted {
                application.status = ApplicationStatus::Declined;
                ctx.db.application().id().update(application);
            }
        }
        post.status = ExternshipStatus::Closed;
        ctx.db.externship().id().update(post);
    }
}

/// Apply to an externship, once per student.
#[spacetimedb::reducer]
pub fn apply_externship(
    ctx: &ReducerContext,
    externship_id: u64,
    statement: String,
) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Student])?;
    let externship = ctx
        .db
        .externship()
        .id()
        .find(externship_id)
        .ok_or("Externship not found.")?;
    if externship.status == ExternshipStatus::Closed || externship.deadline <= ctx.timestamp {
        return Err("Applications are closed.".into());
    }
    let mut mine = ctx.db.application().student_id().filter(me.id);
    if mine.any(|application| application.externship_id == externship_id) {
        return Err("You already applied.".into());
    }
    ctx.db.application().insert(Application {
        id: 0,
        externship_id,
        student_id: me.id,
        statement: check::text("Statement", &statement, 50, 1_500)?,
        status: ApplicationStatus::Submitted,
        created_at: ctx.timestamp,
    });
    Ok(())
}

/// Accept or decline an application.
#[spacetimedb::reducer]
pub fn decide_application(
    ctx: &ReducerContext,
    application_id: u64,
    accept: bool,
) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Company])?;
    let mut application = ctx
        .db
        .application()
        .id()
        .find(application_id)
        .ok_or("Application not found.")?;
    let externship = ctx
        .db
        .externship()
        .id()
        .find(application.externship_id)
        .ok_or("Externship not found.")?;
    if externship.company_id != me.id {
        return Err("Only the company that posted this can decide.".into());
    }
    if application.status != ApplicationStatus::Submitted {
        return Err("You already decided on this application.".into());
    }
    application.status = if accept {
        ApplicationStatus::Accepted
    } else {
        ApplicationStatus::Declined
    };
    ctx.db.application().id().update(application);
    Ok(())
}

/// The caller's own applications.
#[spacetimedb::view(accessor = my_applications, public)]
pub fn my_applications(ctx: &ViewContext) -> Vec<Application> {
    match viewer(ctx) {
        Some(me) => ctx.db.application().student_id().filter(me.id).collect(),
        None => Vec::new(),
    }
}

/// Applications to the caller's externships.
#[spacetimedb::view(accessor = company_applications, public)]
pub fn company_applications(ctx: &ViewContext) -> Vec<Application> {
    let Some(me) = viewer(ctx).filter(|me| me.role == Role::Company) else {
        return Vec::new();
    };
    ctx.db
        .externship()
        .company_id()
        .filter(me.id)
        .flat_map(|externship| ctx.db.application().externship_id().filter(externship.id))
        .collect()
}

/// How to reach the other side of an accepted application.
#[derive(SpacetimeType, Clone, Debug)]
pub struct ApplicationContact {
    pub application_id: u64,
    pub email: String,
}

/// Emails for accepted applications: the company sees the student's, the student sees the
/// company's. Before that, neither is shared.
#[spacetimedb::view(accessor = application_contacts, public)]
pub fn application_contacts(ctx: &ViewContext) -> Vec<ApplicationContact> {
    let sent = my_applications(ctx).into_iter().filter_map(|application| {
        let externship = ctx.db.externship().id().find(application.externship_id)?;
        Some((application, externship.company_id))
    });
    let received = company_applications(ctx).into_iter().map(|application| {
        let student_id = application.student_id;
        (application, student_id)
    });
    sent.chain(received)
        .filter(|(application, _)| application.status == ApplicationStatus::Accepted)
        .filter_map(|(application, other_id)| {
            Some(ApplicationContact {
                application_id: application.id,
                email: ctx.db.user_account().id().find(other_id)?.email,
            })
        })
        .collect()
}
