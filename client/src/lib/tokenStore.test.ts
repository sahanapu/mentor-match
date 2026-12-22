import { afterEach, beforeEach, expect, test, vi } from 'vitest';

/** A small stand-in for browser storage. `blocked` acts like a browser that refuses it. */
function fakeStorage(blocked = false): Storage {
  const data = new Map<string, string>();
  const guard = () => {
    if (blocked) throw new Error('blocked');
  };
  return {
    getItem: (key: string) => (guard(), data.get(key) ?? null),
    setItem: (key: string, value: string) => (guard(), void data.set(key, value)),
    removeItem: (key: string) => (guard(), void data.delete(key)),
  } as Storage;
}

/** Load the module fresh, the way a page reload does, so memory starts empty. */
async function reload() {
  vi.resetModules();
  return import('./tokenStore');
}

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: fakeStorage(), sessionStorage: fakeStorage() });
});
afterEach(() => vi.unstubAllGlobals());

test('a token survives a reload, and clearing removes it', async () => {
  (await reload()).saveToken('abc');
  const store = await reload();
  expect(store.loadToken()).toBe('abc');
  store.clearToken();
  expect((await reload()).loadToken()).toBeUndefined();
});

test('falls back to sessionStorage when localStorage is blocked', async () => {
  vi.stubGlobal('window', { localStorage: fakeStorage(true), sessionStorage: fakeStorage() });
  (await reload()).saveToken('abc');
  expect((await reload()).loadToken()).toBe('abc');
});

test('falls back to memory when all storage is blocked', async () => {
  vi.stubGlobal('window', { localStorage: fakeStorage(true), sessionStorage: fakeStorage(true) });
  const store = await reload();
  store.saveToken('abc');
  expect(store.loadToken()).toBe('abc');
});
