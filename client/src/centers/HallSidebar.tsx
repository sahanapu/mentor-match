import {
  ArrowLeft,
  BookOpen,
  CircleUserRound,
  MessagesSquare,
  Trophy,
  Users,
} from "lucide-react";
import {
  createContext,
  useContext,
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
    <aside className="hall-sidebar">
      <a className="hall-brand" href={campus}>
        <AtriaLogo /> Atria
      </a>
      <a className="hall-back" href={campus}>
        <ArrowLeft aria-hidden="true" /> Go back to the campus
      </a>
      <nav className="hall-building-panel" aria-label="Visit another building">
        <h2>Visit another building</h2>
        {places.map((name, index) => {
          const Icon = icons[index];
          const slug = centerSlugs[index];
          return index === center ? (
            <span key={slug} aria-current="page">
              <Icon aria-hidden="true" /> {name}
            </span>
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
