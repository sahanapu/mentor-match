//! Reviews left after a session. TASK-036.

use crate::auth::viewer;
use crate::booking::{my_booking, BookingStatus};
use crate::profiles::profile;
use crate::{check, Role, Visibility};
use spacetimedb::{ReducerContext, Table, Timestamp, ViewContext};

/// One person's review of the other after a session. Private: read through `visible_reviews`.
#[spacetimedb::table(accessor = review)]
pub struct Review {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub booking_id: u64,
    #[index(btree)]
    pub reviewer_id: u64,
    #[index(btree)]
    pub reviewee_id: u64,
    pub rating: u8,
    pub comment: String,
    #[index(btree)]
    pub visibility: Visibility,
    pub created_at: Timestamp,
}

/// Work out someone's average again. Everyone sees it, so private reviews don't count.
pub fn update_rating(ctx: &ReducerContext, user_id: u64) {
    let ratings: Vec<u32> = ctx
        .db
        .review()
        .reviewee_id()
        .filter(user_id)
        .filter(|review| review.visibility == Visibility::Public)
        .map(|review| review.rating as u32)
        .collect();
    let Some(mut profile) = ctx.db.profile().user_id().find(user_id) else {
        return;
    };
    let count = ratings.len() as u32;
    // Adding half of `count` rounds to the nearest tenth instead of always down.
    profile.avg_rating_x10 = match count {
        0 => 0,
        _ => ((ratings.iter().sum::<u32>() * 10 + count / 2) / count) as u16,
    };
    ctx.db.profile().user_id().update(profile);
}

/// Review the other person in a completed session, once per person.
#[spacetimedb::reducer]
pub fn leave_review(
    ctx: &ReducerContext,
    booking_id: u64,
    rating: u8,
    comment: String,
    visibility: Visibility,
) -> Result<(), String> {
    let (booking, me) = my_booking(ctx, booking_id)?;
    if booking.status != BookingStatus::Completed {
        return Err("You can review once the session is over.".into());
    }
    use crate::chat::{direct_chat, message, DIRECT};
    use crate::requests::{mentor_request, RequestStatus};
    let sent = |id| {
        ctx.db
            .message()
            .request_id()
            .filter(id)
            .any(|m| m.sender_id == me)
    };
    // Once a mentorship ends its chat is closed, so there is no way left to send that message.
    let request = ctx.db.mentor_request().id().find(booking.request_id);
    let chat_closed = request.is_some_and(|r| r.status != RequestStatus::Accepted);
    let texted = chat_closed
        || ctx
            .db
            .mentor_request()
            .student_id()
            .filter(booking.student_id)
            .any(|r| r.mentor_id == booking.mentor_id && sent(r.id))
        || ctx
            .db
            .direct_chat()
            .student_id()
            .filter(booking.student_id)
            .any(|c| c.mentor_id == booking.mentor_id && sent(DIRECT | c.id));
    if !texted {
        return Err("Send a message to this person before reviewing.".into());
    }
    if !(1..=5).contains(&rating) {
        return Err("Choose from 1 to 5 stars.".into());
    }
    let comment = check::text("Review", &comment, 1, 1_000)?;
    if ctx
        .db
        .review()
        .booking_id()
        .filter(booking_id)
        .any(|review| review.reviewer_id == me)
    {
        return Err("You already reviewed this session.".into());
    }
    let reviewee_id = if me == booking.student_id {
        booking.mentor_id
    } else {
        booking.student_id
    };
    ctx.db.review().insert(Review {
        id: 0,
        booking_id,
        reviewer_id: me,
        reviewee_id,
        rating,
        comment,
        visibility,
        created_at: ctx.timestamp,
    });
    update_rating(ctx, reviewee_id);
    Ok(())
}

/// Public reviews, plus private ones the caller wrote or received. Admins see all of them.
#[spacetimedb::view(accessor = visible_reviews, public)]
pub fn visible_reviews(ctx: &ViewContext) -> Vec<Review> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    let public = ctx.db.review().visibility().filter(Visibility::Public);
    let private = ctx
        .db
        .review()
        .visibility()
        .filter(Visibility::Private)
        .filter(|review| {
            me.role == Role::Admin || review.reviewer_id == me.id || review.reviewee_id == me.id
        });
    public.chain(private).collect()
}
