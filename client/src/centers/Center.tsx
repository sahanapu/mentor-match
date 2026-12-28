import { objective, record, objectives, useRecord } from "../lib/objectives";
import { useQuery } from "../lib/query";
/** Picks the building for the address, and who may enter. */
import { useEffect, useState, type ReactNode } from "react";
import { counts, levelFor } from "../lib/progress";
import { asMember, useLive } from "../lib/live";
import { centerSlugs, places } from "../places";
import { Frame } from "../ui/Frame";
import { Community } from "./Community";
import { CompetitionCenter } from "./CompetitionCenter";
import { ConferenceCenter } from "./ConferenceCenter";
import { CampusWalk } from "./CampusWalk";
import { HallLayout, VisitHall } from "./HallSidebar";
import { MentorshipHall } from "./MentorshipHall";

const halls = [MentorshipHall, CompetitionCenter, ConferenceCenter, Community];

/** Shows its children only to signed-in people who finished setup. Others go log in. */
export function MembersOnly({ children }: { children: ReactNode }) {
  const { ready, me, profile, connectionError, isActive } = useLive();
  const allowed =
    !!me && !!profile && (profile.onboarded || me.role.tag === "Admin");
  useEffect(() => {
    if (ready && !allowed)
      location.replace(
        "/dashboard?next=" +
          encodeURIComponent(location.pathname + location.search),
      );
  }, [ready, allowed]);
  if (allowed)
    return (
      <>
        {!isActive && (
          <p className="offlineBar" role="status">
            You're offline. Trying to reconnect…
          </p>
        )}
        {children}
      </>
    );
  return (
    <p className="blank" role="status">
      {connectionError
        ? "We can't reach the server. Trying again…"
        : "Opening…"}
    </p>
  );
}

export function Center() {
  const [path, setPath] = useState(location.pathname);
  const [walking, setWalking] = useState(false);
  useEffect(() => {
    function restore() {
      setWalking(false);
      setPath(location.pathname);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    if (!walking) return;
    const timer = window.setTimeout(() => setWalking(false), 500);
    return () => window.clearTimeout(timer);
  }, [walking]);

  function visit(next: number) {
    const url = "/centers/" + centerSlugs[next];
    history.pushState(null, "", url);
    setPath(url);
    setWalking(true);
    window.scrollTo(0, 0);
  }

  const slug = path.split("/")[2];
  // Outreach Hall is the older name of Outreach Hub. Old links still work.
  const index = slug === "outreach" ? 3 : centerSlugs.indexOf(slug);
  const Hall = halls[index];
  useQuery();
  const live = useLive();
  const { me, profile } = live;
  const finished = useRecord(me?.id, "objectives");
  const action = index >= 0 ? objective(index, location.search) : -1;
  useEffect(() => {
    if (!me || !profile?.onboarded || action < 0 || walking) return;
    if (record(me.id, "objectives", [index + "-" + action])) {
      const member = asMember(live);
      const earned = member ? counts(member)[index] : 0;
      const before = objectives[index].filter(
        (_, j) => finished[index + "-" + j],
      ).length;
      const upgraded =
        levelFor(Math.max(earned, before + 1)) >
        levelFor(Math.max(earned, before));
      window.dispatchEvent(
        new CustomEvent("atria-award", {
          detail: {
            label: objectives[index][action][0],
            building: places[index],
            upgraded,
          },
        }),
      );
    }
  }, [index, action, walking, me?.id, profile?.onboarded]);
  useEffect(() => {
    document.title = (places[index] ?? "Not found") + " · Atria";
  }, [index]);
  return (
    <VisitHall.Provider value={visit}>
      {walking && <CampusWalk destination={places[index]} />}
      <div inert={walking}>
        <Frame key={index} className={"center" + index}>
          {Hall ? (
            <MembersOnly>
              {Hall === MentorshipHall || Hall === Community ? (
                <Hall />
              ) : (
                <HallLayout center={index}>
                  <Hall />
                </HallLayout>
              )}
            </MembersOnly>
          ) : (
            <p className="blank">There is no building here.</p>
          )}
        </Frame>
      </div>
    </VisitHall.Provider>
  );
}
