import { test, expect } from "vitest";
import { objective, objectives, destination } from "./objectives";
import { notices } from "./notices";
import type { Live, Member } from "./live";

const live = {
  profiles: [{ userId: 7n, role: { tag: "Mentor" }, onboarded: true }],
  competitions: [{ id: 3n, status: { tag: "Open" } }],
} as unknown as Pick<Live, "profiles" | "competitions">;

test("all campus links resolve to their own objective", () => {
  objectives.forEach((group, i) =>
    group.forEach((_, j) => {
      const link = new URL(destination(i, j, live), "https://atria.test");
      expect(objective(i, link.search)).toBe(j);
    }),
  );
});
test("the mentor and challenge steps open a real one, or the hall when there is none", () => {
  expect(destination(0, 1, live)).toMatch(/\?item=7$/);
  expect(destination(1, 1, live)).toMatch(/\?item=3$/);
  const empty = { profiles: [], competitions: [] };
  expect(destination(0, 1, empty)).not.toContain("item");
});
test("alerts link to matches, meetings, incoming messages and replies to my posts", () => {
  const time = { toDate: () => new Date(1000) };
  const member = {
    me: { id: 1n },
    nameOf: () => "Kim",
    messages: [
      { id: 5n, requestId: 9n, senderId: 2n, sentAt: time, body: "Hi" },
      { senderId: 1n },
    ],
    posts: [{ authorId: 1n, id: 2n, title: "Help" }],
    replies: [
      { id: 4n, postId: 2n, authorId: 2n, createdAt: time },
      { authorId: 1n, postId: 2n },
      { authorId: 3n, postId: 7n },
    ],
    requests: [
      {
        studentId: 1n,
        mentorId: 2n,
        id: 9n,
        status: { tag: "Accepted" },
        respondedAt: time,
      },
    ],
    cancellations: [],
    resumeReviews: [],
    bookings: [
      {
        id: 8n,
        status: { tag: "Scheduled" },
        createdAt: time,
        startsAt: time,
        endsAt: { toDate: () => new Date(50000) },
        topic: "Review",
      },
    ],
    reviews: [],
    mySubmissions: [],
    hostSubmissions: [],
    companyApplications: [],
    myApplications: [],
    marks: [{ kind: { tag: "AlertRead" }, key: "welcome" }],
    chatsSeen: [],
  } as unknown as Member;
  const rows = notices(member, 1000, 500);
  expect(rows.map((n) => n.id).sort()).toEqual([
    "answer9Accepted",
    "confirmed8",
    "message5",
    "reply4",
    "welcome",
  ]);
  expect(rows.filter((n) => n.read).map((n) => n.id)).toEqual(["welcome"]);
  expect(rows.find((n) => n.id === "reply4")?.href).toContain(
    "tab=forum&item=2",
  );
  expect(rows.find((n) => n.id === "message5")?.href).toContain(
    "tab=messages&with=9",
  );
});
test("mentors get alerts that open their own dashboard", () => {
  const time = { toDate: () => new Date(1000) };
  const member = {
    me: { id: 1n },
    role: "Mentor",
    nameOf: () => "Kim",
    messages: [],
    posts: [],
    replies: [],
    requests: [],
    bookings: [],
    cancellations: [],
    resumeReviews: [],
    reviews: [],
    competitions: [
      { id: 3n, hostId: 1n, title: "Design", status: { tag: "Open" } },
    ],
    mySubmissions: [],
    hostSubmissions: [
      {
        id: 6n,
        competitionId: 3n,
        studentId: 2n,
        link: "https://example.com",
        createdAt: time,
      },
    ],
    companyApplications: [],
    myApplications: [],
    marks: [{ kind: { tag: "AlertRead" }, key: "welcome" }],
    chatsSeen: [],
  } as unknown as Member;
  const rows = notices(member, 1000, 500);
  expect(rows.map((n) => n.id).sort()).toEqual(["entry6", "welcome"]);
  rows.forEach((n) => expect(n.href).toMatch(/^\/dashboard\?tab=/));
});
