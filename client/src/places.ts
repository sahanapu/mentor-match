export const places = [
  "Mentorship Hall",
  "Competition Center",
  "Conference Center",
  "Community Commons",
];

export const centerSlugs = [
  "mentorship",
  "competitions",
  "conferences",
  "community",
];

export const centerDescriptions = [
  "Meet professionals who share your interests and find a mentor who can help you take your next step.",
  "Put your skills to work in mentor-led challenges, hackathons, and competitions.",
  "Book one-on-one sessions, join workshops, and get feedback on your résumé or portfolio.",
  "Find collaborators, exchange ideas, and meet people exploring the same industries.",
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
  [
    ["Browse discussions", "/centers/community"],
    ["Find collaborators", "/centers/community?new=1"],
    ["Find professors", "/centers/community?tab=professors"],
  ],
];
