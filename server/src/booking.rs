//! Mentor availability, sessions and video rooms. TASK-018, TASK-031, TASK-033.

use crate::auth::{require_role, require_user, viewer};
use crate::calls::call_signal;
use crate::cancellations::{asker_of, call_off};
use crate::notify::{remind, tell, EmailKind};
use crate::requests::{mentor_request, RequestStatus};
use crate::{check, Role};
use spacetimedb::{
    ProcedureContext, ReducerContext, SpacetimeType, Table, TimeDuration, Timestamp, ViewContext,
};

const MINUTE: i64 = 60_000_000;

/// How a session happens.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum SessionMode {
    Video,
    Chat,
}

/// Proposed sessions await the recipient’s answer.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum BookingStatus {
    Scheduled,
    Completed,
    Cancelled,
    Proposed,
}

/// Whether a mentor is taking requests, and how many can wait at once.
#[spacetimedb::table(accessor = mentor_settings, public)]
pub struct MentorSettings {
    #[primary_key]
    pub user_id: u64,
    pub accepting: bool,
    pub max_open_requests: u8,
}

/// A time a mentor is free.
#[spacetimedb::table(accessor = availability_slot, public)]
pub struct AvailabilitySlot {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub mentor_id: u64,
    pub starts_at: Timestamp,
    pub ends_at: Timestamp,
    pub booked: bool,
}

/// A session booked in one slot. Private: seen by the two people in it.
#[spacetimedb::table(accessor = booking)]
#[derive(Clone)]
pub struct Booking {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub request_id: u64,
    /// Not unique: a cancelled booking keeps its row while the slot is booked again.
    #[index(btree)]
    pub slot_id: u64,
    #[index(btree)]
    pub student_id: u64,
    #[index(btree)]
    pub mentor_id: u64,
    /// Copied from the slot, because a mentor may delete a slot after a cancelled session.
    pub starts_at: Timestamp,
    pub ends_at: Timestamp,
    pub topic: String,
    pub mode: SessionMode,
    pub video_url: Option<String>,
    /// Notes both people can edit.
    pub notes: String,
    #[index(btree)]
    pub status: BookingStatus,
    pub created_at: Timestamp,
}

impl Booking {
    pub fn includes(&self, user_id: u64) -> bool {
        self.student_id == user_id || self.mentor_id == user_id
    }

    /// The person who isn't `user_id`.
    pub fn other(&self, user_id: u64) -> u64 {
        if self.student_id == user_id {
            self.mentor_id
        } else {
            self.student_id
        }
    }

    /// Booked or proposed, and not over yet.
    pub fn is_open(&self) -> bool {
        matches!(
            self.status,
            BookingStatus::Scheduled | BookingStatus::Proposed
        )
    }
}

/// Load a booking and check that the caller is one of its two people.
pub fn my_booking(ctx: &ReducerContext, booking_id: u64) -> Result<(Booking, u64), String> {
    let me = require_user(ctx)?;
    let booking = ctx
        .db
        .booking()
        .id()
        .find(booking_id)
        .ok_or("Session not found.")?;
    if !booking.includes(me.id) {
        return Err("That isn't your session.".into());
    }
    Ok((booking, me.id))
}

/// Set whether the mentor takes requests and how many can wait (1-20).
#[spacetimedb::reducer]
pub fn set_mentor_settings(
    ctx: &ReducerContext,
    accepting: bool,
    max_open_requests: u8,
) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Mentor])?;
    if !(1..=20).contains(&max_open_requests) {
        return Err("Choose a limit from 1 to 20.".into());
    }
    let settings = MentorSettings {
        user_id: me.id,
        accepting,
        max_open_requests,
    };
    ctx.db.mentor_settings().user_id().delete(me.id);
    ctx.db.mentor_settings().insert(settings);
    Ok(())
}

/// One time a mentor wants to open.
#[derive(SpacetimeType, Clone, Copy, Debug)]
pub struct SlotTime {
    pub starts_at: Timestamp,
    pub ends_at: Timestamp,
}

/// Open one or more time slots, such as the same hour for 8 weeks. All of them are saved, or none.
/// Works during setup too, because that's where mentors add their first times.
#[spacetimedb::reducer]
pub fn add_slots(ctx: &ReducerContext, times: Vec<SlotTime>) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Mentor])?;
    if times.is_empty() || times.len() > 12 {
        return Err("Add from 1 to 12 times at once.".into());
    }
    for time in times {
        open_slot(ctx, me.id, time)?;
    }
    Ok(())
}

