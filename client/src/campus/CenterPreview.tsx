/** A building's panel on the campus: what it is for, shortcuts, and what is happening there. */
import type { ReactNode } from "react";
import { ArrowRight, Minus, Plus } from "../campus-icons";
import { useLive, useNow } from "../lib/live";
import { mentors, sorted } from "../lib/people";
import { ms, showDeadline, showSoon } from "../lib/time";
import {
  centerActions,
  centerDescriptions,
  centerSlugs,
  places,
} from "../places";
import { Avatar } from "../ui/Avatar";

type Item = {
  id: bigint;
  href: string;
  title: string;
  detail: string;
  /** A photo or initials above the title. */
  face?: ReactNode;
};

const headings = [
  "Featured mentors",
  "Open challenges",
  "Upcoming sessions",
  "Active discussions",
];
const empty = [
  "New mentors are joining. Check back soon.",
  "No open challenges right now.",
  "No sessions yet. Book one with your mentor.",
  "Nobody has posted yet. Start the first discussion.",
];

function useFeatured(center: number): Item[] {
  const live = useLive();
  const now = useNow();
  const page = "/centers/" + centerSlugs[center];
  if (center === 0)
    return sorted(mentors(live, now), "Best match")
      .slice(0, 3)
      .map((m) => ({
        id: m.id,
        href: page + "?item=" + m.id,
        title: m.name,
        detail: m.field,
        face: <Avatar className="face" name={m.name} photo={m.photo} />,
      }));
  if (center === 1)
    return live.competitions
      .filter((c) => c.status.tag === "Open" && ms(c.deadline) > now)
      .sort((a, b) => ms(a.deadline) - ms(b.deadline))
      .slice(0, 3)
      .map((c) => ({
        id: c.id,
        href: page + "?item=" + c.id,
        title: c.title,
        detail: c.field + " · " + showDeadline(c.deadline, now),
      }));
  if (center === 2)
    return live.bookings
      .filter((b) => b.status.tag === "Scheduled" && ms(b.endsAt) > now)
      .sort((a, b) => ms(a.startsAt) - ms(b.startsAt))
      .slice(0, 3)
      .map((b) => ({
        id: b.id,
        href: page + "?item=" + b.id,
        title: b.topic,
        detail: showSoon(b.startsAt, now),
      }));
  return [...live.posts]
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt))
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      href: page + "?item=" + p.id,
      title: p.title,
      detail: p.field + " · " + live.nameOf(p.authorId),
    }));
}

export function CenterPreview({
  center,
  level,
  setLevel,
  logIn,
  enter,
}: {
  enter: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  center: number;
  level: number;
  setLevel: (level: number) => void;
  /** Shown in place of "Continue" while signed out. */
  logIn?: () => void;
}) {
  const items = useFeatured(center);
  const name = places[center];
  return (
    <>
      <p className="center-description">{centerDescriptions[center]}</p>
      {!logIn && (
        <div className="center-quick">
          {centerActions[center].map(([label, href]) => (
            <a key={label} href={href}>
              {label}
              <ArrowRight size={15} />
            </a>
          ))}
        </div>
      )}
      {(!logIn || items.length > 0) && (
        <>
          <h3>{headings[center]}</h3>
          {items.length ? (
            <div className="center-featured">
              {items.map(({ id, href, title, detail, face }) => (
                <a key={String(id)} href={href}>
                  {face}
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </a>
              ))}
            </div>
          ) : (
            <p>{empty[center]}</p>
          )}
        </>
      )}
      <div className="center-preview-footer">
        <div className="tiers" role="group" aria-label={name + " level"}>
          <button
            disabled={level === 1}
            aria-label={"Preview " + name + " one level lower"}
            title="Preview a lower level"
            onClick={() => setLevel(level - 1)}
          >
            <Minus size={14} />
          </button>
          <span aria-live="polite">Level {level}</span>
          <button
            disabled={level === 3}
            aria-label={"Preview " + name + " one level higher"}
            title="Preview a higher level"
            onClick={() => setLevel(level + 1)}
          >
            <Plus size={14} />
          </button>
        </div>
        {logIn ? (
          <button className="center-continue" onClick={logIn}>
            Log in to enter {name} <ArrowRight size={18} />
          </button>
        ) : (
          <a
            className="center-continue"
            onClick={enter}
            href={"/centers/" + centerSlugs[center]}
          >
            Continue to {name} <ArrowRight size={18} />
          </a>
        )}
      </div>
    </>
  );
}
