/** Short work placements that companies post and students apply to. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Externship } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { useQuery } from "../lib/query";
import {
  DAY,
  endOfDay,
  fromInput,
  ms,
  showDeadline,
  toInput,
} from "../lib/time";
import { say } from "../lib/toast";
import { Avatar } from "../ui/Avatar";
import { Modal } from "../ui/Modal";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Report } from "../ui/Report";

export function Externships({ text }: { text: string }) {
  const live = useMember();
  const now = useNow();
  // A company's profile links straight to one of its externships.
  const [picked, pick] = useState(useQuery().id("open"));
  const isOpen = (e: Externship) =>
    e.status.tag === "Open" && ms(e.deadline) > now;
  const applicationTo = (id: bigint) =>
    live.myApplications.find((a) => a.externshipId === id);
  const rows = live.externships
    .filter(
      (e) => isOpen(e) || e.companyId === live.me.id || applicationTo(e.id),
    )
    .filter((e) =>
      [e.title, e.field, e.description, live.nameOf(e.companyId)]
        .join(" ")
        .toLowerCase()
        .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) => ms(a.deadline) - ms(b.deadline));
  const open = rows.find((e) => e.id === picked);
  return (
    <>
      <div className="grid">
        {rows.map((e) => {
          const application = applicationTo(e.id);
          const mine = e.companyId === live.me.id;
          const count = live.companyApplications.filter(
            (a) => a.externshipId === e.id,
          ).length;
          return (
            <div className="pane" key={String(e.id)}>
              <div className="flex">
                <Avatar
                  name={live.nameOf(e.companyId)}
                  photo={live.profileOf(e.companyId)?.photoUrl}
                />
                <div>
                  <PersonLink id={e.companyId} />
                  <small>{e.field}</small>
                </div>
              </div>
              <h2>{e.title}</h2>
              <p>
                {e.weeks} {e.weeks === 1 ? "week" : "weeks"} ·{" "}
                {e.remote ? "Remote" : "In person"} ·{" "}
                {isOpen(e) ? showDeadline(e.deadline, now) : "Closed"}
              </p>
              <button
                className={application ? "" : "dark"}
                onClick={() => pick(e.id)}
              >
                {mine
                  ? count
                    ? `${count} ${count === 1 ? "application" : "applications"}`
                    : "Manage"
                  : application
                    ? application.status.tag
                    : live.role === "Student"
                      ? "View and apply"
                      : "View"}
              </button>
            </div>
          );
        })}
      </div>
      {!rows.length && (
        <p className="blank">
          {text ? "Nothing matches your search." : "No open externships yet."}
        </p>
      )}
      {open && (
        <Modal key={String(open.id)} close={() => pick(undefined)}>
          <h2>{open.title}</h2>
          <small>
            <PersonLink id={open.companyId} /> · {open.field}
          </small>
          <p>{open.description}</p>
          {open.companyId === live.me.id ? (
            <Applicants externship={open} open={isOpen(open)} />
          ) : live.role === "Student" ? (
            <Apply externship={open} open={isOpen(open)} />
          ) : null}
          {open.companyId !== live.me.id && (
            <Report kind="Externship" id={open.id} />
          )}
        </Modal>
      )}
    </>
  );
}

function Apply({
  externship,
  open,
}: {
  externship: Externship;
  open: boolean;
}) {
  const live = useMember();
  const apply = useReducer(reducers.applyExternship);
  const { busy, error, run } = useAction();
  const mine = live.myApplications.find(
    (a) => a.externshipId === externship.id,
  );
  if (mine)
    return (
      <>
        <b>
          {mine.status.tag === "Submitted"
            ? "You applied. The company will answer here."
            : "Your application was " + mine.status.tag.toLowerCase() + "."}
        </b>
        <Contact applicationId={mine.id} />
        <p>{mine.statement}</p>
      </>
    );
  if (!open) return <p>Applications are closed.</p>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const statement = String(
          new FormData(e.currentTarget).get("statement"),
        );
        void run(
          () => apply({ externshipId: externship.id, statement }),
          () => say("Application sent."),
        );
      }}
    >
      <label>
        Why you, and why this? · 50 characters or more
        <textarea
          name="statement"
          rows={6}
          required
          minLength={50}
          maxLength={1500}
        />
      </label>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Sending…" : "Apply"}
      </button>
    </form>
  );
}

/** The other side's email, which the server shares once an application is accepted. */
function Contact({ applicationId }: { applicationId: bigint }) {
  const { contacts } = useMember();
  const email = contacts.find((c) => c.applicationId === applicationId)?.email;
  return email ? (
    <p>
      Next step: write to{" "}
      <a className="textLink" href={"mailto:" + email}>
        {email}
      </a>
    </p>
  ) : null;
}

