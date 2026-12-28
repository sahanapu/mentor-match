const people = [
  ["Nina Brooks", "Front-end engineering", "TypeScript, Accessibility", 220453],
  ["Owen Reed", "Brand design", "Typography, Art direction", 415829],
  ["Asha Chen", "Data visualization", "Python, Data storytelling", 774909],
  ["Luca Rivera", "Environmental science", "Water quality, GIS", 2379004],
  ["Elena Park", "Robotics", "Prototyping, Control systems", 1239291],
  ["Miles Bennett", "Public policy", "Policy writing, Research", 1040880],
  ["Sofia James", "Game design", "Level design, Playtesting", 1468379],
  ["Noah Ellis", "Software engineering", "APIs, Testing", 1516680],
  ["Amara Cole", "Architecture", "Model making, Sketching", 1681010],
  ["Theo West", "Economics", "Statistics, Forecasting", 1858175],
  ["Leila Flores", "UX research", "Interviews, Usability testing", 3778603],
  ["Kai Young", "Cybersecurity", "Threat modeling, Secure coding", 3760854],
  ["Iris Stone", "Journalism", "Reporting, Editing", 3769021],
  ["Adrian Silva", "Film production", "Storyboarding, Editing", 3763188],
  ["Zoe Kim", "Mechanical engineering", "CAD, Materials", 3760263],
  ["Milo Davis", "Marketing", "Market research, Copywriting", 733872],
  ["Nadia Bell", "Urban planning", "Mapping, Community engagement", 1181686],
  ["Evan Shaw", "Photography", "Lighting, Composition", 1181690],
  ["Sara Diaz", "Education", "Curriculum design, Facilitation", 1222271],
  [
    "Finn Alvarez",
    "Product management",
    "Prioritization, User research",
    91227,
  ],
] as const;

const challenges = [
  [
    "Accessible Checkout Challenge",
    "Prototype a checkout flow that works with a keyboard and screen reader.",
  ],
  [
    "Community Brand Brief",
    "Design a visual identity for a fictional neighborhood library.",
  ],
  [
    "Data Story Challenge",
    "Use a public dataset to tell a story with three clear charts.",
  ],
  [
    "Watershed Mapping Challenge",
    "Map a local watershed and explain one way to monitor water quality.",
  ],
  [
    "Assistive Robotics Sprint",
    "Sketch and prototype a device that makes a daily task easier.",
  ],
  [
    "Policy Memo Challenge",
    "Write a two-page policy memo about an issue in your community.",
  ],
  [
    "One-Level Game Jam",
    "Build a playable level that teaches one mechanic without a tutorial.",
  ],
] as const;

export const demoMentors = Object.fromEntries(
  people.map(([name, field, skills, photo], index) => [
    "demo-" + (index + 1),
    {
      name,
      field,
      career: field + " mentor",
      org: "Atria demo",
      bio: `Bring a project or question about ${field.toLowerCase()}. We’ll work through it together and choose a next step you can try on your own.`,
      photo: `/demo-mentors/${photo}.jpg`,
      skills: skills.split(", "),
      rating: index < 7 ? [4.9, 4.8, 5][index % 3] : 0,
    },
  ]),
);

export const demoCompetitions = challenges.map(([title, prompt], index) => {
  const key = "demo-" + (index + 1);
  return { key, title, prompt, mentor: demoMentors[key] };
});

export type DemoMeeting = { mentor: string; topic: string; startsAt: number };
function readList<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}

export const demoMeetings = (account: bigint) =>
  readList<DemoMeeting>("atria-demo-meetings-" + account);

export function requestDemoMeeting(account: bigint, meeting: DemoMeeting) {
  const meetings = demoMeetings(account);
  if (
    meetings.some(
      (m) => m.mentor === meeting.mentor && m.startsAt === meeting.startsAt,
    )
  )
    return;
  localStorage.setItem(
    "atria-demo-meetings-" + account,
    JSON.stringify([...meetings, meeting]),
  );
}

export const demoEntries = (account: bigint) =>
  readList<string>("atria-demo-entries-" + account);

export function enterDemoCompetition(account: bigint, key: string) {
  localStorage.setItem(
    "atria-demo-entries-" + account,
    JSON.stringify([...new Set([...demoEntries(account), key])]),
  );
}

const examples = [
  [
    0,
    10,
    1,
    "Portfolio review",
    "Pick two projects for your portfolio. We’ll walk through the checkout flow with a keyboard and rewrite the case study around the decisions you made.",
  ],
  [
    1,
    14,
    3,
    "Data stories",
    "Bring your survey results and a first chart. We’ll compare two ways to show the outliers and write a caption that explains why they matter.",
  ],
  [
    2,
    11,
    11,
    "User interviews",
    "Practice the first five minutes of a research interview. We’ll flag leading questions and agree on who to invite for the pilot.",
  ],
  [
    3,
    15,
    5,
    "Robot demo",
    "Review the gripper prototype and the video of its last test. We’ll identify where the motor stalls and plan a lighter assembly.",
  ],
  [
    4,
    9.5,
    2,
    "Brand critique",
    "Compare your two library logo concepts at small sizes. We’ll choose a typeface, adjust the spacing and prepare a one-page style guide.",
  ],
] as const;
export function sampleSessions(
  now: number,
  actual: { start: Date; end: Date }[],
) {
  const monday = new Date(now);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const samples = [0, 7]
    .flatMap((offset) =>
      examples.map(([day, hour, id, topic, agenda]) => {
        const date = new Date(monday);
        date.setDate(date.getDate() + day + offset);
        date.setMinutes(hour * 60);
        const sample = "demo-" + id;
        return {
          key: sample + offset,
          sample,
          agenda,
          start: date,
          end: new Date(+date + 3600000),
          name: demoMentors[sample].name,
          topic,
          booking: undefined,
        };
      }),
    )
    .filter(
      (e) =>
        !actual.some(
          (a) => +a.start < +e.end + 1800000 && +a.end > +e.start - 1800000,
        ),
    );
  return samples;
}
