import { Modal } from "../ui/Modal";
import { ReviewForm } from "./ReviewForm";
import { useId, useState, type ReactNode } from "react";
import { Star } from "lucide-react";
/** Reviews and badges, as they appear on every profile. */
import type { Review } from "../module_bindings/types";
import { useMember } from "../lib/live";
import { ms, showDay } from "../lib/time";
import { PersonLink } from "../ui/PersonLink";
import { Report } from "../ui/Report";

export function ReviewText({ review }: { review: Review }) {
  const { me } = useMember();
  return (
    <div>
      <p>
        <RatingStars rating={review.rating} /> {review.comment}
      </p>
      <small>
        <PersonLink id={review.reviewerId} /> · {showDay(review.createdAt)}
        {review.visibility.tag === "Private" && " · Only you two"}
      </small>
      {review.reviewerId !== me.id && <Report kind="Review" id={review.id} />}
    </div>
  );
}

export function Reviews({ of }: { of: bigint }) {
  const live = useMember();
  const [writing, setWriting] = useState(false);
  const session = live.bookings
    .filter(
      (b) =>
        b.status.tag === "Completed" &&
        b.mentorId === of &&
        b.studentId === live.me.id &&
        !live.reviews.some(
          (r) => r.bookingId === b.id && r.reviewerId === live.me.id,
        ),
    )
    .sort((a, b) => ms(b.endsAt) - ms(a.endsAt))[0];
  const reviews = live.reviews
    .filter((r) => r.revieweeId === of)
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  return (
    <>
      {session && (
        <button className="dark" onClick={() => setWriting(true)}>
          Write a review
        </button>
      )}
      {writing && session && (
        <Modal close={() => setWriting(false)}>
          <ReviewForm booking={session} done={() => setWriting(false)} />
        </Modal>
      )}
      <ReviewList
        key={String(of)}
        entries={reviews.map((review) => (
          <ReviewText key={String(review.id)} review={review} />
        ))}
      />
    </>
  );
}

export function ReviewList({ entries }: { entries: ReactNode[] }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <>
      <h2>Reviews ({entries.length})</h2>
      <div id={id} className="review-list">
        {entries.slice(0, expanded ? undefined : 2)}
      </div>
      {!entries.length && <p>No session reviews yet.</p>}
      {entries.length > 2 && (
        <button
          type="button"
          className="review-more"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? "See fewer reviews"
            : `See more reviews (${entries.length - 2})`}
        </button>
      )}
    </>
  );
}

/** Earned in workshops and competitions. Shows nothing for someone without any. */
export function Badges({ of }: { of: bigint }) {
  const live = useMember();
  const badges = live.badges.filter((b) => b.userId === of);
  if (!badges.length) return null;
  return (
    <>
      <h2>Badges</h2>
      <div className="flex">
        {badges.map((badge) => (
          <span className="tag" key={String(badge.id)}>
            {badge.label}
          </span>
        ))}
      </div>
    </>
  );
}

export function RatingStars({ rating }: { rating: number }) {
  const gradient = useId();
  const partial = rating % 1;
  return (
    <span
      role="img"
      className="rating-stars"
      aria-label={rating + " out of 5 stars"}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          fill={
            n <= rating
              ? "#e4a11c"
              : n - 1 < rating
                ? `url(#${gradient})`
                : "#ded9d4"
          }
          stroke="none"
        >
          {n - 1 < rating && rating < n && (
            <defs>
              <linearGradient id={gradient}>
                <stop offset={partial} stopColor="#e4a11c" />
                <stop offset={partial} stopColor="#ded9d4" />
              </linearGradient>
            </defs>
          )}
        </Star>
      ))}
    </span>
  );
}
