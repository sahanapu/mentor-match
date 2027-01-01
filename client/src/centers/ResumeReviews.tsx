/** Résumé reviews, for each side: what the student gets back, and what the mentor reads. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { ResumeReview } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { useQuery } from "../lib/query";
import { ms, showSoon } from "../lib/time";
import { say } from "../lib/toast";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Report } from "../ui/Report";
import { Sure } from "../ui/Sure";

/** Waiting ones first, then the newest. */
const byUrgency = (a: ResumeReview, b: ResumeReview) =>
  Number(b.status.tag === "Waiting") - Number(a.status.tag === "Waiting") ||
  ms(b.createdAt) - ms(a.createdAt);

export function StudentResumeReviews() {
  const live = useMember();
  const rows = live.resumeReviews
    .filter((r) => r.studentId === live.me.id)
    .sort(byUrgency);
  if (!rows.length) return null;
  return (
    <section id="resume-reviews">
      <h2>Résumé reviews</h2>
      <div className="grid">
        {rows.map((review) => (
          <Feedback key={String(review.id)} review={review} />
        ))}
      </div>
    </section>
  );
}

function Feedback({ review }: { review: ResumeReview }) {
  const now = useNow();
  const withdraw = useReducer(reducers.withdrawResumeReview);
  const { busy, error, run } = useAction();
  const { nameOf } = useMember();
  const status = review.status.tag;
  const name = nameOf(review.mentorId);
  return (
    <div className="pane">
      <PersonLink id={review.mentorId} />
      <small>You asked: {review.question}</small>
      {status === "Waiting" && (
        <>
          <p>
            {name} has your résumé. Sent {showSoon(review.createdAt, now)}.
          </p>
          <Sure
            yes="Yes, take it back"
            warning={name + " won't be able to read it anymore."}
            busy={busy}
            go={() =>
              void run(
                () => withdraw({ reviewId: review.id }),
                () => say("Request taken back."),
              )
            }
          >
            Take back
          </Sure>
        </>
      )}
      {status === "Declined" && (
        <p>{name} can't review it right now. Try another mentor.</p>
      )}
      {status === "Answered" && (
        <>
          <p className="written">{review.feedback}</p>
          <Report kind="ResumeReview" id={review.id} />
        </>
      )}
      <Problem text={error} />
    </div>
  );
}

export function MentorResumeReviews() {
  const live = useMember();
  const now = useNow();
  const picked = useQuery().id("item");
  const rows = live.resumeReviews
    .filter((r) => r.mentorId === live.me.id)
    // A link to one request puts it on top.
    .sort(
      (a, b) =>
        Number(b.id === picked) - Number(a.id === picked) || byUrgency(a, b),
    );
  const waiting = rows.filter((r) => r.status.tag === "Waiting");
  const answered = rows.filter((r) => r.status.tag === "Answered");
  return (
    <div className="stack">
      {waiting.map((review) => (
        <Read key={String(review.id)} review={review} />
      ))}
      {!waiting.length && (
        <p className="blank">
          No résumés to read. When a student sends you one, it shows up here.
        </p>
      )}
      {answered.length > 0 && (
        <section className="mh-card">
          <h2>Answered</h2>
          {answered.map((r) => (
            <article key={String(r.id)}>
              <b>{live.nameOf(r.studentId)}</b>
              <small>
                {r.question} · {showSoon(r.answeredAt ?? r.createdAt, now)}
              </small>
              <p className="written">{r.feedback}</p>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function Read({ review }: { review: ResumeReview }) {
  const { nameOf } = useMember();
  const answer = useReducer(reducers.answerResumeReview);
  const decline = useReducer(reducers.declineResumeReview);
  const { busy, error, run } = useAction();
  const [feedback, setFeedback] = useState("");
  const name = nameOf(review.studentId);
  const reviewId = review.id;
  return (
    <section className="mh-card resume-review">
      <div>
        <h2>
          <PersonLink id={review.studentId} />
        </h2>
        <p>{review.question}</p>
        <Report kind="ResumeReview" id={reviewId} />
      </div>
      <div
        className="written resume-text"
        role="region"
        aria-label={name + "'s résumé"}
        tabIndex={0}
      >
        {review.resumeText}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            () => answer({ reviewId, feedback }),
            () => say("Feedback sent to " + name + "."),
          );
        }}
      >
        <label>
          Your feedback
          <textarea
            rows={8}
            required
            minLength={20}
            maxLength={4000}
            value={feedback}
            placeholder="What works, what to change, and what to do first"
            onChange={(e) => setFeedback(e.target.value)}
          />
        </label>
        <Problem text={error} />
        <div className="flex">
          <button className="dark" disabled={busy}>
            Send feedback
          </button>
          <Sure
            yes="Yes, decline"
            warning="The résumé is erased from your account."
            busy={busy}
            go={() =>
              void run(
                () => decline({ reviewId }),
                () => say("Request declined."),
              )
            }
          >
            Decline
          </Sure>
        </div>
      </form>
    </section>
  );
}
