import { useId, useState } from 'react';
import { MatchLines } from '../../components/MatchLines';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { draftNote, type Match } from './demo';

type Status = 'draft' | 'sent' | 'accepted' | 'declined';

const SENT_LINE = [{ from: 'note', to: 'inbox', strong: true }];

/** The button someone just pressed is gone, so move keyboard focus to the result that replaced it. */
const focusOnArrival = (element: HTMLElement | null) => element?.focus({ preventScroll: true });

/** Edit the drafted note, send it, then answer it as the mentor. Nothing leaves this page. */
export function NoteDemo({ match }: { match: Match }) {
  const [note, setNote] = useState(() => draftNote(match));
  const [status, setStatus] = useState<Status>('draft');
  const noteId = useId();
  const firstName = match.mentor.name.split(' ')[0];

  const studentStatus = {
    draft: 'Change anything you like. Nothing goes out until you press send.',
    sent: `Sent. Waiting for ${firstName}.`,
    accepted: `${firstName} said yes. Next, you pick one of their open times.`,
    declined: `${firstName} can’t take this one. Your next match is ready to ask.`,
  }[status];

  function startOver() {
    setNote(draftNote(match));
    setStatus('draft');
  }

  return (
    <div className="relative mt-10 grid gap-8 lg:grid-cols-[7fr_5fr] lg:gap-20">
      {status !== 'draft' && <MatchLines pairs={SENT_LINE} draw className="hidden text-primary lg:block" />}

      <div>
        <label htmlFor={noteId} className="mb-2 block font-medium">
          Your note to {firstName}
        </label>
        <textarea
          id={noteId}
          data-line="note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          readOnly={status !== 'draft'}
          maxLength={800}
          rows={14}
          className="block field-sizing-content min-h-72 w-full resize-none rounded-card border border-line-strong bg-white p-5 transition-colors duration-150 read-only:bg-surface"
        />
        <div className="mt-4 flex flex-col items-start gap-x-4 gap-y-3 sm:flex-row sm:items-center">
          {/* One button that changes, so keyboard focus stays put after sending. */}
          <Button
            variant={status === 'draft' ? 'primary' : 'secondary'}
            disabled={!note.trim()}
            onClick={status === 'draft' ? () => setStatus('sent') : startOver}
          >
            {status === 'draft' ? `Send to ${firstName}` : 'Start over'}
          </Button>
          <p role="status" className="text-muted">
            {studentStatus}
          </p>
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-body text-base font-medium tracking-normal">What {firstName} sees</h3>
        {status === 'draft' ? (
          <p className="grid min-h-40 place-items-center lg:min-h-72 rounded-card border border-dashed border-line-strong p-5 text-center text-muted">
            Your request shows up here the moment you send it.
          </p>
        ) : (
          <div
            data-line="inbox"
            className="rounded-card border border-primary bg-white p-5 shadow-card transition delay-300 duration-350 ease-settle starting:translate-y-2 starting:opacity-0"
          >
            <p className="font-heading text-xl font-semibold tracking-tight">Sam Ortega</p>
            <p className="text-sm text-muted">High school student</p>
            <div className="mt-2">
              <Badge tone="success">Arduino basics</Badge>
            </div>
            <p className="mt-4 wrap-anywhere whitespace-pre-line">{note}</p>
            <div className="mt-5 border-t border-line pt-4">
              {status === 'sent' ? (
                <div className="flex gap-3">
                  <Button onClick={() => setStatus('accepted')}>Accept</Button>
                  <Button variant="secondary" onClick={() => setStatus('declined')}>
                    Decline
                  </Button>
                </div>
              ) : (
                <p ref={focusOnArrival} tabIndex={-1} className="font-medium">
                  {status === 'accepted'
                    ? 'You accepted. Chat is open, and Sam can book a time.'
                    : 'You declined. Sam knows right away.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
