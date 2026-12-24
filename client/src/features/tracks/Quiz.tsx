import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { ChoiceCards } from '../../components/ui/ChoiceCards';
import { useQuizPrompts } from '../../lib/data';
import { useUnfinished } from '../../lib/useUnfinished';

/**
 * Starter for TASK-052. The browser never gets the right answers, so the server has to grade it.
 * Give this a `key` of the lesson's id, so the answers reset between lessons.
 */
export function Quiz({ moduleId }: { moduleId: bigint }) {
  const prompts = useQuizPrompts().rows.filter((prompt) => prompt.moduleId === moduleId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const unfinished = useUnfinished();
  if (prompts.length === 0) return <p className="text-muted">This lesson has no quiz yet.</p>;

  const isComplete = prompts.every((prompt) => answers[String(prompt.id)] !== undefined);

  function submit(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-052: submitQuiz({ moduleId, answers: new Uint8Array(...) }), one choice number per question, in
    // this order. The result arrives in `my_quiz_attempts`. 80% passes, and a retry is allowed.
    unfinished('submit_quiz');
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      {prompts.map((prompt) => (
        <ChoiceCards
          key={prompt.id}
          label={prompt.prompt}
          choices={prompt.choices.map((choice, i) => [String(i), choice, ''] as const)}
          value={answers[String(prompt.id)] ?? ''}
          onChange={(choice) => setAnswers({ ...answers, [String(prompt.id)]: choice })}
        />
      ))}
      <Button type="submit" disabled={!isComplete}>
        Check my answers
      </Button>
    </form>
  );
}
