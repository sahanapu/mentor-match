import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import { useUnfinished } from '../../lib/useUnfinished';

const MIN_LENGTH = 50;

/** Starter for TASK-050: a student applies with a short statement. */
export function ApplyForm() {
  const [statement, setStatement] = useState('');
  const unfinished = useUnfinished();

  function submit(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-050: applyExternship({ externshipId, statement }).
    unfinished('apply_externship');
  }

  return (
    <form onSubmit={submit} className="max-w-xl space-y-5">
      <Textarea
        label="Why this one?"
        hint={`At least ${MIN_LENGTH} characters. Name something you have already done that is close to it.`}
        value={statement}
        maxLength={1500}
        onChange={(event) => setStatement(event.target.value)}
      />
      <Button type="submit" disabled={statement.trim().length < MIN_LENGTH}>
        Apply
      </Button>
    </form>
  );
}
