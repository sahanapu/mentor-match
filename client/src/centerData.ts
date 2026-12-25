import { prepare, score } from "./nextstep/catalog.mjs";
export const sample = {
  name: "Alexandra Chen",
  interests:
    "Machine learning, data science, accessible design, software engineering",
  skills: "Python, React, SQL, Figma, research",
  goals: "Software engineer or data scientist",
  resume:
    "Built an accessible React dashboard with Python and SQL to study transit data.",
  file: "",
};
const fields = [
  [
    "Software engineering",
    "React Python TypeScript",
    "accessible software",
    "software engineer",
    "Led the engineering team behind a screen reader testing toolkit.",
  ],
  [
    "Product design",
    "Figma research prototyping",
    "accessible design",
    "product designer",
    "Directed design research for a public transit app.",
  ],
  [
    "Data science",
    "Python SQL research",
    "machine learning",
    "data scientist",
    "Developed machine learning models for urban planning teams.",
  ],
  [
    "Climate science",
    "Python GIS statistics",
    "climate data",
    "climate scientist",
    "Mapped coastal flood risk with satellite imagery.",
  ],
  [
    "Robotics",
    "Python robotics CAD",
    "robotics engineering",
    "robotics engineer",
    "Built low-cost assistive robots for classrooms.",
  ],
  [
    "Economics",
    "SQL research statistics",
    "behavioral economics",
    "policy analyst",
    "Evaluated financial aid programs using survey data.",
  ],
];
export const people = [
  "Alex Morgan",
  "Jordan Lee",
  "Maya Patel",
  "Nora Ellis",
  "Leo Park",
  "Rina Shah",
  "Prof. Mira Lin",
  "Prof. Elena Cruz",
  "Prof. Daniel Wu",
  "Prof. Sara Cole",
  "Prof. Ravi Bose",
  "Prof. Kim Ali",
].map((name, id) => {
  const [field, skills, topic, career, bio] = fields[id % 6];
  return {
    id,
    name,
    field,
    skills,
    topic,
    career,
    bio,
    org: [
      "Northstar Labs",
      "Forma Studio",
      "Atlas Research",
      "Blue Coast",
      "Motion Lab",
      "Civic Works",
      "Pacific University",
      "Harbor College",
      "Bay University",
      "North College",
      "Lake Institute",
      "Hill University",
    ][id],
    mode: ["Remote", "Hybrid", "In person"][id % 3],
    face: [0, 3, 2, 1][id % 6],
    popular: id === 0 || id === 2,
  };
});
export type Person = (typeof people)[number];
export const metrics = ["Résumé", "Professor", "Topic", "Career"];
export function match(p: Person, s: typeof sample) {
  function coverage(source: string, target: string) {
    const tokens = new Set(source.toLowerCase().match(/[a-z0-9]+/g));
    const terms = target.toLowerCase().split(" ");
    return Math.round(
      (100 * terms.filter((t) => tokens.has(t)).length) / terms.length,
    );
  }
  const listing = prepare({
    title: p.field,
    organization: p.org,
    type: "research",
    description: p.topic + " " + p.bio,
    eligibility: { requiredSkills: p.skills.split(" ") },
  });
  const evidence = score(listing, safeProfile(s));
  const parts = [
    evidence.resume ?? 0,
    coverage(s.skills + " " + s.interests, p.field + " " + p.skills),
    coverage(s.interests, p.topic),
    coverage(s.goals, p.career),
  ];
  return {
    shared: evidence.shared,
    parts,
    total: Math.round(parts.reduce((a, b) => a + b) / 4),
  };
}
export const contests = [
  {
    host: 1,
    title: "Design for everyone",
    type: "Design challenge",
    brief:
      "Submit an accessible campus prototype with findings from two usability tests.",
    days: 7,
  },
  {
    host: 4,
    title: "Smart cities",
    type: "Hackathon",
    brief: "Build a working transit tool and include a two-minute demo.",
    days: 15,
  },
  {
    host: 3,
    title: "Changing coastlines",
    type: "Research challenge",
    brief:
      "Analyze a public climate dataset and share a one-page report with sources.",
    days: 21,
  },
];
export const key = "atria.workspace.v1";
export type Meeting = {
  id: number;
  host: number;
  time: string;
  topic: string;
  chat: string[];
  done?: boolean;
  transcript?: string;
  review?: string;
  stars?: number;
};
export type Entry = {
  url?: string;
  description?: string;
  score?: number;
  feedback?: string;
  selected?: boolean;
};
export function initial() {
  return {
    profile: sample,
    calendar: false,
    invitation: "Pending",
    inviteTime: new Date(Date.now() + 86400000 * 3).toISOString(),
    start: Date.now(),
    saved: [] as number[],
    status: { 5: "Accepted" } as Record<number, string>,
    notes: {} as Record<number, string>,
    entries: {} as Record<number, Entry>,
    meetings: [] as Meeting[],
    outbox: [] as string[],
  };
}
export function read(): ReturnType<typeof initial> {
  return { ...initial(), ...JSON.parse(localStorage.getItem(key) || "{}") };
}
function safeProfile(s: typeof sample) {
  return {
    resume: s.resume,
    interests: s.interests.split(",").map((x) => x.trim()),
  };
}
