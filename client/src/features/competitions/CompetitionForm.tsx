import { useState } from 'react';
import { PostModal } from '../../components/PostModal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { useUnfinished } from '../../lib/useUnfinished';

const PRIZES = [
  ['Internship', 'Internship'],
  ['LabSpot', 'Spot in a lab'],
  ['Other', 'Something else'],
] as const;

/** Starter for TASK-047: a mentor or company starts a competition. */
export function CompetitionForm() {
  const [prompt, setPrompt] = useState('');
  const unfinished = useUnfinished();

  return (
    <PostModal
      action="Start a competition"
      // TODO TASK-047: createCompetition({ title, prompt, field, prizeKind: { tag }, prizeText, deadline }).
      onSubmit={() => unfinished('create_competition')}
    >
      <Input label="Title" name="title" required />
      <Textarea label="What should students make?" value={prompt} maxLength={2000} onChange={(e) => setPrompt(e.target.value)} />
      <Input label="Field" name="field" placeholder="Robotics" required />
      <Select label="Prize" name="prizeKind" options={PRIZES} />
      <Input label="Describe the prize" name="prizeText" placeholder="Two-week internship in our lab" required />
      <Input label="Entries close" name="deadline" type="datetime-local" required />
    </PostModal>
  );
}
