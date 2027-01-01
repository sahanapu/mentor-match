/** What an entry to each sample challenge has to answer, and how it is judged. */
export type Brief = {
  deliverable: string;
  example: string;
  questions: string[];
  criteria: string[];
  /** The name of a second link the entry needs. */
  extra?: string;
  weights?: [number, number, number];
};

export const briefs: Record<string, Brief> = {
  "demo-1": {
    weights: [40, 35, 25],
    deliverable: "Working checkout",
    example: "A keyboard-first grocery checkout",
    questions: [
      "Which browser and screen reader did you test?",
      "Trace the focus order from cart to confirmation.",
      "How does a shopper recover from a declined payment?",
    ],
    criteria: [
      "Keyboard navigation",
      "Screen reader feedback",
      "Error recovery",
    ],
  },
  "demo-2": {
    weights: [30, 40, 30],
    deliverable: "Library brand guide",
    example: "Open Shelf · visual identity",
    questions: [
      "Which neighborhood readers did you design for?",
      "List your typefaces and color values.",
      "How does your mark change between a library card and a street sign?",
    ],
    criteria: ["Community fit", "Visual consistency", "Legibility at scale"],
  },
  "demo-3": {
    weights: [45, 30, 25],
    deliverable: "Three-chart story",
    example: "Where the night buses stop",
    questions: [
      "Which public dataset did you use? Include its URL.",
      "What does each chart add to the story?",
      "Which limitation could change your conclusion?",
    ],
    criteria: ["Data accuracy", "Narrative flow", "Accessible charts"],
  },
  "demo-4": {
    weights: [35, 40, 25],
    deliverable: "Watershed map",
    example: "Runoff along Mill Creek",
    questions: [
      "Which watershed and map layers did you use?",
      "Where would you take samples and why?",
      "What would you measure, in which units and how often?",
    ],
    criteria: [
      "Geographic accuracy",
      "Sampling design",
      "Monitoring feasibility",
    ],
  },
  "demo-5": {
    weights: [35, 30, 35],
    deliverable: "Prototype video or CAD model",
    example: "One-handed jar opener",
    questions: [
      "Who uses your device and for which task?",
      "Describe the mechanism and its controls.",
      "What happened in your first test? Include a failure and a fix.",
    ],
    criteria: ["Usefulness", "Mechanical design", "Test evidence"],
  },
  "demo-6": {
    weights: [40, 40, 20],
    deliverable: "One-page policy memo",
    example: "Later buses for evening students",
    questions: [
      "Which decision maker can approve your proposal?",
      "What action are you asking them to take?",
      "Cite your strongest evidence and explain the main trade-off.",
    ],
    criteria: [
      "Strength of evidence",
      "Practicality",
      "Clarity of recommendation",
    ],
  },
  "demo-7": {
    weights: [50, 25, 25],
    deliverable: "Playable level",
    example: "Gravity garden",
    questions: [
      "Which platform and controls should judges use?",
      "How does the opening teach the mechanic without text?",
      "Where did playtesters get stuck and what changed?",
    ],
    criteria: ["Learning through play", "Level pacing", "Playtest iteration"],
  },
};
