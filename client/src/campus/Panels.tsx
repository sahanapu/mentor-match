import { destination, doneCount, isDone, objectives } from "../lib/objectives";
/** The panels behind the sidebar buttons. */
import { useEffect } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { AccountSettings } from "../account/AccountSettings";
import { ProfileForm } from "../account/ProfileForm";
import { PhotoPicker } from "../account/PhotoPicker";
import { useAction } from "../lib/action";
import { resetIdentity } from "../lib/conn";
import { useMember, useNow } from "../lib/live";
import { notices } from "../lib/notices";
import {
  activity,
  percentDone,
  profileSteps,
  weekStreak,
} from "../lib/progress";
import { showDay } from "../lib/time";
import { places } from "../places";
import { Problem } from "../ui/Problem";

export function Progress() {
  const live = useMember();
  const now = useNow();
  const steps = profileSteps(live);
  const done = percentDone(steps);
  const next = steps.find(([, finished]) => !finished);
  const streak = weekStreak(activity(live), now);
  const badges = live.badges.filter((badge) => badge.userId === live.me.id);
  return (
    <>
      <p>
        Profile {done}% complete · {streak}-week streak
      </p>
      <progress max={100} value={done} aria-label="Profile completed" />
      {next && <p>Next step: {next[0].toLowerCase()}.</p>}
      <h3>Campus objectives</h3>
      <p>Complete objectives to grow each building.</p>
      {places.map((title, i) => (
        <article key={title} className="goals">
          <strong>
            {title} · {doneCount(live, i)}/3
          </strong>
          {objectives[i].map(([label], j) => (
            <a
              key={label}
              href={destination(i, j, live)}
              data-done={isDone(live, i, j)}
            >
              <span>{isDone(live, i, j) ? "✓" : "○"}</span>
              {label}
            </a>
          ))}
        </article>
      ))}
      {badges.length > 0 && (
        <article>
          <strong>Badges</strong>
          {badges.map((badge) => (
            <p key={String(badge.id)}>
              {badge.label} · {showDay(badge.awardedAt)}
            </p>
          ))}
        </article>
      )}
    </>
  );
}

export function Notices() {
  const live = useMember();
  const list = notices(live, useNow());
  const markRead = useReducer(reducers.addMarks);
  // Opening this panel reads what is in it. The server takes up to 500 at a time.
  const fresh = list
    .filter((n) => !n.read)
    .slice(0, 500)
    .map((n) => n.id)
    .join(" ");
  useEffect(() => {
    if (live.marksReady && fresh)
      markRead({ kind: { tag: "AlertRead" }, keys: fresh.split(" ") }).catch(
        () => {}, // The dot stays, and opening the panel again retries.
      );
  }, [live.marksReady, fresh, markRead]);
  return (
    <>
      {list.map((n) => (
        <a key={n.id} href={n.href} className="notice">
          <strong>
            {n.title}
            {n.todo && <i className="dot" role="img" aria-label="To do" />}
          </strong>
          <small>{n.detail}</small>
        </a>
      ))}
    </>
  );
}

export function SettingsPanel({
  still,
  setStill,
  editProfile,
}: {
  still: boolean;
  setStill: (still: boolean) => void;
  /** Undefined while signed out, when there is no account to change. */
  editProfile?: () => void;
}) {
  return (
    <>
      <label className="check">
        <input
          type="checkbox"
          checked={still}
          onChange={() => setStill(!still)}
        />
        Reduce motion
      </label>
      {editProfile && (
        <>
          <button onClick={editProfile}>Edit profile</button>
          <AccountSettings />
        </>
      )}
    </>
  );
}

export function LogOutPanel({ stay }: { stay: () => void }) {
  const logout = useReducer(reducers.logout);
  const { busy, error, run } = useAction();
  return (
    <>
      <p>Log out of MentorshipMatch on this device?</p>
      <Problem text={error} />
      <div className="row logout-actions">
        <button onClick={stay}>Stay</button>
        <button
          className="primary"
          disabled={busy}
          onClick={() => void run(() => logout(), resetIdentity)}
        >
          Log out
        </button>
      </div>
    </>
  );
}

export function ProfilePanel() {
  const { me, role } = useMember();
  return (
    <>
      <div className="profile-card">
        <PhotoPicker />
        <small>
          {me.email} · {role}
        </small>
        {role !== "Admin" && (
          <a href={"/centers/mentorship?person=" + me.id}>
            See your profile the way others do
          </a>
        )}
      </div>
      <ProfileForm />
    </>
  );
}
