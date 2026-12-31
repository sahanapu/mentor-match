/** The first page of the mentor dashboard: what needs an answer, what is next, and how it is going. */
import { useMember, useNow } from "../lib/live";
import { Go } from "../lib/query";
import { ms, showTime } from "../lib/time";
import { AnswerRequest } from "../centers/AnswerRequest";
import { ReviewText } from "../centers/Reviews";
import { ActivityChart } from "./ActivityChart";

export function MentorOverview() {
  const live = useMember();
  const now = useNow();
  const id = live.me.id;
  const requests = live.requests.filter((r) => r.mentorId === id);
  const sessions = live.bookings.filter((b) => b.mentorId === id);
  const reviews = live.reviews
    .filter((r) => r.revieweeId === id)
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  const times = sessions.filter(
    (b) => b.status.tag === "Proposed" && live.studentSent(b.id),
  );
  // Asking for a time also makes a request. Answering the time answers both.
  const pending = requests.filter(
    (r) =>
      r.status.tag === "Pending" && !times.some((b) => b.requestId === r.id),
  );
  const resumes = live.resumeReviews.filter(
    (r) => r.mentorId === id && r.status.tag === "Waiting",
  );
  const upcoming = sessions
    .filter((b) => b.status.tag === "Scheduled" && ms(b.endsAt) > now)
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
  const done = sessions.filter((b) => b.status.tag === "Completed");
  const rating = live.profile.avgRatingX10 / 10;
  const stats = [
    ["Students", requests.filter((r) => r.status.tag === "Accepted").length],
    ["Sessions completed", done.length],
    ["Average rating", rating ? rating.toFixed(1) + " of 5" : "No reviews yet"],
  ];
  return (
    <div className="mh-overview">
      <section className="mh-card">
        <h2>Waiting for you</h2>
        {times.map((b) => (
          <article key={String(b.id)}>
            <b>{live.nameOf(b.studentId)} asked to meet</b>
            <p>
              {b.topic} · {showTime(b.startsAt)}
            </p>
            <Go className="textLink" to={{ tab: "meetings", item: b.id }}>
              Answer
            </Go>
          </article>
        ))}
        {pending.map((r) => (
          <article key={String(r.id)}>
            <b>{live.nameOf(r.studentId)} asked for mentorship</b>
            {r.projectSummary && <p>{r.projectSummary}</p>}
            <p className="written">{r.note}</p>
            <AnswerRequest request={r} />
          </article>
        ))}
        {resumes.map((r) => (
          <article key={String(r.id)}>
            <b>{live.nameOf(r.studentId)} asked you to read their résumé</b>
            <p>{r.question}</p>
            <Go className="textLink" to={{ tab: "resumes", item: r.id }}>
              Read it
            </Go>
          </article>
        ))}
        {!pending.length && !times.length && !resumes.length && (
          <p>Nothing right now.</p>
        )}
      </section>
      <section className="mh-card">
        <h2>Next sessions</h2>
        {upcoming.slice(0, 4).map((b) => (
          <article key={String(b.id)}>
            <b>{b.topic}</b>
            <p>
              {live.nameOf(b.studentId)} · {showTime(b.startsAt)}
            </p>
            <Go className="textLink" to={{ tab: "meetings", item: b.id }}>
              Open session
            </Go>
          </article>
        ))}
        {!upcoming.length && (
          <p>
            Nothing scheduled.{" "}
            <Go className="textLink" to={{ tab: "availability" }}>
              Set your hours
            </Go>
          </p>
        )}
      </section>
      <dl className="mh-stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ActivityChart
        now={now}
        series={{
          "Sessions completed": done.map((b) => ms(b.startsAt)),
          "Requests received": requests
            .filter((r) => !r.invited)
            .map((r) => ms(r.createdAt)),
          "Messages sent": live.messages
            .filter((m) => m.senderId === id)
            .map((m) => ms(m.sentAt)),
        }}
      />
      <section className="mh-card">
        <h2>Latest reviews</h2>
        {reviews.slice(0, 3).map((review) => (
          <article key={String(review.id)}>
            <ReviewText review={review} />
          </article>
        ))}
        {!reviews.length && (
          <p>Students can review you after a session ends.</p>
        )}
      </section>
    </div>
  );
}
