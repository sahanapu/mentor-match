/** The Requests tab, for each side of a mentorship. */
import type { MentorRequest } from "../module_bindings/types";
import { useMember, useNow } from "../lib/live";
import type { Person } from "../lib/people";
import { Go } from "../lib/query";
import { showDay, showSoon } from "../lib/time";
import { Avatar } from "../ui/Avatar";
import { PersonLink } from "../ui/PersonLink";
import { Report } from "../ui/Report";
import { AnswerRequest } from "./AnswerRequest";
import { RequestActions } from "./RequestActions";
import { latestRequest } from "./requestState";

/** Things to answer first, then the rest, newest at the top. */
const order = [
  "Invited",
  "Pending",
  "Accepted",
  "Ended",
  "Declined",
  "Withdrawn",
];
const byUrgency = (a: MentorRequest, b: MentorRequest) =>
  order.indexOf(a.status.tag) - order.indexOf(b.status.tag) ||
  Number(b.id - a.id);

export function StudentRequests({ people }: { people: Person[] }) {
  const live = useMember();
  const rows = [...live.requests]
    // Asking again makes a new request. Show only the newest one with each mentor.
    .filter((r) => latestRequest(live, r.mentorId)?.id === r.id)
    .filter((r) => r.status.tag !== "Withdrawn")
    .sort(byUrgency);
  if (!rows.length)
    return (
      <p className="blank">
        No requests yet. <Go to={{}}>Find a mentor</Go> and tell them what
        you're working on.
      </p>
    );
  return (
    <div className="grid">
      {rows.map((request) => {
        const person = people.find((p) => p.id === request.mentorId);
        return (
          <div className="pane" key={String(request.id)}>
            <div className="flex">
              <Avatar
                name={live.nameOf(request.mentorId)}
                photo={person?.photo}
              />
              <div>
                <PersonLink id={request.mentorId} />
                <small>
                  {request.status.tag} · {showDay(request.createdAt)}
                </small>
              </div>
            </div>
            <p>{request.note}</p>
            {person && <RequestActions person={person} />}
          </div>
        );
      })}
    </div>
  );
}

export function MentorRequests() {
  const live = useMember();
  const settings = live.settings.find((s) => s.userId === live.me.id);
  const rows = live.requests
    .filter((r) => r.mentorId === live.me.id && r.status.tag !== "Withdrawn")
    .sort(byUrgency);
  const limit = settings?.maxOpenRequests;
  return (
    <>
      {settings && (
        <p className="notice">
          {settings.accepting
            ? `You're taking requests, with up to ${limit} waiting at once.`
            : "You're not taking new requests right now."}{" "}
          <a className="textLink" href="/centers/conferences?tab=schedule">
            Change this
          </a>
        </p>
      )}
      {rows.length ? (
        <div className="grid">
          {rows.map((request) => (
            <StudentCard key={String(request.id)} request={request} />
          ))}
        </div>
      ) : (
        <p className="blank">
          No requests yet. Students find you by your field, interests and
          skills. <a href="/dashboard?panel=profile">Check your profile</a>.
        </p>
      )}
    </>
  );
}

function StudentCard({ request }: { request: MentorRequest }) {
  const live = useMember();
  const now = useNow();
  const id = request.studentId;
  const student = live.profileOf(id);
  const detail = live.details.find((d) => d.userId === id);
  const badges = live.badges.filter((b) => b.userId === id);
  const interests = live.tagsOf(id, "Interest");
  return (
    <div className="pane">
      <div className="flex">
        <Avatar name={live.nameOf(id)} photo={student?.photoUrl} />
        <div>
          <PersonLink id={id} />
          <small>
            {[student?.headline, student?.org].filter(Boolean).join(" · ")}
          </small>
        </div>
      </div>
      <small>
        {request.status.tag} · {showSoon(request.createdAt, now)}
      </small>
      <p>{request.note}</p>
      <details>
        <summary>About {live.nameOf(id).split(" ")[0]}</summary>
        {request.projectSummary && <p>Project: {request.projectSummary}</p>}
        {detail?.careerGoals && <p>Goals: {detail.careerGoals}</p>}
        {interests.length > 0 && <p>Interests: {interests.join(", ")}</p>}
        {live.tagsOf(id, "Skill").length > 0 && (
          <p>Skills: {live.tagsOf(id, "Skill").join(", ")}</p>
        )}
        {badges.map((badge) => (
          <p key={String(badge.id)}>Badge: {badge.label}</p>
        ))}
        <Report kind="User" id={id} />
      </details>
      <AnswerRequest request={request} />
    </div>
  );
}
