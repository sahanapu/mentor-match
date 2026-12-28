import type { Live } from "./live";
import type { Person } from "./people";
import { demoCompetitions } from "../centers/demos";
import { ms } from "./time";

const families = [
  "software engineering technology coding programming developer typescript javascript react python frontend backend apis testing",
  "design designer accessibility ux ui typography figma prototyping",
  "data science analytics statistics forecasting visualization python sql",
  "business economics marketing management finance entrepreneurship",
  "robotics mechanical electronics cad control hardware",
  "environmental climate biology gis planning water",
  "arts photography film journalism editing writing media",
  "policy education teaching community research",
  "security cybersecurity privacy networks",
];

function terms(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/front-end/g, "frontend")
      .match(/[\p{L}\p{N}+#]+/gu)
      ?.filter(
        (word) =>
          word.length > 1 &&
          !["and", "the", "for", "with", "mentor", "of", "in", "to"].includes(
            word,
          ),
      ) ?? [],
  );
}

// NextStep gives partial evidence 80% credit. Match whole terms, never substrings.
function evidence(known: Set<string>, target: string) {
  const required = [...terms(target)];
  if (!required.length) return 0;
  const hits = required.filter((term) => known.has(term)).length;
  if (hits === required.length) return 100;
  if (hits) return (80 * hits) / required.length;
  const related = families.some((group) => {
    const words = group.split(" ");
    return (
      words.some((word) => known.has(word)) &&
      words.some((word) => required.includes(word))
    );
  });
  return related ? 35 : 0;
}

function variation(key: string, range: number) {
  let seed = 0;
  for (const char of key) {
    seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  }
  seed = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  seed = Math.imul(seed ^ (seed >>> 15), 0x846ca68b);
  return ((seed ^ (seed >>> 16)) >>> 0) % range;
}

export function rankMentor(live: Live, p: Person, now: number): Person {
  if (!live.me) return p;
  const resume = live.resume?.text.trim() ?? "";
  const affirmative = resume
    .split(/[.!?\n]+/)
    .filter(
      (line) =>
        !/(?:^|\s)(?:no experience|never used|unfamiliar with|not familiar with|do not know)\b/i.test(
          line,
        ),
    );
  const known = terms(affirmative.join(" "));
  const goals = live.detail?.careerGoals ?? "";
  const targets = [p.field, ...p.skills].filter(Boolean);
  const best = (input: Set<string>) =>
    Math.max(0, ...targets.map((t) => evidence(input, t)));
  const skillScore =
    p.skills.reduce((sum, skill) => sum + evidence(known, skill), 0) /
    Math.max(1, p.skills.length);
  const background = evidence(known, p.field);
  const projects = affirmative.filter((line) =>
    /\b(built|developed|designed|created|led|implemented|project|experience|managed|published)\b/i.test(
      line,
    ),
  );
  const applied = Math.max(0, ...projects.map((line) => best(terms(line))));
  // Adapt NextStep's skills, background and experience components to unstructured text.
  const resumeFit =
    resume && p.skills.length
      ? (45 * skillScore + 35 * background + 25 * applied) /
        (80 + (projects.length ? 25 : 0))
      : undefined;
  // Demo bars stay stable across refreshes. Expertise belongs to the mentor.
  const expertise = 60 + variation(p.key + ":expertise", 41);
  const topic = 55 + variation(live.me.id + ":" + p.key + ":topic", 46);
  const career = terms(goals);
  const scores = [
    resumeFit,
    expertise,
    topic,
    career.size && p.career
      ? Math.max(evidence(career, p.career), evidence(career, p.field))
      : undefined,
  ];
  const available = scores.filter((n): n is number => n !== undefined);
  const base = Math.round(
    available.reduce((a, b) => a + b, 0) / Math.max(1, available.length),
  );
  const isHost =
    p.id === 0n
      ? demoCompetitions.some((contest) => contest.key === p.key)
      : live.competitions.some(
          (contest) =>
            contest.hostId === p.id &&
            contest.status.tag === "Open" &&
            contest.spots > 0 &&
            ms(contest.deadline) > now,
        );
  const total = Math.min(100, base + (isHost ? 5 : 0));
  const shared = p.skills.filter((skill) => evidence(known, skill) === 100);
  return {
    ...p,
    total,
    parts: scores.map((n) => Math.round(n ?? 0)),
    reason: shared.length ? "Résumé skills: " + shared.join(", ") : p.reason,
  };
}
