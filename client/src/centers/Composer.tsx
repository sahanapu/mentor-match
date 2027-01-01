import { useState } from "react";
import { useProcedure, useReducer, useTable } from "spacetimedb/react";
import { procedures, reducers, tables } from "../module_bindings";
import { unwrap, useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { firstEmail, mailto } from "../lib/outreach";
import type { Person } from "../lib/people";
import { go, Go, useQuery } from "../lib/query";
import { ms, showDay } from "../lib/time";
import { Problem } from "../ui/Problem";

import { ArrowLeft, Send, Search, Mail } from "lucide-react";
import "./mail.css";

export function Composer({ person }: { person: Person }) {
  const live = useMember();
  const review = useReducer(reducers.submitOutreachReview);
  const revision = useQuery().id("revise");
  const previous = live.drafts.find(
    (d) => d.id === revision && d.professorId === person.id,
  );
  const save = useReducer(reducers.saveDraft);
  const { busy, error, run } = useAction();
  const [to, setTo] = useState(previous?.toEmail ?? person.email);
  const [start] = useState(() =>
    firstEmail(person, {
      name: live.profile.displayName,
      school: live.profile.org,
      interests: live.tagsOf(live.me.id, "Interest"),
      skills: live.tagsOf(live.me.id, "Skill"),
      project: live.detail?.project ?? "",
      goals: live.detail?.careerGoals ?? "",
    }),
  );
  const [subject, setSubject] = useState(previous?.subject ?? start.subject);
  const [body, setBody] = useState(previous?.body ?? start.body);
  return (
    <>
      <Go className="back" to={{ faculty: person.id }}>
        <ArrowLeft />
        Back to {person.name}
      </Go>
      <form
        className="mailbox letter"
        onSubmit={(event) => {
          event.preventDefault();
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const forReview = submitter?.getAttribute("value") === "review";
          void run(
            () =>
              (forReview ? review : save)({
                professorId: person.id,
                toEmail: to,
                subject,
                body,
              }),
            () =>
              go({ tab: "messages", folder: forReview ? "review" : "outbox" }),
          );
        }}
      >
        <h2>Write to {person.name}</h2>
        <label>
          To
          <input
            required
            type="email"
            placeholder="University email address"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <label>
          Subject
          <input
            required
            maxLength={150}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </label>
        <textarea
          aria-label="Message"
          required
          minLength={20}
          maxLength={4000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <Problem text={error} />
        <footer>
          <button className="dark" disabled={busy} value="review">
            <Send />
            {previous
              ? "Send again for review"
              : "Send to MentorshipMatch for review"}
          </button>
          <button disabled={busy} value="save">
            Save to Outbox
          </button>
        </footer>
        <small>
          An admin reads your email before MentorshipMatch sends it, usually
          within 2 days. The professor sees your address, {live.me.email}, and
          replies there. To send it yourself, save it to Outbox.
        </small>
      </form>
    </>
  );
}

export function Mailbox({
  people,
  folder,
}: {
  people: Person[];
  folder: string;
}) {
  const live = useMember();
  const [reviews] = useTable(tables.myOutreachReviews);
  const [queue] = useTable(tables.adminOutreachQueue);
  const withdraw = useReducer(reducers.withdrawOutreachReview);
  const approve = useProcedure(procedures.approveOutreach);
  const reject = useReducer(reducers.rejectOutreach);
  const [reason, setReason] = useState("");
  const [decisions] = useTable(tables.myMailDecisions);
  const opened = useReducer(reducers.markDraftOpened);
  const remove = useReducer(reducers.deleteDraft);
  const { busy, error, run } = useAction();
  const [search, setSearch] = useState("");
  const query = useQuery();
  const admin = folder === "admin";
  const messages = [...(admin ? queue : live.drafts)]
    .map((d) => {
      const review = reviews.find((r) => r.draftId === d.id);
      const name =
        people.find((p) => p.id === d.professorId)?.name || d.toEmail;
      const decision = decisions.find((r) => r.draftId === d.id);
      const status = decision?.reason
        ? "Turned down"
        : decision?.sending
          ? "Sending"
          : admin || (review && !review.sent)
            ? "Awaiting review"
            : review?.sent
              ? "Sent by MentorshipMatch"
              : d.opened
                ? "Opened in email app"
                : "Draft";
      return { ...d, decision, review, name, status };
    })
    .filter(
      (d) =>
        admin ||
        folder === "history" ||
        (folder === "review" ? !!d.review : !d.review),
    )
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  const selected = messages.find((d) => d.id === query.id("mail"));
  const rows = messages.filter((d) =>
    [d.name, d.toEmail, d.subject, d.body, d.status]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const mailbox = admin ? { tab: "outreach" } : { tab: "messages", folder };
  if (!selected)
    return (
      <section className="mailbox">
        <label className="mail-search">
          <Search />
          <input
            type="search"
            placeholder="Search mail"
            aria-label="Search mail"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {rows.map((d) => (
          <Go
            className="mail-row"
            key={String(d.id)}
            to={{ ...mailbox, mail: d.id }}
          >
            <b>{d.name}</b>
            <span>
              <strong>{d.subject}</strong> {d.body.replace(/\s+/g, " ")}
            </span>
            <small>{d.status}</small>
            <time>{showDay(d.createdAt)}</time>
          </Go>
        ))}
        {!rows.length && (
          <div className="mail-empty">
            <Mail />
            {search
              ? "No matching emails."
              : admin
                ? "No emails awaiting review."
                : "No messages here yet."}
          </div>
        )}
      </section>
    );
  const d = selected;
  const draftId = d.id;
  const listed = live.professors.find((p) => p.id === d.professorId)?.email;
  const waiting = d.review && !d.review.sent && !d.decision?.reason;
  return (
    <article className="mailbox letter">
      <Go className="back" to={mailbox}>
        <ArrowLeft />
        Back to messages
      </Go>
      <h2>{d.subject}</h2>
      <div>
        To {d.toEmail} · {showDay(d.createdAt)} · {d.status}
      </div>
      {admin && <small>Submitted by {live.nameOf(d.studentId)}</small>}
      {admin && listed && listed !== d.toEmail && (
        <small>
          Check the address. The one we have for this professor is {listed}.
        </small>
      )}
      <div className="mail-body">{d.body}</div>
      <Problem text={error} />
      {admin ? (
        <>
          <label>
            What to change
            <textarea
              rows={2}
              maxLength={600}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tell the student what to change"
            />
          </label>
          <footer>
            <button
              disabled={busy || !!reason.trim()}
              className="dark"
              onClick={() =>
                void run(
                  () => unwrap(approve({ draftId })),
                  () => go(mailbox),
                )
              }
            >
              Approve and send
            </button>
            <button
              disabled={busy || !reason.trim()}
              onClick={() =>
                void run(
                  () => reject({ draftId, reason }),
                  () => {
                    setReason("");
                    go(mailbox);
                  },
                )
              }
            >
              Turn down
            </button>
          </footer>
        </>
      ) : d.decision?.reason ? (
        <>
          <p>
            <strong>What to change</strong> · {d.decision.reason}
          </p>
          <Go className="dark" to={{ compose: d.professorId, revise: draftId }}>
            Edit and send again
          </Go>
        </>
      ) : d.decision?.sending ? (
        <p>Sending through MentorshipMatch…</p>
      ) : d.review && !d.review.sent ? (
        <>
          <p>
            An admin usually reads it within 2 days. To send it yourself, move
            it to Outbox.
          </p>
          <button
            disabled={busy}
            onClick={() =>
              void run(
                () => withdraw({ draftId }),
                () => go({ tab: "messages", folder: "outbox", mail: draftId }),
              )
            }
          >
            Move to Outbox
          </button>
        </>
      ) : (
        !d.review && (
          <button
            className="dark"
            disabled={busy}
            onClick={() =>
              void run(
                () => opened({ draftId }),
                () => location.assign(mailto(d.toEmail, d.subject, d.body)),
              )
            }
          >
            Open in my email
          </button>
        )
      )}
      {!admin && !waiting && (
        <button
          disabled={busy}
          onClick={() =>
            void run(
              () => remove({ draftId }),
              () => go(mailbox),
            )
          }
        >
          Delete
        </button>
      )}
    </article>
  );
}
