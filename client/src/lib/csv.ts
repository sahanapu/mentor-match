import { randomCode } from "./randomCode";
/** Reads the mentor and professor lists an admin pastes or uploads. */

/** Split CSV or spreadsheet text into rows of cells. Quotes may hold commas and new lines. */
export function parseTable(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  // Cells copied from a spreadsheet are separated by tabs.
  const separator = clean.split("\n")[0].includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (clean[i + 1] === '"') cell += clean[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === separator) endCell();
    else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  endRow();
  return rows;
}

/** The other way around: rows of cells as CSV text that a spreadsheet opens. */
export const toCsv = (rows: (string | number)[][]) =>
  rows
    .map((row) =>
      row
        .map(String)
        .map((cell) =>
          /[",\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell,
        )
        .join(","),
    )
    .join("\r\n");

/** Rows as objects, using the first row as names: "Job title" becomes `jobtitle`. */
export function parseRecords(text: string): Record<string, string>[] {
  const [header = [], ...rows] = parseTable(text);
  const names = header.map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  return rows.map((row) =>
    Object.fromEntries(names.map((name, i) => [name, row[i] ?? ""])),
  );
}

/** "Python; SQL" or "Python, SQL" as a list. */
export const list = (cell = "") =>
  cell
    .split(/[;,|]/)
    .map((item) => item.trim())
    .filter(Boolean);

export function toFormat(cell = "") {
  const text = cell.toLowerCase();
  if (text.includes("person")) return { tag: "InPerson" } as const;
  if (text.includes("hybrid")) return { tag: "Hybrid" } as const;
  return { tag: "Remote" } as const;
}

export const MENTOR_COLUMNS =
  "Name, Email, Field, Organization, Job title, Bio, Interests, Skills, Format, Photo";

export const toMentor = (r: Record<string, string>) => ({
  email: r.email ?? "",
  name: r.name ?? "",
  field: r.field ?? "",
  org: r.organization ?? r.org ?? r.company ?? "",
  career: r.jobtitle ?? r.career ?? r.title ?? "",
  bio: r.bio ?? "",
  interests: list(r.interests),
  skills: list(r.skills),
  format: toFormat(r.format),
  photoUrl: r.photo ?? r.photourl ?? "",
  inviteCode: randomCode(),
});

export const PROFESSOR_COLUMNS =
  "Name, University, Field, Research topic, Skills, Career, Bio, Email, Format, Website";

export const toProfessor = (r: Record<string, string>) => ({
  name: r.name ?? "",
  org: r.university ?? r.organization ?? r.org ?? "",
  field: r.field ?? "",
  topic: r.researchtopic ?? r.topic ?? "",
  skills: list(r.skills).join(", "),
  career: r.career ?? "",
  bio: r.bio ?? "",
  email: r.email ?? "",
  format: toFormat(r.format),
  website: r.website ?? "",
});
