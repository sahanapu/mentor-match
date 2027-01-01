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
  "Compare mentors by field and open times, then send one a question about your project or a career.",
  "Find a project to build and compete for time with a mentor.",
  "Check your calendar, message a mentor or join a group discussion.",
  "Look up professors by topic, then write to one about their research.",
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
    ["View meetings", "/centers/conferences?tab=meetings"],
    ["Messages", "/centers/conferences?tab=messages"],
    ["Group forum", "/centers/conferences?tab=forum"],
  ],
  [],
];
