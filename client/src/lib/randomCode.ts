/**
 * A code nobody can guess, for invite links, reset links and backup call rooms.
 *
 * It is made here and not on the server, because SpacetimeDB's random numbers start from the
 * clock. The browser's come from the computer itself.
 */
export function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
