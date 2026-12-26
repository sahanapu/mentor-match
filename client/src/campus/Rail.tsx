/** The sidebar. It slides open on hover; the button at the top keeps it open. */
import {
  Bell,
  ChartNoAxesCombined,
  House,
  LogOut,
  MessageCircleMore,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
} from "../campus-icons";
import { places } from "../places";
import { Avatar } from "../ui/Avatar";
import { P, titles } from "./pages";

const icons: Record<number, typeof House> = {
  [P.campus]: House,
  [P.progress]: ChartNoAxesCombined,
  [P.messages]: MessageCircleMore,
  [P.notices]: Bell,
  [P.settings]: Settings,
  [P.logout]: LogOut,
};

export function Rail({
  page,
  go,
  mobile,
  menu,
  closeMenu,
  pinned,
  setPinned,
  person,
  counts,
}: {
  page: number;
  go: (page: number) => void;
  mobile: boolean;
  menu: boolean;
  closeMenu: () => void;
  pinned: boolean;
  setPinned: (pinned: boolean) => void;
  /** Undefined while signed out. */
  person?: { displayName: string; photoUrl: string; role: { tag: string } };
  /** How many new things wait on a page, by page number. */
  counts: Record<number, number>;
}) {
  const navButton = (i: number) => {
    const Icon = icons[i];
    const count = counts[i] ?? 0;
    const label = count ? `${titles[i]}, ${count} new` : titles[i];
    return (
      <button
        key={i}
        aria-label={label}
        title={label}
        className={page === i ? "active" : ""}
        onClick={() => go(i)}
      >
        <Icon size={20} />
        <span>{titles[i]}</span>
        {count > 0 && <i className="dot" aria-hidden />}
      </button>
    );
  };
  return (
    <aside
      className={"rail " + (menu ? "show" : "")}
      data-pinned={pinned}
      aria-label="Sidebar"
    >
      <button
        className="rail-toggle"
        aria-label={mobile || pinned ? "Collapse sidebar" : "Keep sidebar open"}
        aria-expanded={mobile ? menu : pinned}
        aria-controls="campus-menu"
        onClick={() => (mobile ? closeMenu() : setPinned(!pinned))}
      >
        {!pinned && !mobile ? (
          <PanelLeftOpen size={20} />
        ) : (
          <PanelLeftClose size={20} />
        )}
      </button>
      <button
        className="brand"
        aria-label="Atria campus"
        onClick={() => go(P.campus)}
      >
        <svg width="31" height="31" viewBox="0 0 34 34">
          <defs>
            <linearGradient id="brand" x2="1" y2="1">
              <stop stopColor="#101010" />
              <stop offset="1" stopColor="#555555" />
            </linearGradient>
          </defs>
          <path
            d="M5 24V11Q5 4 11 9L23 23Q29 29 29 21V11Q29 4 23 9L11 23Q5 29 5 21"
            fill="none"
            stroke="url(#brand)"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </svg>
        <span>Atria</span>
      </button>
      <nav id="campus-menu" aria-label="Campus menu">
        {(person
          ? [P.campus, P.progress, P.messages, P.notices]
          : [P.campus]
        ).map(navButton)}
        {person?.role.tag === "Admin" && (
          <button
            aria-label="Admin"
            title="Admin"
            onClick={() => location.assign("/admin")}
          >
            <Shield size={20} />
            <span>Admin</span>
          </button>
        )}
      </nav>
      {mobile &&
        places.map((v, i) => (
          <button key={i} onClick={() => go(i)}>
            {v}
          </button>
        ))}
      <footer>
        {(person ? [P.settings, P.logout] : [P.settings]).map(navButton)}
        <button
          className="rail-profile"
          title={person ? "My Profile" : "Log in"}
          onClick={() => go(person ? P.profile : P.auth)}
        >
          <Avatar
            className="face"
            name={person?.displayName ?? "A"}
            photo={person?.photoUrl}
          />
          <span>{person?.displayName ?? "Log in"}</span>
        </button>
      </footer>
    </aside>
  );
}
