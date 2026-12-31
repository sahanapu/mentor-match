/** Every conversation the person has, with whoever wrote last at the top. */
import type { Message } from "../module_bindings/types";
import type { Live, Member } from "./live";
import { otherPerson } from "./people";
import { ms } from "./time";

/** Marks the id of a chat that isn't part of a mentorship. The same bit as in chat.rs. */
export const DIRECT = 1n << 63n;

export type Chat = {
  /** The same key as `requestId` on its messages. */
  id: bigint;
  other: bigint;
  kind: "Accepted" | "Ended" | "Direct";
  last?: Message;
  unread: boolean;
};

/** When the person last read a chat, or 0. The server keeps this, so every device agrees. */
export function seenAt(live: Pick<Live, "chatsSeen">, chat: bigint) {
  const row = live.chatsSeen.find((s) => s.chatId === chat);
  return row ? ms(row.seenAt) : 0;
}

export function chats(live: Member): Chat[] {
  const newest = new Map<bigint, Message>();
  for (const m of live.messages) {
    const old = newest.get(m.requestId);
    if (!old || m.id > old.id) newest.set(m.requestId, m);
  }
  const rows = [
    ...live.requests.flatMap(({ id, status: { tag }, createdAt, ...pair }) =>
      tag === "Accepted" || tag === "Ended"
        ? [{ id, kind: tag, other: otherPerson(pair, live.me.id), createdAt }]
        : [],
    ),
    ...live.directChats.map((c) => ({
      id: DIRECT | c.id,
      kind: "Direct" as const,
      other: otherPerson(c, live.me.id),
      createdAt: undefined,
    })),
  ];
  return rows
    .map(({ createdAt, ...chat }) => {
      const last = newest.get(chat.id);
      const from = last?.sentAt ?? createdAt;
      const unread =
        !!last &&
        last.senderId !== live.me.id &&
        ms(last.sentAt) > seenAt(live, chat.id);
      return { ...chat, last, unread, at: from ? ms(from) : 0 };
    })
    .sort((a, b) => b.at - a.at);
}

/** How many conversations have something new in them. */
export const unreadChats = (live?: Member) =>
  live ? chats(live).filter((chat) => chat.unread).length : 0;
