import { expect, test } from "vitest";
import type { Member } from "./live";
import { notices } from "./notices";
import { DAY } from "./time";

const NOW = 100 * DAY;
const time = (ms: number) => ({ toDate: () => new Date(ms) });
const none = {
  messages: [],
  posts: [],
  replies: [],
  requests: [],
  bookings: [],
  reviews: [],
  cancellations: [],
  resumeReviews: [],
  competitions: [],
  mySubmissions: [],
  hostSubmissions: [],
  companyApplications: [],
  myApplications: [],
  chatsSeen: [],
  marks: [],
};
/** What person 1 sees. Everyone else is called Max. */
const seen = (rows: object, role = "Student") =>
  notices(
    {
      ...none,
      role,
      me: { id: 1n, createdAt: time(0) },
      nameOf: () => "Max",
      studentSent: () => true,
      ...rows,
    } as unknown as Member,
    NOW,
  ).filter((n) => n.id !== "welcome");

const booking = {
  id: 5n,
  studentId: 1n,
  mentorId: 2n,
  topic: "Plan",
  startsAt: time(NOW + DAY),
  endsAt: time(NOW + DAY),
  createdAt: time(0),
  status: { tag: "Cancelled" },
};
const off = { bookingId: 5n, byId: 2n, confirmed: true, at: time(NOW) };

test("someone hears about a session the other person called off", () => {
  const titles = (row: object) =>
    seen({ bookings: [booking], cancellations: [{ ...off, ...row }] }).map(
      (n) => n.title,
    );
  expect(titles({})).toEqual(["Max cancelled your session"]);
  expect(titles({ confirmed: false })).toEqual([
    "Max can't make the time you suggested",
  ]);
  // Not when they did it themselves, and not forever.
  expect(titles({ byId: 1n })).toEqual([]);
  expect(titles({ at: time(NOW - 15 * DAY) })).toEqual([]);
});

const review = {
  id: 7n,
  studentId: 1n,
  mentorId: 2n,
  question: "Is this clear?",
  feedback: "",
  createdAt: time(NOW),
  status: { tag: "Waiting" },
};

test("a mentor has a résumé to read, and the student hears back", () => {
  const asked = { ...review, studentId: 2n, mentorId: 1n };
  const [task] = seen({ resumeReviews: [asked] }, "Mentor");
  expect(task).toMatchObject({
    title: "Max asked you to read their résumé",
    todo: true,
  });
  expect(seen({ resumeReviews: [review] })).toEqual([]);
  const answered = {
    ...review,
    status: { tag: "Answered" },
    feedback: "Lead with the robot arm.",
    answeredAt: time(NOW),
  };
  expect(seen({ resumeReviews: [answered] })[0]).toMatchObject({
    title: "Max reviewed your résumé",
    detail: "Lead with the robot arm.",
    todo: false,
  });
});

test("nothing is left to do once the chance to do it has passed", () => {
  const asked = {
    ...booking,
    studentId: 2n,
    mentorId: 1n,
    status: { tag: "Proposed" },
  };
  const old = { ...asked, startsAt: time(NOW - DAY) };
  expect(seen({ bookings: [asked] }, "Mentor")).toHaveLength(1);
  expect(seen({ bookings: [old] }, "Mentor")).toEqual([]);

  const entry = { id: 6n, competitionId: 3n, link: "x", createdAt: time(0) };
  const contest = (tag: string) => [{ id: 3n, title: "Arm", status: { tag } }];
  const host = (tag: string) =>
    seen({ competitions: contest(tag), hostSubmissions: [entry] }, "Mentor");
  expect(host("Open")).toHaveLength(1);
  expect(host("Closed")).toEqual([]);
});
