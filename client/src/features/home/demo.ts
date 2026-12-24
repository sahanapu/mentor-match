/**
 * Made-up people for the home page demo, which says so on the page. Real mentors come from the
 * `mentor_recommendations` view (TASK-023), never from this file.
 */
export const INTERESTS = ['Robotics', 'Coding', 'Design', 'Biology', 'Climate', 'Finance'] as const;
export type Interest = (typeof INTERESTS)[number];

export type Mentor = {
  id: string;
  name: string;
  job: string;
  interests: Interest[];
  rating: number;
  freeDay: string;
};

export const MENTORS: Mentor[] = [
  { id: 'leela', name: 'Leela Varma', job: 'Robotics engineer', interests: ['Robotics', 'Coding', 'Design'], rating: 4.8, freeDay: 'Thursday' },
  { id: 'joel', name: 'Joel Haskins', job: 'Climate scientist', interests: ['Climate', 'Biology', 'Coding'], rating: 4.6, freeDay: 'Monday' },
  { id: 'renata', name: 'Renata Cruz', job: 'Product designer', interests: ['Design', 'Coding'], rating: 4.9, freeDay: 'Friday' },
  { id: 'owen', name: 'Owen Adeyemi', job: 'Biology researcher', interests: ['Biology', 'Robotics'], rating: 4.7, freeDay: 'Tuesday' },
  { id: 'hana', name: 'Hana Tanaka', job: 'Financial analyst', interests: ['Finance', 'Coding'], rating: 4.5, freeDay: 'Wednesday' },
  { id: 'curtis', name: 'Curtis Boyd', job: 'City planner', interests: ['Climate', 'Design', 'Finance'], rating: 4.4, freeDay: 'Monday' },
];

export type Match = { mentor: Mentor; shared: Interest[] };

/** Top three. Uses two of the real rules from PRD section 4: +3 per shared interest, +1 per half star above 3. */
export function rankMentors(picked: Interest[]): Match[] {
  const score = ({ mentor, shared }: Match) => shared.length * 3 + (mentor.rating - 3) / 0.5;
  return MENTORS.map((mentor) => ({ mentor, shared: mentor.interests.filter((i) => picked.includes(i)) }))
    .filter(({ shared }) => shared.length > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
}

/** ['Robotics', 'Coding'] becomes "robotics and coding". */
export const inWords = (interests: Interest[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(interests).toLowerCase();

const PROJECTS: Record<Interest, { project: string; question: string }> = {
  Robotics: { project: 'a soccer robot that loses the ball when the lights change', question: 'how you test a sensor before a real match' },
  Coding: { project: 'an app that shows when our school bus is running late', question: 'how you decide what to build first' },
  Design: { project: 'new signs for our school library', question: 'how you find out if a design works for people' },
  Biology: { project: 'an experiment on which soaps slow down bread mold', question: 'how you would set up a fair control' },
  Climate: { project: 'a map of the hottest sidewalks in my town', question: 'how you turn readings into something a city can use' },
  Finance: { project: 'a budgeting game for ninth graders', question: 'how you explain risk to someone new to it' },
};

export function draftNote({ mentor, shared }: Match): string {
  const { project, question } = PROJECTS[shared[0]];
  return `Hi ${mentor.name.split(' ')[0]},

I'm a junior, and I'm working on ${project}. We're both into ${inWords(shared)}, so I'd like to ask ${question}.

Do you have 20 minutes to talk on ${mentor.freeDay}?

Thank you,
Sam`;
}
