//! Who called off a session, so the other person hears about it.

use crate::auth::viewer;
use crate::booking::{bookings_of, student_proposal, Booking, BookingStatus};
use crate::notify::{tell, EmailKind};
use spacetimedb::{ReducerContext, Table, Timestamp, ViewContext};

/// One cancelled session or declined time. Private: seen by the two people in it.
#[spacetimedb::table(accessor = cancellation)]
pub struct Cancellation {
    #[primary_key]
    pub booking_id: u64,
    pub by_id: u64,
    /// Both people had agreed on it. False when someone only turned down a suggested time.
    pub confirmed: bool,
    pub at: Timestamp,
}

/// Note that `by_id` called off a session that is still open, and email the other person.
/// Nobody needs to hear about a time that has passed, or one its own sender took back.
pub fn call_off(ctx: &ReducerContext, booking: &Booking, by_id: u64) {
    let confirmed = booking.status == BookingStatus::Scheduled;
    let asker = asker_of(ctx, booking);
    if booking.starts_at <= ctx.timestamp || (!confirmed && by_id == asker) {
        return;
    }
    ctx.db.cancellation().insert(Cancellation {
        booking_id: booking.id,
        by_id,
        confirmed,
        at: ctx.timestamp,
    });
    let reader = booking.other(by_id);
    tell(ctx, EmailKind::MeetingOff, booking.id, by_id, reader);
}

/// Who suggested the time of a session.
pub fn asker_of(ctx: &ReducerContext, booking: &Booking) -> u64 {
    let by_student = ctx.db.student_proposal().booking_id().find(booking.id);
    if by_student.is_some() {
        booking.student_id
    } else {
        booking.mentor_id
    }
}

/// Cancelled sessions and declined times of the caller.
#[spacetimedb::view(accessor = my_cancellations, public)]
pub fn my_cancellations(ctx: &ViewContext) -> Vec<Cancellation> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    bookings_of(ctx, me.id)
        .into_iter()
        .filter_map(|booking| ctx.db.cancellation().booking_id().find(booking.id))
        .collect()
}
