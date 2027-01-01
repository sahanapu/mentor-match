/** One competition: the brief, the prizes, and the host's or the student's side of it. */
import { useEffect } from "react";
import type { Competition } from "../module_bindings/types";
import { useMember, useNow } from "../lib/live";
import { Go } from "../lib/query";
import { ms, showTime } from "../lib/time";
import { places } from "../places";
import { PersonLink } from "../ui/PersonLink";
import { Report } from "../ui/Report";
import { prizeText } from "./CompetitionCenter";
import { guideFor } from "./CompetitionGuides";
import { EntryPanel } from "./EntryPanel";
import { GuidedChallenge } from "./GuidedChallenge";
import { HostPanel } from "./HostPanel";
import { PrizeList, readPrizes } from "./CompetitionPrizes";
import { Poster } from "./Poster";

export function CompetitionDetail({ contest }: { contest: Competition }) {
  const live = useMember();
  const now = useNow();
  const open = contest.status.tag === "Open" && ms(contest.deadline) > now;
  const host = live.nameOf(contest.hostId);
  const mine = contest.hostId === live.me.id;
  useEffect(() => {
    document.title = contest.title + " · MentorshipMatch";
  }, [contest.title]);
  const guide = guideFor(contest, live);
  if (guide)
    return <GuidedChallenge contest={contest} guide={guide} open={open} />;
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
          <p>Submit once with a public HTTPS link and a short description.</p>
          <h2>Judging and prize</h2>
          <p>{contest.judging}</p>
          <p>
            Judges ·{" "}
            {[
              host,
              ...live.judges
                .filter((j) => j.competitionId === contest.id)
                .map((j) => live.nameOf(j.judgeId)),
            ].join(", ")}
          </p>
          <PrizeList prizes={readPrizes(contest.prizeText)} />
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
            <EntryPanel
              contest={contest}
              open={open}
              brief={{
                deliverable: contest.category + " project link",
                example: contest.title,
                questions: [],
                criteria: [],
              }}
            />
          ) : (
            <p>{open ? "Open to students." : "Closed."}</p>
          )}
        </div>
      </div>
    </>
  );
}
