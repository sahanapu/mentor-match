//! Résumé reviews: a student sends a mentor a copy of their résumé, and gets written feedback.
//!
//! The mentor can read the copy only while the request waits. Answering, declining or taking
//! the request back erases it, so no old résumés pile up in other people's accounts.

use crate::auth::{require_ready, require_role, user_account, viewer, AccountStatus};
use crate::booking::mentor_settings;
use crate::notify::{tell, EmailKind};
use crate::profiles::{profile, resume};
use crate::requests::{live_request, RequestStatus};
use crate::{check, Role};
use spacetimedb::{ReducerContext, SpacetimeType, Table, Timestamp, ViewContext};

/// How many reviews one student can wait for at once.
const MAX_WAITING: usize = 5;

/// Where a résumé review stands.
#[derive(SpacetimeType, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ResumeReviewStatus {
    Waiting,
    Answered,
    Declined,
}

/// One request for feedback on a résumé. Private: seen by the student and the mentor.
#[spacetimedb::table(accessor = resume_review)]
#[derive(Clone)]
pub struct ResumeReview {
    #[primary_key]
    #[auto_inc]
    pub id: u64,
    #[index(btree)]
    pub student_id: u64,
    #[index(btree)]
    pub mentor_id: u64,
    /// What the student wants help with.
    pub question: String,
    pub file_name: String,
    /// The résumé as it was when the student asked. Empty once the request is closed.
    pub resume_text: String,
    /// What the mentor wrote. Empty until then.
    pub feedback: String,
    pub status: ResumeReviewStatus,
    pub created_at: Timestamp,
    pub answered_at: Option<Timestamp>,
}

/// Whether a mentor can be asked: active, listed, and taking requests or already matched.
fn can_ask(ctx: &ReducerContext, student_id: u64, mentor_id: u64) -> bool {
    let account = ctx.db.user_account().id().find(mentor_id);
    let active =
        account.is_some_and(|a| a.status == AccountStatus::Active && a.role == Role::Mentor);
    let profile = ctx.db.profile().user_id().find(mentor_id);
    let settings = ctx.db.mentor_settings().user_id().find(mentor_id);
    let matched = live_request(ctx, student_id, mentor_id)
        .is_some_and(|request| request.status == RequestStatus::Accepted);
    active
        && profile.is_some_and(|p| p.onboarded)
        && (matched || settings.is_some_and(|s| s.accepting))
}

/// Send a mentor a copy of the caller's saved résumé and a question about it.
#[spacetimedb::reducer]
pub fn ask_resume_review(
    ctx: &ReducerContext,
    mentor_id: u64,
    question: String,
) -> Result<(), String> {
    let me = require_ready(ctx, &[Role::Student])?;
    let question = check::text("Your question", &question, 10, 500)?;
    let saved = ctx
        .db
        .resume()
        .user_id()
        .find(me.id)
        .ok_or("Add your résumé first.")?;
    if !can_ask(ctx, me.id, mentor_id) {
        return Err("This mentor isn't taking requests right now.".into());
    }
    let waiting = |review: &ResumeReview| review.status == ResumeReviewStatus::Waiting;
    let mine: Vec<_> = ctx
        .db
        .resume_review()
        .student_id()
        .filter(me.id)
        .filter(waiting)
        .collect();
    if mine.iter().any(|review| review.mentor_id == mentor_id) {
        return Err("This mentor is already reading your résumé.".into());
    }
    check::limit(
        mine.len(),
        MAX_WAITING,
        "Five mentors already have your résumé. Wait for one to answer.",
    )?;
    let review = ctx.db.resume_review().insert(ResumeReview {
        id: 0,
        student_id: me.id,
        mentor_id,
        question,
        file_name: saved.file_name,
        resume_text: saved.text,
        feedback: String::new(),
        status: ResumeReviewStatus::Waiting,
        created_at: ctx.timestamp,
        answered_at: None,
    });
    tell(ctx, EmailKind::ResumeAsked, review.id, me.id, mentor_id);
    Ok(())
}

/// Load a request that still waits for an answer.
fn waiting_review(ctx: &ReducerContext, review_id: u64) -> Result<ResumeReview, String> {
    let review = ctx.db.resume_review().id().find(review_id);
    review
        .filter(|review| review.status == ResumeReviewStatus::Waiting)
        .ok_or("This request isn't open anymore.".into())
}

/// Send feedback on a résumé.
#[spacetimedb::reducer]
pub fn answer_resume_review(
    ctx: &ReducerContext,
    review_id: u64,
    feedback: String,
) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Mentor])?;
    let mut review = waiting_review(ctx, review_id)?;
    if review.mentor_id != me.id {
        return Err("This request is for another mentor.".into());
    }
    review.feedback = check::text("Feedback", &feedback, 20, 4_000)?;
    let student_id = review.student_id;
    close(ctx, review, ResumeReviewStatus::Answered);
    tell(ctx, EmailKind::ResumeAnswered, review_id, me.id, student_id);
    Ok(())
}

/// Turn a request down without writing feedback.
#[spacetimedb::reducer]
pub fn decline_resume_review(ctx: &ReducerContext, review_id: u64) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Mentor])?;
    let review = waiting_review(ctx, review_id)?;
    if review.mentor_id != me.id {
        return Err("This request is for another mentor.".into());
    }
    close(ctx, review, ResumeReviewStatus::Declined);
    Ok(())
}

/// Take a request back. The mentor's copy is deleted with it.
#[spacetimedb::reducer]
pub fn withdraw_resume_review(ctx: &ReducerContext, review_id: u64) -> Result<(), String> {
    let me = require_role(ctx, &[Role::Student])?;
    let review = waiting_review(ctx, review_id)?;
    if review.student_id != me.id {
        return Err("That isn't your request.".into());
    }
    ctx.db.resume_review().id().delete(review_id);
    Ok(())
}

/// Close a request and erase the copy of the résumé.
fn close(ctx: &ReducerContext, mut review: ResumeReview, status: ResumeReviewStatus) {
    review.status = status;
    review.resume_text = String::new();
    review.answered_at = Some(ctx.timestamp);
    ctx.db.resume_review().id().update(review);
}

/// Close what waits when someone is suspended or changes role. What they asked for goes away,
/// and what others asked of them is declined.
pub fn stop_reviews(ctx: &ReducerContext, user_id: u64) {
    let reviews = ctx.db.resume_review();
    let waiting = |review: &ResumeReview| review.status == ResumeReviewStatus::Waiting;
    let asked: Vec<_> = reviews
        .student_id()
        .filter(user_id)
        .filter(waiting)
        .collect();
    for review in asked {
        reviews.id().delete(review.id);
    }
    let received: Vec<_> = reviews
        .mentor_id()
        .filter(user_id)
        .filter(waiting)
        .collect();
    for review in received {
        close(ctx, review, ResumeReviewStatus::Declined);
    }
}

/// Résumé reviews the caller asked for or was asked for.
#[spacetimedb::view(accessor = my_resume_reviews, public)]
pub fn my_resume_reviews(ctx: &ViewContext) -> Vec<ResumeReview> {
    let Some(me) = viewer(ctx) else {
        return Vec::new();
    };
    let asked = ctx.db.resume_review().student_id().filter(me.id);
    let received = ctx.db.resume_review().mentor_id().filter(me.id);
    asked.chain(received).collect()
}
