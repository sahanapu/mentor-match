//! Everything that deletes: content an admin removes, and whole accounts.

use crate::admin::{audit, content_of, flag, resolve_flags, FlagStatus, TargetKind};
use crate::auth::{end_sessions, password_matches, require_role, require_user, user_account};
use crate::booking::{availability_slot, booking, free_slot, mentor_settings, weekly_hours};
use crate::calls::call_signal;
use crate::cancellations::cancellation;
use crate::chat::{chat_seen, message};
use crate::competitions::{competition, competition_judge, submission};
use crate::curriculum::{badge, quiz_attempt, quiz_question, track, track_module};
use crate::directory::{faculty_source, mentor_invite};
use crate::drafts::draft_use;
use crate::entries::{remove_entry, saved_competition};
use crate::externships::{application, externship};
use crate::filters::saved_filter;
use crate::forum::{forum_post, forum_reply, remove_post, remove_reply, reply_like};
use crate::notify::{email_sent, queue_email, EmailKind};
use crate::outreach::{
    mail_decision, outreach_draft, outreach_review, professor, saved_person, PersonKind,
};
use crate::profiles::{
    mentor_logo, mentor_portfolio, profile, profile_detail, remove_tags, resume,
};
use crate::progress::progress_mark;
use crate::providers::provider_login;
use crate::recovery::password_reset;
use crate::requests::mentor_request;
use crate::resume_reviews::resume_review;
use crate::reviews::{review, update_rating};
use crate::Role;
use spacetimedb::{ReducerContext, Table};
use std::collections::BTreeSet;

/// Delete a piece of content. Accounts have their own reducer below.
#[spacetimedb::reducer]
pub fn admin_delete_content(
    ctx: &ReducerContext,
    target_kind: TargetKind,
    target_id: u64,
) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    let content = content_of(ctx, target_kind, target_id).ok_or("Already gone.")?;
    let reported = reported_content(ctx);
    match target_kind {
        TargetKind::Message => {
            ctx.db.message().id().delete(target_id);
        }
        TargetKind::Review => {
            let reviewee = ctx
                .db
                .review()
                .id()
                .find(target_id)
                .map(|review| review.reviewee_id);
            ctx.db.review().id().delete(target_id);
            if let Some(user_id) = reviewee {
                update_rating(ctx, user_id);
            }
        }
        TargetKind::Submission => remove_entry(ctx, target_id),
        TargetKind::Competition => remove_competition(ctx, target_id),
        TargetKind::Externship => remove_externship(ctx, target_id),
        TargetKind::Post => remove_post(ctx, target_id),
        TargetKind::Reply => remove_reply(ctx, target_id),
        TargetKind::Professor => {
            ctx.db.professor().id().delete(target_id);
            ctx.db.faculty_source().professor_id().delete(target_id);
            forget_saved(ctx, PersonKind::Professor, target_id);
        }
        TargetKind::Track => {
            let lessons = ctx.db.track_module().track_id().filter(target_id);
            for lesson in lessons.collect::<Vec<_>>() {
                remove_lesson(ctx, lesson.id);
            }
            ctx.db.track().id().delete(target_id);
        }
        TargetKind::Lesson => remove_lesson(ctx, target_id),
        TargetKind::Question => {
            ctx.db.quiz_question().id().delete(target_id);
        }
        TargetKind::ResumeReview => {
            ctx.db.resume_review().id().delete(target_id);
        }
        TargetKind::User | TargetKind::Flag => {
            return Err("That can't be deleted here.".into());
        }
    }
    resolve_gone(ctx, admin.id, &reported);
    let detail = content.chars().take(200).collect();
    audit(
        ctx,
        admin.id,
        "Deleted content",
        target_kind,
        target_id,
        detail,
    );
    Ok(())
}

/// Open reports about things that still exist.
fn reported_content(ctx: &ReducerContext) -> Vec<u64> {
    let open = ctx.db.flag().status().filter(FlagStatus::Open);
    open.filter(|flag| content_of(ctx, flag.target_kind, flag.target_id).is_some())
        .map(|flag| flag.id)
        .collect()
}

