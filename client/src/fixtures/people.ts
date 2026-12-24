import type {
  AvailabilitySlot,
  Badge,
  Interest,
  MentorSettings,
  Profile,
  ProfileInterest,
  Recommendation,
  Review,
  VisibleProfileDetail,
} from '../module_bindings/types';
import { at } from './at';

type Person = [id: bigint, name: string, headline: string, field: string, org: string, interests: string, rating: number];

const MENTORS: Person[] = [
  [11n, 'Leela Varma', 'I build arms that sort recycling', 'Robotics', 'Halden Works', 'robotics,coding,design', 48],
  [12n, 'Joel Haskins', 'I measure how cities heat up', 'Climate science', 'Prairie Climate Lab', 'climate,biology,coding', 46],
  [13n, 'Renata Cruz', 'I design apps for people who hate apps', 'Product design', 'Fold Studio', 'design,coding', 49],
  [14n, 'Owen Adeyemi', 'I study how cells repair themselves', 'Biology', 'Northgate University', 'biology,robotics', 47],
  [15n, 'Hana Tanaka', 'I help small companies plan their money', 'Finance', 'Birch Ledger', 'finance,coding', 45],
  [16n, 'Curtis Boyd', 'I plan streets that people can walk', 'City planning', 'City of Marlow', 'climate,design,finance', 44],
  [17n, 'Ada Quill', 'I write software that lands drones', 'Software', 'Kestrel Air', 'coding,robotics', 0],
  [18n, 'Tomas Reyes', 'I run a clinic and teach first aid', 'Medicine', 'Marlow Family Clinic', 'medicine,biology', 50],
  [19n, 'Greta Lind', 'I edit science stories for young readers', 'Journalism', 'The Weekly Lantern', 'writing,climate', 43],
  [20n, 'Isaac Moyo', 'College senior, second-year robotics captain', 'Robotics', 'Northgate University', 'robotics,writing', 0],
];
const STUDENTS: Person[] = [
  [1n, 'Sam Ortega', 'Building a soccer robot', 'Robotics', 'Marlow High School', 'robotics,coding,design', 48],
  [2n, 'Noor Haddad', 'Mapping the hottest sidewalks in town', 'Climate science', 'Marlow High School', 'climate,coding', 0],
  [3n, 'Eli Brandt', 'Growing bread mold on purpose', 'Biology', 'Eastfield College', 'biology', 45],
];
const COMPANIES: Person[] = [
  [31n, 'Halden Works', 'Machines that sort what we throw away', 'Robotics', 'Halden Works', '', 0],
  [32n, 'Birch Ledger', 'Bookkeeping for corner shops', 'Finance', 'Birch Ledger', '', 0],
  [33n, 'The Weekly Lantern', 'News for readers under 18', 'Journalism', 'The Weekly Lantern', '', 0],
];
const PEOPLE = [...MENTORS, ...STUDENTS, ...COMPANIES];

const roleOf = (id: bigint) => (id < 10n ? 'Student' : id < 30n ? 'Mentor' : id < 40n ? 'Company' : 'Admin');
const levelOf = (id: bigint) => (id < 3n ? 'HighSchool' : id === 3n || id === 20n ? 'College' : 'Professional');

export const profiles: Profile[] = [
  ...PEOPLE.map(([userId, displayName, headline, field, org, , avgRatingX10]) => ({
    userId,
    displayName,
    headline,
    field,
    org,
    avgRatingX10,
    role: { tag: roleOf(userId) } as Profile['role'],
    level: { tag: levelOf(userId) } as Profile['level'],
  })),
  {
    userId: 41n,
    displayName: 'Site admin',
    headline: '',
    field: '',
    org: 'MentorshipMatch',
    avgRatingX10: 0,
    role: { tag: 'Admin' },
    level: { tag: 'Professional' },
  },
];

const interestNames = [...new Set(PEOPLE.flatMap((person) => person[5].split(',')).filter(Boolean))];
export const interests: Interest[] = interestNames.map((name, i) => ({ id: BigInt(i + 1), name }));
export const profileInterests: ProfileInterest[] = PEOPLE.flatMap(([userId, , , , , list]) =>
  list
    .split(',')
    .filter(Boolean)
    .map((name) => ({ userId, interestId: BigInt(interestNames.indexOf(name) + 1) })),
).map((row, i) => ({ id: BigInt(i + 1), ...row }));

export const mentorSettings: MentorSettings[] = MENTORS.map(([userId]) => ({
  userId,
  accepting: userId !== 16n && userId !== 18n,
  maxOpenRequests: 5,
}));

const slot = (id: number, mentorId: bigint, day: number, hour: number, booked = false): AvailabilitySlot => ({
  id: BigInt(id),
  mentorId,
  startsAt: at(day, hour),
  endsAt: at(day, hour, 30),
  booked,
});
export const slots: AvailabilitySlot[] = [
  slot(1, 11n, 2, 16),
  slot(2, 11n, 2, 17),
  slot(3, 11n, 4, 9),
  slot(4, 11n, 5, 16, true),
  slot(5, 11n, 9, 16),
  slot(6, 12n, 1, 12),
  slot(7, 13n, 3, 15),
  slot(8, 13n, 3, 16),
  slot(9, 14n, 6, 10),
  slot(10, 15n, 8, 18),
  slot(11, 17n, 2, 19),
  slot(12, 19n, 12, 11),
];

export const recommendations: Recommendation[] = [
  { mentorId: 11n, score: 18, reason: 'You share robotics, coding, and design.' },
  { mentorId: 13n, score: 13, reason: 'You share coding and design.' },
  { mentorId: 17n, score: 11, reason: 'You share coding and robotics.' },
];

export const profileDetails: VisibleProfileDetail[] = [
  {
    userId: 11n,
    bio: 'I spent six years making robot arms that can tell a bottle from a can. I like messy problems, honest questions and students who have already tried something.',
    careerGoals: undefined,
  },
  {
    userId: 1n,
    bio: 'Junior at Marlow High. I run the robotics club and fix bikes on weekends.',
    careerGoals: 'Study mechanical engineering and work on robots that help people move.',
  },
];

export const badges: Badge[] = [
  { id: 1n, userId: 1n, kind: { tag: 'TrackComplete' }, refId: 1n, label: 'Arduino basics', awardedAt: at(-20, 12) },
  { id: 2n, userId: 1n, kind: { tag: 'CompetitionPlacement' }, refId: 9n, label: '2nd place, Bridge Challenge', awardedAt: at(-9, 12) },
  { id: 3n, userId: 2n, kind: { tag: 'TrackComplete' }, refId: 2n, label: 'Reading data', awardedAt: at(-4, 12) },
];

export const reviews: Review[] = [
  {
    id: 1n,
    bookingId: 90n,
    reviewerId: 3n,
    revieweeId: 11n,
    rating: 5,
    comment: 'Leela asked what I had tried before giving advice. I left with three things to test.',
    visibility: { tag: 'Public' },
    createdAt: at(-12, 18),
  },
  {
    id: 2n,
    bookingId: 91n,
    reviewerId: 2n,
    revieweeId: 11n,
    rating: 4,
    comment: 'Clear and kind. We ran out of time, so I would book the longer slot.',
    visibility: { tag: 'Public' },
    createdAt: at(-30, 18),
  },
];
