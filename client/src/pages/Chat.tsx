import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { FlagMenu } from '../components/FlagMenu';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Button, buttonClass } from '../components/ui/Button';
import { useMyMessages, useMyRequests } from '../lib/data';
import { showTime } from '../lib/time';
import { useMe, useNames } from '../lib/useMe';
import { useUnfinished } from '../lib/useUnfinished';

const MAX_LENGTH = 2000;

/** Starter for TASK-035. Messages are live and read out as they arrive. Still to write: sending. */
export function Chat() {
  const { requestId } = useParams();
  const { account } = useMe();
  const { rows: requests, isReady } = useMyRequests();
  const request = requests.find((r) => String(r.id) === requestId && r.status.tag === 'Accepted');
  const messages = useMyMessages()
    .rows.filter((message) => message.requestId === request?.id)
    .sort((a, b) => a.sentAt.toDate().getTime() - b.sentAt.toDate().getTime());
  const [draft, setDraft] = useState('');
  const threadRef = useRef<HTMLDivElement>(null);
  const nameOf = useNames();
  const unfinished = useUnfinished();

  // Keep the newest message in view. TODO TASK-035: skip this when the reader has scrolled up to read old messages.
  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [messages.length]);

  if (!request || !account) {
    return (
      <Page title="Chat">
        <DataGate isReady={isReady} what="this chat">
          <NotFoundHere what="chat" to="/dashboard" back="Go to your dashboard" />
        </DataGate>
      </Page>
    );
  }

  const isMentor = request.mentorId === account.id;
  const other = nameOf(isMentor ? request.studentId : request.mentorId);

  function send(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-035: sendMessage({ requestId: request.id, body: draft.trim() }), then clear the box.
    unfinished('send_message');
  }

  return (
    <Page title={`Chat with ${other}`}>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-muted">{request.projectSummary}</p>
        {!isMentor && (
          <Link to={`/book/${request.id}`} className={buttonClass('secondary', 'sm')}>
            Book a session
          </Link>
        )}
      </div>

      <div className="mt-6 max-w-3xl rounded-card border border-line">
        {/* role="log" makes screen readers read each new message as it arrives. */}
        <div
          ref={threadRef}
          role="log"
          aria-label={`Messages with ${other}`}
          tabIndex={0}
          className="h-[55vh] min-h-72 overflow-y-auto p-4 md:p-6"
        >
          <ol className="flex flex-col gap-5">
            {messages.length === 0 && <li className="text-muted">Say hello, and suggest a time to talk.</li>}
            {messages.map((message) => {
              const isMine = message.senderId === account.id;
              return (
                <li key={message.id} className={`max-w-[85%] ${isMine ? 'self-end' : 'self-start'}`}>
                  <p
                    className={`rounded-card px-4 py-2.5 wrap-anywhere whitespace-pre-line ${isMine ? 'bg-primary text-white' : 'bg-surface'}`}
                  >
                    {message.body}
                  </p>
                  <div className={`flex items-center gap-2 text-sm text-muted ${isMine ? 'justify-end' : ''}`}>
                    <span className="sr-only">{isMine ? 'You' : other}</span>
                    {showTime(message.sentAt)}
                    {!isMine && <FlagMenu kind="Message" id={message.id} what="this message" />}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <form onSubmit={send} className="flex items-end gap-3 border-t border-line p-3">
          {/* TODO TASK-035: show the character count, as Textarea does. */}
          <label className="grow">
            <span className="sr-only">Message {other}</span>
            <textarea
              rows={1}
              value={draft}
              maxLength={MAX_LENGTH}
              placeholder="Write a message"
              onChange={(event) => setDraft(event.target.value)}
              className="block field-sizing-content max-h-40 min-h-11 w-full resize-none rounded-lg border border-line-strong bg-white px-3 py-2.5 placeholder:text-muted"
            />
          </label>
          <Button type="submit" disabled={!draft.trim()}>
            Send
          </Button>
        </form>
      </div>
    </Page>
  );
}
