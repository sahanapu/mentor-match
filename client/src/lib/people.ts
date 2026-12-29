import { createRanker } from "./mentorFit";
/** Turns live rows into the people shown in Mentorship Hall and Outreach Hub. */
import type { AvailabilitySlot } from "../module_bindings/types";
import type { Live } from "./live";
import { ms } from "./time";

/** The four match scores, in the order the cards show them. */
export const metrics = ["Résumé", "Expertise", "Topic", "Career"];

export function universityLogo(org: string) {
  const marks: Record<string, string> = {
    MIT: "/mit.ico",
    "UC Berkeley": "/berkeley.ico",
    "Cornell University": "/cornell.ico",
  };
  return Object.hasOwn(marks, org) ? marks[org] : undefined;
}

export function matchPrompts(live: Live, person: Person) {
  const [resume, expertise, topic, career] = person.parts;
  return [
    !live.resume?.text.trim()
      ? "Upload résumé to get résumé match"
      : resume
        ? ""
        : "Add relevant résumé skills",
    expertise ? "" : "Expertise unavailable",
    topic
      ? ""
      : person.kind === "Mentor"
        ? "Topic unavailable"
        : "Add related interests",
    !live.detail?.careerGoals?.trim()
      ? "Add career goals"
      : career
        ? ""
        : "Choose a related career path",
  ];
}

export const mentoringTopics = [
  "Career exploration",
  "Research",
  "Graduate school",
  "PhD applications",
  "Portfolio review",
];

/** Who someone shares a mentorship or a session with. */
export const otherPerson = (
  pair: { studentId: bigint; mentorId: bigint },
  me: bigint,
) => (pair.studentId === me ? pair.mentorId : pair.studentId);

export type Person = {
  /** Mentors and professors can share an id, so lists use this instead. */
  key: string;
  kind: "Mentor" | "Professor";
  id: bigint;
  name: string;
  headline: string;
  field: string;
  org: string;
  career: string;
  topic: string;
  skills: string[];
  bio: string;
  mode: string;
  photo: string;
  website?: string;
  email: string;
  saved: boolean;
  popular: boolean;
  full: boolean;
  /** Average stars, or 0 with no reviews. */
  rating: number;
  /** Open times from now on, soonest first. */
  slots: AvailabilitySlot[];
  parts: number[];
  total: number;
  reason: string;
};

const formats = { Remote: "Remote", Hybrid: "Hybrid", InPerson: "In person" };
export const formatLabel = (format: { tag: keyof typeof formats }) =>
  formats[format.tag];

function scores(live: Live, kind: Person["kind"], id: bigint) {
  const match = live.recommendations.find(
    (r) => r.kind.tag === kind && r.targetId === id,
  );
  return {
    saved: live.saved.some((s) => s.kind.tag === kind && s.targetId === id),
    popular: match?.popular ?? false,
    full:
      !!match?.full ||
      (kind === "Mentor" &&
        live.settings.some(
          (setting) => setting.userId === id && !setting.accepting,
        )),
    parts: match
      ? [match.resume, match.expertise, match.topic, match.career]
      : [0, 0, 0, 0],
    total: match?.total ?? 0,
    reason: match?.reason ?? "",
  };
}

export function openSlots(
  slots: readonly AvailabilitySlot[],
  mentorId: bigint,
  now: number,
) {
  return slots
    .filter((s) => s.mentorId === mentorId && !s.booked && ms(s.startsAt) > now)
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
}

export function isLocalMockMentor(id: bigint, name: string) {
  return (
    (id === 3n && name === "Mira Vale") || (id === 4n && name === "Theo Rowan")
  );
}

export function hallMentors(live: Live, now: number) {
  return mentors(live, now)
    .filter((p) => !isLocalMockMentor(p.id, p.name))
    .map(createRanker(live));
}

export function mentors(live: Live, now: number): Person[] {
  return live.profiles
    .filter((p) => p.role.tag === "Mentor" && p.onboarded)
    .map((p) => ({
      key: "m" + p.userId,
      kind: "Mentor",
      id: p.userId,
      name: p.displayName,
      headline: p.headline,
      field: p.field,
      org: p.org,
      career: p.career,
      topic: live.tagsOf(p.userId, "Interest").join(", "),
      skills: live.tagsOf(p.userId, "Skill"),
      bio: live.details.find((d) => d.userId === p.userId)?.bio ?? "",
      mode: formatLabel(p.format),
      photo: p.photoUrl,
      email: "",
      rating: p.avgRatingX10 / 10,
      slots: openSlots(live.slots, p.userId, now),
      ...scores(live, "Mentor", p.userId),
    }));
}

