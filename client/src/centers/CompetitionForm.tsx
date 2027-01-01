/** Start a competition. For mentors and companies. */
import { useState } from "react";
import "./competitions.css";
import { PrizeList, writePrizes } from "./CompetitionPrizes";
import { JudgePicker } from "./JudgePicker";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { PrizeKind } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { go } from "../lib/query";
import { DAY, endOfDay, fromInput, toInput } from "../lib/time";
import { Problem } from "../ui/Problem";

const templates = [
  {
    category: "Design challenge",
    title: "A more accessible campus",
    prompt:
      "Redesign a campus service for students who use assistive technology. Test one essential task with a keyboard.",
    requirements:
      "Interactive prototype\nAccessibility audit\nBefore and after walkthrough",
    judging: "Accessibility 45%, usability 35%, visual clarity 20%",
    prizeText: "Two portfolio critiques with a product designer",
  },
  {
    category: "Hackathon",
    title: "Build a study partner",
    prompt:
      "Build a working tool that helps students turn notes into practice sessions. Show how a learner can check the answers.",
    requirements: "Working demo\nSource repository\nTwo-minute video",
    judging: "Functionality 40%, learning impact 35%, originality 25%",
    prizeText: "Four weekly engineering mentorship sessions",
  },
  {
    category: "Research challenge",
    title: "Mapping urban heat",
    prompt:
      "Use public temperature and land cover data to compare two neighborhoods. Identify one limitation in your evidence.",
    requirements: "Research poster\nAnalysis notebook\nDataset citations",
    judging: "Methods 50%, interpretation 30%, communication 20%",
    prizeText: "A research presentation and individual faculty feedback",
  },
  {
    category: "Business challenge",
    title: "Launch a student enterprise",
    prompt:
      "Interview three potential customers and propose a low-cost service for your school. Show how you would fund a pilot.",
    requirements: "Pitch deck\nPilot budget\nCustomer insights",
    judging: "Market evidence 40%, feasibility 40%, pitch 20%",
    prizeText: "A private pitch coaching session",
  },
];
export function CompetitionForm({ done }: { done: () => void }) {
  const { role, profile } = useMember();
  const create = useReducer(reducers.createJudgedCompetition);
  const [judgeIds, change] = useState<bigint[]>([]);
  const [template, pick] = useState(-1);
  const preset = templates[template];
  const [prizes, setPrizes] = useState(["", "", ""]);
  const { busy, error, run } = useAction();
  const mentor = role === "Mentor";
  async function submit(form: FormData) {
    const text = (name: string) => String(form.get(name) ?? "");
    await create({
      judgeIds,
      input: {
        title: text("title"),
        category: text("category"),
        field: text("field"),
        prompt: text("prompt"),
        requirements: text("requirements"),
        judging: text("judging"),
        prizeKind: { tag: text("prizeKind") as PrizeKind["tag"] },
        prizeText: writePrizes(prizes),
        spots: Number(text("spots")) || 0,
        deadline: fromInput(text("deadline")),
      },
    });
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void run(
          () => submit(form),
          () => {
            done();
            go({ tab: mentor ? "competitions" : "entries" });
          },
        );
      }}
    >
      <h2>New challenge</h2>
      {mentor && (
        <div className="template-options">
          {["Blank", "Design", "Hackathon", "Research", "Business"].map(
            (label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={template === i - 1}
                onClick={(e) => {
                  const form = e.currentTarget.form!;
                  if (template === i - 1) return;
                  if (
                    [
                      "title",
                      "prompt",
                      "requirements",
                      "judging",
                      "prizeText",
                      "secondPrize",
                      "thirdPrize",
                    ].some((k) => {
                      const value = new FormData(form).get(k);
                      return (
                        value && value !== preset?.[k as keyof typeof preset]
                      );
                    }) &&
                    !confirm(
                      "Replace the current brief and award with this template?",
                    )
                  )
                    return;
                  pick(i - 1);
                  setPrizes([templates[i - 1]?.prizeText ?? "", "", ""]);
                }}
              >
                {label}
              </button>
            ),
          )}
        </div>
      )}
      <div className="brief-fields" key={template}>
        <label>
          Title
          <input
            name="title"
            defaultValue={preset?.title}
            required
            minLength={3}
            maxLength={80}
          />
        </label>
        <div className="two">
          <label>
            Type
            <select name="category" defaultValue={preset?.category}>
              <option>Design challenge</option>
              <option>Hackathon</option>
              <option>Research challenge</option>
              <option>Business challenge</option>
            </select>
          </label>
          <label>
            Field
            <input
              name="field"
              required
              minLength={2}
              maxLength={60}
              defaultValue={profile.field}
            />
          </label>
        </div>
        <label>
          The challenge
          <textarea
            name="prompt"
            defaultValue={preset?.prompt}
            rows={4}
            required
            minLength={20}
            maxLength={1500}
            placeholder="What should students make, and why does it matter?"
          />
        </label>
        <label>
          What to hand in · one per line
          <textarea
            name="requirements"
            defaultValue={preset?.requirements}
            rows={3}
            required
            minLength={5}
            maxLength={1000}
            placeholder={"A working demo\nA two-minute video"}
          />
        </label>
        <label>
          How you'll judge it
          <input
            name="judging"
            defaultValue={preset?.judging}
            required
            minLength={3}
            maxLength={300}
            placeholder="Usefulness (50%), originality (30%), clarity (20%)"
          />
        </label>
        <label>
          Deadline
          <input
            type="datetime-local"
            name="deadline"
            required
            min={toInput(Date.now())}
            max={toInput(Date.now() + 365 * DAY)}
            defaultValue={toInput(endOfDay(Date.now() + 14 * DAY))}
          />
        </label>
        <fieldset className="competition-prizes">
          <legend>Prizes</legend>
          <div className="competition-prize-layout">
            <div className="competition-prize-fields">
              <label>
                Prize type
                <select name="prizeKind">
                  {mentor && <option value="Mentorship">Mentorship</option>}
                  <option value="Internship">Internship</option>
                  <option value="LabSpot">Lab spot</option>
                  <option value="Other">Something else</option>
                </select>
              </label>
              {[
                "First place",
                "Second place (optional)",
                "Third place (optional)",
              ].map((label, index) => (
                <label key={label}>
                  {label}
                  <input
                    name={["prizeText", "secondPrize", "thirdPrize"][index]}
                    value={prizes[index]}
                    onChange={(e) =>
                      setPrizes(
                        prizes.map((value, place) =>
                          place === index ? e.target.value : value,
                        ),
                      )
                    }
                    required={index === 0}
                    minLength={3}
                    maxLength={200}
                    placeholder={
                      index === 0 ? "Four weekly mentoring sessions" : undefined
                    }
                  />
                </label>
              ))}
            </div>
            <div>
              <h3>Student preview</h3>
              <PrizeList prizes={prizes} preview />
            </div>
          </div>
        </fieldset>
        {mentor && (
          <label>
            Mentorship spots
            <input
              type="number"
              name="spots"
              min={0}
              max={10}
              defaultValue={1}
              required
            />
          </label>
        )}
      </div>
      {mentor && <JudgePicker selected={judgeIds} change={change} />}
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Posting…" : "Post challenge"}
      </button>
    </form>
  );
}
