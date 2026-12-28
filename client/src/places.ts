export const places = [
  "Mentorship Hall",
  "Competition Center",
  "Conference Center",
  "Outreach Hub",
];

export const centerSlugs = [
  "mentorship",
  "competitions",
  "conferences",
  "community",
];

export const centerDescriptions = [
  "Exploring a career or looking for feedback on a project? Compare mentors by field and availability, then send a request with the question you want to work through.",
  "Put your skills to work in mentor-led challenges, hackathons, and competitions.",
  "Book one-on-one sessions, join workshops, and get feedback on your résumé or portfolio.",
  "A curated directory for students looking to connect with professors outside Atria’s partner network.",
];

/** Shortcuts on each building's panel. */
export const centerActions: [string, string][][] = [
  [
    ["Find mentors", "/centers/mentorship"],
    ["My requests", "/centers/mentorship?tab=requests"],
    ["View sessions", "/centers/conferences"],
  ],
  [
    ["Browse challenges", "/centers/competitions"],
    ["Find hackathons", "/centers/competitions?tab=hackathons"],
    ["Externships", "/centers/competitions?tab=externships"],
  ],
  [
    ["Browse workshops", "/centers/conferences?tab=workshops"],
    ["Book a session", "/centers/conferences?tab=schedule"],
    [
      "Get résumé feedback",
      "/centers/conferences?tab=schedule&topic=R%C3%A9sum%C3%A9%20review",
    ],
  ],
  [],
];
