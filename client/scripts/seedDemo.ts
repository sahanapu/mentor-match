/**
 * Adds the fictional mentors, students, challenges and discussions in demoMentors.ts and demoPeople.ts, through the
 * same reducers the site uses. Run `npm run seed:demo` once, after `npm run seed` or on its own.
 *
 * Another database than this computer's needs three settings, because the usual password is
 * public: ATRIA_ADMIN_EMAIL, ATRIA_ADMIN_PASSWORD and a private ATRIA_DEMO_PASSWORD.
 */
import { Timestamp } from "spacetimedb";
import { tables, type DbConnection } from "../src/module_bindings";
import { briefs } from "../src/centers/briefs";
import { guides, type GuideKey } from "../src/centers/CompetitionGuides";
import { writePrizes } from "../src/centers/CompetitionPrizes";
import { unwrap } from "../src/lib/action";
import { SAMPLE_ORG } from "../src/lib/people";
import { randomCode } from "../src/lib/randomCode";
import { DAY, MINUTE, endOfDay } from "../src/lib/time";
import { connect, isLocal, PASSWORD } from "./connect";
import { demoMentors } from "./demoMentors";
import {
  demoChallenges,
  demoChats,
  demoFeedback,
  demoMeetings,
  demoPosts,
  demoStudents,
} from "./demoPeople";
import { emailOf, student } from "./samples";

const at = (ms: number) => Timestamp.fromDate(new Date(ms));

/** Resolves once these tables have arrived. */
function load(
  connection: DbConnection,
  ...wanted: (typeof tables)[keyof typeof tables][]
) {
  return new Promise<void>((resolve) => {
    connection
      .subscriptionBuilder()
      .onApplied(() => resolve())
      .subscribe(wanted);
  });
}

