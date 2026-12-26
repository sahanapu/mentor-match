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
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void run(
          () =>
            review({
              bookingId: booking.id,
              rating: Number(form.get("stars")),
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
      <label>
        Rating
        <select name="stars">
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n} aria-label={n + " stars"}>
              {"★".repeat(n)}
            </option>
          ))}
        </select>
      </label>
      <label>
        How did it go?
        <textarea name="review" rows={4} required maxLength={1000} />
      </label>
      <label className="check">
        <input type="checkbox" name="private" />
        Only show this to {name}
      </label>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        Post review
      </button>
    </form>
  );
}
