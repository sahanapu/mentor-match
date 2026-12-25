import { describe, it, expect } from "vitest";
import { sample, people, match } from "./centerData";
describe("Center matching", () => {
  it("uses the same deterministic evidence and weighting for both directories", () => {
    for (const p of people.slice(0, 6)) {
      const value = match(p, sample);
      expect(value).toEqual(match(people[p.id + 6], sample));
      expect(value.total).toBe(
        Math.round(value.parts.reduce((a, b) => a + b) / 4),
      );
      expect(value.parts.every((x) => x >= 0 && x <= 100)).toBe(true);
    }
  });
  it("responds to résumé evidence independently of career goals", () => {
    const p = people[2];
    const result = match(p, sample);
    expect(result.parts[0]).toBeGreaterThan(0);
    expect(match(p, { ...sample, resume: "" }).parts).toEqual([
      0,
      ...result.parts.slice(1),
    ]);
    expect(match(p, { ...sample, goals: "designer" }).parts[3]).toBe(0);
  });
  it("reorders mentors when the student changes fields", () => {
    const s = {
      ...sample,
      skills: "CAD robotics Python",
      goals: "robotics engineer",
      interests: "robotics engineering",
      resume: "Built a robotics prototype with CAD and Python.",
    };
    expect(match(people[4], s).total).toBeGreaterThan(
      match(people[2], s).total,
    );
  });
});
