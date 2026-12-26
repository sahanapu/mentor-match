/** Write workshops: a track, its lessons, and a quiz for each lesson. */
import { useState, type ReactNode } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Track, TrackModule } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";
import { Sure } from "../ui/Sure";

/** A form that calls the server. One that adds something then clears itself. */
function Form({
  title,
  button = "Add",
  submit,
  children,
}: {
  title: string;
  button?: "Add" | "Save";
  submit: (text: (name: string) => string) => Promise<unknown>;
  children: ReactNode;
}) {
  const { busy, error, run } = useAction();
  return (
    <details>
      <summary>{title}</summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          void run(
            async () => submit((name) => String(data.get(name) ?? "")),
            () => {
              if (button === "Add") form.reset();
              else say("Saved.");
            },
          );
        }}
      >
        {children}
        <Problem text={error} />
        <button className="dark" disabled={busy}>
          {button}
        </button>
      </form>
    </details>
  );
}

function TrackFields({ track }: { track?: Track }) {
  return (
    <>
      <label>
        Title
        <input
          name="title"
          required
          minLength={3}
          maxLength={80}
          defaultValue={track?.title}
        />
      </label>
      <label>
        Field
        <input
          name="field"
          required
          minLength={2}
          maxLength={60}
          defaultValue={track?.field}
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={500}
          defaultValue={track?.description}
        />
      </label>
    </>
  );
}

function LessonFields({ lesson }: { lesson?: TrackModule }) {
  return (
    <>
      <label>
        Title
        <input
          name="title"
          required
          minLength={3}
          maxLength={80}
          defaultValue={lesson?.title}
        />
      </label>
      <label>
        Lesson · leave a blank line between paragraphs
        <textarea
          name="content"
          rows={10}
          required
          minLength={20}
          maxLength={10000}
          defaultValue={lesson?.content}
          placeholder={"## A heading\n\nThen a paragraph."}
        />
      </label>
    </>
  );
}

/** Deletes a workshop, a lesson or a question, after asking once more. */
function Remove({
  kind,
  id,
  name,
  warning,
}: {
  kind: "Track" | "Lesson" | "Question";
  id: bigint;
  name: string;
  warning?: string;
}) {
  const remove = useReducer(reducers.adminDeleteContent);
  const { busy, error, run } = useAction();
  return (
    <>
      <Sure
        yes="Yes, delete it"
        warning={warning}
        busy={busy}
        go={() =>
          void run(
            () => remove({ targetKind: { tag: kind }, targetId: id }),
            () => say("Deleted."),
          )
        }
      >
        Delete {name}
      </Sure>
      <Problem text={error} />
    </>
  );
}

export function Curriculum() {
  const live = useMember();
  const createTrack = useReducer(reducers.adminCreateTrack);
  const editTrack = useReducer(reducers.adminEditTrack);
  const createModule = useReducer(reducers.adminCreateModule);
  const [trackId, setTrackId] = useState<bigint>();
  const track = live.tracks.find((t) => t.id === trackId) ?? live.tracks[0];
  const lessons = live.modules
    .filter((m) => m.trackId === track?.id)
    .sort((a, b) => a.position - b.position);
  return (
    <div className="split">
      <div className="pane">
        <h2>Workshops</h2>
        {live.tracks.map((t) => (
          <button
            key={String(t.id)}
            aria-pressed={t === track}
            className={t === track ? "dark" : ""}
            onClick={() => setTrackId(t.id)}
          >
            {t.title}
          </button>
        ))}
        <Form
          title="New workshop"
          submit={(text) =>
            createTrack({
              title: text("title"),
              field: text("field"),
              description: text("description"),
            })
          }
        >
          <TrackFields />
        </Form>
      </div>
      {track && (
        <div className="pane">
          <h2>{track.title}</h2>
          <p>{track.description}</p>
          <Form
            key={"edit " + track.id}
            title="Change this workshop"
            button="Save"
            submit={(text) =>
              editTrack({
                trackId: track.id,
                title: text("title"),
                field: text("field"),
                description: text("description"),
              })
            }
          >
            <TrackFields track={track} />
          </Form>
          {lessons.map((m) => (
            <Lesson key={String(m.id)} lesson={m} />
          ))}
          <Form
            key={String(track.id)}
            title="New lesson"
            submit={(text) =>
              createModule({
                trackId: track.id,
                title: text("title"),
                content: text("content"),
              })
            }
          >
            <LessonFields />
          </Form>
          <Remove
            key={"remove " + track.id}
            kind="Track"
            id={track.id}
            name="workshop"
            warning="This deletes its lessons and quizzes too. Badges that people earned stay."
          />
        </div>
      )}
    </div>
  );
}

/** One lesson: change it, change its quiz, or delete it. */
function Lesson({ lesson }: { lesson: TrackModule }) {
  const live = useMember();
  const edit = useReducer(reducers.adminEditModule);
  const createQuestion = useReducer(reducers.adminCreateQuestion);
  const questions = live.quizPrompts.filter((q) => q.moduleId === lesson.id);
  const quiz = `${questions.length} quiz ${questions.length === 1 ? "question" : "questions"}`;
  return (
    <details>
      <summary>
        {lesson.position}. {lesson.title} · {quiz}
      </summary>
      <div className="stack lessonTools">
        {questions.map((q) => (
          <div key={String(q.id)} className="stat flex">
            <span>{q.prompt}</span>
            <Remove kind="Question" id={q.id} name="question" />
          </div>
        ))}
        <Form
          title="Add a quiz question"
          submit={(text) => {
            const choices = text("choices")
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean);
            const right = choices.findIndex((line) => line.startsWith("*"));
            if (right < 0)
              throw new Error("Put a * in front of the right answer.");
            return createQuestion({
              moduleId: lesson.id,
              prompt: text("prompt"),
              choices: choices.map((line) => line.replace(/^\*\s*/, "")),
              correctIndex: right,
            });
          }}
        >
          <label>
            Question
            <input name="prompt" required minLength={5} maxLength={300} />
          </label>
          <label>
            Choices · one per line, with a * before the right one
            <textarea
              name="choices"
              rows={4}
              required
              placeholder={"Paris\n*London\nRome"}
            />
          </label>
        </Form>
        <Form
          title="Change this lesson"
          button="Save"
          submit={(text) =>
            edit({
              moduleId: lesson.id,
              title: text("title"),
              content: text("content"),
            })
          }
        >
          <LessonFields lesson={lesson} />
        </Form>
        <Remove
          kind="Lesson"
          id={lesson.id}
          name="lesson"
          warning="This deletes its quiz too."
        />
      </div>
    </details>
  );
}
