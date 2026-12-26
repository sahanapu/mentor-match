import { useEffect } from "react";
import { useMember, useNow } from "../lib/live";
import { availability, metrics, similar, type Person } from "../lib/people";
import { Go } from "../lib/query";
import { showSoon } from "../lib/time";
import { Avatar } from "../ui/Avatar";
import { Report } from "../ui/Report";
import { RequestActions } from "./RequestActions";
import { latestRequest } from "./requestState";
import { Badges, Reviews } from "./Reviews";
import { Save } from "./Save";

export function MentorDetail({
  person,
  people,
}: {
  person: Person;
  /** Every mentor, to suggest others when this one is full. */
  people: Person[];
}) {
  const live = useMember();
  const now = useNow();
  const mine = person.id === live.me.id;
  const profile = live.profileOf(person.id);
  const working = latestRequest(live, person.id)?.status.tag === "Accepted";
  const others = person.full && !working ? similar(people, person) : [];
  useEffect(() => {
    document.title = person.name + " · Atria";
  }, [person.name]);
  return (
    <>
      <Go className="crumb" to={{}}>
        All mentors
      </Go>
      <div className="feature">
        <div className="cover">
          {person.photo ? (
            <img src={person.photo} alt={person.name} />
          ) : (
            <Avatar name={person.name} />
          )}
          {!mine && <Save person={person} />}
        </div>
        <div className="story">
          <small>
            {person.field} / {person.org}
          </small>
          <h1>{person.name}</h1>
          <div className="flex">
            <span>{person.mode}</span> · {availability(person.slots).join(", ")}{" "}
            · {person.rating ? "★ " + person.rating.toFixed(1) : "New"}
          </div>
          {profile?.headline && <p>{profile.headline}</p>}
          <div className="flex">
            {person.skills.map((skill) => (
              <span className="tag" key={skill}>
                {skill}
              </span>
            ))}
          </div>
          {live.role === "Student" && (
            <div className="panel">
              <h2>{person.total}% overall match</h2>
              {person.reason && <p>{person.reason}</p>}
              {metrics.map((m, i) => (
                <div key={m} className="measure">
                  {m}
                  <meter
                    min="0"
                    max="100"
                    value={person.parts[i]}
                    aria-label={m + " match"}
                  />
                  {person.parts[i]}%
                </div>
              ))}
              <small>Each category contributes equally.</small>
              <RequestActions person={person} />
              {others.length > 0 && (
                <>
                  <b>Similar mentors taking requests</b>
                  {others.map((other) => (
                    <Go className="row" key={other.key} to={{ item: other.id }}>
                      <b>{other.name}</b>
                      <small>
                        {other.field} · {other.total}% match
                      </small>
                    </Go>
                  ))}
                </>
              )}
            </div>
          )}
          {mine && (
            <div className="panel">
              <b>This is how students see you.</b>
              <a className="dark" href="/dashboard?panel=profile">
                Edit profile
              </a>
            </div>
          )}
          <h2>About</h2>
          <p>
            {person.career} at {person.org}
          </p>
          {person.bio && <p className="written">{person.bio}</p>}
          {person.topic && <p>Interested in {person.topic}.</p>}
          <Badges of={person.id} />
          <h2>Open times</h2>
          {person.slots.slice(0, 5).map((slot) => (
            <p key={String(slot.id)}>{showSoon(slot.startsAt, now)}</p>
          ))}
          {!person.slots.length && <p>No open times right now.</p>}
          <Reviews of={person.id} />
          {!mine && <Report kind="User" id={person.id} />}
        </div>
      </div>
    </>
  );
}
