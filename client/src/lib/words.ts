/** ['robotics', 'coding'] becomes "robotics and coding". */
export const joinWords = (words: string[]) => new Intl.ListFormat('en', { type: 'conjunction' }).format(words);

/** The most common values first, so filter buttons show the ones that find the most. */
export function mostCommon(values: string[], limit: number): string[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([value]) => value);
}

/** True when every word typed appears somewhere in the text, in any order. */
export function matchesSearch(text: string, typed: string): boolean {
  const haystack = text.toLowerCase();
  return typed.toLowerCase().split(/\s+/).every((word) => haystack.includes(word));
}
