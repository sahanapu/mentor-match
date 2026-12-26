import { expect, test } from "vitest";
import {
  levelFor,
  percentDone,
  showCount,
  toNextLevel,
  weekStreak,
} from "./progress";

test("levels open at one and three", () => {
  expect([0, 1, 2, 3, 9].map(levelFor)).toEqual([1, 2, 2, 3, 3]);
  expect([0, 1, 2, 3, 9].map(toNextLevel)).toEqual([1, 2, 1, 0, 0]);
});

test("counts read like a sentence", () => {
  expect(showCount(2, 1)).toBe("1 finished session");
  expect(showCount(2, 0)).toBe("0 finished sessions");
});

test("percent done is rounded", () => {
  expect(
    percentDone([
      ["a", true],
      ["b", false],
      ["c", false],
    ]),
  ).toBe(33);
});

test("a streak counts weeks in a row and forgives a quiet current week", () => {
  const day = (month: number, date: number) =>
    new Date(2027, month, date, 12).getTime();
  const now = day(0, 21);
  expect(weekStreak([], now)).toBe(0);
  expect(weekStreak([day(0, 20), day(0, 19)], now)).toBe(1);
  expect(weekStreak([day(0, 13), day(0, 5)], now)).toBe(2);
  expect(weekStreak([day(0, 5)], now)).toBe(0); // a whole week was missed
});

test("a streak survives the week the clocks change", () => {
  const sundays = [7, 14, 21].map((d) => new Date(2027, 2, d, 12).getTime());
  expect(weekStreak(sundays, new Date(2027, 2, 21, 20).getTime())).toBe(3);
});
