/** Tests for the files that write text: emails, calendar files, citations, tags and skills. */
import { Timestamp } from "spacetimedb";
import { expect, test } from "vitest";
import { calendarFile, googleLink } from "./calendar";
import { citations, italics } from "./citations";
import { firstEmail, listed, mailto } from "./outreach";
import type { Person } from "./people";
import { findSkills } from "./resume";
import { addTags } from "./tags";

const person = { name: "Dr. Mira Lin", topic: "Accessible software" } as Person;
const student = {
  name: "Sam Rivera",
  school: "Lakeside",
  interests: ["Maps", "Buses"],
  skills: [],
  project: "I am building a bus tracker",
  goals: "",
};

test("the first email uses only what the student saved", () => {
  const { subject, body } = firstEmail(person, student);
  expect(subject).toBe("Student interested in Accessible software");
  expect(body).toContain("Dear Professor Lin,");
  expect(body).toContain("Maps and Buses");
  expect(body).toContain("working on this: I am building a bus tracker.");
  expect(body).not.toContain("I've used");
  const blank = { ...student, school: "", interests: [], project: " " };
  expect(firstEmail(person, blank).body).toContain(
    "My name is Sam Rivera.\n\n",
  );
});

test("lists of words read naturally", () => {
  expect([[], ["a"], ["a", "b"], ["a", "b", "c"]].map(listed)).toEqual([
    "",
    "a",
    "a and b",
    "a, b and c",
  ]);
});

test("an email link can't gain extra fields from what someone typed", () => {
  const link = mailto("a@b.co?bcc=x@y.co", "Hi & bye", "one\ntwo&cc=z");
  expect(link).toBe(
    "mailto:a@b.co%3Fbcc%3Dx%40y.co?subject=Hi%20%26%20bye&body=one%0D%0Atwo%26cc%3Dz",
  );
});

const session = {
  id: 7n,
  topic: "Plan, part 1; notes",
  startsAt: Timestamp.fromDate(new Date("2027-01-05T16:00:00Z")),
  endsAt: Timestamp.fromDate(new Date("2027-01-05T16:30:00Z")),
};

test("calendar files escape text and end lines the way the format needs", () => {
  const file = calendarFile(
    [{ session, name: "Alex" }],
    "https://x.co",
    new Date(0),
  );
  expect(file).toContain("DTSTART:20270105T160000Z\r\n");
  expect(file).toContain("SUMMARY:Plan\\, part 1\\; notes with Alex\r\n");
  expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
  expect(googleLink(session, "Alex", "")).toContain(
    "dates=20270105T160000Z%2F20270105T163000Z",
  );
});

test("works cited keeps sections that have entries, and finds the titles", () => {
  const found = citations(
    "# Top\n## Empty\n_x_\n## Tools\n- Meta. *React*. 2026.\n",
  );
  expect(found).toEqual([
    { title: "Tools", entries: ["Meta. *React*. 2026."] },
  ]);
  expect(italics(found[0].entries[0])).toEqual([
    { text: "Meta. ", italic: false },
    { text: "React", italic: true },
    { text: ". 2026.", italic: false },
  ]);
});

test("tags ignore capitals, blanks and anything past eight", () => {
  expect(addTags(["Python"], [" python ", "SQL", "a", ""])).toEqual([
    "Python",
    "SQL",
  ]);
  expect(
    addTags(
      [],
      [..."123456789"].map((n) => "tag" + n),
    ),
  ).toHaveLength(8);
});

test("skills are found as whole words and keep their capitals", () => {
  const known = ["Python", "C++", "Data science", "Java", "R"];
  const text = "Used PYTHON and c++ for data-science. Some JavaScript.";
  expect(findSkills(text, known)).toEqual(["Data science", "Python", "C++"]);
});
