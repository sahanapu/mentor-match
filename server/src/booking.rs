//! Mentor availability, bookings and video rooms. TASK-018, TASK-031, TASK-033.

use crate::not_built;
use spacetimedb::{ProcedureContext, ReducerContext, SpacetimeType, Timestamp, ViewContext};

/// How a session happens.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum SessionMode {
    Video,
    Chat,
}

/// Where a booking stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum BookingStatus {
    Scheduled,
    Completed,
    Cancelled,
}

/// Whether a mentor is taking requests, and how many at once.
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
    pub mode: SessionMode,
    pub video_url: Option<String>,
    pub status: BookingStatus,
    pub created_at: Timestamp,
}

/// Set whether the mentor takes requests and how many (1-20). TASK-018.
#[spacetimedb::reducer]
pub fn set_mentor_settings(
    ctx: &ReducerContext,
    accepting: bool,
    max_open_requests: u8,
) -> Result<(), String> {
    not_built("TASK-018")
}

/// Open a time slot. TASK-018: 15-120 minutes, in the future, no overlap.
#[spacetimedb::reducer]
pub fn add_slot(
    ctx: &ReducerContext,
    starts_at: Timestamp,
    ends_at: Timestamp,
) -> Result<(), String> {
    not_built("TASK-018")
}

/// Remove an open slot. TASK-018: the mentor's own, not booked.
#[spacetimedb::reducer]
pub fn remove_slot(ctx: &ReducerContext, slot_id: u64) -> Result<(), String> {
    not_built("TASK-018")
}

/// Book a slot. TASK-031: accepted request, slot belongs to that mentor; mark the slot booked
/// in the same transaction; "That time was just taken." when someone else won.
#[spacetimedb::reducer]
pub fn book_session(
    ctx: &ReducerContext,
    request_id: u64,
    slot_id: u64,
    mode: SessionMode,
) -> Result<(), String> {
    not_built("TASK-031")
}

/// Cancel a booking and free its slot. TASK-031.
#[spacetimedb::reducer]
pub fn cancel_booking(ctx: &ReducerContext, booking_id: u64) -> Result<(), String> {
    not_built("TASK-031")
}

/// Mark a booking done, which unlocks reviews. TASK-031: only after the slot ends.
#[spacetimedb::reducer]
pub fn complete_booking(ctx: &ReducerContext, booking_id: u64) -> Result<(), String> {
    not_built("TASK-031")
}

/// Create the video room for a booking.
///
/// TASK-033: check the caller is in the booking, POST to Daily `/v1/rooms`, then save
/// `video_url` in one short transaction. If the call fails, save a Jitsi link instead.
#[spacetimedb::procedure]
pub fn create_video_room(ctx: &mut ProcedureContext, booking_id: u64) -> Result<(), String> {
    not_built("TASK-033")
}

/// Bookings the caller is part of. TASK-031.
#[spacetimedb::view(accessor = my_bookings, public)]
pub fn my_bookings(ctx: &ViewContext) -> Vec<Booking> {
    Vec::new()
}
