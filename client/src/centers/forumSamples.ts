import { demoMentors } from "./demos";

const students = [
  ["Mina Patel", "High school junior"],
  ["Jay Wilson", "College freshman"],
  ["Avery Kim", "High school senior"],
  ["Imani Davis", "College sophomore"],
  ["Ben Ortiz", "High school sophomore"],
  ["Riya Shah", "College junior"],
  ["Sam Brooks", "High school senior"],
  ["Lena Ho", "College freshman"],
  ["Marcus Hill", "High school junior"],
  ["Ella Green", "College sophomore"],
] as const;

export function sampleAuthor(index: number) {
  if (index >= 0)
    return { name: students[index][0], role: students[index][1], photo: "" };
  const mentor = demoMentors["demo-" + Math.abs(index)];
  return {
    name: mentor.name,
    role: "Mentor · " + mentor.field,
    photo: mentor.photo,
  };
}

type Conversation = [string, string, string, ...[number, string][]];
const topics: Conversation[] = [
  [
    "Engineering",
    "Can someone try my timetable using only a keyboard?",
    "I built a bus timetable for our school. I can tab through the stops, but when I change routes the focus jumps back to the top. Where should it land?",
    [
      -1,
      "Keep focus on the route picker. Announce the new route and number of stops in a live region so I know my selection worked.",
    ],
    [
      1,
      "I tried it on my laptop. The other spot where I got stuck was closing the stop details with Escape.",
    ],
    [
      0,
      "Fixed Escape! I also added a link to skip straight to the first stop.",
    ],
  ],
  [
    "Design",
    "How many projects belong in a first portfolio?",
    "I have six posters from the same club and one half-finished app. Would you include the app if the only working part is the sign-up flow?",
    [
      -2,
      "Yes. Show the first sketch, a piece of feedback and the change you made. Group the posters into one campaign.",
    ],
    [
      7,
      "I put my rough sketches beside the final poster. That was the only page my interviewer asked about.",
    ],
    [
      1,
      "I found a screenshot of the old flow. It took eight clicks to sign up. Now it takes four.",
    ],
  ],
  [
    "Data science",
    "My chart makes a tiny change look huge",
    "Our school lunch survey went from 81% to 84% satisfied. My bar chart starts at 80 and the second bar looks enormous. What would you use?",
    [
      -3,
      "Start bars at zero. For two numbers this close, a pair of dots with a label showing the three-point change works well.",
    ],
    [
      5,
      "How many people answered each year? Our second survey went out during finals and we lost half our usual responses.",
    ],
    [
      2,
      "Good catch. We had 220 responses last year and 94 this year. I’ll include both counts.",
    ],
  ],
  [
    "Environment",
    "Mapping a creek with a phone and a notebook",
    "Our field class has one afternoon to map litter along the creek. How do we make sure the four teams count things the same way?",
    [
      -4,
      "Walk the first ten metres together and compare notes. Decide how to count fragments before splitting up.",
    ],
    [
      8,
      "We used a photo of each section with a paper number in the corner. It saved us when two teams used the same filename.",
    ],
    [
      3,
      "The practice run caught a whole bag of wrappers we would have counted twice. Thanks!",
    ],
  ],
  [
    "Robotics",
    "Our robot keeps drifting left on the gym floor",
    "The wheels spin at the same speed on the bench. On the floor it veers left after about two metres. Does anyone have a quick diagnostic?",
    [
      -5,
      "Swap the wheels and repeat the run. If the drift switches sides, check wheel diameter and grip.",
    ],
    [
      6,
      "Mark the start with tape too. We were lining ours up against a crooked floor tile.",
    ],
    [
      4,
      "Swapping them flipped the drift. One tire was rubbing against the chassis.",
    ],
  ],
  [
    "Policy",
    "Who should read my first policy memo?",
    "I’m proposing later library hours during finals. I have the student survey, but I’m stuck on who to address the memo to.",
    [
      -6,
      "Ask the librarian who approves staffing hours. Price out one extra evening and include the staffing cost.",
    ],
    [
      9,
      "Our student council funded a two-night pilot. We counted visits after 8 pm to make the case for next year.",
    ],
  ],
  [
    "Game design",
    "Playtesters walk past my first puzzle",
    "Everyone heads straight for the exit and misses the switch behind the stairs. How do I draw attention to it without putting up a giant arrow?",
    [
      -7,
      "Try showing the switch through the doorway before the player enters. Give the switch and the locked door the same accent color.",
    ],
    [
      0,
      "I can test with sound off if you want to see whether the visual cue works on its own.",
    ],
  ],
  [
    "Research",
    "What should I bring to my first lab meeting?",
    "A professor invited me to sit in on Friday. I read the abstract of their latest paper and got lost halfway through the methods.",
    [
      -11,
      "Pick one figure and write down what you think it shows. Ask which part of the method produced that figure.",
    ],
    [
      3,
      "I also asked a grad student which paper everyone refers back to. It gave me a much easier starting point.",
    ],
  ],
  [
    "Photography",
    "Indoor sports photos keep coming out blurry",
    "I’m shooting our basketball team for the yearbook. The players blur even though the court lines are sharp. What should I change first?",
    [
      -18,
      "Try 1/500 second and let the ISO rise. Shoot a few warm-up drills and zoom in on the hands to check for motion blur.",
    ],
    [
      2,
      "Under our gym lights I also had to enable flicker reduction. It fixed the dark stripes across the frame.",
    ],
  ],
  [
    "Careers",
    "How do I explain a group project in an interview?",
    "I worked on a campus food map with three friends. I built the search and filters. How much time should I spend describing everyone else’s work?",
    [
      -20,
      "Give the team one sentence, then walk through a decision you owned. What happened when a search returned zero results?",
    ],
    [
      1,
      "That’s a great question. We added a reset button after watching students reload the whole page. I’ll bring that example.",
    ],
  ],
];

export const examples = topics.map(
  ([field, title, body, ...answers], index) => ({
    key: String(index + 1),
    field,
    title,
    body,
    author: sampleAuthor(index),
    replies: answers.map(([who, body]) => ({
      author: sampleAuthor(who),
      body,
    })),
  }),
);