/// Save one slot: 15 to 120 minutes, in the future, not on top of another slot.
fn open_slot(ctx: &ReducerContext, mentor_id: u64, time: SlotTime) -> Result<u64, String> {
    let SlotTime { starts_at, ends_at } = time;
    check::upcoming("time", ctx.timestamp, starts_at)?;
    let start = starts_at.to_micros_since_unix_epoch();
    let end = ends_at.to_micros_since_unix_epoch();
    if !(15 * MINUTE..=120 * MINUTE).contains(&end.saturating_sub(start)) {
        return Err("A slot lasts from 15 minutes to 2 hours.".into());
    }
    let slots = ctx.db.availability_slot().mentor_id().filter(mentor_id);
    let coming: Vec<_> = slots.filter(|slot| slot.ends_at > ctx.timestamp).collect();
    check::limit(
        coming.len(),
        200,
        "You have 200 open times. Remove some first.",
    )?;
    if coming
        .iter()
        .any(|slot| slot.starts_at < ends_at && starts_at < slot.ends_at)
    {
        return Err("One of these times is on top of a time you already have.".into());
    }
    let saved = ctx.db.availability_slot().insert(AvailabilitySlot {
        id: 0,
        mentor_id,
        starts_at,
        ends_at,
        booked: false,
    });
    Ok(saved.id)
}

/// Remove one of the mentor's own open slots.
#[spacetimedb::reducer]
pub fn remove_slot(ctx: &ReducerContext, slot_id: u64) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Mentor])?;
    let slot = ctx
        .db
        .availability_slot()
        .id()
        .find(slot_id)
        .ok_or("Slot not found.")?;
    if slot.mentor_id != me.id {
        return Err("That isn't your slot.".into());
    }
    if slot.booked {
        return Err("Someone booked this time. Cancel the session first.".into());
    }
    ctx.db.availability_slot().id().delete(slot_id);
    Ok(())
}

/// Marks a proposed booking that the student asked for. A booking without a row was proposed by
/// the mentor, so the server knows whose answer it is waiting for.
#[spacetimedb::table(accessor = student_proposal)]
pub struct StudentProposal {
    #[primary_key]
    pub booking_id: u64,
}

/// Which of the caller's own bookings were asked for by the student.
#[spacetimedb::view(accessor = my_student_proposals, public)]
pub fn my_student_proposals(ctx: &ViewContext) -> Vec<StudentProposal> {
    my_bookings(ctx)
        .into_iter()
        .filter_map(|b| ctx.db.student_proposal().booking_id().find(b.id))
        .collect()
}

/// Reserve the opening until the other participant answers.
#[spacetimedb::reducer]
pub fn book_session(
    ctx: &ReducerContext,
    request_id: u64,
    slot_id: u64,
    mode: SessionMode,
    topic: String,
) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student, Role::Mentor])?;
    let topic = check::text("Agenda", &topic, 1, 150)?;
    let mut slot = ctx
        .db
        .availability_slot()
        .id()
        .find(slot_id)
        .ok_or("That time is gone.")?;
    let by_student = me.role == Role::Student;
    // A standalone meeting uses the pair's private conversation. It grants no mentorship.
    let (request_id, student_id) = if request_id == 0 && by_student {
        use crate::auth::{require_ready, user_account, AccountStatus};
        use crate::profiles::profile;
        require_ready(ctx, &[Role::Student])?;
        let mentor = slot.mentor_id;
        if !ctx
            .db
            .user_account()
            .id()
            .find(mentor)
            .is_some_and(|u| u.status == AccountStatus::Active && u.role == Role::Mentor)
            || !ctx
                .db
                .profile()
                .user_id()
                .find(mentor)
                .is_some_and(|p| p.onboarded)
        {
            return Err("This mentor is unavailable.".into());
        }
        let id = crate::chat::DIRECT | crate::chat::direct_thread(ctx, me.id, mentor, true)?.id;
        if ctx.db.booking().student_id().filter(me.id).any(|b| {
            b.mentor_id == mentor
                && b.status == BookingStatus::Proposed
                && b.starts_at > ctx.timestamp
        }) {
            return Err("A meeting request with this mentor is already pending.".into());
        }
        (id, me.id)
    } else {
        let request = ctx
            .db
            .mentor_request()
            .id()
            .find(request_id)
            .ok_or("Request not found.")?;
        if !request.includes(me.id)
            || request.status != RequestStatus::Accepted
            || request.mentor_id != slot.mentor_id
        {
            return Err("Choose an open time with your mentor.".into());
        }
        (request.id, request.student_id)
    };
    if slot.booked {
        return Err("That time was just taken.".into());
    }
    if slot.starts_at <= ctx.timestamp {
        return Err("That time has passed.".into());
    }
    let busy = ctx
        .db
        .booking()
        .student_id()
        .filter(student_id)
        .any(|other| {
            other.is_open() && other.starts_at < slot.ends_at && slot.starts_at < other.ends_at
        });
    if busy {
        return Err(if by_student {
            "You already have a session at that time.".into()
        } else {
            "The student already has a session at that time.".into()
        });
    }
    let booking = ctx.db.booking().insert(Booking {
        id: 0,
        request_id,
        slot_id,
        student_id,
        mentor_id: slot.mentor_id,
        starts_at: slot.starts_at,
        ends_at: slot.ends_at,
        topic,
        mode,
        video_url: None,
        notes: String::new(),
        status: BookingStatus::Proposed,
        created_at: ctx.timestamp,
    });
    slot.booked = true;
    ctx.db.availability_slot().id().update(slot);
    if by_student {
        ctx.db.student_proposal().insert(StudentProposal {
            booking_id: booking.id,
        });
    }
    let reader = booking.other(me.id);
    tell(ctx, EmailKind::MeetingAsked, booking.id, me.id, reader);
    Ok(())
}

