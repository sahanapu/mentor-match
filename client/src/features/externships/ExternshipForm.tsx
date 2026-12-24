import { useState } from 'react';
import { PostModal } from '../../components/PostModal';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { useUnfinished } from '../../lib/useUnfinished';

/** Starter for TASK-050: a company posts an externship. */
export function ExternshipForm() {
  const [description, setDescription] = useState('');
  const unfinished = useUnfinished();

  return (
    <PostModal
      action="Post an externship"
      // TODO TASK-050: postExternship({ title, description, field, weeks, remote, deadline }).
      onSubmit={() => unfinished('post_externship')}
    >
      <Input label="Title" name="title" hint="Say what the student will do." required />
      <Textarea label="Describe the project" value={description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} />
      <Input label="Field" name="field" placeholder="Robotics" required />
      <Input label="How many weeks?" name="weeks" type="number" min={1} max={52} required />
      <Input label="Applications close" name="deadline" type="datetime-local" required />
      <Checkbox label="Can be done remotely" name="remote" />
    </PostModal>
  );
}
