import { useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { useMember } from "../lib/live";
import {
  availability,
  fits,
  mentoringTopics,
  type Filters,
  type Person,
} from "../lib/people";
import type { PeopleFilterProps } from "./Tools";
import "./mentor-filters.css";

const openOnly = "Open for requests";
const rangeKey = "Match score";
const groups = ["Field", "Mentoring topics"];
const formats = ["Remote", "In person", "Hybrid"];
const times = ["Weekdays", "Evenings", "Weekends", "No open times"];
const supportedFilters = new Set([
  "Requests",
  rangeKey,
  "Format",
  "Availability",
  ...groups,
]);

type Preset = { name: string; filters: Filters };

function loadPresets(key: string): Preset[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (item) =>
        item &&
        typeof item.name === "string" &&
        item.filters &&
        Object.values(item.filters).every(
          (values) =>
            Array.isArray(values) &&
            values.every((value) => typeof value === "string"),
        ),
    );
  } catch {
    return [];
  }
}

function matchRange(filters: Filters) {
  const parts = filters[rangeKey]?.[0]?.match(/^(\d+)–(\d+)% match$/);
  return parts ? [Number(parts[1]), Number(parts[2])] : [0, 100];
}

function mentorFacets(person: Person): Filters {
  const topics = person.topic.toLowerCase().split(", ");
  return {
    Field: [person.field],
    Format: [person.mode],
    Availability: availability(person.slots),
    "Mentoring topics": mentoringTopics.filter((label) =>
      topics.includes(label.toLowerCase()),
    ),
  };
}

export function matchesMentor(person: Person, filters: Filters) {
  const { Requests, [rangeKey]: range, ...other } = filters;
  const [minimum, maximum] = matchRange(filters);
  return (
    (!Requests?.includes(openOnly) || !person.full) &&
    (!range?.length || (person.total >= minimum && person.total <= maximum)) &&
    fits(mentorFacets(person), other)
  );
}

