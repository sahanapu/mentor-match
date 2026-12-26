import { expect, test } from "vitest";
import {
  list,
  parseRecords,
  parseTable,
  toCsv,
  toFormat,
  toMentor,
} from "./csv";

test("quotes can hold commas, new lines and other quotes", () => {
  expect(parseTable('a,"b, c"\n"say ""hi""","two\nlines"\n')).toEqual([
    ["a", "b, c"],
    ['say "hi"', "two\nlines"],
  ]);
});

test("cells copied from a spreadsheet use tabs, and empty rows are skipped", () => {
  expect(parseTable("\uFEFFName\tEmail\r\nAna, B\ta@b.co\r\n\t\r\n")).toEqual([
    ["Name", "Email"],
    ["Ana, B", "a@b.co"],
  ]);
});

test("the first row names the columns, in any order", () => {
  const [row] = parseRecords("Job Title,E-mail,Name\nNurse,t@x.co");
  expect(row).toEqual({ jobtitle: "Nurse", email: "t@x.co", name: "" });
});

test("a row becomes a mentor with an invite code of its own", () => {
  const row = {
    name: "Tess",
    interests: "First aid; CPR",
    format: "in person",
  };
  const [a, b] = [toMentor(row), toMentor(row)];
  expect(a.interests).toEqual(["First aid", "CPR"]);
  expect(a.format.tag).toBe("InPerson");
  expect(a.inviteCode).toMatch(/^[0-9a-f]{48}$/);
  expect(a.inviteCode).not.toBe(b.inviteCode);
});

test("lists and formats handle blanks", () => {
  expect(list(" ; ,")).toEqual([]);
  expect(toFormat("").tag).toBe("Remote");
  expect(toFormat("Hybrid").tag).toBe("Hybrid");
});

test("what we write can be read back", () => {
  const rows = [
    ["Week of", 'Notes, "odd" ones'],
    ["2026-12-21", "two\nlines"],
  ];
  expect(parseTable(toCsv(rows))).toEqual(rows);
  expect(toCsv([["Students", 3]])).toBe("Students,3");
});