/// Give a booking's slot back so someone else can take it.
pub fn free_slot(ctx: &ReducerContext, slot_id: u64) {
    if let Some(mut slot) = ctx.db.availability_slot().id().find(slot_id) {
        slot.booked = false;
        ctx.db.availability_slot().id().update(slot);
    }
}

/// Only the recipient may answer a proposal.
#[spacetimedb::reducer]
pub fn respond_proposal(ctx: &ReducerContext, booking_id: u64, accept: bool) -> Result<(), String> {
    let (mut booking, me) = my_booking(ctx, booking_id)?;
    let asker = asker_of(ctx, &booking);
    if booking.status != BookingStatus::Proposed || asker == me {
        return Err("There is nothing to answer here.".into());
    }
    if !accept {
        close(ctx, booking, BookingStatus::Cancelled, me);
        return Ok(());
    }
    if booking.starts_at <= ctx.timestamp {
        return Err("That time has passed.".into());
    }
    tell(ctx, EmailKind::BookingMade, booking_id, me, asker);
    remind(ctx, booking_id, booking.starts_at);
    booking.status = BookingStatus::Scheduled;
    ctx.db.booking().id().update(booking);
    Ok(())
}

/// Cancel a session that has not started yet, and free its slot. One that started can only be
/// finished, so nobody can cancel it afterward to avoid a review.
#[spacetimedb::reducer]
pub fn cancel_booking(ctx: &ReducerContext, booking_id: u64) -> Result<(), String> {
    let (booking, me) = my_booking(ctx, booking_id)?;
    if !booking.is_open() {
        return Err("This session is already over.".into());
    }
    if booking.status == BookingStatus::Scheduled && booking.starts_at <= ctx.timestamp {
        return Err("This session already started. Finish it instead.".into());
    }
    close(ctx, booking, BookingStatus::Cancelled, me);
    Ok(())
}

/// Finish a session one way or the other. A cancelled one gives its slot back, and the person
/// who didn't cancel it is told.
fn close(ctx: &ReducerContext, mut booking: Booking, status: BookingStatus, by_id: u64) {
    if status == BookingStatus::Cancelled {
        free_slot(ctx, booking.slot_id);
        call_off(ctx, &booking, by_id);
    }
    ctx.db.call_signal().booking_id().delete(booking.id);
    booking.status = status;
    ctx.db.booking().id().update(booking);
}

/// Close every open session of a mentorship that `by_id` is ending. One that already started
/// counts as done, so both people can still review it.
pub fn close_sessions(ctx: &ReducerContext, request_id: u64, by_id: u64) {
    let open: Vec<Booking> = ctx
        .db
        .booking()
        .request_id()
        .filter(request_id)
        .filter(Booking::is_open)
        .collect();
    for booking in open {
        let happened =
            booking.status == BookingStatus::Scheduled && booking.starts_at <= ctx.timestamp;
        let status = if happened {
            BookingStatus::Completed
        } else {
            BookingStatus::Cancelled
        };
        close(ctx, booking, status, by_id);
    }
}

