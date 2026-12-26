/** The panels behind the sidebar buttons. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import {
  DeleteAccount,
  OtherDevices,
  PasswordForm,
  Providers,
} from "../account/AccountSettings";
import { ProfileForm } from "../account/ProfileForm";
import { PhotoPicker } from "../account/PhotoPicker";
import { useAction } from "../lib/action";
import { resetIdentity } from "../lib/conn";
import { chats } from "../lib/chats";
import { useMember, useNow } from "../lib/live";
import { notices } from "../lib/notices";
import {
  activity,
  counts,
  percentDone,
  profileSteps,
  showCount,
  toNextLevel,
  weekStreak,
} from "../lib/progress";
import { useSeen } from "../lib/seen";
import { showDay } from "../lib/time";
import { places } from "../places";
import { Avatar } from "../ui/Avatar";
import { Problem } from "../ui/Problem";
import { Thread } from "../ui/Thread";

export function Progress({
  levels,
  setLevel,
}: {
  levels: number[];
  setLevel: (building: number, level: number) => void;
}) {
  const live = useMember();
  const now = useNow();
  const steps = profileSteps(live);
  const done = percentDone(steps);
  const next = steps.find(([, finished]) => !finished);
  const streak = weekStreak(activity(live), now);
  const count = counts(live);
  const badges = live.badges.filter((badge) => badge.userId === live.me.id);
  return (
    <>
      <p>
        {done}% complete · {streak}-week streak
      </p>
      <progress max={100} value={done} aria-label="Profile completed" />
      {next && <p>Next step: {next[0].toLowerCase()}.</p>}
      {places.map((title, i) => {
        const left = toNextLevel(count[i]);
        return (
          <article key={title}>
            <strong>{title}</strong>
            <p>
              {showCount(i, count[i])}
              {left ? ` · ${left} more to level up` : " · Top level"}
            </p>
            <div className="row" role="group" aria-label={title + " preview"}>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  aria-pressed={levels[i] === n}
                  aria-label={"Preview level " + n}
                  className={levels[i] === n ? "primary" : ""}
                  onClick={() => setLevel(i, n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </article>
        );
      })}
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

export function Messages() {
  const live = useMember();
  const list = chats(live, useSeen());
  const [picked, pick] = useState<bigint>();
  const open = list.find((c) => c.request.id === picked) ?? list[0];
  if (!open)
    return (
      <>
        <p>Chats open once a mentorship is accepted.</p>
        <a className="center-continue" href="/centers/mentorship">
          Go to Mentorship Hall
        </a>
      </>
    );
  return (
    <>
      {list.length > 1 && (
        <div className="chats" role="group" aria-label="Chats">
          {list.map(({ request, other, unread }) => (
            <button
              key={String(request.id)}
              className={request === open.request ? "primary" : ""}
              aria-pressed={request === open.request}
              onClick={() => pick(request.id)}
            >
              {live.nameOf(other)}
              {unread && <i className="dot" role="img" aria-label="New" />}
            </button>
          ))}
        </div>
      )}
      <article>
        <div className="row">
          <Avatar
            className="face"
            name={live.nameOf(open.other)}
            photo={live.profileOf(open.other)?.photoUrl}
          />
          {live.nameOf(open.other)}
          <a href={"/centers/mentorship?with=" + open.request.id}>
            Open mentorship
          </a>
        </div>
        <Thread key={String(open.request.id)} requestId={open.request.id} />
      </article>
    </>
  );
}

export function Notices() {
  const live = useMember();
  const list = notices(live, useNow());
  if (!list.length) return <p>You're all caught up.</p>;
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
          <article>
            <strong>Password</strong>
            <PasswordForm />
          </article>
          <Providers />
          <OtherDevices />
          <DeleteAccount />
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
      <p>Log out of Atria on this device?</p>
      <Problem text={error} />
      <div className="row">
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
      <PhotoPicker />
      <small>
        {me.email} · {role}
      </small>
      {role !== "Admin" && (
        <a href={"/centers/mentorship?person=" + me.id}>
          See your profile the way others do
        </a>
      )}
      <ProfileForm />
    </>
  );
}
