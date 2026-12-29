import type { Live } from "./live";
import type { Person } from "./people";

const families = [
  "computing cs software developer java web coding programming developer typescript javascript react python frontend backend apis testing",
  "design designer accessibility ux ui typography figma prototyping",
  "data analytics statistics forecasting visualization python sql",
  "business economics marketing management finance entrepreneurship",
  "robotics mechanical electronics cad control hardware",
  "environmental climate gis conservation water",
  "biology genetics neuroscience biochemistry genomics",
  "arts photography film journalism editing writing media",
  "film filmmaking cinema cinematography production video directing editing screenwriting",
  "policy government law",
  "teaching education tutoring",
  "health healthcare medical medicine clinical",
  "ai ml neural tensorflow pytorch computing",
  "mathematics math algebra calculus statistics",
  "physics mechanics optics quantum",
  "security cybersecurity privacy networks",
];

function terms(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/front-end/g, "frontend")
      .replace(/computer sci(?:ence)?|comp sci/g, "computing")
      .replace(/artificial intelligence|machine learning/g, "ai")
      .match(/[\p{L}\p{N}+#]+/gu)
      ?.filter(
        (word) =>
          word.length > 1 &&
          ![
            "and",
            "the",
            "for",
            "with",
            "mentor",
            "of",
            "in",
            "to",
            "science",
            "engineering",
            "research",
            "student",
            "exploring",
            "options",
            "professor",
            "university",
          ].includes(word),
      ) ?? [],
  );
}

const groups = families.map((group) => group.split(" "));
function compare(input: Set<string>, target: Set<string>) {
  if (!input.size || !target.size) return;
  const exact = [...target].filter((word) => input.has(word));
  const related = groups.flatMap((group) => {
    const from = group.find((word) => input.has(word));
    const to = group.find((word) => target.has(word));
    return from && to && from !== to ? [from + " and " + to] : [];
  });
  const coverage = exact.length / target.size;
  const score = exact.length
    ? Math.min(
        99,
        Math.round(78 + 12 * coverage + 3 * exact.length + related.length),
      )
    : related.length
      ? Math.min(
          85,
          Math.round(67 + 5 * related.length + 10 / Math.sqrt(target.size)),
        )
      : 0;
  return {
    score,
    evidence: exact.length
      ? exact
          .slice(0, 4)
          .map((word) => (word === "computing" ? "computer science" : word))
          .join(", ")
      : related[0],
  };
}
export function createRanker(live: Live) {
  if (!live.me) return (person: Person) => person;
  const resume = (live.resume?.text ?? "")
    .split(/[.!?\n]+/)
    .filter(
      (line) =>
        !/(no experience|never used|unfamiliar with|not familiar with|do not know)\b/i.test(
          line,
        ),
    )
    .join(" ");
  const field = live.profile?.field ?? "";
  const interests = live.tagsOf(live.me.id, "Interest");
  const resumeTerms = terms(resume);
  const topicTerms = terms(
    [field, ...interests, live.detail?.project].join(" "),
  );
  const careerTerms = terms(live.detail?.careerGoals ?? "");
  return (p: Person): Person => {
    const target = terms([p.field, p.topic, p.career, ...p.skills].join(" "));
    const cv = compare(resumeTerms, target);
    const topic = compare(topicTerms, target);
    // Topic measures how much of the listed specialty the mentor covers.
    const specialty = terms([p.field, p.topic].join(" "));
    const supporting = terms([p.career, ...p.skills].join(" "));
    const supported = [...specialty].filter((word) =>
      supporting.has(word),
    ).length;
    const topicScore =
      p.kind === "Professor"
        ? topic?.score
        : specialty.size
          ? Math.min(
              98,
              70 +
                Math.min(12, specialty.size * 2) +
                Math.round((12 * supported) / specialty.size) +
                Math.min(4, p.skills.length),
            )
          : undefined;
    const career = compare(careerTerms, target);
    const expertise =
      p.kind === "Professor"
        ? p.parts[1]
        : Math.min(
            98,
            70 + Math.min(6, p.skills.length) * 3 + Math.round(p.rating * 2),
          );
    const scores = [cv?.score, expertise, topicScore, career?.score];
    const available = scores.filter(
      (score): score is number => score !== undefined,
    );
    const reason = [
      cv?.evidence && "Your résumé connects through " + cv.evidence + ".",
      p.kind === "Mentor" &&
        "Topic reflects the mentor’s listed specialty and skills.",
      topic?.evidence &&
        "Your field and interests align through " + topic.evidence + ".",
      career?.evidence &&
        "Your career path overlaps through " + career.evidence + ".",
    ]
      .filter(Boolean)
      .join(" ");
    return {
      ...p,
      parts: scores.map((n) => n ?? 0),
      total: Math.round(
        available.reduce((a, b) => a + b, 0) / available.length,
      ),
      reason:
        reason ||
        "No shared terms found yet. Add specific skills, interests or project details to refine your match.",
    };
  };
}
export function rankMentor(live: Live, person: Person, _now: number) {
  return createRanker(live)(person);
}
