import { Timestamp } from "spacetimedb";
import { expect, test } from "vitest";
import { fromInput, ms, showDeadline, showSoon, toInput, weekOf } from "./time";

const at = (...parts: [number, number, number, number?, number?]) =>
  new Date(...parts);
const stamp = (date: Date) => Timestamp.fromDate(date);
const now = at(2027, 0, 7, 16, 0).getTime(); // Thursday, January 7

test("deadlines count calendar days, not 24-hour blocks", () => {
  expect(showDeadline(stamp(at(2027, 0, 7, 15)), now)).toBe("Closed");
  expect(showDeadline(stamp(at(2027, 0, 7, 23)), now)).toBe("Due today");
  expect(showDeadline(stamp(at(2027, 0, 8, 1)), now)).toBe("1 day left");
  expect(showDeadline(stamp(at(2027, 0, 13, 1)), now)).toBe("6 days left");
});

test("today and tomorrow are named", () => {
  expect(showSoon(stamp(at(2027, 0, 7, 16, 30)), now)).toBe("Today · 4:30 PM");
  expect(showSoon(stamp(at(2027, 0, 8, 9)), now)).toBe("Tomorrow · 9:00 AM");
  expect(showSoon(stamp(at(2027, 0, 9, 9)), now)).toBe("Jan 9 · 9:00 AM");
});

test("weeks start on Monday", () => {
  const monday = at(2027, 0, 4).getTime();
  expect(weekOf(now)).toBe(monday);
  expect(weekOf(at(2027, 0, 10, 23, 59).getTime())).toBe(monday); // Sunday
  expect(weekOf(monday)).toBe(monday);
});

test("a date input keeps the time someone picked", () => {
  const picked = "2027-03-20T14:45";
  expect(toInput(ms(fromInput(picked)))).toBe(picked);
  expect(() => fromInput("")).toThrow("Choose a date and time.");
});
