/** Turns docs/WORKS-CITED.md into sections, so the site and the document always match. */
export type Section = { title: string; entries: string[] };

export function citations(markdown: string): Section[] {
  const sections: Section[] = [];
  for (const line of markdown.split("\n")) {
    if (line.startsWith("## "))
      sections.push({ title: line.slice(3).trim(), entries: [] });
    else if (line.startsWith("- "))
      sections.at(-1)?.entries.push(line.slice(2));
  }
  return sections.filter((section) => section.entries.length > 0);
}

/** Splits "Meta. *React*. 2026" so the title between the stars can be italic. */
export const italics = (entry: string) =>
  entry
    .split(/\*([^*]+)\*/)
    .map((text, i) => ({ text, italic: i % 2 === 1 }))
    .filter((part) => part.text);
