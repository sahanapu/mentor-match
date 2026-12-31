import {
  isDone,
  objectives,
  destination as objectiveLink,
} from "../lib/objectives";
import { guideFor } from "../centers/CompetitionGuides";
/** A building's panel on the campus: what it is for, shortcuts, and what is happening there. */
import {
  Trophy,
  Code,
  Briefcase,
  MessageCircle,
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
import { ArrowRight } from "../campus-icons";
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
  id: bigint | string;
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
    detail:
      "Browse professors by field and see what they study. Look for someone whose work connects to a project, class, or question you want to explore.",
  },
  {
    Icon: PenLine,
    title: "Write a personal introduction",
    detail:
      "Atria can draft an email using your interests and projects. Edit it in your own voice or start with a message you’ve written.",
  },
  {
    Icon: Mail,
    title: "Send it from your own email",
    detail:
      "Save your draft to the Outbox, then open it in your email app and send it directly to the professor.",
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
  if (center === 1) {
    return live.competitions
      .filter((c) => c.status.tag === "Open" && ms(c.deadline) > now)
      .sort((a, b) => ms(a.deadline) - ms(b.deadline))
      .slice(0, 3)
      .map((c) => {
        const cover = guideFor(c, live)?.cover;
        return {
          id: c.id,
          href: page + "?item=" + c.id,
          title: c.title,
          face: cover ? (
            <img className="face challenge-mini" alt="" src={cover} />
          ) : (
            <Trophy className="face" />
          ),
          detail: c.field + " · " + showDeadline(c.deadline, now),
        };
      });
  }
  if (center === 2) {
    return live.bookings
      .filter((b) => b.status.tag === "Scheduled" && ms(b.endsAt) > now)
      .sort((a, b) => ms(a.startsAt) - ms(b.startsAt))
      .slice(0, 3)
      .map((b) => {
        const other = b.studentId === live.me?.id ? b.mentorId : b.studentId;
        return {
          id: b.id,
          href: page + "?item=" + b.id,
          title: b.topic,
          face: (
            <Avatar
              className="face"
              name={live.nameOf(other)}
              photo={live.profileOf(other)?.photoUrl}
            />
          ),
          detail: showSoon(b.startsAt, now),
        };
      });
  }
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

  logIn,
  enter,
}: {
  enter: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  center: number;

  /** Shown in place of "Continue" while signed out. */
  logIn?: () => void;
}) {
  const items = useFeatured(center);
  const live = useLive();
  const { me } = live;
  const role = me?.role.tag;
  const next = objectives[center].findIndex((_, i) => !isDone(live, center, i));
  const name = places[center];
  const outreach = centerSlugs[center] === "community";
  const destination =
    "/centers/" + centerSlugs[center] + (outreach ? "?tab=professors" : "");
  return (
    <>
      <p className="center-description">{centerDescriptions[center]}</p>
      {outreach && (
        <ul className="outreach-guide" aria-label="How outreach works">
          {outreachGuide.map(({ Icon, title, detail }) => (
            <li key={title}>
              <span className="outreach-guide-icon">
                <Icon size={19} aria-hidden />
              </span>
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
            // Only students have a Requests tab.
            if (label === "My requests" && role !== "Student") return null;
            const Icon = (
              center === 1
                ? [Trophy, Code, Briefcase]
                : center === 2
                  ? [CalendarDays, MessageCircle, MessagesSquare]
                  : shortcuts
            )[i];
            return (
              <a key={label} href={href}>
                <Icon size={20} aria-hidden /> {label}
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
      {(center === 1 || center === 2) && (
        <div className="preview-objective">
          <strong>
            {next < 0 ? "All objectives complete" : "Next objective"}
          </strong>
          <div>
            {objectives[center].map(([name], i) => (
              <i key={name} data-complete={isDone(live, center, i)} />
            ))}
          </div>
          {next >= 0 && (
            <a href={objectiveLink(center, next, live)}>
              {objectives[center][next][0]} <ArrowRight size={16} />
            </a>
          )}
        </div>
      )}
      <div className="center-preview-footer">
        {logIn ? (
          <button className="center-continue" onClick={logIn}>
            Log in to enter {name} <ArrowRight size={18} />
          </button>
        ) : (
          <a className="center-continue" onClick={enter} href={destination}>
            Continue to {name} <ArrowRight size={18} />
          </a>
        )}
      </div>
    </>
  );
}