/// Mark a session done, which unlocks reviews. Only after it has started.
#[spacetimedb::reducer]
pub fn complete_booking(ctx: &ReducerContext, booking_id: u64) -> Result<(), String> {
    let (booking, me) = my_booking(ctx, booking_id)?;
    if booking.status != BookingStatus::Scheduled {
        return Err("This session is already over.".into());
    }
    if ctx.timestamp < booking.starts_at {
        return Err("This session hasn't started yet.".into());
    }
    close(ctx, booking, BookingStatus::Completed, me);
    Ok(())
}

/// Save the notes both people share. They can't change once the mentorship is over, so they
/// can't be used to reach someone who left.
#[spacetimedb::reducer]
pub fn save_notes(ctx: &ReducerContext, booking_id: u64, notes: String) -> Result<(), String> {
    let (mut booking, _) = my_booking(ctx, booking_id)?;
    let request = ctx.db.mentor_request().id().find(booking.request_id);
    if booking.request_id & crate::chat::DIRECT == 0
        && !request.is_some_and(|request| request.status == RequestStatus::Accepted)
    {
        return Err("This mentorship is over, so its notes can't change.".into());
    }
    booking.notes = check::text("Notes", &notes, 0, 4_000)?;
    ctx.db.booking().id().update(booking);
    Ok(())
}

/// Create a backup video room for a session, for networks that block the built-in call.
///
/// With `DAILY_API_KEY` set this makes a private Daily.co room. Without it, or when Daily
/// does not answer in time, it saves a Jitsi link. Its name ends in `secret`, a random code the
/// caller's browser made, so nobody else can guess it.
#[spacetimedb::procedure]
pub fn create_video_room(
    ctx: &mut ProcedureContext,
    booking_id: u64,
    secret: String,
) -> Result<(), String> {
    let secret = check::secret(&secret)?;
    // Never hold a transaction open while waiting on the network: read, call, then write.
    let booking = ctx.try_with_tx(|tx| my_booking(tx, booking_id).map(|(booking, _)| booking))?;
    if booking.status != BookingStatus::Scheduled || booking.mode != SessionMode::Video {
        return Err("This session has no video room.".into());
    }
    if booking.video_url.is_some() {
        return Ok(());
    }
    let expires = booking.ends_at + TimeDuration::from_micros(60 * MINUTE);
    let from_daily = match ctx.env.get("DAILY_API_KEY") {
        Some(key) => daily_room(ctx, &key, expires),
        None => None,
    };
    let url = match from_daily {
        Some(url) => url,
        None => format!("https://meet.jit.si/MentorshipMatch-{booking_id}-{secret}"),
    };
    ctx.try_with_tx(|tx| {
        let (mut booking, _) = my_booking(tx, booking_id)?;
        // The other person may have made one while we waited. Keep theirs.
        booking.video_url.get_or_insert(url.clone());
        tx.db.booking().id().update(booking);
        Ok(())
    })
}

/// Ask Daily.co for a room that closes an hour after the session. `None` on any failure.
fn daily_room(ctx: &mut ProcedureContext, key: &str, expires: Timestamp) -> Option<String> {
    let body = serde_json::json!({
        "properties": { "exp": expires.to_micros_since_unix_epoch() / 1_000_000 }
    });
    let request = spacetimedb::http::Request::builder()
        .method("POST")
        .uri("https://api.daily.co/v1/rooms")
        .header("Authorization", format!("Bearer {key}"))
        .header("Content-Type", "application/json")
        .body(body.to_string())
        .ok()?;
    let response = match ctx.http.send(request) {
        Ok(response) if response.status().is_success() => response,
        Ok(response) => {
            log::warn!("Daily returned {}", response.status());
            return None;
        }
        Err(error) => {
            log::warn!("Daily did not answer: {error}");
            return None;
        }
    };
    let room: serde_json::Value =
        serde_json::from_str(&response.into_body().into_string().ok()?).ok()?;
    room["url"].as_str().map(String::from)
}

