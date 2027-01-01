import { useState } from "react";
import { Star } from "lucide-react";
import { inappropriate, moderationMessage } from "../lib/moderation";
import { showTime } from "../lib/time";
import "./review-form.css";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Booking } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { otherPerson } from "../lib/people";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";

export function ReviewForm({
  booking,
  done,
}: {
  booking: Booking;
  done: () => void;
}) {
  const live = useMember();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const flagged = inappropriate(comment);
  const review = useReducer(reducers.leaveReview);
  const { busy, error, run } = useAction();
  const name = live.nameOf(otherPerson(booking, live.me.id));
  const already = live.reviews.some(
    (r) => r.bookingId === booking.id && r.reviewerId === live.me.id,
  );
  if (booking.status.tag !== "Completed" || already)
    return (
      <>
        <h2>
          {already ? "Thanks for your review" : "This session was cancelled"}
        </h2>
        <button className="dark" onClick={done}>
          Done
        </button>
      </>
    );
  const threads = new Set([
    ...live.requests
      .filter(
        (r) =>
          r.studentId === booking.studentId && r.mentorId === booking.mentorId,
      )
      .map((r) => r.id),
    ...live.directChats
      .filter(
        (c) =>
          c.studentId === booking.studentId && c.mentorId === booking.mentorId,
      )
      .map((c) => (1n << 63n) | c.id),
  ]);
  const mentorship = live.requests.find((r) => r.id === booking.requestId);
  // An ended mentorship has no open chat, so there is no message left to ask for.
  const canWrite = !mentorship || mentorship.status.tag === "Accepted";
  if (
    canWrite &&
    !live.messages.some(
      (m) => m.senderId === live.me.id && threads.has(m.requestId),
    )
  )
    return (
      <>
        <h2>Review {name}</h2>
        <p>Send {name} a message before leaving a review.</p>
        <a
          className="dark"
          href={
            live.me.id === booking.studentId
              ? "/centers/conferences?tab=messages&direct=" + booking.mentorId
              : "/dashboard?tab=messages&with=" + booking.requestId
          }
        >
          Open messages
        </a>
      </>
    );
  return (
    <form
      className="session-review"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void run(
          () =>
            review({
              bookingId: booking.id,
              rating,
              comment: String(form.get("review")),
              visibility: {
                tag: form.get("private") ? "Private" : "Public",
              },
            }),
          () => {
            say("Review posted.");
            done();
          },
        );
      }}
    >
      <h2>Review {name}</h2>
      <small>
        {booking.topic} · {showTime(booking.startsAt)}
      </small>
      <div className="review-stars" role="group" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={n + " stars"}
            aria-pressed={rating === n}
            onClick={() => setRating(n)}
          >
            <Star
              size={30}
              fill={rating >= n ? "#f6b638" : "none"}
              stroke={rating >= n ? "#ae6904" : "#757789"}
            />
          </button>
        ))}
      </div>
      <label>
        How did your session go?
        <textarea
          name="review"
          rows={4}
          required
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What helped you most? What could improve?"
        />
      </label>
      <small>{comment.length} / 1,000</small>
      <label className="check">
        <input type="checkbox" name="private" />
        Private feedback for {name}
      </label>
      <Problem text={flagged ? moderationMessage : error} />
      <button
        className="dark"
        disabled={busy || flagged || !rating || !comment.trim()}
      >
        Post review
      </button>
    </form>
  );
}