/// Close the reports in `reported` whose content was just deleted. Deleting a discussion takes
/// its replies with it, so this can be more than the one thing the admin picked.
fn resolve_gone(ctx: &ReducerContext, admin_id: u64, reported: &[u64]) {
    resolve_flags(ctx, admin_id, |flag| {
        reported.contains(&flag.id) && content_of(ctx, flag.target_kind, flag.target_id).is_none()
    });
}

/// Delete someone else's account and everything in it.
#[spacetimedb::reducer]
pub fn admin_delete_user(ctx: &ReducerContext, user_id: u64) -> Result<(), String> {
    let admin = require_role(ctx, &[Role::Admin])?;
    if admin.id == user_id {
        return Err("You can't delete your own account here.".into());
    }
    let name = content_of(ctx, TargetKind::User, user_id).ok_or("User not found.")?;
    let reported = reported_content(ctx);
    remove_person(ctx, user_id);
    resolve_flags(ctx, admin.id, |flag| flag.author_id == Some(user_id));
    resolve_gone(ctx, admin.id, &reported);
    audit(
        ctx,
        admin.id,
        "Deleted account",
        TargetKind::User,
        user_id,
        name,
    );
    Ok(())
}

/// Delete the caller's own account and everything in it. Asks for the password again, in case
/// someone else is sitting at the computer. People who only use Google or Apple have none.
#[spacetimedb::reducer]
pub fn delete_my_account(ctx: &ReducerContext, password: String) -> Result<(), String> {
    let me = require_user(ctx)?;
    if me.role == Role::Admin {
        return Err("Ask another admin to delete your account.".into());
    }
    if let Some(hash) = &me.password_hash {
        if !password_matches(hash, &password) {
            return Err("Your password is wrong.".into());
        }
    }
    remove_person(ctx, me.id);
    let role = format!("{:?}", me.role);
    audit(
        ctx,
        None,
        "Someone deleted their account",
        TargetKind::User,
        me.id,
        role,
    );
    Ok(())
}

/// Remove an account and every row that belongs to it. Reports about the person and the audit
/// log stay, so admins can still see what happened.
fn remove_person(ctx: &ReducerContext, user_id: u64) {
    end_sessions(ctx, user_id);
    tell_who_was_meeting(ctx, user_id);
    let requests = ctx.db.mentor_request();
    let sent = requests.student_id().filter(user_id);
    let received = requests.mentor_id().filter(user_id);
    for request in sent.chain(received).collect::<Vec<_>>() {
        remove_mentorship(ctx, request.id);
    }
    ctx.db.availability_slot().mentor_id().delete(user_id);
    ctx.db.mentor_settings().user_id().delete(user_id);
    ctx.db.weekly_hours().mentor_id().delete(user_id);

    let hosted = ctx.db.competition().host_id().filter(user_id);
    for contest in hosted.collect::<Vec<_>>() {
        remove_competition(ctx, contest.id);
    }
    let entries = ctx.db.submission().student_id().filter(user_id);
    for entry in entries.collect::<Vec<_>>() {
        remove_entry(ctx, entry.id);
    }
    ctx.db.saved_competition().user_id().delete(user_id);
    let offered = ctx.db.externship().company_id().filter(user_id);
    for post in offered.collect::<Vec<_>>() {
        remove_externship(ctx, post.id);
    }
    ctx.db.application().student_id().delete(user_id);
    ctx.db.quiz_attempt().student_id().delete(user_id);
    ctx.db.badge().user_id().delete(user_id);

    let posts = ctx.db.forum_post().author_id().filter(user_id);
    for post in posts.collect::<Vec<_>>() {
        remove_post(ctx, post.id);
    }
    let replies = ctx.db.forum_reply().author_id().filter(user_id);
    for reply in replies.collect::<Vec<_>>() {
        remove_reply(ctx, reply.id);
    }
    ctx.db.reply_like().user_id().delete(user_id);
    ctx.db.progress_mark().user_id().delete(user_id);
    ctx.db.saved_filter().user_id().delete(user_id);
    ctx.db.mail_decision().student_id().delete(user_id);
    ctx.db.outreach_review().student_id().delete(user_id);
    ctx.db.outreach_draft().student_id().delete(user_id);
    ctx.db.draft_use().student_id().delete(user_id);
    ctx.db.saved_person().user_id().delete(user_id);
    forget_saved(ctx, PersonKind::Mentor, user_id);

    ctx.db.resume().user_id().delete(user_id);
    ctx.db.resume_review().student_id().delete(user_id);
    ctx.db.resume_review().mentor_id().delete(user_id);
    remove_tags(ctx, user_id);
    ctx.db.mentor_portfolio().mentor_id().delete(user_id);
    use crate::chat::{direct_chat, DIRECT};
    for chat in ctx
        .db
        .direct_chat()
        .student_id()
        .filter(user_id)
        .chain(ctx.db.direct_chat().mentor_id().filter(user_id))
    {
        remove_mentorship(ctx, DIRECT | chat.id);
        ctx.db.direct_chat().id().delete(chat.id);
    }
    ctx.db.competition_judge().judge_id().delete(user_id);
    ctx.db.mentor_logo().mentor_id().delete(user_id);
    ctx.db.profile_detail().user_id().delete(user_id);
    ctx.db.profile().user_id().delete(user_id);
    ctx.db.mentor_invite().user_id().delete(user_id);
    ctx.db.password_reset().user_id().delete(user_id);
    ctx.db.provider_login().user_id().delete(user_id);
    ctx.db.email_sent().sender_id().delete(user_id);
    ctx.db.user_account().id().delete(user_id);
}