function Applicants({
  externship,
  open,
}: {
  externship: Externship;
  open: boolean;
}) {
  const live = useMember();
  const decide = useReducer(reducers.decideApplication);
  const close = useReducer(reducers.closeExternship);
  const { busy, error, run } = useAction();
  const rows = live.companyApplications.filter(
    (a) => a.externshipId === externship.id,
  );
  return (
    <>
      {rows.map((a) => {
        const student = live.profileOf(a.studentId);
        return (
          <details key={String(a.id)} open={a.status.tag !== "Declined"}>
            <summary>
              {live.nameOf(a.studentId)} · {a.status.tag}
            </summary>
            <div className="stack">
              <small>
                {[student?.headline, student?.org].filter(Boolean).join(" · ")}
              </small>
              <PersonLink id={a.studentId}>See their profile</PersonLink>
              <p>{a.statement}</p>
              <Contact applicationId={a.id} />
              {live.badges
                .filter((badge) => badge.userId === a.studentId)
                .map((badge) => (
                  <small key={String(badge.id)}>Badge: {badge.label}</small>
                ))}
              {a.status.tag === "Submitted" && (
                <div className="flex">
                  <button
                    className="dark"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => decide({ applicationId: a.id, accept: true }),
                        () => say("Application accepted."),
                      )
                    }
                  >
                    Accept
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => decide({ applicationId: a.id, accept: false }),
                        () => say("Application declined."),
                      )
                    }
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          </details>
        );
      })}
      {!rows.length && <p>No applications yet.</p>}
      <Problem text={error} />
      {open && (
        <button
          disabled={busy}
          onClick={() =>
            void run(
              () => close({ externshipId: externship.id }),
              () => say("This externship is closed."),
            )
          }
        >
          Stop taking applications
        </button>
      )}
    </>
  );
}

export function ExternshipForm({ done }: { done: () => void }) {
  const { profile } = useMember();
  const post = useReducer(reducers.postExternship);
  const { busy, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const text = (name: string) => String(form.get(name) ?? "");
        void run(
          async () =>
            post({
              title: text("title"),
              description: text("description"),
              field: text("field"),
              weeks: Number(text("weeks")),
              remote: text("place") === "remote",
              deadline: fromInput(text("deadline")),
            }),
          () => {
            say("Externship posted.");
            done();
          },
        );
      }}
    >
      <h2>New externship</h2>
      <label>
        Title
        <input name="title" required minLength={3} maxLength={80} />
      </label>
      <label>
        What the student will do
        <textarea
          name="description"
          rows={5}
          required
          minLength={20}
          maxLength={1500}
        />
      </label>
      <div className="two">
        <label>
          Field
          <input
            name="field"
            required
            minLength={2}
            maxLength={60}
            defaultValue={profile.field}
          />
        </label>
        <label>
          Weeks
          <input
            name="weeks"
            type="number"
            min={1}
            max={26}
            defaultValue={4}
            required
          />
        </label>
        <label>
          Place
          <select name="place">
            <option value="remote">Remote</option>
            <option value="person">In person</option>
          </select>
        </label>
        <label>
          Apply by
          <input
            type="datetime-local"
            name="deadline"
            required
            min={toInput(Date.now())}
            max={toInput(Date.now() + 365 * DAY)}
            defaultValue={toInput(endOfDay(Date.now() + 21 * DAY))}
          />
        </label>
      </div>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Posting…" : "Post externship"}
      </button>
    </form>
  );
}
