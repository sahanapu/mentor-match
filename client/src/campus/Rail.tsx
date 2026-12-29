/** The sidebar. It slides open on hover; the button at the top keeps it open. */
import {
  Bell,
  BarChart3,
  House,
  LogOut,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { places } from "../places";
import { AtriaLogo } from "../ui/AtriaLogo";
import { Avatar } from "../ui/Avatar";
import { P, titles } from "./pages";

const icons: Record<number, LucideIcon> = {
  [P.campus]: House,
  [P.progress]: BarChart3,
  [P.messages]: MessagesSquare,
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
  navigation,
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
  navigation?: {
    items: { label: string; icon: LucideIcon }[];
    profile: number;
    logout: number;
    busy?: boolean;
  };
}) {
  const navButton = (i: number) => {
    const Icon = navigation?.items[i]?.icon ?? (navigation ? LogOut : icons[i]);
    const title = navigation
      ? (navigation.items[i]?.label ?? "Log out")
      : titles[i];
    const count = counts[i] ?? 0;
    const label = count ? `${title}, ${count} new` : title;
    return (
      <button
        key={i}
        aria-label={label}
        title={label}
        className={page === i ? "active" : ""}
        aria-current={page === i ? "page" : undefined}
        disabled={navigation?.logout === i && navigation.busy}
        onClick={() => go(i)}
      >
        <Icon size={20} />
        <span>{title}</span>
        {count > 0 && <i className="dot" aria-hidden />}
      </button>
    );
  };
  return (
    <aside
      className={"rail " + (menu ? "show" : "")}
      data-pinned={pinned}
      aria-label="Sidebar"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu) closeMenu();
      }}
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
        onClick={() => go(navigation ? 0 : P.campus)}
      >
        <AtriaLogo />
        <span>Atria</span>
      </button>
      <nav id="campus-menu" aria-label="Campus menu">
        {(navigation
          ? navigation.items.map((_, i) => i)
          : person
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
        !navigation &&
        places.map((v, i) => (
          <button key={i} onClick={() => go(i)}>
            {v}
          </button>
        ))}
      <footer>
        {(navigation
          ? [navigation.logout]
          : person
            ? [P.settings, P.logout]
            : [P.settings]
        ).map(navButton)}
        <button
          className={
            "rail-profile" +
            (page === (navigation?.profile ?? P.profile) ? " active" : "")
          }
          aria-current={
            page === (navigation?.profile ?? P.profile) ? "page" : undefined
          }
          aria-label={person ? "My Profile" : "Log in"}
          title={person ? "My Profile" : "Log in"}
          onClick={() =>
            go(navigation?.profile ?? (person ? P.profile : P.auth))
          }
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
