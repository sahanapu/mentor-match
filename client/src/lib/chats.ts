/** The person's accepted mentorships as chats, with whoever wrote last at the top. */
import type { Member } from "./live";
import { otherPerson } from "./people";
import { useSeen } from "./seen";
import { ms } from "./time";

export function chats(live: Member, seen: Record<string, number>) {
  return live.requests
    .filter((r) => r.status.tag === "Accepted")
    .map((request) => {
      const messages = live.messages.filter((m) => m.requestId === request.id);
      const last = messages.reduce<(typeof messages)[number] | undefined>(
        (a, b) => (a && ms(a.sentAt) > ms(b.sentAt) ? a : b),
        undefined,
      );
      const unread =
        !!last &&
        last.senderId !== live.me.id &&
        ms(last.sentAt) > (seen[String(request.id)] ?? 0);
      return { request, other: otherPerson(request, live.me.id), last, unread };
    })
    .sort(
      (a, b) =>
        ms(b.last?.sentAt ?? b.request.createdAt) -
        ms(a.last?.sentAt ?? a.request.createdAt),
    );
}

export function useUnread(live?: Member) {
  const seen = useSeen();
  if (!live) return 0;
  return chats(live, seen).filter((chat) => chat.unread).length;
}
