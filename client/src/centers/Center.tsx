/** Picks the building for the address, and who may enter. */
import { useEffect, type ReactNode } from "react";
import { useLive } from "../lib/live";
import { centerSlugs, places } from "../places";
import { Frame } from "../ui/Frame";
import { Community } from "./Community";
import { CompetitionCenter } from "./CompetitionCenter";
import { ConferenceCenter } from "./ConferenceCenter";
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
  const slug = location.pathname.split("/")[2];
  // Outreach Hall is the older name of Community Commons. Old links still work.
  const index = slug === "outreach" ? 3 : centerSlugs.indexOf(slug);
  const Hall = halls[index];
  useEffect(() => {
    document.title = (places[index] ?? "Not found") + " · Atria";
  }, [index]);
  return (
    <Frame className={"center" + index}>
      {Hall ? (
        <MembersOnly>
          <Hall />
        </MembersOnly>
      ) : (
        <p className="blank">There is no building here.</p>
      )}
    </Frame>
  );
}
