// Keep normalization aligned with server/src/moderation.rs. This also runs in the draft API.
import words from "../server/assets/moderation.json" with { type: "json" };
const terms = new Set(words.map((w) => w.replaceAll(" ", "")));
const phrases = words.filter((w) => w.includes(" ")).map((w) => w.split(" "));
const max = Math.max(...Array.from(terms, (w) => w.length));
const substitutes: Record<string, string> = {
  "1": "i",
  "!": "i",
  і: "i",
  ı: "i",
  "|": "i",
  "0": "o",
  ο: "o",
  о: "o",
  "3": "e",
  е: "e",
  "4": "a",
  "@": "a",
  а: "a",
  $: "s",
  "5": "s",
  ѕ: "s",
  "7": "t",
  "+": "t",
  "8": "b",
  υ: "u",
  с: "c",
  к: "k",
  х: "x",
};
export const moderationMessage =
  "Please remove profanity or abusive language before continuing.";
/** A star can stand for any letter but the first: there it is a bullet point or bold text. */
const spells = (value: string, word: string) =>
  value === word ||
  (value.length === word.length &&
    !value.startsWith("*") &&
    [...value].every((c, i) => c === "*" || c === word[i]));
const isTerm = (value: string) =>
  value.includes("*")
    ? [...terms].some((word) => spells(value, word))
    : terms.has(value);
/** Whether some of these parts, joined in order, spell a blocked word. */
function anyBlocked(parts: string[]) {
  for (let i = 0; i < parts.length; i++) {
    let raw = "",
      folded = "";
    for (let j = i; j < parts.length; j++) {
      raw += parts[j];
      for (const c of parts[j]) if (!folded.endsWith(c)) folded += c;
      if (raw.length > max * 8 || folded.length > max) break;
      if (isTerm(raw) || isTerm(folded)) return true;
    }
  }
  return false;
}
/**
 * Looks at each word with its punctuation taken out ("f.u.c.k"), at letters spaced apart
 * ("f u c k"), and at whole phrases. Other words next to each other are never joined, so
 * "graded as S tier" is fine.
 */
function blocked(text: string) {
  const all: string[] = [];
  let spaced: string[] = [];
  for (const word of text.split(/\s+/)) {
    const parts: string[] = word.match(/[a-z*]+/g) ?? [];
    const joined = parts.join("");
    if (joined.length === 1) spaced.push(joined);
    else {
      if (anyBlocked(spaced) || anyBlocked(parts)) return true;
      spaced = [];
    }
    if (joined) all.push(joined);
  }
  return (
    anyBlocked(spaced) ||
    phrases.some((phrase) =>
      all.some((_, at) =>
        phrase.every((word, i) => spells(all[at + i] ?? "", word)),
      ),
    )
  );
}
/**
 * Blanks out numbers that stand alone, such as "4:55" or "$5". Their digits aren't letters in
 * disguise. A digit inside a word, as in "sh1t", stays.
 */
const withoutNumbers = (text: string) =>
  text.replace(/[\p{L}\p{N}@$!|+*]+/gu, (run) =>
    /^\$?\d+$/.test(run) ? " " : run,
  );
export function inappropriate(text: string) {
  // The second set takes no space on screen, so it can hide inside a word.
  const plain = text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "");
  const normalized = withoutNumbers(plain).replace(
    /[^a-z*]/gu,
    (c) => substitutes[c] ?? c,
  );
  return blocked(normalized) || blocked(text.toLowerCase());
}
