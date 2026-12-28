import { Go, useQuery } from "../lib/query";
import { useMember } from "../lib/live";
import {
  ArrowLeft,
  Menu,
  X,
  BookOpen,
  CircleUserRound,
  MessagesSquare,
  Trophy,
  Users,
} from "lucide-react";
import {
  createContext,
  useContext,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

import { AtriaLogo } from "../ui/AtriaLogo";
import { centerSlugs, places } from "../places";

import "./hall-sidebar.css";

export const VisitHall = createContext<(index: number) => void>(() => {});

const icons = [BookOpen, Trophy, Users, MessagesSquare];

export function HallLayout({
  center,
  children,
}: {
  center: number;
  children: ReactNode;
}) {
  return (
    <div className="hall-layout">
      <HallSidebar center={center} />
      <div className="hall-content">{children}</div>
    </div>
  );
}

function HallSidebar({ center }: { center: number }) {
  const [open, setOpen] = useState(false);
  const { role } = useMember();
  const query = useQuery();
  const tab = query.get("tab");
  const sections =
    center === 2
      ? [
          ["meetings", "Meetings"],
          ["messages", "Messages"],
          ["forum", "Group forum"],
        ]
      : center === 3
        ? [
            ...(role === "Student" ? [["messages", "Email"]] : []),
            ["professors", "Professor directory"],
          ]
        : [];
  const current =
    center === 2
      ? ["messages", "forum"].includes(tab)
        ? tab
        : "meetings"
      : ["messages", "outbox", "review", "history"].includes(tab) ||
          query.id("compose")
        ? "messages"
        : "professors";
  const campus = "/dashboard?fromHall=" + centerSlugs[center];
  const visit = useContext(VisitHall);

  function travel(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    visit(index);
  }

  return (
    <aside
      className="hall-sidebar"
      data-open={open}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <a className="hall-brand" href={campus}>
        <AtriaLogo /> Atria
      </a>
      <a className="hall-back" href={campus}>
        <ArrowLeft aria-hidden="true" /> Go back to the campus
      </a>
      <button
        className="hall-toggle"
        aria-expanded={open}
        aria-controls="hall-buildings"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={18} /> : <Menu size={18} />} {open ? "Close" : "Menu"}
      </button>
      <nav
        id="hall-buildings"
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
        className="hall-building-panel"
        aria-label="Visit another building"
      >
        <h2>Visit another building</h2>
        {places.map((name, index) => {
          const Icon = icons[index];
          const slug = centerSlugs[index];
          return index === center ? (
            <div className="hall-current" key={slug}>
              <span aria-current="page">
                <Icon aria-hidden="true" /> {name}
              </span>
              {sections.length > 0 && (
                <div className="hall-sub">
                  {sections.map(([id, label]) => (
                    <Go
                      key={id}
                      to={{ tab: id }}
                      aria-current={current === id ? "page" : undefined}
                    >
                      {label}
                    </Go>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <a
              key={slug}
              href={`/centers/${slug}`}
              onClick={(event) => travel(event, index)}
            >
              <Icon aria-hidden="true" /> {name}
            </a>
          );
        })}
      </nav>
      <a className="hall-own-profile" href="/dashboard?panel=profile">
        <CircleUserRound aria-hidden="true" /> My profile
      </a>
    </aside>
  );
}
