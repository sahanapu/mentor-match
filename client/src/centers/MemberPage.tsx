/** The profile of a student or company. Mentors have their own page, `MentorDetail`. */
import { useEffect } from "react";
import type { Timestamp } from "spacetimedb";
import type { Profile } from "../module_bindings/types";
import { useMember, useNow } from "../lib/live";
import { Go } from "../lib/query";
import { ms, showDeadline } from "../lib/time";
import { places } from "../places";
import { Avatar } from "../ui/Avatar";
import { Report } from "../ui/Report";
import { AnswerRequest } from "./AnswerRequest";
import { Badges, Reviews } from "./Reviews";

const levels = {
  HighSchool: "High school",
  College: "College",
  Professional: "Professional",
};

export function MemberPage({ profile }: { profile: Profile }) {
  const live = useMember();
  const id = profile.userId;
  const mine = id === live.me.id;
  const name = profile.displayName;
  const role = profile.role.tag;
  const student = role === "Student";
  const detail = live.details.find((d) => d.userId === id);
  const skills = live.tagsOf(id, "Skill");
  const interests = live.tagsOf(id, "Interest");
  const request = live.requests
    .filter((r) => r.studentId === id && r.mentorId === live.me.id)
    .filter((r) => r.status.tag !== "Withdrawn")
    .sort((a, b) => Number(b.id - a.id))[0];
  /** Only the owner is told which parts others can't see. */
  const hidden = (visibility?: { tag: string }) =>
    mine &&
    visibility?.tag === "Private" && (
      <div>
        <small>Private · only mentors you ask can see this</small>
      </div>
    );
  useEffect(() => {
    document.title = name + " · Atria";
  }, [name]);
  return (
    <>
      <Go className="crumb" to={{}}>
        {places[0]}
      </Go>
      <div className="feature">
        <div className="cover">
          {profile.photoUrl ? (
            <img src={profile.photoUrl} alt={name} />
          ) : (
            <Avatar name={name} />
          )}
        </div>
        <div className="story">
          <small>
            {[
              student ? levels[profile.level.tag] + " student" : role,
              profile.org,
            ]
              .filter(Boolean)
              .join(" / ")}
          </small>
          <h1>{name}</h1>
          {profile.headline && <p>{profile.headline}</p>}
          {skills.length > 0 && (
            <div className="flex">
              {skills.map((skill) => (
                <span className="tag" key={skill}>
                  {skill}
                </span>
              ))}
            </div>
          )}
          {request && (
            <div className="panel">
              <h2>
                {request.status.tag === "Accepted"
                  ? "You're their mentor"
                  : request.status.tag === "Ended"
                    ? "You used to mentor them"
                    : "Their request to you"}
              </h2>
              {request.projectSummary && (
                <p className="written">Project: {request.projectSummary}</p>
              )}
              <p className="written">{request.note}</p>
              <AnswerRequest request={request} />
            </div>
          )}
          {mine && (
            <div className="panel">
              <b>This is your profile</b>
              <p>
                Other people see all of it, except the parts marked private.
              </p>
              <a className="dark" href="/dashboard?panel=profile">
                Edit profile
              </a>
            </div>
          )}
          {role === "Company" && <Offers companyId={id} />}
          {detail?.bio && (
            <>
              <h2>About</h2>
              {hidden(detail.bioVisibility)}
              <p className="written">{detail.bio}</p>
            </>
          )}
          {student && (profile.field || interests.length > 0) && (
            <>
              <h2>Studying</h2>
              {profile.field && <p>{profile.field}</p>}
              {interests.length > 0 && (
                <p>Interested in {interests.join(", ")}.</p>
              )}
            </>
          )}
          {detail?.careerGoals && (
            <>
              <h2>Goals</h2>
              {hidden(detail.goalsVisibility)}
              <p className="written">{detail.careerGoals}</p>
            </>
          )}
          {detail?.project && (
            <>
              <h2>Working on</h2>
              {hidden(detail.goalsVisibility)}
              <p className="written">{detail.project}</p>
            </>
          )}
          <Badges of={id} />
          {student && <Reviews of={id} />}
          {!mine && <Report kind="User" id={id} />}
        </div>
      </div>
    </>
  );
}

/** What a company has open right now. */
function Offers({ companyId }: { companyId: bigint }) {
  const live = useMember();
  const now = useNow();
  const page = "/centers/competitions";
  const open = (row: { status: { tag: string }; deadline: Timestamp }) =>
    row.status.tag === "Open" && ms(row.deadline) > now;
  const rows = [
    ...live.externships
      .filter((e) => e.companyId === companyId && open(e))
      .map((e) => ({
        key: "e" + e.id,
        href: `${page}?tab=externships&open=${e.id}`,
        title: e.title,
        detail: "Externship · " + showDeadline(e.deadline, now),
      })),
    ...live.competitions
      .filter((c) => c.hostId === companyId && open(c))
      .map((c) => ({
        key: "c" + c.id,
        href: `${page}?item=${c.id}`,
        title: c.title,
        detail: c.category + " · " + showDeadline(c.deadline, now),
      })),
  ];
  return (
    <>
      <h2>Open now</h2>
      {rows.map((row) => (
        <a className="row" key={row.key} href={row.href}>
          <b>{row.title}</b>
          <small>{row.detail}</small>
        </a>
      ))}
      {!rows.length && <p>Nothing open right now.</p>}
    </>
  );
}
