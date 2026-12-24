import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { useUnfinished } from '../../lib/useUnfinished';

/** Starter for TASK-047: a student's one entry. */
export function EntryForm() {
  const [link, setLink] = useState('');
  const [summary, setSummary] = useState('');
  const unfinished = useUnfinished();

  function submit(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-047: submitEntry({ competitionId, link, summary }). One per student, and the link must start with https://.
    unfinished('submit_entry');
  }

  return (
    <form onSubmit={submit} className="max-w-xl space-y-5">
      <Input
        label="Link to your work"
        type="url"
        placeholder="https://"
        hint="A video, a document or a code page. Check that anyone with the link can open it."
        required
        value={link}
        onChange={(event) => setLink(event.target.value)}
      />
      <Textarea
        label="What did you make, and what went wrong on the way?"
        value={summary}
        maxLength={1000}
        onChange={(event) => setSummary(event.target.value)}
      />
      <Button type="submit">Send entry</Button>
    </form>
  );
}
