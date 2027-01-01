/** The fictional mentors for `npm run seed:demo`. The first seven each host a challenge. */
import { SAMPLE_ORG } from "../src/lib/people";

type Mentor = {
  name: string;
  field: string;
  job: string;
  years: number;
  bio: string;
  topics: string[];
  skills: string[];
  /** Two projects: a tool from public/tools, a name and a sentence. */
  projects: [tool: string, name: string, about: string][];
  /** The number of the stock portrait in public/demo-mentors. */
  photo: number;
};

const mentors: Mentor[] = [
  {
    name: "Nina Brooks",
    field: "Front-end engineering",
    job: "Front-end engineer",
    years: 7,
    bio: "I build checkout pages for a living, so I spend most days looking at forms. Send me a link before we talk and I’ll try it without a mouse.",
    topics: ["Web accessibility", "Code review", "First internships"],
    skills: ["TypeScript", "Accessibility"],
    projects: [
      [
        "typescript",
        "Keyboard checkout",
        "Rebuilt checkout focus order and wrote tests for form errors.",
      ],
      [
        "html5",
        "Accessible forms",
        "Created a library of labeled inputs and screen reader examples.",
      ],
    ],
    photo: 415829,
  },
  {
    name: "Owen Reed",
    field: "Brand design",
    job: "Brand designer",
    years: 12,
    bio: "I started out printing gig posters and still think in paper sizes. Bring the version you threw away as well as the one you kept.",
    topics: ["Logo design", "Portfolio review", "Print"],
    skills: ["Typography", "Art direction"],
    projects: [
      [
        "figma",
        "Library identity",
        "Designed a type system for signage, cards and digital notices.",
      ],
      [
        "photoshop",
        "Poster series",
        "Prepared print and web artwork for a neighborhood book festival.",
      ],
    ],
    photo: 769772,
  },
  {
    name: "Asha Chen",
    field: "Data visualization",
    job: "Data journalist",
    years: 6,
    bio: "I make charts for people reading on a bus. If you have a messy spreadsheet and a hunch, that’s a good first meeting.",
    topics: ["Charts", "Public datasets", "Data cleaning"],
    skills: ["Python", "Data storytelling"],
    projects: [
      [
        "python",
        "Transit dashboard",
        "Cleaned bus arrival logs and charted delays by route.",
      ],
      [
        "jupyter",
        "Housing data notebook",
        "Annotated changes in rent across neighborhoods with small multiples.",
      ],
    ],
    photo: 774909,
  },
  {
    name: "Luca Rivera",
    field: "Environmental science",
    job: "Watershed scientist",
    years: 9,
    bio: "Most of my work happens in rubber boots. I can help you plan a sampling day or make sense of the numbers you came home with.",
    topics: ["Field work", "Water quality", "Maps"],
    skills: ["Water quality", "GIS"],
    projects: [
      [
        "r",
        "Watershed survey",
        "Compared water samples upstream and downstream after rainfall.",
      ],
      [
        "python",
        "River monitoring",
        "Mapped sensor gaps and flagged unusual changes in turbidity.",
      ],
    ],
    photo: 2379004,
  },
  {
    name: "Elena Park",
    field: "Robotics",
    job: "Robotics engineer",
    years: 5,
    bio: "Broken prototypes are welcome. Film the failure from two angles and we’ll work out which part gave up first.",
    topics: ["Prototyping", "Competition robots", "Assistive devices"],
    skills: ["Prototyping", "Control systems"],
    projects: [
      [
        "arduino",
        "Assistive gripper",
        "Tuned grip pressure using feedback from force sensors.",
      ],
      [
        "python",
        "Motion analysis",
        "Plotted joint movement to diagnose overshoot in a robotic arm.",
      ],
    ],
    photo: 1239291,
  },
  {
    name: "Miles Bennett",
    field: "Public policy",
    job: "Policy analyst",
    years: 8,
    bio: "I write short memos for busy people. I’ll ask who can say yes to your idea, and what it costs.",
    topics: ["Local government", "Memo writing", "School budgets"],
    skills: ["Policy writing", "Research"],
    projects: [
      [
        "r",
        "School funding review",
        "Compared district spending using enrollment-adjusted figures.",
      ],
      [
        "jupyter",
        "Policy evidence brief",
        "Documented how changes in eligibility affected benefit access.",
      ],
    ],
    photo: 1040880,
  },
  {
    name: "Sofia James",
    field: "Game design",
    job: "Level designer",
    years: 6,
    bio: "I’ve cut more levels than I’ve shipped. Send me a build and a recording of someone playing it for the first time.",
    topics: ["Playtesting", "Puzzle design", "Unity"],
    skills: ["Level design", "Playtesting"],
    projects: [
      [
        "unity",
        "Puzzle prototype",
        "Built a tutorial level around a single movement mechanic.",
      ],
      [
        "blender",
        "Modular environments",
        "Modeled reusable scenery and tested sight lines with players.",
      ],
    ],
    photo: 1468379,
  },
  {
    name: "Noah Ellis",
    field: "Software engineering",
    job: "Back-end engineer",
    years: 11,
    bio: "I look after an inventory system that can’t lose count. Ask me about databases, tests, or how to read somebody else’s code.",
    topics: ["APIs", "Databases", "Testing"],
    skills: ["APIs", "Testing"],
    projects: [
      [
        "postgresql",
        "Inventory service",
        "Designed a stock ledger that reconciles simultaneous orders.",
      ],
      [
        "typescript",
        "API test suite",
        "Built regression tests for retries and interrupted requests.",
      ],
    ],
    photo: 1516680,
  },
  {
    name: "Amara Cole",
    field: "Architecture",
    job: "Architect",
    years: 14,
    bio: "I still build cardboard models before I open the software. Happy to look at studio applications, sketches and floor plans.",
    topics: ["Studio portfolios", "Model making", "Housing"],
    skills: ["Model making", "Sketching"],
    projects: [
      [
        "blender",
        "Daylight study",
        "Modeled seasonal shadows for a courtyard housing proposal.",
      ],
      [
        "photoshop",
        "Studio exhibition",
        "Produced annotated building sections for a public design review.",
      ],
    ],
    photo: 1858175,
  },
  {
    name: "Theo West",
    field: "Economics",
    job: "Economist",
    years: 9,
    bio: "I study food prices. I’m useful when you have a question and aren’t sure the data can answer it.",
    topics: ["Statistics", "Research questions", "Forecasting"],
    skills: ["Statistics", "Forecasting"],
    projects: [
      [
        "r",
        "Price index study",
        "Compared food costs across regions and adjusted for seasonality.",
      ],
      [
        "jupyter",
        "Forecast validation",
        "Backtested demand forecasts against monthly sales records.",
      ],
    ],
    photo: 1681010,
  },
  {
    name: "Leila Flores",
    field: "UX research",
    job: "UX researcher",
    years: 5,
    bio: "I watch people use software and write down where they sigh. We can plan your interviews or go through notes you already have.",
    topics: ["User interviews", "Usability tests", "Survey design"],
    skills: ["Interviews", "Usability testing"],
    projects: [
      [
        "figma",
        "Clinic intake study",
        "Tested a shorter check-in flow with first-time visitors.",
      ],
      [
        "r",
        "Usability analysis",
        "Compared task completion and error rates across prototypes.",
      ],
    ],
    photo: 733872,
  },
  {
    name: "Kai Young",
    field: "Cybersecurity",
    job: "Security engineer",
    years: 7,
    bio: "I review who can open what. I’m glad to help with capture the flag practice, a class project, or picking a first certification.",
    topics: ["Capture the flag", "Secure coding", "Networks"],
    skills: ["Threat modeling", "Secure coding"],
    projects: [
      [
        "typescript",
        "Access review",
        "Built tests for permission boundaries in a shared workspace.",
      ],
      [
        "python",
        "Audit dashboard",
        "Summarized sign-in activity for internal security reviews.",
      ],
    ],
    photo: 7651981,
  },
  {
    name: "Iris Stone",
    field: "Journalism",
    job: "Reporter and editor",
    years: 10,
    bio: "Ten years on a city desk. Send a draft and I’ll tell you where I stopped reading and why.",
    topics: ["Interviewing", "Editing", "Student newspapers"],
    skills: ["Reporting", "Editing"],
    projects: [
      [
        "html5",
        "Community newsroom",
        "Published a neighborhood reporting series with annotated sources.",
      ],
      [
        "python",
        "Public records analysis",
        "Reconciled city spending records for a data story.",
      ],
    ],
    photo: 3769021,
  },
  {
    name: "Adrian Silva",
    field: "Film production",
    job: "Assistant director",
    years: 8,
    bio: "I plan shoots so nobody waits around. Show me your shot list and we’ll find the two shots you don’t need.",
    topics: ["Short films", "Storyboards", "Set planning"],
    skills: ["Storyboarding", "Editing"],
    projects: [
      [
        "blender",
        "Short film previsualization",
        "Blocked camera movements before a two-day location shoot.",
      ],
      [
        "photoshop",
        "Storyboard production",
        "Prepared shot sequences and lighting references for the crew.",
      ],
    ],
    photo: 3760263,
  },
  {
    name: "Zoe Kim",
    field: "Mechanical engineering",
    job: "Mechanical engineer",
    years: 6,
    bio: "I design fixtures that get hit with hammers. Bring a CAD file, even a bad one, and tell me what it has to hold.",
    topics: ["CAD", "Materials", "Design teams"],
    skills: ["CAD", "Materials"],
    projects: [
      [
        "blender",
        "Fixture prototype",
        "Modeled interchangeable components for a benchtop fixture.",
      ],
      [
        "arduino",
        "Load testing",
        "Collected deflection measurements during repeated load tests.",
      ],
    ],
    photo: 3763188,
  },
  {
    name: "Milo Davis",
    field: "Marketing",
    job: "Marketing lead",
    years: 9,
    bio: "I test headlines all week. If you’re selling something, from a bake sale to an app, let’s talk to five customers first.",
    topics: ["Copywriting", "Market research", "School business clubs"],
    skills: ["Market research", "Copywriting"],
    projects: [
      [
        "figma",
        "Campaign design",
        "Prototyped landing pages for an audience research campaign.",
      ],
      [
        "r",
        "Audience analysis",
        "Compared signup rates across campaign channels.",
      ],
    ],
    photo: 1222271,
  },
  {
    name: "Nadia Bell",
    field: "Urban planning",
    job: "Transit planner",
    years: 13,
    bio: "I spend a lot of time at bus stops with a clipboard. I can help you map a problem and explain it at a town meeting.",
    topics: ["Public meetings", "Mapping", "Street design"],
    skills: ["Mapping", "Community engagement"],
    projects: [
      [
        "python",
        "Walkability maps",
        "Mapped missing pedestrian connections around transit stops.",
      ],
      [
        "figma",
        "Public consultation",
        "Designed map-based feedback sessions for residents.",
      ],
    ],
    photo: 1181686,
  },
  {
    name: "Evan Shaw",
    field: "Photography",
    job: "Portrait photographer",
    years: 16,
    bio: "One lamp and a window are enough to start. Pick your ten best frames and we’ll argue about which three stay.",
    topics: ["Lighting", "Photo essays", "Editing"],
    skills: ["Lighting", "Composition"],
    projects: [
      [
        "photoshop",
        "Environmental portraits",
        "Color graded a portrait series shot in mixed lighting.",
      ],
      [
        "html5",
        "Photo essay",
        "Published an accessible gallery pairing photographs with oral histories.",
      ],
    ],
    photo: 12437056,
  },
  {
    name: "Sara Diaz",
    field: "Education",
    job: "Curriculum designer",
    years: 8,
    bio: "I taught seventh grade for six years. I like working with students who tutor, coach or want to teach.",
    topics: ["Tutoring", "Lesson planning", "Teaching"],
    skills: ["Curriculum design", "Facilitation"],
    projects: [
      [
        "html5",
        "Open curriculum",
        "Created interactive lessons with keyboard-accessible exercises.",
      ],
      [
        "figma",
        "Teacher workshops",
        "Designed classroom activities and revised them after teacher feedback.",
      ],
    ],
    photo: 1181690,
  },
  {
    name: "Finn Alvarez",
    field: "Product management",
    job: "Product manager",
    years: 7,
    bio: "My job is mostly saying “not yet”. Tell me what you’re building and we’ll choose the one thing to finish next.",
    topics: ["User research", "Roadmaps", "Student startups"],
    skills: ["Prioritization", "User research"],
    projects: [
      [
        "figma",
        "Product discovery",
        "Turned interview notes into prototypes for a planning tool.",
      ],
      [
        "postgresql",
        "Launch analysis",
        "Measured adoption and identified where new users dropped out.",
      ],
    ],
    photo: 91227,
  },
];

export const demoMentors = mentors.map((m) => ({
  name: m.name,
  email: emailFor(m.name),
  field: m.field,
  org: SAMPLE_ORG,
  career: m.job,
  bio: m.bio,
  interests: [m.field, ...m.topics],
  skills: m.skills,
  format: { tag: "Remote" as const },
  photoUrl: `/demo-mentors/${m.photo}.jpg`,
  yearsExperience: m.years,
  workHistory: m.projects
    .map(([tool, name, about]) => `${name} · ${about} | /tools/${tool}.svg`)
    .join("\n"),
}));

/** Everyone fictional logs in with their first name. */
export function emailFor(name: string) {
  return name.split(" ")[0].toLowerCase() + "@atria.test";
}
