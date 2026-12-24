/**
 * Remembers the SpacetimeDB token so a user stays signed in after a reload (FR-003).
 * Tries localStorage, then sessionStorage, then memory, because a browser can block storage.
 */
const KEY = 'mentormatch.token';

let memoryToken: string | undefined;

/** Reading `window.localStorage` itself can throw, so each store is opened inside a try. */
const stores: Array<() => Storage> = [() => window.localStorage, () => window.sessionStorage];

export function loadToken(): string | undefined {
  for (const open of stores) {
    try {
      const token = open().getItem(KEY);
      if (token) return token;
    } catch {
      // Storage is blocked. Try the next one.
    }
  }
  return memoryToken;
}

export function saveToken(token: string): void {
  memoryToken = token;
  for (const open of stores) {
    try {
      open().setItem(KEY, token);
      return;
    } catch {
      // Storage is blocked or full. Try the next one.
    }
  }
}

export function clearToken(): void {
  memoryToken = undefined;
  for (const open of stores) {
    try {
      open().removeItem(KEY);
    } catch {
      // Nothing was stored here.
    }
  }
}
