import { useEffect } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Competition } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { Go } from "../lib/query";
import { ms, showTime } from "../lib/time";
import { say } from "../lib/toast";
import { places } from "../places";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Report } from "../ui/Report";
import { prizeText } from "./CompetitionCenter";
import { HostPanel } from "./HostPanel";
import { Poster } from "./Poster";

export function CompetitionDetail({ contest }: { contest: Competition }) {
  const live = useMember();
  const now = useNow();
  const open = contest.status.tag === "Open" && ms(contest.deadline) > now;
  const host = live.nameOf(contest.hostId);
  const mine = contest.hostId === live.me.id;
  useEffect(() => {
    document.title = contest.title + " · Atria";
  }, [contest.title]);
  return (
    <>
      <Go className="crumb" to={{}}>
        All competitions
      </Go>
      <div className="eventPage">
        <Poster id={contest.id} />
        <div className="story">
          <small>
            {contest.category} / <PersonLink id={contest.hostId} />
          </small>
          <h1>{contest.title}</h1>
          <p className="written">{contest.prompt}</p>
          <h2>What to hand in</h2>
          <ul>
            {contest.requirements
              .split("\n")
              .filter((line) => line.trim())
              .map((line, i) => (
                <li key={i}>{line}</li>
              ))}
          </ul>
          <h2>How to submit</h2>
          <ol>
            <li>Register on this page before the deadline.</li>
            <li>
              Put your files in a shared folder or repository. Check that
              reviewers can open the link without signing in.
            </li>
            <li>
              Paste the HTTPS link and a short description, then submit. You can
              only submit once, so check it first.
            </li>
          </ol>
          <h2>Judging and prize</h2>
          <p>{contest.judging}</p>
          <p>{contest.prizeText}</p>
          {contest.spots > 0 && (
            <p>
              {host} will invite up to {contest.spots}{" "}
              {contest.spots === 1 ? "student" : "students"} to mentorship.
              Invites show up under Requests in {places[0]}.
            </p>
          )}
          {!mine && <Report kind="Competition" id={contest.id} />}
        </div>
        <div className="panel entry">
          <h2>{mine ? "Entries" : "Your entry"}</h2>
          <small>Deadline · Your time zone</small>
          <b>{showTime(contest.deadline)}</b>
          <p>{prizeText(contest)}</p>
          {mine ? (
            <HostPanel contest={contest} />
          ) : live.role === "Student" ? (
            <EntryPanel contest={contest} open={open} />
          ) : (
            <p>{open ? "Open to students." : "Closed."}</p>
          )}
        </div>
      </div>
    </>
  );
}

function EntryPanel({
  contest,
  open,
}: {
  contest: Competition;
  open: boolean;
}) {
  const live = useMember();
  const register = useReducer(reducers.registerEntry);
  const submit = useReducer(reducers.submitEntry);
  const { busy, error, run } = useAction();
  const competitionId = contest.id;
  const entry = live.mySubmissions.find(
    (s) => s.competitionId === competitionId,
  );
  if (entry?.link)
    return (
      <>
        <b>Project submitted</b>
        <p className="written">{entry.summary}</p>
        <a
          className="textLink"
          href={entry.link}
          target="_blank"
          rel="noreferrer"
        >
          {entry.link}
        </a>
        {entry.score !== undefined && (
          <p className="written">
            {entry.score} out of 100 · {entry.feedback}
          </p>
        )}
        {entry.placement && (
          <p>
            You placed {["1st", "2nd", "3rd"][entry.placement - 1]}. The badge
            is on your profile.
          </p>
        )}
        {entry.selected && (
          <a className="dark" href="/centers/mentorship?tab=requests">
            You were selected. Answer the invite
          </a>
        )}
      </>
    );
  if (!open) return <p>This competition is closed.</p>;
  if (!entry)
    return (
      <>
        <button
          className="dark"
          disabled={busy}
          onClick={() =>
            void run(
              () => register({ competitionId }),
              () => say("You're registered."),
            )
          }
        >
          Register
        </button>
        <Problem text={error} />
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void run(
          () =>
            submit({
              competitionId,
              link: String(form.get("link")),
              summary: String(form.get("summary")),
            }),
          () => say("Project submitted."),
        );
      }}
    >
      <b>You're registered</b>
      <label>
        Project link
        <input
          type="url"
          pattern="https://.+"
          title="A full link that starts with https://"
          placeholder="https://"
          name="link"
          maxLength={500}
          required
        />
      </label>
      <label>
        What you made, and what you'd improve
        <textarea
          name="summary"
          rows={4}
          required
          minLength={10}
          maxLength={1000}
        />
      </label>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Submitting…" : "Submit project"}
      </button>
    </form>
  );
}
