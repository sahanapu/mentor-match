import { Timestamp } from "spacetimedb";
import { expect, test } from "vitest";
import type { AvailabilitySlot } from "../module_bindings/types";
import {
  availability,
  fits,
  openSlots,
  search,
  similar,
  smartPeopleSearch,
  sorted,
  type Person,
} from "./people";

const slot = (date: Date, extra = {}) =>
  ({
    id: 1n,
    mentorId: 1n,
    booked: false,
    startsAt: Timestamp.fromDate(date),
    ...extra,
  }) as AvailabilitySlot;
const someone = (name: string, extra = {}) =>
  ({
    name,
    org: "",
    field: "",
    topic: "",
    skills: [],
    parts: [0, 0, 0, 0],
    total: 0,
    rating: 0,
    ...extra,
  }) as unknown as Person;
const names = (people: Person[]) => people.map((p) => p.name);

test("only free, future times of that mentor are open, soonest first", () => {
  const [early, late] = [new Date(2027, 0, 8, 9), new Date(2027, 0, 9, 9)];
  const now = new Date(2027, 0, 7).getTime();
  const slots = [
    slot(late),
    slot(early),
    slot(early, { booked: true }),
    slot(early, { mentorId: 2n }),
    slot(new Date(2027, 0, 1)),
  ];
  const open = openSlots(slots, 1n, now).map((s) => s.startsAt.toDate());
  expect(open).toEqual([early, late]);
});

test("availability is worked out from open times", () => {
  expect(availability([])).toEqual(["No open times"]);
  const days = [
    new Date(2027, 0, 9, 9),
    new Date(2027, 0, 8, 18),
    new Date(2027, 0, 8, 9),
  ];
  expect(availability(days.map((d) => slot(d)))).toEqual([
    "Weekends",
    "Evenings",
    "Weekdays",
  ]);
});

test("filters need one match in every group that has picks", () => {
  const options = { Field: ["Robotics"], Skills: ["Python", "SQL"] };
  expect(fits(options, { Skills: ["SQL", "Go"], Field: [] })).toBe(true);
  expect(fits(options, { Skills: ["SQL"], Field: ["Law"] })).toBe(false);
});

test("search looks at names, places, fields and skills", () => {
  const people = [
    someone("Maya", { skills: ["Figma"] }),
    someone("Leo", { org: "Motion Lab" }),
  ];
  expect(names(search(people, " FIGMA "))).toEqual(["Maya"]);
  expect(names(search(people, "motion"))).toEqual(["Leo"]);
  expect(search(people, "")).toHaveLength(2);
});

test("mentor search tolerates typos, accents and query words in a different order", () => {
  const people = [
    someone("José Rivera", {
      field: "Software engineering",
      skills: ["Python"],
    }),
    someone("Maya", { field: "Design", skills: ["Figma"] }),
  ];
  expect(names(smartPeopleSearch(people, "pyhton jose"))).toEqual([
    "José Rivera",
  ]);
  expect(names(smartPeopleSearch(people, "engineernig softwre"))).toEqual([
    "José Rivera",
  ]);
  expect(names(smartPeopleSearch(people, "figm"))).toEqual(["Maya"]);
  expect(smartPeopleSearch(people, "nursing")).toEqual([]);
});

test("sorting works by match, one score, rating or name, and leaves the list alone", () => {
  const people = [
    someone("B", { total: 50, parts: [90, 0, 0, 0], rating: 3 }),
    someone("A", { total: 70, parts: [10, 0, 0, 0], rating: 5 }),
  ];
  expect(names(sorted(people, "Best match"))).toEqual(["A", "B"]);
  expect(names(sorted(people, "Résumé"))).toEqual(["B", "A"]);
  expect(names(sorted(people, "Rating"))).toEqual(["A", "B"]);
  expect(names(sorted(people, "Name"))).toEqual(["A", "B"]);
  expect(names(people)).toEqual(["B", "A"]);
});

test("similar mentors share the field or a skill, have room, and come closest first", () => {
  const maya = someone("Maya", { id: 1n, field: "Design", skills: ["Figma"] });
  const people = [
    maya,
    someone("Same skill", { id: 2n, field: "Law", skills: ["figma"] }),
    someone("Same field", { id: 3n, field: "design" }),
    someone("Full", { id: 4n, field: "Design", full: true }),
    someone("Unrelated", { id: 5n, field: "Law", skills: ["Writing"] }),
  ];
  expect(names(similar(people, maya))).toEqual(["Same field", "Same skill"]);
});
