/** Interests and skills. "Python" and "python" count as the same one, like on the server. */
export const MAX_TAGS = 8;

/** Add names to a list, skipping repeats and stopping at the most the server allows. */
export function addTags(current: string[], names: string[]) {
  const result = [...current];
  for (const name of names) {
    const clean = name.trim();
    const repeat = result.some((t) => t.toLowerCase() === clean.toLowerCase());
    if (clean.length > 1 && !repeat) result.push(clean);
  }
  return result.slice(0, MAX_TAGS);
}
