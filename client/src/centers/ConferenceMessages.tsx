/** The inbox: every mentorship chat and direct chat, live for both people. */
import { useEffect, useState } from "react";
import { Search, Info, CalendarDays, SquarePen } from "lucide-react";
import { chats } from "../lib/chats";
import { useMember } from "../lib/live";
import { Go, useQuery } from "../lib/query";
import { initialsOf } from "../ui/Avatar";
import { PersonLink } from "../ui/PersonLink";
import { Thread } from "../ui/Thread";

const labels = {
  Accepted: "Mentorship",
  Direct: "Direct message",
  Ended: "Closed conversation",
};

function Face({ name, photo }: { name: string; photo?: string }) {
  const [broken, setBroken] = useState("");
  return photo && photo !== broken ? (
    <img
      className="mail-face"
      src={photo}
      alt=""
      onError={() => setBroken(photo)}
    />
  ) : (
    <span className="mail-face initials">{initialsOf(name)}</span>
  );
}

export function ConferenceMessages({ compact = false }: { compact?: boolean }) {
  const live = useMember();
  const query = useQuery();
  const [picked, pick] = useState("");
  const [search, find] = useState("");
  const [filter, setFilter] = useState("All");
  const [info, toggle] = useState(false);
  const mentor = live.role === "Mentor";
  // Links to one conversation: `with` is its id, `direct` is a mentor to write to.
  const wanted = compact ? "" : query.get("with");
  const contact = compact ? undefined : query.id("direct");
  const list = chats(live);
  if (
    live.role === "Student" &&
    contact !== undefined &&
    live.profileOf(contact)?.role.tag === "Mentor" &&
    !list.some((c) => c.kind === "Direct" && c.other === contact)
  )
    // The server makes this chat when the first message is sent.
    list.unshift({ id: 0n, other: contact, kind: "Direct", unread: false });
  const rows = list.map((chat) => {
    const person = live.profileOf(chat.other);
    return {
      ...chat,
      key: String(chat.id),
      name: live.nameOf(chat.other),
      photo: person?.photoUrl,
      field: person?.field ?? "",
      to:
        chat.id === 0n
          ? { tab: "messages", direct: chat.other }
          : { tab: "messages", with: chat.id },
    };
  });
  // Keep an incoming message from switching the recipient of an open draft.
  const first = rows[0]?.key;
  useEffect(() => {
    if (!picked && first && !wanted && contact === undefined) pick(first);
  }, [picked, first, wanted, contact]);
  const current =
    contact !== undefined
      ? rows.find((c) => c.kind === "Direct" && c.other === contact)
      : wanted
        ? rows.find((c) => c.key === wanted)
        : (rows.find((c) => c.key === picked) ?? rows[0]);

  if (!current && (wanted || contact !== undefined))
    return (
      <p role="status">
        This conversation is unavailable.{" "}
        <Go to={{ tab: "messages" }}>Open inbox</Go>
      </p>
    );
  if (!current)
    return (
      <div className="blank">
        <p>
          {mentor
            ? "No messages yet. When a student writes to you, the conversation shows up here."
            : "No messages yet. Open a mentor's profile and choose Message."}
        </p>
        {live.role === "Student" && (
          <a className="textLink" href="/centers/mentorship">
            Find a mentor
          </a>
        )}
      </div>
    );

  const thread = (
    <Thread
      key={current.key}
      requestId={current.id}
      recipientId={current.kind === "Direct" ? current.other : undefined}
      closed={current.kind === "Ended"}
    />
  );
  if (compact)
    return (
      <div className="quick-messages">
        <div className="quick-contact">
          <Face name={current.name} photo={current.photo} />
          <select
            aria-label="Conversation"
            value={current.key}
            onChange={(e) => pick(e.target.value)}
          >
            {rows.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name}
                {c.unread && c !== current ? " · New" : ""}
                {c.kind === "Ended" ? " · Closed" : ""}
              </option>
            ))}
          </select>
        </div>
        {thread}
        <a href={"/centers/conferences?tab=messages&with=" + current.key}>
          Open full inbox
        </a>
      </div>
    );

  const term = search.trim().toLowerCase();
  const matching = (id: bigint) =>
    term
      ? live.messages.find(
          (m) => m.requestId === id && m.body.toLowerCase().includes(term),
        )?.body
      : undefined;
  const visible = rows.filter(
    (c) =>
      // Opening a chat reads it, so the open one stays in the Unread list.
      (filter === "All" || c.unread || c === current) &&
      (!term ||
        (c.name + " " + c.field).toLowerCase().includes(term) ||
        matching(c.id)),
  );
  return (
    <div className={"conference-mailbox" + (info ? " expanded" : "")}>
      <nav aria-label="Conversations">
        <div className="mail-head">
          <strong>Inbox</strong>
          {live.role === "Student" && (
            <a href="/centers/mentorship" aria-label="Find a mentor">
              <SquarePen size={17} />
            </a>
          )}
        </div>
        <div className="conference-mail-search" role="search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search conversations"
            placeholder="Search messages"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </div>
        <div className="mail-tabs">
          {["All", "Unread"].map((t) => (
            <button
              key={t}
              aria-pressed={filter === t}
              onClick={() => setFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="mail-list">
          {visible.map((c) => (
            <Go
              key={c.key}
              aria-current={c === current ? "page" : undefined}
              to={c.to}
            >
              <Face name={c.name} photo={c.photo} />
              <div>
                <b>{c.name}</b>
                <small>
                  {matching(c.id) ??
                    (c.last
                      ? (c.last.senderId === live.me.id ? "You: " : "") +
                        c.last.body
                      : "Start a conversation")}
                </small>
              </div>
              <small>
                {c.unread && c !== current && (
                  <i className="dot" role="img" aria-label="New" />
                )}{" "}
                {c.last?.sentAt.toDate().toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </small>
            </Go>
          ))}
          {!visible.length && <p>No matching conversations.</p>}
        </div>
      </nav>
      <section>
        <div className="mail-head">
          <Face name={current.name} photo={current.photo} />
          <div>
            <b>{current.name}</b>
            <small>{labels[current.kind]}</small>
          </div>
          {!mentor && (
            <Go aria-label="View meetings" to={{ tab: "meetings" }}>
              <CalendarDays size={19} />
            </Go>
          )}
          <button
            aria-label="Conversation details"
            aria-expanded={info}
            onClick={() => toggle(!info)}
          >
            <Info size={19} />
          </button>
        </div>
        {thread}
      </section>
      {info && (
        <aside>
          <div className="mail-head">
            <strong>Contact details</strong>
          </div>
          <Face name={current.name} photo={current.photo} />
          <b>
            <PersonLink id={current.other} />
          </b>
          <small>{current.field}</small>
          <hr />
          {!mentor && current.kind === "Accepted" && (
            <Go to={{ tab: "schedule", with: current.id }}>
              Schedule a meeting
            </Go>
          )}
          {!mentor && <Go to={{ tab: "meetings" }}>Calendar</Go>}
          {mentor && current.kind !== "Direct" && (
            <a href={"/centers/mentorship?with=" + current.id}>
              Mentorship details
            </a>
          )}
        </aside>
      )}
    </div>
  );
}