/// Sessions one user is part of. Other views build on this.
pub fn bookings_of(ctx: &ViewContext, user_id: u64) -> Vec<Booking> {
    let as_student = ctx.db.booking().student_id().filter(user_id);
    let as_mentor = ctx.db.booking().mentor_id().filter(user_id);
    as_student.chain(as_mentor).collect()
}

/// Sessions the caller is part of.
#[spacetimedb::view(accessor = my_bookings, public)]
pub fn my_bookings(ctx: &ViewContext) -> Vec<Booking> {
    viewer(ctx)
        .map(|me| bookings_of(ctx, me.id))
        .unwrap_or_default()
}

#[derive(SpacetimeType)]
pub struct HoursRange {
    pub day: u8,
    pub start: u16,
    pub end: u16,
}

/// A mentor's weekly hours as they last published them, and the openings made from them.
/// `revision` goes up each time, so an old browser tab can't overwrite newer hours.
#[spacetimedb::table(accessor = weekly_hours)]
pub struct WeeklyHours {
    #[primary_key]
    pub mentor_id: u64,
    pub ranges: Vec<HoursRange>,
    pub duration: u16,
    pub weeks: u8,
    pub zone: String,
    pub slot_ids: Vec<u64>,
    pub revision: u64,
}

/// The caller's own weekly hours. Students only see the openings made from them.
#[spacetimedb::view(accessor = my_weekly_hours, public)]
pub fn my_weekly_hours(ctx: &ViewContext) -> Option<WeeklyHours> {
    ctx.db.weekly_hours().mentor_id().find(viewer(ctx)?.id)
}

/// Turn a mentor's weekly hours into openings that students can book.
///
/// The browser works out the exact times in the mentor's time zone. This replaces only the
/// openings from last time, and keeps booked times and the ones added one by one.
#[spacetimedb::reducer]
pub fn publish_hours(
    ctx: &ReducerContext,
    ranges: Vec<HoursRange>,
    duration: u16,
    weeks: u8,
    zone: String,
    times: Vec<SlotTime>,
    revision: u64,
) -> Result<(), String> {
    let mentor_id = require_role(ctx, &[Role::Mentor])?.id;
    let previous = ctx.db.weekly_hours().mentor_id().find(mentor_id);
    if previous.as_ref().map_or(0, |p| p.revision) != revision {
        return Err("Hours changed elsewhere. Reload before publishing.".into());
    }
    if !matches!(duration, 15 | 30 | 45 | 60 | 90 | 120)
        || !matches!(weeks, 1 | 2 | 4 | 8)
        || ranges.len() > 70
        || times.len() > 200
        || zone.len() > 100
    {
        return Err("Choose a shorter schedule with up to 200 sessions.".into());
    }
    for (i, r) in ranges.iter().enumerate() {
        if r.day > 6
            || r.end > 1439
            || r.start >= r.end
            || r.end - r.start < duration
            || ranges[..i]
                .iter()
                .any(|other| other.day == r.day && other.start < r.end && r.start < other.end)
        {
            return Err("Check the length and overlap of your weekly hours.".into());
        }
    }
    let mut ids = Vec::new();
    if let Some(old) = previous {
        for id in old.slot_ids {
            if let Some(slot) = ctx.db.availability_slot().id().find(id) {
                if slot.starts_at > ctx.timestamp && slot.mentor_id == mentor_id {
                    if slot.booked {
                        ids.push(id);
                    } else {
                        ctx.db.availability_slot().id().delete(id);
                    }
                }
            }
        }
    }
    let fixed: Vec<_> = ctx
        .db
        .availability_slot()
        .mentor_id()
        .filter(mentor_id)
        .filter(|s| s.ends_at > ctx.timestamp)
        .collect();
    for t in times {
        if t.ends_at
            .to_micros_since_unix_epoch()
            .saturating_sub(t.starts_at.to_micros_since_unix_epoch())
            != i64::from(duration) * MINUTE
        {
            return Err("Check session duration.".into());
        }
        if fixed
            .iter()
            .any(|s| s.starts_at < t.ends_at && s.ends_at > t.starts_at)
        {
            continue;
        }
        ids.push(open_slot(ctx, mentor_id, t)?);
    }
    ctx.db.weekly_hours().mentor_id().delete(mentor_id);
    ctx.db.weekly_hours().insert(WeeklyHours {
        mentor_id,
        ranges,
        duration,
        weeks,
        zone,
        slot_ids: ids,
        revision: revision + 1,
    });
    Ok(())
}
