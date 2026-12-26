import { Timestamp } from "spacetimedb";
import { describe, expect, it } from "vitest";
import {
  averageStars,
  lastWeeks,
  starCounts,
  ticks,
  utcMonday,
} from "./report";

const monday = Date.UTC(2026, 11, 21);
const week = (start: number, students: number, ratings = [0, 0, 0, 0, 0]) => ({
  weekStart: Timestamp.fromDate(new Date(start)),
  students,
  mentors: 0,
  companies: 0,
  requestsSent: 0,
  requestsAccepted: 0,
  sessionsCompleted: 0,
  ratings,
});

describe("report", () => {
  it("starts weeks on Monday, like the server", () => {
    expect(utcMonday(monday)).toBe(monday);
    expect(utcMonday(Date.UTC(2026, 11, 27, 23, 59))).toBe(monday);
    expect(utcMonday(Date.UTC(2026, 11, 20, 23, 59))).toBe(
      Date.UTC(2026, 11, 14),
    );
  });
  it("fills in quiet weeks and drops old ones", () => {
    const weeks = [
      week(Date.UTC(2026, 9, 5), 9),
      week(Date.UTC(2026, 11, 7), 2),
      week(monday, 5),
    ];
    const now = Date.UTC(2026, 11, 25);
    expect(lastWeeks(weeks, 4, now).map((w) => w.students)).toEqual([
      0, 2, 0, 5,
    ]);
  });
  it("counts and averages stars", () => {
    const counts = starCounts([
      week(0, 0, [1, 0, 0, 0, 2]),
      week(0, 0, [0, 0, 0, 1, 0]),
    ]);
    expect(counts).toEqual([1, 0, 0, 1, 2]);
    expect(averageStars(counts)).toBe(3.75);
    expect(averageStars([0, 0, 0, 0, 0])).toBeUndefined();
  });
  it("picks round numbers that reach the top", () => {
    expect(ticks(0)).toEqual([0, 1]);
    expect(ticks(3)).toEqual([0, 1, 2, 3]);
    expect(ticks(7)).toEqual([0, 2, 4, 6, 8]);
    expect(ticks(17)).toEqual([0, 5, 10, 15, 20]);
    expect(ticks(39)).toEqual([0, 10, 20, 30, 40]);
    expect(ticks(170)).toEqual([0, 50, 100, 150, 200]);
  });
});
