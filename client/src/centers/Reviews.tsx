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
        <span aria-label={review.rating + " out of 5 stars"}>
          {"★".repeat(review.rating)}
        </span>{" "}
        {review.comment}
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
  const reviews = live.reviews
    .filter((r) => r.revieweeId === of)
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  return (
    <>
      <h2>Reviews ({reviews.length})</h2>
      {reviews.map((review) => (
        <ReviewText key={String(review.id)} review={review} />
      ))}
      {!reviews.length && <p>No session reviews yet.</p>}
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
