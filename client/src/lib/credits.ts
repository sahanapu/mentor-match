/**
 * The credits BPA requires on the live site (WSAP p. 64). The team fills these in.
 * A blank one shows up as "missing" on the About page so nobody forgets it.
 */
export const credits = {
  Chapter: "",
  Team: "",
  Theme: "",
  School: "",
  City: "",
  State: "",
  Year: "2026-2027",
};

/** Where people can write to the team. Leave it blank until the team picks a shared address. */
export const contactEmail = "";

export const creditLine = Object.values(credits).filter(Boolean).join(" · ");
