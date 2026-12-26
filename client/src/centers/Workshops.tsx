/** Self-paced workshops: short lessons, each with a quiz. Passing them all earns a badge. */
import { useState } from "react";
import { Check } from "lucide-react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Track, TrackModule } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { Go, useQuery } from "../lib/query";
import { ms } from "../lib/time";
import { Problem } from "../ui/Problem";

export function Workshops() {
  const live = useMember();
  const query = useQuery();
  const track = live.tracks.find((t) => t.id === query.id("track"));
  const lessonsOf = (id: bigint) =>
    live.modules
      .filter((m) => m.trackId === id)
      .sort((a, b) => a.position - b.position);
  const passed = new Set(
    live.attempts.filter((a) => a.passed).map((a) => a.moduleId),
  );
  if (track)
    return (
      <Workshop
        key={String(track.id)}
        track={track}
        lessons={lessonsOf(track.id)}
        passed={passed}
        lessonId={query.id("lesson")}
      />
    );
  return (
    <div className="grid">
      {live.tracks.map((t) => {
        const lessons = lessonsOf(t.id);
        const done = lessons.filter((m) => passed.has(m.id)).length;
        return (
          <div className="pane" key={String(t.id)}>
            <small>{t.field}</small>
            <h2>{t.title}</h2>
            <p>{t.description}</p>
            <div className="gauge fixed">
              <div
                style={{ width: (100 * done) / (lessons.length || 1) + "%" }}
              />
            </div>
            <small>
              {done} of {lessons.length} lessons passed
            </small>
            <Go className="dark" to={{ tab: "workshops", track: t.id }}>
              {done === 0
                ? "Start"
                : done < lessons.length
                  ? "Continue"
                  : "Review"}
            </Go>
          </div>
        );
      })}
      <div className="empty pane glass">No workshops yet. Check back soon.</div>
    </div>
  );
}

function Workshop({
  track,
  lessons,
  passed,
  lessonId,
}: {
  track: Track;
  lessons: TrackModule[];
  passed: Set<bigint>;
  lessonId?: bigint;
}) {
  const live = useMember();
  // Picked once, so passing a quiz shows the result instead of jumping ahead.
  const [first] = useState(
    () => lessons.find((m) => !passed.has(m.id)) ?? lessons[0],
  );
  const lesson = lessons.find((m) => m.id === (lessonId ?? first?.id));
  const badge = live.badges.some(
    (b) =>
      b.userId === live.me.id &&
      b.kind.tag === "TrackComplete" &&
      b.refId === track.id,
  );
  return (
    <>
      <Go className="crumb" to={{ tab: "workshops" }}>
        All workshops
      </Go>
      <div className="workshop">
        <div className="pane">
          <small>{track.field}</small>
          <h2>{track.title}</h2>
          {lessons.map((m) => (
            <Go
              key={String(m.id)}
              className="lesson"
              aria-current={m === lesson ? "page" : undefined}
              to={{ tab: "workshops", track: track.id, lesson: m.id }}
            >
              {m.position}. {m.title}
              {passed.has(m.id) && <Check aria-label="Passed" />}
            </Go>
          ))}
          {badge && <b>You earned this badge. Mentors see it on requests.</b>}
        </div>
        {lesson ? (
          <div className="pane">
            <h2>{lesson.title}</h2>
            <Written text={lesson.content} />
            <Quiz
              key={String(lesson.id)}
              lesson={lesson}
              next={lessons[lessons.indexOf(lesson) + 1]}
            />
          </div>
        ) : (
          <div className="pane">Lessons are on the way.</div>
        )}
      </div>
    </>
  );
}

/** Plain text with blank lines between paragraphs, and "## " for a heading. */
function Written({ text }: { text: string }) {
  return text
    .split(/\n\s*\n/)
    .map((block, i) =>
      block.startsWith("## ") ? (
        <h3 key={i}>{block.slice(3)}</h3>
      ) : (
        <p key={i}>{block}</p>
      ),
    );
}

function Quiz({ lesson, next }: { lesson: TrackModule; next?: TrackModule }) {
  const live = useMember();
  const submit = useReducer(reducers.submitQuiz);
  const { busy, error, run } = useAction();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [again, setAgain] = useState(false);
  // The server grades answers in this same order.
  const questions = live.quizPrompts
    .filter((q) => q.moduleId === lesson.id)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const attempts = live.attempts
    .filter((a) => a.moduleId === lesson.id)
    .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  const last = attempts[0];
  if (!questions.length) return <p>This lesson has no quiz.</p>;
  if (live.role !== "Student")
    return (
      <small>Students take a {questions.length}-question quiz here.</small>
    );
  if (last && !again)
    return (
      <div className="stack" role="status">
        <h3>
          {last.passed ? "Passed" : "Not yet"} with {last.score}%
        </h3>
        {!last.passed && <p>You need 80%. Read the lesson again and retry.</p>}
        <div className="flex">
          {last.passed && next && (
            <Go
              className="dark"
              to={{
                tab: "workshops",
                track: lesson.trackId,
                lesson: next.id,
              }}
            >
              Next lesson
            </Go>
          )}
          <button
            onClick={() => {
              setAnswers({});
              setAgain(true);
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          () =>
            submit({
              moduleId: lesson.id,
              answers: Uint8Array.from(questions, (_, i) => answers[i]),
            }),
          () => setAgain(false),
        );
      }}
    >
      <h3>Quiz</h3>
      {questions.map((q, i) => (
        <fieldset key={String(q.id)}>
          <legend>{q.prompt}</legend>
          {q.choices.map((choice, n) => (
            <label key={n} className="check">
              <input
                type="radio"
                name={"q" + i}
                required
                checked={answers[i] === n}
                onChange={() => setAnswers({ ...answers, [i]: n })}
              />
              {choice}
            </label>
          ))}
        </fieldset>
      ))}
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        Check my answers
      </button>
    </form>
  );
}
