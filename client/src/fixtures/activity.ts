import type {
  AdminReports,
  AdminUser,
  Application,
  AuditLog,
  Booking,
  Competition,
  Externship,
  Flag,
  MentorRequest,
  Message,
  MyAccount,
  QuizAttempt,
  QuizPrompt,
  Submission,
  Track,
  TrackModule,
} from '../module_bindings/types';
import { at } from './at';
import { profiles } from './people';

/** Who the made-up data belongs to. Change it with the "View as" menu at the bottom of the page. */
export const VIEW_AS_KEY = 'sample-role';
const ACCOUNT_IDS = { Student: 1n, Mentor: 11n, Company: 31n, Admin: 41n };
export const roles = Object.keys(ACCOUNT_IDS) as (keyof typeof ACCOUNT_IDS)[];
export const viewAs = roles.find((role) => role === sessionStorage.getItem(VIEW_AS_KEY)) ?? 'Student';
const me = ACCOUNT_IDS[viewAs];

export const myAccount: MyAccount[] = [
  { id: me, email: `${viewAs.toLowerCase()}@example.com`, role: { tag: viewAs }, status: { tag: 'Active' } },
];

const allRequests: MentorRequest[] = [
  {
    id: 1n,
    studentId: 1n,
    mentorId: 11n,
    projectSummary: 'A soccer robot that loses the ball when the lights change.',
    note: 'Hi Leela, I run our robotics club and our robot loses the ball whenever the gym lights change. How do you test a sensor before a real match?',
    status: { tag: 'Accepted' },
    createdAt: at(-3, 17),
    respondedAt: at(-2, 9),
  },
  {
    id: 2n,
    studentId: 1n,
    mentorId: 13n,
    projectSummary: 'New signs for our school library.',
    note: 'Hi Renata, I am redesigning the signs in our library. How do you find out if a design works for people?',
    status: { tag: 'Pending' },
    createdAt: at(-1, 20),
    respondedAt: undefined,
  },
  {
    id: 3n,
    studentId: 2n,
    mentorId: 11n,
    projectSummary: 'A map of the hottest sidewalks in my town, made with cheap sensors.',
    note: 'Hi Leela, I built twelve small heat sensors and half of them disagree with each other. Could I ask how you decide which readings to trust?',
    status: { tag: 'Pending' },
    createdAt: at(0, 8),
    respondedAt: undefined,
  },
  {
    id: 4n,
    studentId: 3n,
    mentorId: 11n,
    projectSummary: 'A robot arm that moves petri dishes so I can sleep in.',
    note: 'Hi Leela, I want to automate the most boring part of my mold experiment. Is a small arm the wrong tool for this?',
    status: { tag: 'Pending' },
    createdAt: at(-1, 15),
    respondedAt: undefined,
  },
  {
    id: 5n,
    studentId: 1n,
    mentorId: 12n,
    projectSummary: 'Does the grass on our field stay cooler than turf?',
    note: 'Hi Joel, our school wants to replace the grass on our soccer field with turf. How would you measure whether it gets hotter?',
    status: { tag: 'Accepted' },
    createdAt: at(-2, 12),
    respondedAt: at(-1, 12),
  },
];
export const myRequests = allRequests.filter((r) => r.studentId === me || r.mentorId === me);

export const myBookings: Booking[] = [
  {
    id: 1n,
    requestId: 1n,
    slotId: 4n,
    studentId: 1n,
    mentorId: 11n,
    mode: { tag: 'Video' } as const,
    videoUrl: 'https://example.com/room',
    status: { tag: 'Scheduled' } as const,
    createdAt: at(-1, 10),
  },
  {
    id: 2n,
    requestId: 9n,
    slotId: 99n,
    studentId: 1n,
    mentorId: 14n,
    mode: { tag: 'Chat' } as const,
    videoUrl: undefined,
    status: { tag: 'Completed' } as const,
    createdAt: at(-14, 10),
  },
].filter((b) => b.studentId === me || b.mentorId === me);

export const myMessages: Message[] = [
  { id: 1n, requestId: 1n, senderId: 11n, body: 'Happy to help. What sensor are you using now?', sentAt: at(-2, 9, 5) },
  { id: 2n, requestId: 1n, senderId: 1n, body: 'A cheap color sensor taped to the front. It works at my desk and fails in the gym.', sentAt: at(-2, 16, 12) },
  { id: 3n, requestId: 1n, senderId: 11n, body: 'That is the lights, not you. Bring your readings from both rooms and we will compare them.', sentAt: at(-1, 9, 40) },
];

