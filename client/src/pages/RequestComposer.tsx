import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Textarea } from '../components/ui/Textarea';
import { useMyInterests } from '../features/externships/externships';
import { useMentors } from '../features/mentors/mentors';
import { showTime } from '../lib/time';
import { useUnfinished } from '../lib/useUnfinished';
import { joinWords } from '../lib/words';

/**
 * Starter for TASK-027, the moment that has to feel great. Still to write: asking for the draft
 * (with an 8 second limit), keeping it with save_draft, and sending the request.
 */
export function RequestComposer() {
  const { mentorId } = useParams();
  const { mentors, isReady } = useMentors();
  const mentor = mentors.find((m) => String(m.profile.userId) === mentorId);
  const myInterests = useMyInterests();
  const [project, setProject] = useState('');
  const [note, setNote] = useState('');
  const unfinished = useUnfinished();

  if (!mentor) {
    return (
      <Page title="Write your request">
        <DataGate isReady={isReady} what="this mentor">
          <NotFoundHere what="mentor" to="/mentors" back="See all mentors" />
        </DataGate>
      </Page>
    );
  }

  const firstName = mentor.profile.displayName.split(' ')[0];
  const shared = mentor.interests.filter((interest) => myInterests.includes(interest));

  function draft() {
    // TODO TASK-027: POST to /api/draft-request (the body is listed in PRD section 4), show loading on this
    // button, then setNote(draft). After 8 seconds or an error, say "Draft unavailable, write your own note".
    unfinished('/api/draft-request');
  }

  function send() {
    // TODO TASK-027: sendRequest({ mentorId, projectSummary: project, note }), toast "Request sent", go to /dashboard.
    unfinished('send_request');
  }

  return (
    <Page title="Write your request">
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div className="space-y-8">
          <div>
            <Textarea
              label="What are you working on?"
              hint="Two or three sentences. Say what you tried and where you got stuck."
              value={project}
              maxLength={800}
              onChange={(event) => setProject(event.target.value)}
            />
            <Button variant="secondary" className="mt-3" onClick={draft}>
              Draft my note
            </Button>
          </div>
          <div>
            <Textarea
              label={`Your note to ${firstName}`}
              hint="Change anything. It should sound like you."
              rows={10}
              value={note}
              maxLength={2000}
              onChange={(event) => setNote(event.target.value)}
            />
            <Button className="mt-3" disabled={!note.trim()} onClick={send}>
              Send to {firstName}
            </Button>
          </div>
        </div>

        <Card className="self-start">
          <h2 className="text-xl">{mentor.profile.displayName}</h2>
          <p className="text-muted">{[mentor.profile.field, mentor.profile.org].filter(Boolean).join(', ')}</p>
          <p className="mt-3">{mentor.profile.headline}</p>
          {shared.length > 0 && <p className="mt-3 font-medium text-primary">You share {joinWords(shared)}.</p>}
          {mentor.nextSlot && (
            <p className="mt-3 text-sm">
              <span className="block text-muted">Next open time</span>
              <span className="font-medium">{showTime(mentor.nextSlot.startsAt)}</span>
            </p>
          )}
          <Link to={`/u/${mentor.profile.userId}`} className={`${buttonClass('secondary', 'sm')} mt-5`}>
            See full profile
          </Link>
        </Card>
      </div>
    </Page>
  );
}