/** Waits for a row that another connection wrote. It arrives a moment after their call ends. */
async function arrive<T>(what: string, find: () => T | undefined): Promise<T> {
  for (let tries = 0; tries < 200; tries++) {
    const row = find();
    if (row !== undefined) return row;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Waited 5 seconds and never got ${what}.`);
}

function settings(host: string) {
  const { ATRIA_ADMIN_EMAIL, ATRIA_ADMIN_PASSWORD, ATRIA_DEMO_PASSWORD } =
    process.env;
  if (isLocal(host))
    return {
      email: ATRIA_ADMIN_EMAIL ?? "admin@atria.test",
      adminPassword: ATRIA_ADMIN_PASSWORD ?? PASSWORD,
      password: ATRIA_DEMO_PASSWORD ?? PASSWORD,
    };
  if (!ATRIA_ADMIN_EMAIL || !ATRIA_ADMIN_PASSWORD || !ATRIA_DEMO_PASSWORD)
    throw new Error(
      "Set ATRIA_ADMIN_EMAIL, ATRIA_ADMIN_PASSWORD and ATRIA_DEMO_PASSWORD first.",
    );
  if (ATRIA_DEMO_PASSWORD === PASSWORD)
    throw new Error("That demo password is public. Choose a private one.");
  return {
    email: ATRIA_ADMIN_EMAIL,
    adminPassword: ATRIA_ADMIN_PASSWORD,
    password: ATRIA_DEMO_PASSWORD,
  };
}

/** Two afternoons a week for eight weeks, in half-hour sessions. */
function openHours(index: number) {
  const days = [1 + (index % 5), 1 + ((index + 2) % 5)];
  const start = 14 * 60 + (index % 3) * 60;
  const ranges = days.map((day) => ({ day, start, end: start + 120 }));
  const times = [];
  for (let i = 1; i < 56; i++) {
    const date = new Date(Date.now() + i * DAY);
    if (!days.includes(date.getDay())) continue;
    for (let minute = start; minute < start + 120; minute += 30) {
      const from = new Date(date).setHours(0, minute, 0, 0);
      times.push({ startsAt: at(from), endsAt: at(from + 30 * MINUTE) });
    }
  }
  return { ranges, times };
}

export async function seedDemo(host: string, database: string) {
  const { email, adminPassword, password } = settings(host);
  const people = new Map<string, DbConnection>();
  const admin = await connect(host, database);
  await unwrap(admin.procedures.login({ email, password: adminPassword }));
  await load(admin, tables.profiles);
  const profiles = () => [...admin.db.profiles.iter()];
  if (profiles().some((p) => p.org === SAMPLE_ORG))
    throw new Error("The demo people are already in this database.");

  const rows = demoMentors.map(
    ({ workHistory: _, yearsExperience: __, ...row }) => ({
      ...row,
      inviteCode: randomCode(),
    }),
  );
  await admin.reducers.adminImportMentors({ rows });
  for (const [
    i,
    { name, workHistory, yearsExperience },
  ] of demoMentors.entries()) {
    const mentor = await connect(host, database);
    people.set(name, mentor);
    await mentor.reducers.claimInvite({ code: rows[i].inviteCode, password });
    await mentor.reducers.setMentorSettings({
      accepting: true,
      maxOpenRequests: 20,
    });
    await mentor.reducers.saveMentorPortfolio({
      mentoringStyle: "",
      workHistory,
      publications: "",
      yearsExperience,
    });
    await mentor.reducers.finishOnboarding({});
    // The seven hosts meet students through their challenges instead.
    if (i >= demoChallenges.length)
      await mentor.reducers.publishHours({
        ...openHours(i),
        duration: 30,
        weeks: 8,
        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        revision: 0n,
      });
  }
  console.log(`${demoMentors.length} fictional mentors added.`);

  const ids = new Map<string, bigint>();
  for (const { name } of demoMentors) {
    const { userId } = await arrive(name, () =>
      profiles().find(
        (p) => p.displayName === name && p.org === SAMPLE_ORG && p.onboarded,
      ),
    );
    ids.set(name, userId);
  }
  const idOf = (name: string) => ids.get(name)!;
  for (const [i, contest] of demoChallenges.entries()) {
    const guide = guides[contest.key as GuideKey];
    const brief = briefs[contest.key];
    const { key: _, ...listing } = contest;
    await people.get(demoMentors[i].name)!.reducers.createJudgedCompetition({
      input: {
        ...listing,
        requirements: [brief.deliverable, guide.extra].join("\n"),
        judging: brief.criteria
          .map((name, j) => `${name} ${brief.weights![j]}%`)
          .join(", "),
        prizeKind: { tag: "Mentorship" },
        prizeText: writePrizes(guide.awards),
        spots: 1,
        deadline: at(endOfDay(Date.now() + (60 + i * 7) * DAY)),
      },
      judgeIds: guide.judges.slice(1).map((n) => idOf(demoMentors[n - 1].name)),
    });
  }
  console.log(`${demoChallenges.length} challenges added.`);

  for (const { name, year, email, level } of demoStudents) {
    const learner = await connect(host, database);
    people.set(name, learner);
    await learner.reducers.register({
      email,
      password,
      role: { tag: "Student" },
      displayName: name,
      level,
    });
    await learner.reducers.updateProfile({
      input: {
        displayName: name,
        headline: year,
        field: "",
        org: SAMPLE_ORG,
        career: "",
        format: { tag: "Remote" },
        bio: "",
        careerGoals: "",
        project: "",
        bioVisibility: { tag: "Private" },
        goalsVisibility: { tag: "Private" },
      },
    });
    await learner.reducers.setTags({
      kind: { tag: "Interest" },
      names: ["Career exploration", "Portfolio review", "Research"],
    });
    await learner.reducers.finishOnboarding({});
  }
  await load(admin, tables.posts);
  for (const { author, replies, ...post } of demoPosts) {
    await people.get(author)!.reducers.createPost(post);
    const { id: postId } = await arrive(post.title, () =>
      [...admin.db.posts.iter()].find((p) => p.title === post.title),
    );
    for (const reply of replies)
      await people.get(reply.author)!.reducers.createReply({
        postId,
        body: reply.body,
      });
  }
  console.log(`${demoPosts.length} discussions added.`);

  if (isLocal(host)) await addStudentHistory(host, database, people, idOf);
  for (const connection of [admin, ...people.values()]) connection.disconnect();
  console.log(
    `Done. Log in as ${demoMentors[0].email} to answer as ${demoMentors[0].name}.`,
  );
}

/** Real messages and meetings for the sample student that `npm run seed` made. */
async function addStudentHistory(
  host: string,
  database: string,
  people: Map<string, DbConnection>,
  idOf: (name: string) => bigint,
) {
  const learner = await connect(host, database);
  const answer = await learner.procedures.login({
    email: emailOf(student.name),
    password: PASSWORD,
  });
  if ("err" in answer) return learner.disconnect();
  await load(
    learner,
    tables.myAccount,
    tables.availabilitySlot,
    tables.myBookings,
  );
  const me = [...learner.db.myAccount.iter()][0].id;
  for (const [name, ...lines] of demoChats)
    for (const [i, body] of lines.entries())
      await (i % 2 ? people.get(name)! : learner).reducers.sendDirect({
        recipientId: i % 2 ? me : idOf(name),
        body,
      });
  const reader = people.get(demoFeedback.mentor)!;
  await learner.reducers.askResumeReview({
    mentorId: idOf(demoFeedback.mentor),
    question: demoFeedback.question,
  });
  await load(reader, tables.myResumeReviews);
  const { id: reviewId } = await arrive("the résumé request", () =>
    [...reader.db.myResumeReviews.iter()].find((r) => r.studentId === me),
  );
  await reader.reducers.answerResumeReview({
    reviewId,
    feedback: demoFeedback.feedback,
  });
  const busy = new Set<string>();
  for (const [i, [name, topic]] of demoMeetings.entries()) {
    // One meeting a day, so none of them overlap.
    const day = (s: { startsAt: Timestamp }) =>
      s.startsAt.toDate().toDateString();
    const slot = [...learner.db.availabilitySlot.iter()]
      .filter(
        (s) => s.mentorId === idOf(name) && !s.booked && !busy.has(day(s)),
      )
      .sort((a, b) => +a.startsAt.toDate() - +b.startsAt.toDate())[0];
    busy.add(day(slot));
    await learner.reducers.bookSession({
      requestId: 0n,
      slotId: slot.id,
      mode: { tag: "Video" },
      topic,
    });
    const booking = await arrive(topic, () =>
      [...learner.db.myBookings.iter()].find((b) => b.slotId === slot.id),
    );
    if (i < demoMeetings.length - 1)
      await people.get(name)!.reducers.respondProposal({
        bookingId: booking.id,
        accept: true,
      });
  }
  learner.disconnect();
  console.log(`Messages and meetings added for ${student.name}.`);
}
