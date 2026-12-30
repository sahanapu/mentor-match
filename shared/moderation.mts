// Keep normalization aligned with server/src/moderation.rs. This also runs in the draft API.
import words from "../server/assets/moderation.json" with { type: "json" };
const terms = new Set(words.map((w) => w.replaceAll(" ", "")));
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
function matches(value: string) {
  if (!value.includes("*")) return terms.has(value);
  return words.some((w) => {
    const word = w.replaceAll(" ", "");
    return (
      word.length === value.length &&
      [...value].every((c, i) => c === "*" || c === word[i])
    );
  });
}
function blocked(text: string) {
  const parts = text.match(/[a-z*]+/g) ?? [];
  for (let i = 0; i < parts.length; i++) {
    let raw = "",
      folded = "";
    for (let j = i; j < parts.length; j++) {
      raw += parts[j];
      if (raw.length > max * 8) break;
      for (const c of parts[j]) if (!folded.endsWith(c)) folded += c;
      if (folded.length > max) break;
      if (matches(raw) || matches(folded)) return true;
    }
  }
  return false;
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
  const plain = text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "");
  const normalized = withoutNumbers(plain).replace(
    /[^a-z*]/gu,
    (c) => substitutes[c] ?? " ",
  );
  return (
    normalized.includes("***") ||
    blocked(normalized) ||
    blocked(text.toLowerCase())
  );
}