const competition = (id: bigint, hostId: bigint, field: string, title: string, prompt: string, prizeText: string, days: number): Competition => ({
  id,
  hostId,
  field,
  title,
  prompt,
  prizeText,
  prizeKind: { tag: id === 3n ? 'LabSpot' : 'Internship' },
  deadline: at(days, 23, 59),
  status: { tag: 'Open' },
  createdAt: at(-5, 9),
});
export const competitions: Competition[] = [
  competition(1n, 11n, 'Robotics', 'Sort it out', 'Build something that tells a can from a bottle. Code, cardboard and tape are all fine. Show it working and explain one thing that failed.', 'Two-week internship at Halden Works', 6),
  competition(2n, 13n, 'Product design', 'Fix a form', 'Pick a form your school makes people fill in. Redesign it, test it with five people and show what changed.', 'One-week internship at Fold Studio', 13),
  competition(3n, 14n, 'Biology', 'One honest graph', 'Collect your own data on anything living. Make one graph that tells the truth about it, including what you are not sure of.', 'A summer spot in the lab', 24),
];

const allSubmissions: Submission[] = [
  { id: 1n, competitionId: 1n, studentId: 1n, link: 'https://example.com/sorter', summary: 'A ramp with a magnet and a light sensor. It gets 9 of 10 right.', score: undefined, placement: undefined, createdAt: at(-1, 19) },
  { id: 2n, competitionId: 1n, studentId: 3n, link: 'https://example.com/scale', summary: 'Weighs each item. Fails when a bottle still has water in it, which I explain.', score: 82, placement: undefined, createdAt: at(-2, 19) },
];
export const mySubmissions = allSubmissions.filter((s) => s.studentId === me);
export const hostSubmissions = me === 11n ? allSubmissions : [];

const externship = (id: bigint, companyId: bigint, field: string, title: string, description: string, weeks: number, remote: boolean, days: number): Externship => ({
  id,
  companyId,
  field,
  title,
  description,
  weeks,
  remote,
  deadline: at(days, 23, 59),
  status: { tag: 'Open' },
  createdAt: at(-6, 9),
});
export const externships: Externship[] = [
  externship(1n, 31n, 'Robotics', 'Teach a robot arm one new object', 'Photograph and label an item our sorter keeps missing, train the model, then watch it run on the real line.', 6, false, 6),
  externship(2n, 32n, 'Finance', 'Plan a year of money for a corner shop', 'Work from real, anonymous sales numbers. Build a simple budget and present it to the shop owner.', 4, true, 1),
  externship(3n, 33n, 'Journalism', 'Report one science story from start to finish', 'Pitch it, interview two people, write 600 words and work through edits with our science desk.', 5, true, 15),
  externship(4n, 31n, 'Product design', 'Redesign the control panel', 'Sit with two operators for a day, then sketch and test a panel they can read from three meters away.', 3, false, 20),
  externship(5n, 32n, 'Software', 'Build a receipt reader', 'Turn photos of receipts into rows in a table. You will test it on two hundred crumpled ones.', 8, true, 41),
];

const allApplications: Application[] = [
  { id: 1n, externshipId: 1n, studentId: 1n, statement: 'I run a robotics club and I have trained a small model to spot soccer balls. I would like to see what changes when the camera, the light and the stakes are real.', status: { tag: 'Submitted' }, createdAt: at(-1, 18) },
  { id: 2n, externshipId: 1n, studentId: 3n, statement: 'I have labeled about four thousand photos of mold by hand. I am patient, I notice when a label is wrong, and I would like to learn what happens after the labeling.', status: { tag: 'Submitted' }, createdAt: at(-2, 18) },
];
export const myApplications = allApplications.filter((a) => a.studentId === me);
export const companyApplications = me === 31n ? allApplications : [];

