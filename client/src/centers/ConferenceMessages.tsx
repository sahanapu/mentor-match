import { useState, useEffect, useRef } from "react";
import { Search, Info, Send, CalendarDays, SquarePen } from "lucide-react";
import { useMember } from "../lib/live";
import { Go, useQuery } from "../lib/query";
import { otherPerson } from "../lib/people";
import { Thread } from "../ui/Thread";
import { demoMentors } from "./demos";

const starters: Record<string, string[]> = {
  "demo-1": [
    "How’s the portfolio coming along?",
    "I’ve narrowed it down to two projects. Should I include the early sketches?",
    "Yes, especially the checkout flow. Show me what changed after your first usability test.",
  ],
  "demo-3": [
    "Did you finish cleaning the survey data?",
    "Yes! There are a few outliers in the last group.",
    "Keep them in for now. Bring both charts so we can compare the scales.",
  ],
  "demo-11": [
    "Have you drafted the interview guide?",
    "I have six questions so far.",
    "Let’s start with the last time someone used the product. That usually gets a good story.",
  ],
  "demo-5": ["Can you send a clip of the gripper test before our session?"],
  "demo-2": ["Try the logo in black and white before we choose a palette."],
};
const people: Record<string, { name: string; field: string; photo: string }> = {
  alex: { name: "Alex Morgan", field: "Mentor", photo: "/mentor0.jpg" },
  jordan: { name: "Jordan Lee", field: "Mentor", photo: "/mentor1.jpg" },
  maya: { name: "Maya Patel", field: "Mentor", photo: "/mentor2.jpg" },
  ...demoMentors,
};
function saved(storage: string): string[] {
  return JSON.parse(localStorage.getItem(storage) ?? "[]");
}
function Avatar({ name, photo }: { name: string; photo?: string }) {
  const [failed, set] = useState(false);
  return photo && !failed ? (
    <img className="mail-face" src={photo} alt="" onError={() => set(true)} />
  ) : (
    <span className="mail-face">{name.slice(0, 1)}</span>
  );
}
export function ConferenceMessages({ compact = false }: { compact?: boolean }) {
  const [picked, pick] = useState("");
  const live = useMember(),
    query = useQuery(),
    sample = query.get("sample"),
    prefix = "atria-chat-" + live.me.id + "-";
  const [search, find] = useState(""),
    [filter, setFilter] = useState("All"),
    [info, toggle] = useState(() => window.innerWidth > 1190);
  const [, refresh] = useState(0);
  const mentor = live.role === "Mentor";
  const contact = query.id("direct");
  const direct = live.directChats.map((c) => ({
    ...c,
    id: (1n << 63n) | c.id,
    status: { tag: "Direct" as const },
  }));
  if (
    !compact &&
    live.role === "Student" &&
    contact &&
    live.profileOf(contact)?.role.tag === "Mentor" &&
    !direct.some((c) => c.mentorId === contact)
  ) {
    direct.push({
      id: 0n,
      mentorId: contact,
      studentId: live.me.id,
      status: { tag: "Direct" },
    });
  }
  const chats = [
    ...live.requests.filter((r) =>
      ["Accepted", "Ended"].includes(r.status.tag),
    ),
    ...direct,
  ]
    .map((r) => {
      const id = otherPerson(r, live.me.id),
        p = live.profileOf(id);
      const history = live.messages
        .filter((m) => m.requestId === r.id)
        .sort((a, b) => Number(b.id - a.id));
      const last = history[0];
      return {
        key: String(r.id),
        request: r,
        name: live.nameOf(id),
        photo: p?.photoUrl,
        field: p?.field,
        history: history.map((m) => m.body),
        preview: last?.body || "Start a conversation",
        time: last?.sentAt.toDate(),
      };
    })
    .sort((a, b) => (b.time?.getTime() || 0) - (a.time?.getTime() || 0));
  const demos = Object.keys(people)
    .filter(
      (k) => k === sample || starters[k] || localStorage.getItem(prefix + k),
    )
    .map((k) => ({
      ...people[k],
      key: k,
      request: undefined,
      time: undefined,
      history: [...(starters[k] ?? []), ...saved(prefix + k)],
      preview:
        saved(prefix + k).at(-1) ??
        starters[k]?.at(-1) ??
        "Start a conversation",
    }));
  const rows = [...chats, ...demos];
  // Keep an incoming message from switching the recipient of an open draft.
  useEffect(() => {
    if (!picked && chats.length && !sample && !contact && !query.get("with"))
      pick(chats[0].key);
  }, [picked, chats, sample, contact, query]);
  const current =
    (!compact && contact
      ? chats.find(
          (c) =>
            c.request.status.tag === "Direct" && c.request.mentorId === contact,
        )
      : undefined) ??
    rows.find(
      (c) =>
        c.key === (compact ? picked : sample || query.get("with") || picked),
    ) ??
    rows[0];
  const term = search.trim().toLowerCase();
  const visible = rows.filter(
    (c) =>
      (filter === "All" || (filter === "Live") === !!c.request) &&
      [c.name, c.field, ...c.history].some((text) =>
        text?.toLowerCase().includes(term),
      ),
  );
  if (
    !compact &&
    (contact || query.get("with")) &&
    (!current.request ||
      (contact
        ? current.request.status.tag !== "Direct" ||
          current.request.mentorId !== contact
        : current.key !== query.get("with")))
  )
    return (
      <p role="status">
        This conversation is unavailable.{" "}
        <Go to={{ tab: "messages" }}>Open inbox</Go>
      </p>
    );
  const thread = current.request ? (
    <Thread
      key={current.key}
      recipientId={
        current.request.status.tag === "Direct"
          ? otherPerson(current.request, live.me.id)
          : undefined
      }
      requestId={current.request.id}
      closed={current.request.status.tag === "Ended"}
    />
  ) : (
    <DemoChat
      key={current.key}
      storage={prefix + current.key}
      initial={starters[current.key] ?? []}
      changed={() => refresh((n) => n + 1)}
    />
  );
  if (compact)
    return (
      <div className="quick-messages">
        <div className="quick-contact">
          <Avatar key={current.key} name={current.name} photo={current.photo} />
          <select
            aria-label="Conversation"
            value={current.key}
            onChange={(e) => pick(e.target.value)}
          >
            {rows.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name}
                {c.request
                  ? c.request.status.tag === "Ended"
                    ? " · Closed"
                    : ""
                  : " · Demo"}
              </option>
            ))}
          </select>
        </div>
        {!current.request && <small>Demo · Saved on this device</small>}
        {thread}
        <a
          href={
            "/centers/conferences?tab=messages&" +
            (current.request ? "with=" : "sample=") +
            current.key
          }
        >
          Open full inbox →
        </a>
      </div>
    );
  return (
    <div className={"conference-mailbox" + (info ? " expanded" : "")}>
      <nav aria-label="Conversations">
        <div className="mail-head">
          <strong>Inbox</strong>
          {!mentor && (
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
          {["All", "Live", "Demo"].map((t) => (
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
              to={
                c.request
                  ? c.request.id === 0n
                    ? { tab: "messages", direct: c.request.mentorId }
                    : { tab: "messages", with: c.request.id }
                  : { tab: "messages", sample: c.key }
              }
            >
              <Avatar name={c.name} photo={c.photo} />
              <div>
                <b>{c.name}</b>
                <small>
                  {(term &&
                    c.history.find((body) =>
                      body.toLowerCase().includes(term),
                    )) ||
                    c.preview}
                </small>
              </div>
              <small>
                {c.request
                  ? c.time?.toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })
                  : "Demo"}
              </small>
            </Go>
          ))}
          {!visible.length && <p>No matching conversations.</p>}
        </div>
      </nav>
      <section>
        <div className="mail-head">
          <Avatar key={current.key} name={current.name} photo={current.photo} />
          <div>
            <b>{current.name}</b>
            <small>
              {current.request
                ? current.request.status.tag === "Ended"
                  ? "Closed conversation"
                  : "Connected"
                : "Demo · Saved on this device"}
            </small>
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
          <Avatar key={current.key} name={current.name} photo={current.photo} />
          <b>{current.name}</b>
          <small>{current.field}</small>
          <hr />
          {!mentor &&
            (current.request ? (
              current.request.status.tag === "Accepted" && (
                <Go to={{ tab: "schedule", with: current.request.id }}>
                  Schedule a meeting →
                </Go>
              )
            ) : (
              <a href={"/centers/mentorship?sample=" + current.key}>
                View profile →
              </a>
            ))}
          {!mentor && <Go to={{ tab: "meetings" }}>Weekly calendar →</Go>}
          {mentor &&
            current.request &&
            current.request.status.tag !== "Direct" && (
              <a href={"/centers/mentorship?with=" + current.request.id}>
                Mentorship details →
              </a>
            )}
        </aside>
      )}
    </div>
  );
}
function DemoChat({
  storage,
  initial,
  changed,
}: {
  storage: string;
  initial: string[];
  changed: () => void;
}) {
  const [draft, setDraft] = useState("");
  const messages = saved(storage);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages.length]);
  return (
    <div className="thread">
      <div className="bubbles" role="log" ref={list}>
        <small>Demo conversation</small>
        {[...initial, ...messages].map((text, i) => (
          <div
            key={i}
            className={"bubble" + (i >= initial.length || i % 2 ? " mine" : "")}
          >
            <p>{text}</p>
          </div>
        ))}
      </div>
      <form
        className="write"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          localStorage.setItem(
            storage,
            JSON.stringify([...messages, draft.trim()]),
          );
          changed();
          setDraft("");
        }}
      >
        <input
          aria-label="Message"
          placeholder="Write a message…"
          value={draft}
          maxLength={2000}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button aria-label="Send" disabled={!draft.trim()}>
          <Send size={17} />
        </button>
      </form>
    </div>
  );
}
