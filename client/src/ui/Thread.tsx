/** One chat, live for both people. Used in Messages and inside a session. */
import { useEffect, useRef } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { seenAt } from "../lib/chats";
import { ms, showSoon } from "../lib/time";
import { Problem } from "./Problem";
import { Report } from "./Report";

export function Thread({
  requestId,
  closed = false,
  recipientId,
}: {
  requestId: bigint;
  recipientId?: bigint;
  /** The mentorship ended: old messages stay, new ones can't be sent. */
  closed?: boolean;
}) {
  const live = useMember();
  const { me, messages, nameOf } = live;
  const markSeen = useReducer(reducers.markChatSeen);
  const now = useNow();
  const direct = useReducer(reducers.sendDirect);
  const send = useReducer(reducers.sendMessage);
  const { busy, error, run } = useAction();
  const list = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const chat = messages
    .filter((m) => m.requestId === requestId)
    .sort((a, b) => ms(a.sentAt) - ms(b.sentAt) || Number(a.id - b.id));
  const last = chat.at(-1);
  const lastAt = last ? ms(last.sentAt) : 0;
  const unread =
    !!last && last.senderId !== me.id && lastAt > seenAt(live, requestId);
  useEffect(() => {
    // If this fails, the dot stays and the next message tries again.
    if (unread) markSeen({ chatId: requestId }).catch(() => {});
  }, [unread, lastAt, requestId, markSeen]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [requestId, lastAt]);
  return (
    <div className="thread">
      <div className="bubbles" ref={list} role="log" aria-label="Messages">
        {!chat.length && (
          <p>{closed ? "No messages." : "No messages yet. Say hello."}</p>
        )}
        {chat.map((m) => {
          const mine = m.senderId === me.id;
          return (
            <div
              key={String(m.id)}
              className={"bubble" + (mine ? " mine" : "")}
            >
              <p>{m.body}</p>
              <small>
                {mine ? "You" : nameOf(m.senderId)} · {showSoon(m.sentAt, now)}
              </small>
              {!mine && <Report kind="Message" id={m.id} />}
            </div>
          );
        })}
      </div>
      {!closed && !chat.length && me.role.tag === "Student" && (
        <button
          className="quiet"
          type="button"
          style={{ alignSelf: "flex-start", margin: "8px 16px" }}
          onClick={() => {
            const input = composer.current;
            if (!input) return;
            const prompt =
              "Could you review my résumé and suggest how to better describe my experience? ";
            if (
              !input.value.startsWith(prompt) &&
              input.value.length + prompt.length <= input.maxLength
            )
              input.value = prompt + input.value;
            input.focus();
          }}
        >
          Ask for a résumé review
        </button>
      )}
      {!closed && (
        <form
          className="write"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const body = String(new FormData(form).get("text"));
            void run(
              () =>
                recipientId !== undefined
                  ? direct({ recipientId, body })
                  : send({ requestId, body }),
              () => form.reset(),
            );
          }}
        >
          <input
            required
            ref={composer}
            name="text"
            maxLength={2000}
            autoComplete="off"
            aria-label="Message"
            placeholder="Write a message"
          />
          <button disabled={busy}>Send</button>
        </form>
      )}
      <Problem text={error} />
    </div>
  );
}
