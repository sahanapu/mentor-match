import { test, expect } from "vitest";
import { objective, objectives, destination } from "./objectives";
import { notices } from "./notices";
import type { Member } from "./live";

test("all campus links resolve to their own objective", () => {
  objectives.forEach((group, i) =>
    group.forEach((_, j) => {
      const link = new URL(destination(i, j), "https://atria.test");
      expect(objective(i, link.search)).toBe(j);
    }),
  );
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
  } as unknown as Member;
  const rows = notices(member, 1000, 500);
  expect(rows.map((n) => n.id).sort()).toEqual([
    "answer9Accepted",
    "challenges",
    "confirmed8",
    "mentors",
    "message5",
    "reply4",
    "welcome",
  ]);
  expect(rows.find((n) => n.id === "reply4")?.href).toContain(
    "tab=forum&item=2",
  );
  expect(rows.find((n) => n.id === "message5")?.href).toContain(
    "tab=messages&with=9",
  );
});
