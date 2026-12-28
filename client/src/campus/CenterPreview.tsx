/** A building's panel on the campus: what it is for, shortcuts, and what is happening there. */
import {
  CalendarDays,
  Inbox,
  Search,
  Compass,
  Send,
  MessagesSquare,
  GraduationCap,
  PenLine,
  Mail,
} from "lucide-react";
import type { ReactNode } from "react";
import { ArrowRight, Minus, Plus } from "../campus-icons";
import { useLive, useNow } from "../lib/live";
import { hallMentors, professors, sorted } from "../lib/people";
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
  score?: number;
};

const shortcuts = [Search, Inbox, CalendarDays];
const guide = [
  {
    Icon: Compass,
    title: "Compare your matches",
    detail: "See how each mentor fits your interests and career goals.",
  },
  {
    Icon: Send,
    title: "Introduce yourself",
    detail: "Share what you’re working on and where you feel stuck.",
  },
  {
    Icon: MessagesSquare,
    title: "Start a conversation",
    detail: "Once your mentor accepts, chat and plan your first session.",
  },
];

const outreachGuide = [
  {
    Icon: GraduationCap,
    title: "Explore research beyond Atria’s partners",
    detail: "Browse professors by field and see what they study. Look for someone whose work connects to a project, class, or question you want to explore.",
  },
  {
    Icon: PenLine,
    title: "Write a personal introduction",
    detail: "Atria can draft an email using your interests and projects. Edit it in your own voice or start with a message you’ve written.",
  },
  {
    Icon: Mail,
    title: "Send it from your own email",
    detail: "Save your draft to the Outbox, then open it in your email app and send it directly to the professor.",
  },
];

const headings = [
  "Featured mentors",
  "Open challenges",
  "Upcoming sessions",
  "Featured professors",
];
const empty = [
  "New mentors are joining. Check back soon.",
  "No open challenges right now.",
  "No sessions yet. Book one with your mentor.",
  "No professors are listed yet.",
];

function useFeatured(center: number): Item[] {
  const live = useLive();
  const now = useNow();
  const page = "/centers/" + centerSlugs[center];
  if (center === 0)
    return sorted(hallMentors(live, now), "Best match")
      .slice(0, 3)
      .map((m) => ({
        id: m.id,
        href: page + "?item=" + m.id,
        title: m.name,
        detail: m.field,
        score: live.recommendations.some(
          (r) => r.kind.tag === "Mentor" && r.targetId === m.id,
        )
          ? m.total
          : undefined,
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
  return sorted(professors(live), "Best match")
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      href: page + "?faculty=" + p.id,
      title: p.name,
      detail: p.field,
      face: <Avatar className="face" name={p.name} photo={p.photo} />,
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
  const outreach = centerSlugs[center] === "community";
  const destination = "/centers/" + centerSlugs[center] + (outreach ? "?tab=professors" : "");
  return (
    <>
      <p className="center-description">{centerDescriptions[center]}</p>
      {outreach && (
        <ul className="outreach-guide" aria-label="How outreach works">
          {outreachGuide.map(({ Icon, title, detail }) => (
            <li key={title}>
              <span className="outreach-guide-icon"><Icon size={19} aria-hidden /></span>
              <div>
                <strong>{title}</strong>
                <p>{detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!logIn && centerActions[center].length > 0 && (
        <div className="center-quick">
          {centerActions[center].map(([label, href], i) => {
            const Icon = shortcuts[i];
            return (
              <a key={label} href={href}>
                {center === 0 && <Icon size={20} aria-hidden />} {label}
                {center !== 0 && <ArrowRight size={15} />}
              </a>
            );
          })}
        </div>
      )}
      {center === 0 && !items.length ? (
        <>
          <h3>How mentorship works</h3>
          <ol className="mentor-guide">
            {guide.map(({ Icon, title, detail }) => (
              <li key={title}>
                <Icon size={20} aria-hidden />
                <div>
                  <strong>{title}</strong>
                  <small>{detail}</small>
                </div>
              </li>
            ))}
          </ol>
        </>
      ) : (
        (!logIn || items.length > 0) && (
          <>
            <h3>{headings[center]}</h3>
            {items.length ? (
              <div className="center-featured">
                {items.map(({ id, href, title, detail, face, score }) => (
                  <a key={String(id)} href={href}>
                    {face}
                    <strong>{title}</strong>
                    <small>{detail}</small>
                    {score !== undefined && (
                      <span className="preview-score">{score}% match</span>
                    )}
                  </a>
                ))}
              </div>
            ) : (
              <p>{empty[center]}</p>
            )}
          </>
        )
      )}
      <div className="center-preview-footer">
        {center === 0 && <span>Building preview</span>}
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
            href={destination}
          >
            Continue to {name} <ArrowRight size={18} />
          </a>
        )}
      </div>
    </>
  );
}
