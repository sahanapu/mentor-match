/** Start a competition. For mentors and companies. */
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { PrizeKind } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { go } from "../lib/query";
import { DAY, fromInput, toInput } from "../lib/time";
import { Problem } from "../ui/Problem";

export function CompetitionForm({ done }: { done: () => void }) {
  const { role, profile } = useMember();
  const create = useReducer(reducers.createCompetition);
  const { busy, error, run } = useAction();
  const mentor = role === "Mentor";
  async function submit(form: FormData) {
    const text = (name: string) => String(form.get(name) ?? "");
    await create({
      input: {
        title: text("title"),
        category: text("category"),
        field: text("field"),
        prompt: text("prompt"),
        requirements: text("requirements"),
        judging: text("judging"),
        prizeKind: { tag: text("prizeKind") as PrizeKind["tag"] },
        prizeText: text("prizeText"),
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
            go({ tab: "entries" });
          },
        );
      }}
    >
      <h2>New challenge</h2>
      <label>
        Title
        <input name="title" required minLength={3} maxLength={80} />
      </label>
      <div className="two">
        <label>
          Type
          <select name="category">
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
          required
          minLength={3}
          maxLength={300}
          placeholder="Usefulness (50%), originality (30%), clarity (20%)"
        />
      </label>
      <div className="two">
        <label>
          Prize
          <select name="prizeKind">
            {mentor && <option value="Mentorship">Mentorship</option>}
            <option value="Internship">Internship</option>
            <option value="LabSpot">Lab spot</option>
            <option value="Other">Something else</option>
          </select>
        </label>
        <label>
          Deadline
          <input
            type="datetime-local"
            name="deadline"
            required
            min={toInput(Date.now())}
            max={toInput(Date.now() + 365 * DAY)}
            defaultValue={toInput(Date.now() + 14 * DAY)}
          />
        </label>
      </div>
      <label>
        What the winner gets
        <input
          name="prizeText"
          required
          minLength={3}
          maxLength={200}
          placeholder="Four weekly mentoring sessions"
        />
      </label>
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
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Posting…" : "Post challenge"}
      </button>
    </form>
  );
}
