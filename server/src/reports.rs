//! Live numbers for the admin Reports screen. TASK-040.

use crate::admin::{admin_viewer, flag__view, FlagStatus};
use crate::auth::user_account__view;
use crate::booking::{booking__view, BookingStatus};
use crate::requests::{mentor_request__view, RequestStatus};
use crate::reviews::review__view;
use crate::{Role, Visibility};
use spacetimedb::{SpacetimeType, Timestamp, ViewContext};
use std::collections::BTreeMap;

const DAY: i64 = 24 * 60 * 60 * 1_000_000;

/// What happened in one week. Weeks without any activity are left out.
#[derive(SpacetimeType)]
pub struct WeekReport {
    /// Midnight UTC on Monday.
    pub week_start: Timestamp,
    pub students: u32,
    pub mentors: u32,
    pub companies: u32,
    /// Requests that students sent this week, and how many of those were accepted so far.
    pub requests_sent: u32,
    pub requests_accepted: u32,
    /// Finished sessions that took place this week.
    pub sessions_completed: u32,
    /// Reviews written this week, by stars: the first number counts the one-star reviews.
    pub ratings: Vec<u32>,
}

/// Every number on the admin Reports page.
#[derive(SpacetimeType)]
pub struct AdminReports {
    pub weeks: Vec<WeekReport>,
    pub sessions_upcoming: u32,
    pub open_flags: u32,
}

/// The Monday, at midnight UTC, of the week a moment falls in.
pub fn week_start(at: Timestamp) -> Timestamp {
    let days = at.to_micros_since_unix_epoch().div_euclid(DAY);
    // Day 0 (Jan 1, 1970) was a Thursday, three days after a Monday.
    let monday = days - (days + 3).rem_euclid(7);
    Timestamp::from_micros_since_unix_epoch(monday * DAY)
}

/// Finds or starts the row for the week a moment falls in.
fn week_of(weeks: &mut BTreeMap<Timestamp, WeekReport>, at: Timestamp) -> &mut WeekReport {
    let week_start = week_start(at);
    weeks.entry(week_start).or_insert_with(|| WeekReport {
        week_start,
        students: 0,
        mentors: 0,
        companies: 0,
        requests_sent: 0,
        requests_accepted: 0,
        sessions_completed: 0,
        ratings: vec![0; 5],
    })
}

/// The numbers, or `None` for anyone who is not an admin.
#[spacetimedb::view(accessor = admin_reports, public)]
pub fn admin_reports(ctx: &ViewContext) -> Option<AdminReports> {
    admin_viewer(ctx)?;
    let mut weeks = BTreeMap::new();
    for role in Role::ALL {
        for account in ctx.db.user_account().role().filter(role) {
            let week = week_of(&mut weeks, account.created_at);
            match role {
                Role::Student => week.students += 1,
                Role::Mentor => week.mentors += 1,
                Role::Company => week.companies += 1,
                Role::Admin => {}
            }
            // Every request has exactly one student, so this finds each request once, even
            // when that person's role changed later.
            for request in ctx.db.mentor_request().student_id().filter(account.id) {
                // An invitation from a mentor is not a request a student sent.
                if request.invited {
                    continue;
                }
                let week = week_of(&mut weeks, request.created_at);
                week.requests_sent += 1;
                // A mentorship that has ended was accepted first.
                if matches!(
                    request.status,
                    RequestStatus::Accepted | RequestStatus::Ended
                ) {
                    week.requests_accepted += 1;
                }
            }
        }
    }
    for booking in ctx.db.booking().status().filter(BookingStatus::Completed) {
        week_of(&mut weeks, booking.starts_at).sessions_completed += 1;
    }
    for visibility in [Visibility::Public, Visibility::Private] {
        for review in ctx.db.review().visibility().filter(visibility) {
            let stars = review.rating.clamp(1, 5) as usize;
            week_of(&mut weeks, review.created_at).ratings[stars - 1] += 1;
        }
    }
    let upcoming = ctx.db.booking().status().filter(BookingStatus::Scheduled);
    Some(AdminReports {
        weeks: weeks.into_values().collect(),
        sessions_upcoming: upcoming.count() as u32,
        open_flags: ctx.db.flag().status().filter(FlagStatus::Open).count() as u32,
    })
}
