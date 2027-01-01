/** One session in a list, and the actions that the session's own page shares with it. */
import { useState } from "react";
import { Video } from "lucide-react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Booking } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { googleLink } from "../lib/calendar";
import { useMember, useNow } from "../lib/live";
import { otherPerson } from "../lib/people";
import { Go } from "../lib/query";
import { DAY, ms, showClock, showTime } from "../lib/time";
import { say } from "../lib/toast";
import { Avatar } from "../ui/Avatar";
import { Modal } from "../ui/Modal";
import { Problem } from "../ui/Problem";
import { ReviewForm } from "./ReviewForm";
import { Room } from "./Room";

export const sessionPage = (id: bigint) => "/centers/conferences?item=" + id;

export const modeLabel = (b: Booking) =>
  b.mode.tag === "Video" ? "Video call" : "Text chat";

/** The window that is open over the page: the call or chat, or the review after it. */
export type SessionView = { kind: "call" | "review"; id: bigint };

export function SessionWindow({
  view,
  setView,
}: {
  view?: SessionView;
  setView: (view?: SessionView) => void;
}) {
  const live = useMember();
  const booking = live.bookings.find((b) => b.id === view?.id);
  if (!view || !booking) return null;
  const close = () => setView(undefined);
  return (
    <Modal key={view.kind} close={close}>
      {view.kind === "call" ? (
        <Room
          leave={close}
          booking={booking}
          finished={() => setView({ kind: "review", id: booking.id })}
        />
      ) : (
        <ReviewForm booking={booking} done={close} />
      )}
    </Modal>
  );
}

export function JoinButton({
  booking,
  join,
}: {
  booking: Booking;
  join: () => void;
}) {
  if (booking.mode.tag === "Video")
    return (
      <a
        className="dark"
        target="_blank"
        rel="noopener"
        href={"/meeting?item=" + booking.id}
      >
        Join call <Video />
      </a>
    );
  return (
    <button className="dark" onClick={join}>
      Open chat
    </button>
  );
}

/** Cancel, after asking once more. A session that already started can only be finished. */
export function CancelSession({ booking: b }: { booking: Booking }) {
  const now = useNow();
  const cancel = useReducer(reducers.cancelBooking);
  const { busy, error, run } = useAction();
  const [sure, setSure] = useState(false);
  if (ms(b.startsAt) <= now) return null;
  const soon = ms(b.startsAt) - now < DAY;
  return (
    <>
      {sure ? (
        <div className="flex">
          <button
            disabled={busy}
            onClick={() =>
              void run(
                () => cancel({ bookingId: b.id }),
                () => say("Session cancelled."),
              )
            }
          >
            Yes, cancel it
          </button>
          <button onClick={() => setSure(false)}>Keep it</button>
        </div>
      ) : (
        <button className="quiet" onClick={() => setSure(true)}>
          {soon ? "Can't make it? Cancel" : "Cancel session"}
        </button>
      )}
      <Problem text={error} />
    </>
  );
}

/** Answer a suggested time. Whoever suggested it can only take it back. */
export function AnswerProposal({ booking: b }: { booking: Booking }) {
  const live = useMember();
  const passed = ms(b.startsAt) <= useNow();
  const respond = useReducer(reducers.respondProposal);
  const cancel = useReducer(reducers.cancelBooking);
  const { busy, error, run } = useAction();
  const answer = (accept: boolean) =>
    void run(
      () => respond({ bookingId: b.id, accept }),
      () => say(accept ? "Session booked." : "Time declined."),
    );
  return (
    <>
      {passed && <small>This time passed without an answer.</small>}
      {(live.studentSent(b.id) ? b.studentId : b.mentorId) === live.me.id ? (
        <button
          disabled={busy}
          onClick={() =>
            void run(
              () => cancel({ bookingId: b.id }),
              () => say("Proposal taken back."),
            )
          }
        >
          Take back
        </button>
      ) : (
        <div className="flex">
          {!passed && (
            <button
              className="dark"
              disabled={busy}
              onClick={() => answer(true)}
            >
              Approve meeting
            </button>
          )}
          <button disabled={busy} onClick={() => answer(false)}>
            {passed ? "Clear it" : "Decline"}
          </button>
        </div>
      )}
      <Problem text={error} />
    </>
  );
}

export function SessionCard({
  booking: b,
  join,
  review,
  mentorDashboard = false,
}: {
  booking: Booking;
  join: () => void;
  review: () => void;
  mentorDashboard?: boolean;
}) {
  const live = useMember();
  const now = useNow();
  const other = otherPerson(b, live.me.id);
  const name = live.nameOf(other);
  const mine = live.reviews.find(
    (r) => r.bookingId === b.id && r.reviewerId === live.me.id,
  );
  const status = b.status.tag;
  return (
    <div className="pane">
      <div className="flex">
        <Avatar name={name} photo={live.profileOf(other)?.photoUrl} />
        {name}
      </div>
      <h2>{b.topic}</h2>
      <p>
        {showTime(b.startsAt)} to {showClock(b.endsAt)}
        {"\n"}
        {modeLabel(b)}
      </p>
      {status === "Scheduled" && (
        <>
          {ms(b.endsAt) < now && (
            <small>This time has passed. Open it to finish up.</small>
          )}
          <a
            className="textLink"
            target="_blank"
            rel="noreferrer"
            href={googleLink(b, name, location.origin + sessionPage(b.id))}
          >
            Add to Google Calendar
          </a>
          <JoinButton booking={b} join={join} />
        </>
      )}
      {status === "Proposed" && <AnswerProposal booking={b} />}
      {status === "Cancelled" && <small>Cancelled</small>}
      {status === "Completed" &&
        (mine ? (
          <p>
            ★ {mine.rating} · {mine.comment}
          </p>
        ) : (
          <button onClick={review}>Review session</button>
        ))}
      <Go
        className="textLink"
        to={mentorDashboard ? { tab: "meetings", item: b.id } : { item: b.id }}
      >
        Session details
      </Go>
      {status === "Scheduled" && <CancelSession booking={b} />}
    </div>
  );
}
