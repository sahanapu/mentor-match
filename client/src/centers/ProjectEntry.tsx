import {inappropriate} from "../lib/moderation";
import { useState } from "react";
import { CheckCircle2, ArrowUpRight } from "lucide-react";
export const briefs: Record<
  string,
  {
    deliverable: string;
    questions: string[];
    criteria: string[];
    extra?: string;
    weights?: [number, number, number];
    example: string;
  }
> = {
  "demo-1": {
    weights: [40, 35, 25],
    deliverable: "Working checkout",
    example: "A keyboard-first grocery checkout",
    questions: [
      "Which browser and screen reader did you test?",
      "Trace the focus order from cart to confirmation.",
      "How does a shopper recover from a declined payment?",
    ],
    criteria: [
      "Keyboard navigation",
      "Screen reader feedback",
      "Error recovery",
    ],
  },
  "demo-2": {
    weights: [30, 40, 30],
    deliverable: "Library brand guide",
    example: "Open Shelf · visual identity",
    questions: [
      "Which neighborhood readers did you design for?",
      "List your typefaces and color values.",
      "How does your mark change between a library card and a street sign?",
    ],
    criteria: ["Community fit", "Visual consistency", "Legibility at scale"],
  },
  "demo-3": {
    weights: [45, 30, 25],
    deliverable: "Three-chart story",
    example: "Where the night buses stop",
    questions: [
      "Which public dataset did you use? Include its URL.",
      "What does each chart add to the story?",
      "Which limitation could change your conclusion?",
    ],
    criteria: ["Data accuracy", "Narrative flow", "Accessible charts"],
  },
  "demo-4": {
    weights: [35, 40, 25],
    deliverable: "Watershed map",
    example: "Runoff along Mill Creek",
    questions: [
      "Which watershed and map layers did you use?",
      "Where would you take samples and why?",
      "What would you measure, in which units and how often?",
    ],
    criteria: [
      "Geographic accuracy",
      "Sampling design",
      "Monitoring feasibility",
    ],
  },
  "demo-5": {
    weights: [35, 30, 35],
    deliverable: "Prototype video or CAD model",
    example: "One-handed jar opener",
    questions: [
      "Who uses your device and for which task?",
      "Describe the mechanism and its controls.",
      "What happened in your first test? Include a failure and a fix.",
    ],
    criteria: ["Usefulness", "Mechanical design", "Test evidence"],
  },
  "demo-6": {
    weights: [40, 40, 20],
    deliverable: "One-page policy memo",
    example: "Later buses for evening students",
    questions: [
      "Which decision maker can approve your proposal?",
      "What action are you asking them to take?",
      "Cite your strongest evidence and explain the main trade-off.",
    ],
    criteria: [
      "Strength of evidence",
      "Practicality",
      "Clarity of recommendation",
    ],
  },
  "demo-7": {
    weights: [50, 25, 25],
    deliverable: "Playable level",
    example: "Gravity garden",
    questions: [
      "Which platform and controls should judges use?",
      "How does the opening teach the mechanic without text?",
      "Where did playtesters get stuck and what changed?",
    ],
    criteria: ["Learning through play", "Level pacing", "Playtest iteration"],
  },
};
export type Project = {
  title: string;
  link: string;
  summary: string;
  answers?: string[];
  submitted?: number;
  evidence?: string;
  evidenceLabel?: string;
};
export function ProjectView({
  project: p,
  questions,
}: {
  project: Project;
  questions: string[];
}) {
  return (
    <div className="project-review">
      <b>{p.title}</b>
      <p>{p.summary}</p>
      <a href={p.link} target="_blank" rel="noreferrer">
        {p.link} <ArrowUpRight size={14} />
      </a>
      {p.evidence && (
        <a href={p.evidence} target="_blank" rel="noreferrer">
          {p.evidenceLabel} ↗
        </a>
      )}
      {p.answers?.map((a, i) => (
        <div key={i}>
          <strong>{questions[i]}</strong>
          <p>{a}</p>
        </div>
      ))}
      {p.submitted && <small>{new Date(p.submitted).toLocaleString()}</small>}
    </div>
  );
}
export function ProjectEntry({
  storage,
  brief,
  busy,
  submit,
}: {
  storage: string;
  brief: (typeof briefs)[string];
  busy?: boolean;
  submit: (project: Project) => void;
}) {
  const key = storage + "-draft";
  const [draft, set] = useState<Project>(
    () =>
      JSON.parse(localStorage.getItem(key) ?? "null") ?? {
        title: "",
        link: "",
        summary: "",
        answers: brief.questions.map(() => ""),
      },
  );
  const [review, preview] = useState(false);
  function update(changes: Partial<Project>) {
    const next = { ...draft, ...changes };
    set(next);
    if (![next.title,next.summary,...(next.answers??[])].some(inappropriate))
      localStorage.setItem(key, JSON.stringify(next));
  }
  const fields = [
    draft.title,
    draft.link,
    ...(brief.extra ? [draft.evidence ?? ""] : []),
    draft.summary,
    ...(draft.answers ?? []),
  ];
  const flagged=[draft.title,draft.summary,...(draft.answers??[])].some(inappropriate);
  const filled = fields.filter((v) => v.trim()).length;
  return (
    <div className="project-editor">
      <div className="project-steps">
        <b>{review ? "Review submission" : "Your project"}</b>
        <small>{review ? "2 of 2" : filled + " / " + fields.length}</small>
      </div>
      <progress max={fields.length} value={filled} />
      {review ? (
        <>
          <ProjectView project={draft} questions={brief.questions} />
          <div className="project-buttons">
            <button disabled={busy} onClick={() => preview(false)}>
              Edit
            </button>
            <button
              className="dark"
              disabled={busy}
              onClick={() => submit({ ...draft, submitted: Date.now() })}
            >
              {busy ? "Submitting…" : "Submit project"}
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (filled === fields.length) {
              preview(true);
              e.currentTarget.parentElement?.scrollIntoView({
                block: "nearest",
              });
            }
          }}
        >
          <label>
            Project title
            <input
              required
              pattern=".*\S.*"
              maxLength={100}
              placeholder={brief.example}
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <label>
            {brief.deliverable}
            <input
              type="url"
              required
              pattern="https://.+"
              maxLength={500}
              placeholder="https://"
              value={draft.link}
              onChange={(e) => update({ link: e.target.value })}
            />
          </label>
          {brief.extra && (
            <label>
              {brief.extra}
              <input
                type="url"
                required
                pattern="https://.+"
                maxLength={500}
                placeholder="https://"
                value={draft.evidence ?? ""}
                onChange={(e) =>
                  update({
                    evidence: e.target.value,
                    evidenceLabel: brief.extra,
                  })
                }
              />
            </label>
          )}
          <label>
            Project summary
            <textarea
              required
              minLength={10}
              maxLength={brief.questions.length ? 1500 : 890}
              rows={3}
              value={draft.summary}
              onChange={(e) => update({ summary: e.target.value })}
            />
          </label>
          {brief.questions.map((q, i) => (
            <label key={q}>
              {q}
              <textarea
                required
                rows={3}
                maxLength={1200}
                value={draft.answers?.[i] ?? ""}
                onChange={(e) =>
                  update({
                    answers: draft.answers?.map((v, j) =>
                      j === i ? e.target.value : v,
                    ),
                  })
                }
              />
            </label>
          ))}
          <div className="project-buttons">
            <small>
              {flagged ? <span role="alert">Remove profanity to save.</span> : filled > 0 && (
                <>
                  <CheckCircle2 size={14} /> Draft saved locally
                </>
              )}
            </small>
            <button className="dark" disabled={filled !== fields.length}>
              Review project
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
