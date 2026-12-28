//! Connects the two browsers in a video session.
//!
//! The video itself goes straight from one browser to the other (WebRTC). They first have to
//! swap a few short messages to find each other, and this table carries those messages.

use crate::auth::viewer;
use crate::booking::{bookings_of, my_booking, BookingStatus, SessionMode};
use crate::check;
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// A step in connecting two browsers.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum SignalKind {
    /// "I opened the call."
    Join,
    /// "Here is what I can send." Always from the mentor, so the two never collide.
    Offer,
    /// "Agreed, here is mine." Always from the student.
    Answer,
    /// "Here is an address where you can reach me."
    Ice,
}

/// One connection message. Private, deleted when the session ends.
#[spacetimedb::table(accessor = call_signal)]
pub struct CallSignal {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub booking_id: u64,
    pub sender_id: u64,
    pub kind: SignalKind,
    pub payload: String,
    pub sent_at: Timestamp,
}

/// Send a connection message to the other person in a session.
#[spacetimedb::reducer]
pub fn send_signal(
    ctx: &ReducerContext,
    booking_id: u64,
    kind: SignalKind,
    payload: String,
) -> Result<(), String> {
    let (booking, me) = my_booking(ctx, booking_id)?;
    if booking.status != BookingStatus::Scheduled || booking.mode != SessionMode::Video {
        return Err("This session has no call.".into());
    }
    let payload = check::bounded("Signal", &payload, 0, 20_000)?;
    let mine: Vec<_> = ctx
        .db
        .call_signal()
        .booking_id()
        .filter(booking_id)
        .filter(|signal| signal.sender_id == me)
        .collect();
    if kind == SignalKind::Join {
        // Opening the call again starts over, so clear what this person sent last time.
        for signal in mine {
            ctx.db.call_signal().id().delete(signal.id);
        }
    } else if mine.len() >= 200 {
        return Err("Too many connection messages. Reopen the call.".into());
    }
    ctx.db.call_signal().insert(CallSignal {
        id: 0,
        booking_id,
        sender_id: me,
        kind,
        payload,
        sent_at: ctx.timestamp,
    });
    Ok(())
}

/// Connection messages sent to the caller in their open sessions.
#[spacetimedb::view(accessor = my_call_signals, public)]
pub fn my_call_signals(ctx: &ViewContext) -> Vec<CallSignal> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    bookings_of(ctx, me.id)
        .into_iter()
        .filter(|booking| booking.status == BookingStatus::Scheduled)
        .flat_map(|booking| ctx.db.call_signal().booking_id().filter(booking.id))
        .filter(|signal| signal.sender_id != me.id)
        .collect()
}
