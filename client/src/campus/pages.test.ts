import { afterEach, expect, it, vi } from "vitest";
import { nextFromUrl } from "./pages";

const nextFor = (address: string) => {
  vi.stubGlobal("location", { search: "?next=" + encodeURIComponent(address) });
  return nextFromUrl();
};
afterEach(() => vi.unstubAllGlobals());

it.each([
  "/centers/conferences?tab=messages",
  "/meeting?item=12",
  "/admin?tab=people",
])("goes back to %s after logging in", (address) =>
  expect(nextFor(address)).toBe(address),
);
it.each([
  "//example.com",
  "https://example.com",
  "javascript:alert(1)",
  "/dashboard",
])("ignores %s", (address) => expect(nextFor(address)).toBe(""));