export function professors(live: Live): Person[] {
  const sources = new Map(live.facultySources.map((s) => [s.professorId, s]));
  const rank = createRanker(live);
  return live.professors.map((p) =>
    rank({
      key: "p" + p.id,
      kind: "Professor",
      id: p.id,
      name: p.name,
      headline: "",
      field: p.field,
      org: p.org,
      career: p.career,
      topic: p.topic,
      skills: p.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
      bio: p.bio,
      mode: formatLabel(p.format),
      photo: sources.get(p.id)?.portrait ?? "",
      website: sources.get(p.id)?.website,
      email: p.email,
      rating: 0,
      slots: [],
      ...scores(live, "Professor", p.id),
    }),
  );
}

/**
 * Up to three mentors like this one who are taking requests. The same field counts most, then
 * each skill or interest they share.
 */
export function similar(people: Person[], to: Person) {
  const words = (p: Person) =>
    [...p.skills, ...p.topic.split(", ")]
      .filter(Boolean)
      .map((word) => word.toLowerCase());
  const wanted = new Set(words(to));
  const closeness = (p: Person) =>
    (p.field.toLowerCase() === to.field.toLowerCase() ? 3 : 0) +
    words(p).filter((word) => wanted.has(word)).length;
  return people
    .filter((p) => p.id !== to.id && !p.full && closeness(p) > 0)
    .sort((a, b) => closeness(b) - closeness(a) || b.total - a.total)
    .slice(0, 3);
}

/** When a mentor is usually free, worked out from their open times. */
export function availability(slots: AvailabilitySlot[]) {
  if (!slots.length) return ["No open times"];
  const kinds = slots.map((slot) => {
    const date = slot.startsAt.toDate();
    if (date.getDay() % 6 === 0) return "Weekends";
    return date.getHours() >= 17 ? "Evenings" : "Weekdays";
  });
  return [...new Set(kinds)];
}

export type Filters = Record<string, string[]>;

/** The labels someone can filter a person by. */
export function facets(p: Person): Filters {
  return {
    Collection: [p.saved ? "Saved" : "Unsaved"],
    Field: [p.field],
    ...(p.website ? {} : { Format: [p.mode] }),
    ...(p.kind === "Professor"
      ? { Research: p.topic.split("; ") }
      : {
          Demand: [p.popular ? "Highly requested" : "Standard"],
          Availability: availability(p.slots),
        }),
    Skills: p.skills,
    Organization: [p.org],
    Career: [p.career],
    Compatibility: [
      p.total >= 80 ? "80 to 100%" : p.total >= 50 ? "50 to 79%" : "Below 50%",
    ],
  };
}

/** A person fits when every group with something picked has at least one match. */
export const fits = (options: Filters, selected: Filters) =>
  Object.entries(selected).every(
    ([group, picks]) =>
      !picks.length || picks.some((pick) => options[group]?.includes(pick)),
  );

export function search(people: Person[], text: string) {
  const query = text.trim().toLowerCase();
  return people.filter((p) =>
    [p.name, p.org, p.field, p.topic, ...p.skills]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
}

function searchWords(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .match(/[\p{L}\p{N}+#]+/gu) ?? []
  );
}

function typoDistance(query: string, word: string) {
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= query.length; i++) {
    const row = [i];
    for (let j = 1; j <= word.length; j++) {
      row[j] = Math.min(
        row[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + Number(query[i - 1] !== word[j - 1]),
      );
      if (
        i > 1 &&
        j > 1 &&
        query[i - 1] === word[j - 2] &&
        query[i - 2] === word[j - 1]
      )
        row[j] = Math.min(row[j], beforePrevious[j - 2] + 1);
    }
    beforePrevious = previous;
    previous = row;
  }
  return previous[word.length];
}

export function smartPeopleSearch(people: Person[], text: string) {
  const queries = searchWords(text);
  if (!queries.length) return people;
  return people.filter((p) => {
    const words = searchWords(
      [p.name, p.org, p.field, p.topic, p.career, ...p.skills].join(" "),
    );
    return queries.every((query) => {
      const tolerance = query.length >= 8 ? 2 : query.length >= 4 ? 1 : 0;
      return words.some(
        (word) =>
          word.includes(query) ||
          (tolerance > 0 &&
            Math.abs(word.length - query.length) <= tolerance &&
            typoDistance(query, word) <= tolerance),
      );
    });
  });
}

export function sorted(people: Person[], by: string) {
  const metric = metrics.indexOf(by);
  return [...people].sort((a, b) => {
    if (by === "Name") return a.name.localeCompare(b.name);
    if (by === "Rating") return b.rating - a.rating;
    if (metric >= 0) return b.parts[metric] - a.parts[metric];
    return b.total - a.total;
  });
}
