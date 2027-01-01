/** The panels the campus can show. 0 to 3 are the four buildings, in the order of `places`. */
import { places } from "../places";

export const P = {
  campus: 4,
  progress: 5,
  messages: 6,
  notices: 7,
  settings: 8,
  logout: 9,
  profile: 10,
  auth: 11,
  setup: 12,
};

export const titles = [
  ...places,
  "Campus",
  "My Progress",
  "Messages",
  "Notifications",
  "Settings",
  "Log Out",
  "My Profile",
  "Welcome to MentorshipMatch",
  "Set up your profile",
];

/** Links from other pages open a panel with `/dashboard?panel=messages`. */
export const panelFromUrl = () => {
  const name = new URLSearchParams(location.search).get("panel") ?? "";
  return P[name as keyof typeof P] ?? P.campus;
};

/** Where to go after logging in. Only our own pages, so a link can't send people away. */
export const nextFromUrl = () => {
  const next = new URLSearchParams(location.search).get("next") ?? "";
  return /^\/(centers\/|meeting\?|admin)/.test(next) ? next : "";
};