export function MentorFilters({
  all,
  candidates,
  value,
  apply,
}: PeopleFilterProps) {
  const { me } = useMember();
  const storageKey = `atria.mentor-filters.${me.id}`;
  const [presets, setPresets] = useState(() => loadPresets(storageKey));
  const [name, setName] = useState("");
  const [draft, setDraft] = useState(value);
  const [minimum, maximum] = matchRange(draft);
  const count = candidates.filter((person) =>
    matchesMentor(person, draft),
  ).length;
  const open = draft.Requests?.includes(openOnly) ?? false;
  const fields = [
    ...new Set(all.map((person) => person.field).filter(Boolean)),
  ].sort();

  function updatePresets(next: Preset[]) {
    setPresets(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep the presets usable in this panel when browser storage is unavailable.
    }
  }

  function setRange(min: number, max: number) {
    setDraft((current) => ({
      ...current,
      [rangeKey]: min === 0 && max === 100 ? [] : [`${min}–${max}% match`],
    }));
  }

  function choices(group: string, values: string[]) {
    const selected = draft[group] ?? [];
    return (
      <div className="mentor-filter-choices" role="group" aria-label={group}>
        <button
          aria-pressed={!selected.length}
          onClick={() => setDraft({ ...draft, [group]: [] })}
        >
          Any
        </button>
        {values.map((option) => (
          <button
            key={option}
            aria-pressed={selected.includes(option)}
            onClick={() =>
              setDraft({
                ...draft,
                [group]: selected.includes(option)
                  ? selected.filter((pick) => pick !== option)
                  : [...selected, option],
              })
            }
          >
            {option}
          </button>
        ))}
      </div>
    );
  }

  return (
    <>
      <h2>Filters</h2>
      <div className="filterBody mentor-filter-body">
        <section className="mentor-filter-section">
          <div className="mentor-filter-heading">
            <h3>Saved filters</h3>
            <button
              className="mentor-filter-clear"
              onClick={() => setDraft({})}
            >
              Clear all
            </button>
          </div>
          <form
            className="mentor-filter-save"
            onSubmit={(event) => {
              event.preventDefault();
              const label = name.trim();
              if (!label) return;
              updatePresets([
                ...presets.filter((preset) => preset.name !== label),
                { name: label, filters: draft },
              ]);
              setName("");
            }}
          >
            <input
              aria-label="Filter name"
              placeholder="Name this filter"
              value={name}
              maxLength={48}
              onChange={(event) => setName(event.target.value)}
            />
            <button type="submit" disabled={!name.trim()}>
              Save filter
            </button>
          </form>
          {presets.length > 0 && (
            <ul className="mentor-filter-presets">
              {presets.map((preset) => (
                <li key={preset.name}>
                  <button
                    onClick={() =>
                      setDraft(
                        Object.fromEntries(
                          Object.entries(preset.filters).filter(([group]) =>
                            supportedFilters.has(group),
                          ),
                        ),
                      )
                    }
                  >
                    {preset.name}
                  </button>
                  <button
                    aria-label={`Delete ${preset.name}`}
                    onClick={() =>
                      updatePresets(
                        presets.filter(({ name }) => name !== preset.name),
                      )
                    }
                  >
                    <X />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            className="mentor-filter-switch"
            role="switch"
            aria-checked={open}
            onClick={() =>
              setDraft({ ...draft, Requests: open ? [] : [openOnly] })
            }
          >
            Open for requests only
            <span aria-hidden="true" />
          </button>
        </section>
        <section className="mentor-filter-section">
          <h3>Match score</h3>
          <p className="mentor-filter-range-label">
            {minimum}% – {maximum}% match
          </p>
          <div
            className="mentor-filter-range"
            style={{
              background: `linear-gradient(to right, #d9dbe0 ${minimum}%, #61666f ${minimum}%, #61666f ${maximum}%, #d9dbe0 ${maximum}%) center / 100% 5px no-repeat`,
            }}
          >
            <input
              aria-label="Minimum match score"
              type="range"
              min={0}
              max={100}
              value={minimum}
              onChange={(event) =>
                setRange(Math.min(event.target.valueAsNumber, maximum), maximum)
              }
            />
            <input
              aria-label="Maximum match score"
              type="range"
              min={0}
              max={100}
              value={maximum}
              onChange={(event) =>
                setRange(minimum, Math.max(event.target.valueAsNumber, minimum))
              }
            />
          </div>
          <div
            className="mentor-filter-choices"
            role="group"
            aria-label="Match score presets"
          >
            <button
              aria-pressed={minimum === 0 && maximum === 100}
              onClick={() => setRange(0, 100)}
            >
              Any score
            </button>
            <button
              aria-pressed={minimum === 50 && maximum === 100}
              onClick={() => setRange(50, 100)}
            >
              50% and up
            </button>
            <button
              aria-pressed={minimum === 80 && maximum === 100}
              onClick={() => setRange(80, 100)}
            >
              80% and up
            </button>
          </div>
        </section>
        <section className="mentor-filter-section">
          <h3>Format</h3>
          {choices("Format", formats)}
          <h3>Availability</h3>
          {choices("Availability", times)}
          <div className="mentor-filter-groups">
            {groups.map((group) => {
              const values = group === "Field" ? fields : mentoringTopics;
              return (
                <details key={group}>
                  <summary>
                    <b>{group}</b>
                    <span>{draft[group]?.join(", ") || "Any"}</span>
                    <ChevronRight aria-hidden="true" />
                  </summary>
                  {choices(group, values)}
                </details>
              );
            })}
          </div>
        </section>
      </div>
      <div className="mentor-filter-actions">
        <button className="dark" onClick={() => apply(draft)}>
          Show {count} {count === 1 ? "result" : "results"}
        </button>
      </div>
    </>
  );
}
