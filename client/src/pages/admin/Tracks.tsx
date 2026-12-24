import { useState } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { PostModal } from '../../components/PostModal';
import { Section } from '../../components/Section';
import { ChoiceCards } from '../../components/ui/ChoiceCards';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { AdminPage } from '../../features/admin/AdminPage';
import { useQuizPrompts, useTrackModules, useTracks } from '../../lib/data';
import { useUnfinished } from '../../lib/useUnfinished';
import type { TrackModule } from '../../module_bindings/types';

/** Starter for TASK-053: add tracks, lessons and quiz questions. The server has no edit or delete yet. */
export function AdminTracks() {
  const tracks = useTracks().rows;
  const lessons = useTrackModules().rows;
  const unfinished = useUnfinished();

  return (
    <AdminPage title="Edit tracks">
      {/* TODO TASK-053: adminCreateTrack({ title, field, description }). */}
      <PostModal action="Add a track" onSubmit={() => unfinished('admin_create_track')}>
        <Input label="Title" name="title" required />
        <Input label="Field" name="field" required />
        <Input label="One sentence about it" name="description" required />
      </PostModal>
      {tracks.length === 0 && <EmptyState>No tracks yet. Add the first one, then give it lessons.</EmptyState>}
      {tracks.map((track) => {
        const own = lessons.filter((lesson) => lesson.trackId === track.id).sort((a, b) => a.position - b.position);
        return (
          <Section key={track.id} title={track.title} action={<AddLesson position={own.length + 1} />}>
            <p className="text-muted">{track.description}</p>
            <ol className="mt-3 divide-y divide-line border-y border-line">
              {own.map((lesson) => (
                <Lesson key={lesson.id} lesson={lesson} />
              ))}
            </ol>
          </Section>
        );
      })}
    </AdminPage>
  );
}

function AddLesson({ position }: { position: number }) {
  const [content, setContent] = useState('');
  const unfinished = useUnfinished();
  return (
    // TODO TASK-053: adminCreateModule({ trackId, position, title, contentMd }). Pass the track's id in as a prop.
    <PostModal action="Add a lesson" onSubmit={() => unfinished('admin_create_module')}>
      <p>This will be lesson {position}.</p>
      <Input label="Title" name="title" required />
      <Textarea
        label="Lesson"
        hint="Written in markdown."
        rows={10}
        value={content}
        maxLength={10000}
        onChange={(event) => setContent(event.target.value)}
      />
    </PostModal>
  );
}

function Lesson({ lesson }: { lesson: TrackModule }) {
  const questions = useQuizPrompts().rows.filter((prompt) => prompt.moduleId === lesson.id).length;
  const [choices, setChoices] = useState(['', '', '']);
  const [correct, setCorrect] = useState('0');
  const unfinished = useUnfinished();

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <p>
        {lesson.position}. {lesson.title}{' '}
        <span className="text-muted">{questions === 1 ? '1 question' : `${questions} questions`}</span>
      </p>
      {/* TODO TASK-053: adminCreateQuestion({ moduleId: lesson.id, prompt, choices, correctIndex: Number(correct) }). */}
      <PostModal action="Add a question" onSubmit={() => unfinished('admin_create_question')}>
        <Input label="Question" name="prompt" required />
        {choices.map((choice, i) => (
          <Input
            key={i}
            label={`Choice ${i + 1}`}
            required
            value={choice}
            onChange={(event) => setChoices(choices.map((old, j) => (j === i ? event.target.value : old)))}
          />
        ))}
        <ChoiceCards
          label="Which one is right?"
          choices={choices.map((choice, i) => [String(i), choice || `Choice ${i + 1}`, ''] as const)}
          value={correct}
          onChange={setCorrect}
        />
      </PostModal>
    </li>
  );
}