/// Email everyone who had a session or a suggested time coming up with someone whose account is
/// being deleted. The session disappears, so this is the only way they hear about it.
fn tell_who_was_meeting(ctx: &ReducerContext, user_id: u64) {
    let asked = ctx.db.booking().student_id().filter(user_id);
    let hosted = ctx.db.booking().mentor_id().filter(user_id);
    let others: BTreeSet<u64> = asked
        .chain(hosted)
        .filter(|session| session.is_open() && session.starts_at > ctx.timestamp)
        .map(|session| session.other(user_id))
        .collect();
    for other in others {
        queue_email(ctx, EmailKind::AccountClosed, other);
    }
}

/// Take someone off every list of saved people. No index leads there, so look at every row.
fn forget_saved(ctx: &ReducerContext, kind: PersonKind, target_id: u64) {
    let rows: Vec<_> = ctx.db.saved_person().iter().collect();
    for saved in rows {
        if saved.kind == kind && saved.target_id == target_id {
            ctx.db.saved_person().id().delete(saved.id);
        }
    }
}

/// A request with its chat, sessions and reviews. Gives booked times back to the mentor.
fn remove_mentorship(ctx: &ReducerContext, request_id: u64) {
    let sessions = ctx.db.booking().request_id().filter(request_id);
    for session in sessions.collect::<Vec<_>>() {
        if session.is_open() {
            free_slot(ctx, session.slot_id);
        }
        let reviews: Vec<_> = ctx.db.review().booking_id().filter(session.id).collect();
        for review in reviews {
            ctx.db.review().id().delete(review.id);
            update_rating(ctx, review.reviewee_id);
        }
        ctx.db.call_signal().booking_id().delete(session.id);
        use crate::booking::student_proposal;
        ctx.db.student_proposal().booking_id().delete(session.id);
        ctx.db.cancellation().booking_id().delete(session.id);
        ctx.db.booking().id().delete(session.id);
    }
    ctx.db.message().request_id().delete(request_id);
    ctx.db.chat_seen().chat_id().delete(request_id);
    ctx.db.mentor_request().id().delete(request_id);
}

fn remove_competition(ctx: &ReducerContext, id: u64) {
    let entries = ctx.db.submission().competition_id().filter(id);
    for entry in entries.collect::<Vec<_>>() {
        remove_entry(ctx, entry.id);
    }
    ctx.db.saved_competition().competition_id().delete(id);
    ctx.db.competition_judge().competition_id().delete(id);
    ctx.db.competition().id().delete(id);
}

fn remove_externship(ctx: &ReducerContext, id: u64) {
    ctx.db.application().externship_id().delete(id);
    ctx.db.externship().id().delete(id);
}

/// Badges stay: people earned them.
fn remove_lesson(ctx: &ReducerContext, id: u64) {
    ctx.db.quiz_question().module_id().delete(id);
    ctx.db.quiz_attempt().module_id().delete(id);
    ctx.db.track_module().id().delete(id);
}
