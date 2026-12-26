function glyph(path: string) {
  return function CampusIcon({ size = 22 }: { size?: number }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    );
  };
}

export const House = glyph(
  "M3 10l9-6 9 6M5 10v10h14V10M9 20v-6a3 3 0 0 1 6 0v6M3 20h18",
);
export const ChartNoAxesCombined = glyph(
  "M4 18h5v-4h5v-4h5M15 6h5v5M20 6l-5 5",
);
export const MessageCircleMore = glyph("M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5");
export const Bell = glyph("M12 3v3M5 17h14l-2-4V10a5 5 0 0 0-10 0v3zM10 20h4");
export const Settings = glyph("M5 4v16M12 4v16M19 4v16M3 9h4m3 6h4m3-7h4");
export const LogOut = glyph("M11 4H5v16h6m0-8h10m-4-4 4 4-4 4");
export const CalendarDays = glyph(
  "M4 6h16v14H4zm0 4h16M8 4v4m8-4v4m-8 8h2m4 0h2",
);
export const ArrowRight = glyph("M4 12h15m-5-5 5 5-5 5");
export const X = glyph("m6 6 12 12M18 6 6 18");
export const Check = glyph("m5 12 4 4 10-9");
export const Plus = glyph("M5 12h14m-7-7v14");
export const Minus = glyph("M5 12h14");
export const Menu = glyph("M4 7h16M4 12h11M4 17h16");
export const PanelLeftClose = glyph("M4 5h16v14H4zm5 0v14m7-10-3 3 3 3");
export const PanelLeftOpen = glyph("M4 5h16v14H4zm5 0v14m4-10 3 3-3 3");
export const Send = glyph("m3 4 18 8-18 8 4-8zm4 8h14");
export const Shield = glyph(
  "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4",
);
