/** The campus: the 3D scene, the sidebar, and the panel that is open. */
import "@fontsource-variable/inter/index.css";
import "./campus.css";
import "./rail.css";
import "./ui/shared.css";
import "./campus/panels.css";
import { useEffect, useState, type CSSProperties } from "react";
import { AuthPanel, inviteCode, resetCode } from "./account/AuthPanel";
import { Onboarding } from "./account/Onboarding";
import { CalendarDays, Menu, X } from "./campus-icons";
import { Buildings } from "./campus/Buildings";
import { useCamera } from "./campus/camera";
import { CenterPreview } from "./campus/CenterPreview";
import { nextFromUrl, P, panelFromUrl, titles } from "./campus/pages";
import {
  LogOutPanel,
  Messages,
  Notices,
  ProfilePanel,
  Progress,
  SettingsPanel,
} from "./campus/Panels";
import { Rail } from "./campus/Rail";
import { Glass } from "./Glass";
import { Credits } from "./ui/Credits";
import { useUnread } from "./lib/chats";
import { asMember, useLive, useNow, type Live } from "./lib/live";
import { notices } from "./lib/notices";
import { counts, levelFor } from "./lib/progress";
import { ms, showDeadline, showSoon } from "./lib/time";
import { places } from "./places";

const locations = [
  [413, 190],
  [221, 230],
  [604, 230],
  [421, 314],
];
const STILL_KEY = "atria.still";

/** The next session, or the next competition deadline when no session is booked. */
function upcoming(live: Live, now: number) {
  const session = live.bookings
    .filter((b) => b.status.tag === "Scheduled" && ms(b.endsAt) > now)
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt))[0];
  if (session) {
    const mentor = session.mentorId === live.me?.id;
    const other = live.nameOf(mentor ? session.studentId : session.mentorId);
    return {
      page: 2,
      title: session.topic + " with " + other,
      when: showSoon(session.startsAt, now),
    };
  }
  const contest = live.competitions
    .filter((c) => c.status.tag === "Open" && ms(c.deadline) > now)
    .sort((a, b) => ms(a.deadline) - ms(b.deadline))[0];
  return contest
    ? {
        page: 1,
        title: contest.title,
        when: showDeadline(contest.deadline, now),
      }
    : { page: 2, title: "Nothing planned yet", when: "Book a session" };
}

