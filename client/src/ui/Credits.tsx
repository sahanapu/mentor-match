import { creditLine } from "../lib/credits";

/** At the bottom of every page. BPA requires the credits on the live site (WSAP p. 64). */
export const Credits = () => (
  <footer className="fine">
    MentorshipMatch · <a href="/about">About</a> ·{" "}
    <a href="/privacy">Privacy</a> · <a href="/works-cited">Works cited</a>
    {creditLine && <> · {creditLine}</>}
  </footer>
);
