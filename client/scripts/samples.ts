/** Made-up people and content for local testing. None of this ships in the site. */

const work = [
  [
    "Software engineering",
    "React; Python; TypeScript",
    "Accessible software; Machine learning",
    "Software engineer",
    "Led the engineering team behind a screen reader testing toolkit.",
  ],
  [
    "Product design",
    "Figma; Research; Prototyping",
    "Accessible design; Public transit",
    "Product designer",
    "Directed design research for a public transit app.",
  ],
  [
    "Data science",
    "Python; SQL; Research",
    "Machine learning; Data science",
    "Data scientist",
    "Developed machine learning models for urban planning teams.",
  ],
  [
    "Climate science",
    "Python; GIS; Statistics",
    "Climate data; Coastlines",
    "Climate scientist",
    "Mapped coastal flood risk with satellite imagery.",
  ],
  [
    "Robotics",
    "Python; Robotics; CAD",
    "Robotics engineering; Assistive technology",
    "Robotics engineer",
    "Built low-cost assistive robots for classrooms.",
  ],
  [
    "Economics",
    "SQL; Research; Statistics",
    "Behavioral economics; Public policy",
    "Policy analyst",
    "Evaluated financial aid programs using survey data.",
  ],
];
const formats = ["Remote", "Hybrid", "In person"];

const mentors = [
  ["Alex Morgan", "Northstar Labs"],
  ["Jordan Lee", "Forma Studio"],
  ["Maya Patel", "Atlas Research"],
  ["Nora Ellis", "Blue Coast"],
  ["Leo Park", "Motion Lab"],
  ["Rina Shah", "Civic Works"],
];
const professors = [
  ["Mira Lin", "Pacific University"],
  ["Elena Cruz", "Harbor College"],
  ["Daniel Wu", "Bay University"],
  ["Sara Cole", "North College"],
  ["Ravi Bose", "Lake Institute"],
  ["Kim Ali", "Hill University"],
];

export const emailOf = (name: string) =>
  name.split(" ")[0].toLowerCase() + "@atria.test";

const csv = (rows: string[][]) =>
  rows
    .map((row) =>
      row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","),
    )
    .join("\n");

/** The same kind of file an admin would upload. */
export const mentorList = csv([
  [
    "Name",
    "Email",
    "Field",
    "Organization",
    "Job title",
    "Bio",
    "Interests",
    "Skills",
    "Format",
    "Photo",
  ],
  ...mentors.map(([name, org], i) => {
    const [field, skills, interests, career, bio] = work[i];
    return [
      name,
      emailOf(name),
      field,
      org,
      career,
      bio,
      interests + "; Career exploration",
      skills,
      formats[i % 3],
      `/mentor${i}.jpg`,
    ];
  }),
]);

export const professorList = csv([
  [
    "Name",
    "University",
    "Field",
    "Research topic",
    "Skills",
    "Career",
    "Bio",
    "Email",
    "Format",
  ],
  ...professors.map(([name, org], i) => {
    const [field, skills, interests, career, bio] = work[i];
    return [
      name,
      org,
      field,
      interests.split(";")[0],
      skills,
      career,
      bio,
      emailOf(name),
      formats[i % 3],
    ];
  }),
]);

export const mentorNames = mentors.map(([name]) => name);

export const contests = [
  {
    host: "Jordan Lee",
    title: "Design for everyone",
    category: "Design challenge",
    field: "Product design",
    prompt:
      "Submit an accessible campus prototype with findings from two usability tests.",
    requirements: "A clickable prototype\nNotes from two usability tests",
    judging: "Accessibility (50%), research (30%), clarity (20%)",
    days: 7,
  },
  {
    host: "Leo Park",
    title: "Smart cities",
    category: "Hackathon",
    field: "Robotics",
    prompt: "Build a working transit tool and include a two-minute demo.",
    requirements: "A working tool with a public link\nA two-minute demo video",
    judging: "Usefulness (50%), build quality (30%), demo (20%)",
    days: 15,
  },
  {
    host: "Nora Ellis",
    title: "Changing coastlines",
    category: "Research challenge",
    field: "Climate science",
    prompt:
      "Analyze a public climate dataset and share a one-page report with sources.",
    requirements: "A one-page report\nA list of sources",
    judging: "Method (50%), writing (30%), sources (20%)",
    days: 21,
  },
];

export const workshop = {
  title: "Working with a mentor",
  field: "Career skills",
  description: "How to ask for help, plan a first meeting and follow up.",
  lessons: [
    {
      title: "Write a request people answer",
      content:
        'Mentors read many notes. Yours should be easy to say yes to.\n\n## Say what you\'re doing\n\nStart with one real thing you\'re working on. A small project is fine.\n\n## Ask for one thing\n\nA mentor can answer "Can you look at my survey questions?" faster than "Can you help me?"',
      question: {
        prompt: "Which request is easiest for a mentor to answer?",
        choices: [
          "Can you help me?",
          "Can you look at my survey questions?",
          "What's your job like?",
        ],
        correctIndex: 1,
      },
    },
    {
      title: "Plan the first meeting",
      content:
        "Bring a short list of questions, and put the most important one first.\n\n## Take notes\n\nWrite down what you agreed to do next. Before you leave, read it back so you both have the same plan.",
      question: {
        prompt: "What should you do before the meeting ends?",
        choices: [
          "Read the next steps back",
          "Ask for a second mentor",
          "Turn off your camera",
        ],
        correctIndex: 0,
      },
    },
  ],
};

export const student = {
  name: "Alexandra Chen",
  interests: ["Machine learning", "Data science", "Accessible design"],
  skills: ["Python", "React", "SQL", "Figma", "Research"],
  goals: "Software engineer or data scientist",
  project:
    "I am building a dashboard that shows how late the buses in my city run.",
  resume:
    "Built an accessible React dashboard with Python and SQL to study transit data.",
};