export function App() {
  const live = useLive();
  const member = asMember(live);
  const now = useNow();
  const { me, profile, ready } = live;
  // Visitors see every building at its first full size.
  const earned = member ? counts(member).map(levelFor) : [2, 2, 2, 2];
  const dots: Record<number, number> = {
    [P.messages]: useUnread(member),
    [P.notices]: member ? notices(member, now).filter((n) => n.todo).length : 0,
  };
  const camera = useCamera();
  const [page, setPage] = useState(panelFromUrl);
  const [menu, setMenu] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [still, setStill] = useState(() => {
    try {
      return localStorage.getItem(STILL_KEY) === "yes";
    } catch {
      return false; // Storage is blocked.
    }
  });
  const [preview, setPreview] = useState<Record<number, number>>({});
  const levels = earned.map((level, i) => preview[i] ?? level);
  const setLevel = (building: number, level: number) =>
    setPreview((old) => ({ ...old, [building]: level }));

  const signedIn = !!me && !!profile;
  const needsSetup = signedIn && me.role.tag !== "Admin" && !profile.onboarded;
  const focused = page < P.campus;
  const open = page !== P.campus;

  function go(i: number) {
    // Signed out, only the buildings, settings and the login panel make sense.
    const allowed =
      signedIn || i <= P.campus || i === P.settings || i === P.auth;
    setPage(allowed ? i : P.auth);
    setMenu(false);
    if (i === P.campus) camera.reset();
  }

  // Move people along as they log in, finish setup, or log out.
  useEffect(() => {
    if (!ready) return;
    const next = nextFromUrl();
    // A reset link works even while someone is logged in on this browser.
    if (resetCode()) setPage(P.auth);
    else if (!signedIn) {
      const needsLogin =
        next || inviteCode() || (page > P.campus && page !== P.settings);
      if (needsLogin) setPage(P.auth);
    } else if (needsSetup) setPage(P.setup);
    else if (next) location.replace(next);
    else setPage((i) => (i === P.auth || i === P.setup ? P.campus : i));
  }, [ready, signedIn, needsSetup]);

  useEffect(() => {
    document.title = (open ? titles[page] + " · " : "") + "Atria";
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      go(P.campus);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [page, signedIn]);

  function changeStill(value: boolean) {
    setStill(value);
    try {
      localStorage.setItem(STILL_KEY, value ? "yes" : "no");
    } catch {
      // Storage is blocked. The choice lasts until the page reloads.
    }
  }
  const next = upcoming(live, now);
  const card = !signedIn
    ? {
        page: P.auth,
        label: "Join Atria",
        title: "Find a mentor who gets it",
        when: "Log in or create an account",
      }
    : needsSetup
      ? {
          page: P.setup,
          label: "Almost there",
          title: "Finish setting up your profile",
          when: "It takes about two minutes",
        }
      : { ...next, label: "Upcoming Events" };
  const firstName = profile?.displayName.split(" ")[0];
  return (
    <main
      className={still ? "still" : ""}
      data-exploring={camera.exploring}
      data-sidebar-collapsed={!pinned && !camera.mobile}
    >
      <div
        className={"view " + (camera.drag ? "drag" : "")}
        ref={camera.viewport}
        {...camera.handlers}
      >
        <div className="world">
          <Buildings
            waiting={!ready && !live.connectionError}
            levels={levels.join("")}
            yaw={camera.yaw}
            pitch={camera.pitch}
            zoom={camera.zoom}
            focus={Math.min(page, P.profile)}
            interacting={camera.drag}
            still={
              still || matchMedia("(prefers-reduced-motion: reduce)").matches
            }
          />
          {locations.map(([x, y], i) => (
            <div
              className={"plot p" + i}
              key={i}
              style={
                {
                  "--x": x / 7.5 + "%",
                  "--y": y / 4.22 + "%",
                } as CSSProperties
              }
            >
              {!open ? (
                <Glass className="landmark">
                  <button onClick={() => go(i)}>{places[i]}</button>
                </Glass>
              ) : (
                <button
                  className="hit"
                  aria-label={places[i]}
                  onClick={() => go(i)}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      {!open && ready && (
        <>
          <header className="campus-greeting">
            <h1>
              {firstName ? "Welcome Back, " + firstName : "Welcome to Atria"}
            </h1>
          </header>
          <Glass className="event">
            <button onClick={() => go(card.page)}>
              <span>
                <strong>
                  <CalendarDays size={20} /> {card.label}
                </strong>
                <em>{card.title}</em>
                <small>{card.when}</small>
              </span>
              <i />
            </button>
          </Glass>
        </>
      )}
      {!open && <Credits />}
      {!open && (
        <Glass className="mobile">
          <button aria-label="Navigation" onClick={() => setMenu(!menu)}>
            <Menu />
          </button>
        </Glass>
      )}
      {menu && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <Rail
        page={page}
        go={go}
        mobile={camera.mobile}
        menu={menu}
        closeMenu={() => setMenu(false)}
        pinned={pinned}
        setPinned={setPinned}
        person={profile}
        counts={dots}
      />
      {open && (
        <>
          <button
            className={focused ? "scrim clear-scrim" : "scrim"}
            aria-label="Back to campus"
            onClick={() => go(P.campus)}
          />
          <Glass
            className={focused ? "panel center-preview" : "panel"}
            key={page}
          >
            <div className="row">
              <h2>{titles[page]}</h2>
              <button aria-label="Close" onClick={() => go(P.campus)}>
                <X />
              </button>
            </div>
            {focused && (
              <CenterPreview
                center={page}
                level={levels[page]}
                setLevel={(level) => setLevel(page, level)}
                logIn={signedIn ? undefined : () => go(P.auth)}
              />
            )}
            {page === P.settings && (
              <SettingsPanel
                still={still}
                setStill={changeStill}
                editProfile={signedIn ? () => go(P.profile) : undefined}
              />
            )}
            {page === P.auth && (!signedIn || resetCode()) && <AuthPanel />}
            {signedIn && (
              <>
                {page === P.setup && <Onboarding />}
                {page === P.progress && (
                  <Progress levels={levels} setLevel={setLevel} />
                )}
                {page === P.messages && <Messages />}
                {page === P.notices && <Notices />}
                {page === P.logout && <LogOutPanel stay={() => go(P.campus)} />}
                {page === P.profile && <ProfilePanel />}
              </>
            )}
          </Glass>
        </>
      )}
      {live.connectionError && !live.isActive && (
        <p className="offline" role="status">
          We can't reach the server. Trying again…
        </p>
      )}
      <div className="campus-loading" role="status" aria-label="Loading campus">
        <span className="campus-spinner" aria-hidden="true" />
      </div>
    </main>
  );
}
