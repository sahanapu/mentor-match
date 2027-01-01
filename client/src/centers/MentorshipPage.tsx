/** One mentorship: its sessions, its chat, how it started, and how to end it. */
import { useEffect, useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Booking, MentorRequest } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { chats } from "../lib/chats";
import { useMember, useNow } from "../lib/live";
import { otherPerson } from "../lib/people";
import { Go } from "../lib/query";
import { ms, showDay, showSoon } from "../lib/time";
import { say } from "../lib/toast";
import { Avatar } from "../ui/Avatar";
import { AskResume } from "./AskResume";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Thread } from "../ui/Thread";
import { sessionPage } from "./SessionCard";

const bookLink = (request: MentorRequest) =>
  "/centers/conferences?tab=schedule&with=" + request.id;

const nextSession = (bookings: readonly Booking[], id: bigint, now: number) =>
  bookings
    .filter((b) => b.requestId === id && b.status.tag === "Scheduled")
    .filter((b) => ms(b.endsAt) > now)
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt))[0];

/** The "My mentors" or "My students" tab. */
export function Mentorships() {
  const live = useMember();
  const now = useNow();
  const active = chats(live).flatMap((chat) => {
    const request = live.requests.find((r) => r.id === chat.id);
    return chat.kind === "Accepted" && request ? [{ ...chat, request }] : [];
  });
  const ended = live.requests
    .filter((r) => r.status.tag === "Ended")
    .sort((a, b) => Number(b.id - a.id));
  const mentor = live.role === "Mentor";
  return (
    <>
      <div className="grid">
        {active.map(({ request, other, last, unread }) => {
          const next = nextSession(live.bookings, request.id, now);
          return (
            <div className="pane" key={String(request.id)}>
              <div className="flex">
                <Avatar
                  name={live.nameOf(other)}
                  photo={live.profileOf(other)?.photoUrl}
                />
                <div>
                  <PersonLink id={other} />
                  <small>{live.profileOf(other)?.headline}</small>
                </div>
              </div>
              <p>
                {next
                  ? `${next.topic} · ${showSoon(next.startsAt, now)}`
                  : "No session booked"}
              </p>
              {last && (
                <small>
                  {unread && <i className="dot" role="img" aria-label="New" />}{" "}
                  {last.senderId === live.me.id ? "You: " : ""}
                  {last.body.slice(0, 80)}
                </small>
              )}
              <div className="flex">
                <Go className="dark" to={{ with: request.id }}>
                  Open
                </Go>
                <a className="textLink" href={bookLink(request)}>
                  {mentor ? "Propose a time" : "Book a session"}
                </a>
              </div>
            </div>
          );
        })}
      </div>
      {!active.length && (
        <p className="blank">
          {mentor
            ? "No students yet. When you accept a request, they show up here."
            : "No mentors yet. When someone accepts your request, they show up here."}
        </p>
      )}
      {ended.length > 0 && (
        <div className="pane past">
          <h2>Ended</h2>
          {ended.map((r) => (
            <Go className="row" key={String(r.id)} to={{ with: r.id }}>
              <b>{live.nameOf(otherPerson(r, live.me.id))}</b>
              <small>
                {showDay(r.createdAt)}
                {r.respondedAt && " to " + showDay(r.respondedAt)}
              </small>
            </Go>
          ))}
        </div>
      )}
    </>
  );
}

export function MentorshipPage({ request }: { request: MentorRequest }) {
  const live = useMember();
  const other = otherPerson(request, live.me.id);
  const name = live.nameOf(other);
  const mentor = request.mentorId === live.me.id;
  const active = request.status.tag === "Accepted";
  useEffect(() => {
    document.title = name + " · MentorshipMatch";
  }, [name]);
  return (
    <>
      <Go className="crumb" to={{ tab: "active" }}>
        {mentor ? "My students" : "My mentors"}
      </Go>
      <div className="split mentorship">
        <div className="stack">
          <div className="pane">
            <div className="flex">
              <Avatar name={name} photo={live.profileOf(other)?.photoUrl} />
              <div>
                <h1>
                  <PersonLink id={other} />
                </h1>
                <small>
                  {active || !request.respondedAt
                    ? "Together since " +
                      showDay(request.respondedAt ?? request.createdAt)
                    : "Ended " + showDay(request.respondedAt)}
                </small>
              </div>
            </div>
            {active ? (
              <div className="flex">
                <a className="dark" href={bookLink(request)}>
                  {mentor ? "Propose a time" : "Book a session"}
                </a>
                <AskResume mentorId={other} />
              </div>
            ) : (
              <p>
                This mentorship has ended. You can still read your messages and
                notes.
              </p>
            )}
          </div>
          <Sessions request={request} />
          <div className="pane">
            <h2>How it started</h2>
            {request.projectSummary && (
              <p className="written">Project: {request.projectSummary}</p>
            )}
            <p className="written">{request.note}</p>
          </div>
          {active && <EndMentorship request={request} name={name} />}
        </div>
        <div className="pane">
          <h2>Chat</h2>
          <Thread requestId={request.id} closed={!active} />
        </div>
      </div>
    </>
  );
}

function Sessions({ request }: { request: MentorRequest }) {
  const live = useMember();
  const now = useNow();
  const mine = live.bookings.filter((b) => b.requestId === request.id);
  const isOpen = (b: Booking) =>
    b.status.tag === "Scheduled" || b.status.tag === "Proposed";
  const upcoming = mine
    .filter(isOpen)
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
  const past = mine
    .filter((b) => !isOpen(b))
    .sort((a, b) => ms(b.startsAt) - ms(a.startsAt));
  const labels = {
    Scheduled: "Booked",
    Proposed: "Waiting for an answer",
    Completed: "Finished",
    Cancelled: "Cancelled",
  };
  return (
    <div className="pane">
      <h2>Sessions</h2>
      {[...upcoming, ...past].map((b) => (
        <a className="row" key={String(b.id)} href={sessionPage(b.id)}>
          <b>{b.topic}</b>
          <small>
            {showSoon(b.startsAt, now)} · {labels[b.status.tag]}
            {b.notes && " · Has notes"}
          </small>
        </a>
      ))}
      {!mine.length && <p>No sessions yet.</p>}
    </div>
  );
}

function EndMentorship({
  request,
  name,
}: {
  request: MentorRequest;
  name: string;
}) {
  const end = useReducer(reducers.endMentorship);
  const { busy, error, run } = useAction();
  const [sure, setSure] = useState(false);
  if (!sure)
    return (
      <button className="quiet" onClick={() => setSure(true)}>
        End this mentorship
      </button>
    );
  return (
    <div className="pane">
      <b>End your mentorship with {name}?</b>
      <p>
        The chat closes and sessions that haven't started are cancelled. You
        both keep your old messages and notes.
      </p>
      <div className="flex">
        <button
          disabled={busy}
          onClick={() =>
            void run(
              () => end({ requestId: request.id }),
              () => say("Mentorship ended."),
            )
          }
        >
          Yes, end it
        </button>
        <button onClick={() => setSure(false)}>Keep going</button>
      </div>
      <Problem text={error} />
    </div>
  );
}
