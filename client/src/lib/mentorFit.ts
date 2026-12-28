import type { Live } from "./live";
import type { Person } from "./people";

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

export function rankMentor(live: Live, p: Person): Person {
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
  const interests = live.tagsOf(live.me.id, "Interest").join(" ");
  const goals = live.detail?.careerGoals ?? "";
  const project = live.detail?.project ?? "";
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
  const experience = terms(
    [
      live.profile?.field,
      live.tagsOf(live.me.id, "Skill").join(" "),
      interests,
    ].join(" "),
  );
  const topics = terms(interests + " " + project);
  const career = terms(goals);
  const scores = [
    resumeFit,
    experience.size
      ? (best(experience) +
          targets.reduce(
            (sum, target) => sum + evidence(experience, target),
            0,
          ) /
            Math.max(1, targets.length)) /
        2
      : undefined,
    topics.size
      ? Math.max(
          evidence(topics, p.field),
          ...p.topic.split(",").map((t) => evidence(topics, t)),
        )
      : undefined,
    career.size && p.career
      ? Math.max(evidence(career, p.career), evidence(career, p.field))
      : undefined,
  ];
  const available = scores.filter((n): n is number => n !== undefined);
  const total = Math.round(
    available.reduce((a, b) => a + b, 0) / Math.max(1, available.length),
  );
  const shared = p.skills.filter((skill) => evidence(known, skill) === 100);
  return {
    ...p,
    total,
    parts: scores.map((n) => Math.round(n ?? 0)),
    reason: shared.length ? "Résumé skills: " + shared.join(", ") : p.reason,
  };
}
