import { expect, test } from "vitest";
import { chats, DIRECT, unreadChats } from "./chats";
import type { Member } from "./live";

const time = (ms: number) => ({ toDate: () => new Date(ms) });
const member = (chatsSeen: { chatId: bigint; seenAt: unknown }[]) =>
  ({
    me: { id: 1n },
    requests: [
      {
        id: 9n,
        studentId: 1n,
        mentorId: 2n,
        status: { tag: "Accepted" },
        createdAt: time(100),
      },
      {
        id: 10n,
        studentId: 1n,
        mentorId: 3n,
        status: { tag: "Pending" },
        createdAt: time(100),
      },
    ],
    directChats: [{ id: 4n, studentId: 1n, mentorId: 5n }],
    messages: [
      { id: 1n, requestId: 9n, senderId: 1n, sentAt: time(200), body: "Hi" },
      { id: 2n, requestId: DIRECT | 4n, senderId: 5n, sentAt: time(300) },
    ],
    chatsSeen,
  }) as unknown as Member;

test("lists mentorship and direct chats together, newest first", () => {
  const rows = chats(member([]));
  expect(rows.map((c) => [c.id, c.other, c.kind])).toEqual([
    [DIRECT | 4n, 5n, "Direct"],
    [9n, 2n, "Accepted"],
  ]);
});

test("a chat is unread until the person opens it after the last message", () => {
  // Their own message never counts as unread.
  expect(unreadChats(member([]))).toBe(1);
  const seen = (ms: number) => [{ chatId: DIRECT | 4n, seenAt: time(ms) }];
  expect(unreadChats(member(seen(299)))).toBe(1);
  expect(unreadChats(member(seen(300)))).toBe(0);
});