export const tracks: Track[] = [
  { id: 1n, title: 'Arduino basics', field: 'Robotics', description: 'Wire a sensor, read it, and make something move.', createdAt: at(-60, 9) },
  { id: 2n, title: 'Reading data', field: 'Climate science', description: 'Turn a messy table into a graph you can defend.', createdAt: at(-50, 9) },
  { id: 3n, title: 'Talking to users', field: 'Product design', description: 'Ask questions that get honest answers.', createdAt: at(-40, 9) },
];
const lesson = (id: bigint, trackId: bigint, position: number, title: string, contentMd: string): TrackModule => ({ id, trackId, position, title, contentMd, createdAt: at(-40, 9) });
export const trackModules: TrackModule[] = [
  lesson(1n, 1n, 1, 'What a sensor really tells you', 'A sensor does not see a ball. It gives you a number, and that number changes when the room changes.\n\nBefore you write any code, read the sensor in three places and write the numbers down. The gap between them is the problem you are solving.'),
  lesson(2n, 1n, 2, 'Making something move', 'A motor does what you tell it for as long as you tell it.\n\nStart with half power for half a second. Watch what happens, then change one thing at a time.'),
  lesson(3n, 2n, 1, 'Start with the question', 'A graph answers a question. If you cannot say the question in one sentence, the graph is not ready.\n\nWrite the question at the top of the page before you open the data.'),
  lesson(4n, 2n, 2, 'Points that do not fit', 'One strange point can be a mistake or a discovery. Check it before you delete it.\n\nIf you remove a point, say so next to the graph.'),
  lesson(5n, 3n, 1, 'Ask about last time', 'People are bad at guessing what they would do. They are good at remembering what they did.\n\nAsk "When did you last do this?" instead of "Would you use this?"'),
];
const question = (id: bigint, moduleId: bigint, prompt: string, choices: string[]): QuizPrompt => ({ id, moduleId, prompt, choices });
export const quizPrompts: QuizPrompt[] = [
  question(1n, 1n, 'What does a light sensor give you?', ['A picture of the ball', 'A number that depends on the light', 'The distance to the ball']),
  question(2n, 1n, 'Your robot works at your desk but not in the gym. What do you do first?', ['Rewrite the code', 'Buy a better sensor', 'Read the sensor in both rooms']),
  question(3n, 2n, 'How much should you change between tests?', ['One thing', 'Everything that looks wrong', 'Nothing']),
  question(4n, 3n, 'What comes before the graph?', ['The question', 'The colors', 'The title']),
  question(5n, 4n, 'You remove a point from your data. What else do you do?', ['Say so next to the graph', 'Nothing', 'Remove one more so it is even']),
  question(6n, 5n, 'Which question gets the more honest answer?', ['Would you use this?', 'When did you last do this?', 'Do you like it?']),
];
export const myQuizAttempts: QuizAttempt[] =
  me === 1n
    ? [1n, 2n, 3n].map((moduleId) => ({ id: moduleId, moduleId, studentId: 1n, score: 100, passed: true, createdAt: at(-21, 12) }))
    : [];

const isAdmin = viewAs === 'Admin';
export const adminUsers: AdminUser[] = isAdmin
  ? profiles.map(({ userId, displayName, role }) => ({
      id: userId,
      email: `${displayName.toLowerCase().replaceAll(' ', '.')}@example.com`,
      role,
      status: { tag: userId === 20n ? 'Suspended' : 'Active' },
      createdAt: at(-Number(userId) - 5, 12),
    }))
  : [];
export const adminFlags: Flag[] = isAdmin
  ? [
      { id: 1n, reporterId: 2n, targetKind: { tag: 'Message' }, targetId: 2n, reason: 'Asked me to move the conversation to another app.', status: { tag: 'Open' }, resolvedBy: undefined, createdAt: at(0, 7) },
      { id: 2n, reporterId: 1n, targetKind: { tag: 'Review' }, targetId: 2n, reason: 'This review is about a different mentor.', status: { tag: 'Open' }, resolvedBy: undefined, createdAt: at(-2, 14) },
      { id: 3n, reporterId: 3n, targetKind: { tag: 'User' }, targetId: 20n, reason: 'The profile says professional but this is a student.', status: { tag: 'Resolved' }, resolvedBy: 41n, createdAt: at(-8, 14) },
    ]
  : [];
export const adminAudit: AuditLog[] = isAdmin
  ? [
      { id: 1n, adminId: 41n, action: 'resolve_flag', targetKind: { tag: 'Flag' }, targetId: 3n, detail: 'Resolved', at: at(-7, 10) },
      { id: 2n, adminId: 41n, action: 'set_user_status', targetKind: { tag: 'User' }, targetId: 20n, detail: 'Suspended', at: at(-7, 10, 2) },
      { id: 3n, adminId: undefined, action: 'notify_email', targetKind: { tag: 'User' }, targetId: 1n, detail: 'Email failed, will not retry', at: at(-3, 17, 1) },
    ]
  : [];
const week = (weeksAgo: number, students: number, mentors: number, companies: number): AdminReports['signups'] =>
  ([['Student', students], ['Mentor', mentors], ['Company', companies]] as const).map(([tag, count]) => ({
    weekStart: at(-7 * weeksAgo, 0),
    role: { tag },
    count,
  }));
export const adminReports: AdminReports[] = isAdmin
  ? [
      {
        signups: [...week(5, 4, 2, 0), ...week(4, 9, 3, 1), ...week(3, 14, 3, 1), ...week(2, 12, 5, 0), ...week(1, 21, 6, 2), ...week(0, 17, 4, 1)],
        requestsSent: 64,
        requestsAccepted: 41,
        sessionsCompleted: 28,
        avgRatingX10: 46,
        openFlags: 2,
      },
    ]
  : [];
