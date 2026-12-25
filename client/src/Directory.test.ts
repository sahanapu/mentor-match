import { expect, it, vi } from "vitest";
import { facets, fits } from "./Directory";
import { people, match, sample, read } from "./centerData";
it("combines groups and accepts alternatives within a group", () => {
  const p = people[0];
  const options = facets({ ...p, ...match(p, sample) }, false, [0]);
  expect(
    fits(options, { Collection: ["Saved"], Skills: ["Python", "GIS"] }),
  ).toBe(true);
  expect(fits(options, { Collection: ["Saved"], Skills: ["GIS"] })).toBe(false);
  expect(fits(options, {})).toBe(true);
});
it("preserves existing saved data while adding conference invitations", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => JSON.stringify({ saved: [2], calendar: true }),
  });
  try {
    const d = read();
    expect(d.saved).toEqual([2]);
    expect(d.calendar).toBe(true);
    expect(d.invitation).toBe("Pending");
    expect(Date.parse(d.inviteTime)).toBeGreaterThan(Date.now());
  } finally {
    vi.unstubAllGlobals();
  }
});
