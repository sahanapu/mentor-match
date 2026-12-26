import { DbConnection, tables } from "../src/module_bindings";
import { parseRecords, toMentor, toProfessor } from "../src/lib/csv";
import { DAY, HOUR } from "../src/lib/time";
import { Timestamp } from "spacetimedb";
import {
  contests,
  emailOf,
  mentorList,
  mentorNames,
  professorList,
  student,
  workshop,
} from "./samples";

/** Only used on this computer. `seed` refuses to run anywhere else. */
export const PASSWORD = "atria dev 2027";

/** Each connection is a new browser as far as the server knows, so it can be a new person. */
export function connect(host: string, database: string): Promise<DbConnection> {
  return new Promise((resolve, reject) => {
    DbConnection.builder()
      .withUri(host)
      .withDatabaseName(database)
      .onConnect((connection) => resolve(connection))
      .onConnectError((_context, error) => reject(error))
      .build();
  });
}

const at = (ms: number) => Timestamp.fromDate(new Date(ms));

export async function seed(host: string, database: string) {
  if (!/^ws:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(host))
    throw new Error(
      "The seed script only runs against a database on this computer.",
    );
  const open = () => connect(host, database);

  const admin = await open();
  await admin.reducers.register({
    email: "admin@atria.test",
    password: PASSWORD,
    role: { tag: "Admin" },
    displayName: "Ada Admin",
    level: { tag: "Professional" },
  });
  const mentorRows = parseRecords(mentorList).map(toMentor);
  await admin.reducers.adminImportMentors({ rows: mentorRows });
  await admin.reducers.adminImportProfessors({
    rows: parseRecords(professorList).map(toProfessor),
  });
  console.log("Admin account and lists added.");

  const people = new Map<string, DbConnection>();
  for (const [i, name] of mentorNames.entries()) {
    const mentor = await open();
    people.set(name, mentor);
    await mentor.reducers.claimInvite({
      code: mentorRows[i].inviteCode,
      password: PASSWORD,
    });
    await mentor.reducers.setMentorSettings({
      accepting: true,
      maxOpenRequests: 5,
    });
    await mentor.reducers.finishOnboarding({});
    const times = [1, 2, 4, 6].map((day) => {
      const start = new Date(Date.now() + day * DAY);
      start.setHours(15 + (i % 4), 0, 0, 0);
      return { startsAt: at(+start), endsAt: at(+start + HOUR) };
    });
    await mentor.reducers.addSlots({ times });
  }
  for (const { host: name, days, ...contest } of contests)
    await people.get(name)!.reducers.createCompetition({
      input: {
        ...contest,
        prizeKind: { tag: "Mentorship" },
        prizeText: "Four mentoring sessions",
        spots: 2,
        deadline: at(Date.now() + days * DAY),
      },
    });
  console.log("Mentors, open times and competitions added.");

  const company = await open();
  await company.reducers.register({
    email: "company@atria.test",
    password: PASSWORD,
    role: { tag: "Company" },
    displayName: "Blue Coast",
    level: { tag: "Professional" },
  });
  await company.reducers.finishOnboarding({});
  await company.reducers.postExternship({
    title: "Flood map assistant",
    description:
      "Check satellite images against street maps and write down what looks wrong.",
    field: "Climate science",
    weeks: 4,
    remote: true,
    deadline: at(Date.now() + 20 * DAY),
  });

  await addWorkshop(admin);

  const learner = await open();
  await learner.reducers.register({
    email: emailOf(student.name),
    password: PASSWORD,
    role: { tag: "Student" },
    displayName: student.name,
    level: { tag: "HighSchool" },
  });
  await learner.reducers.updateProfile({
    input: {
      displayName: student.name,
      headline: "Junior who likes maps and data",
      field: "Data science",
      org: "Lakeside High School",
      career: "",
      format: { tag: "Remote" },
      bio: "I like making tools people can use without help.",
      careerGoals: student.goals,
      project: student.project,
      bioVisibility: { tag: "Public" },
      goalsVisibility: { tag: "Private" },
    },
  });
  await learner.reducers.setTags({
    kind: { tag: "Interest" },
    names: student.interests,
  });
  await learner.reducers.setTags({
    kind: { tag: "Skill" },
    names: student.skills,
  });
  await learner.reducers.saveResume({
    fileName: "resume.txt",
    text: student.resume,
  });
  await learner.reducers.finishOnboarding({});
  console.log(`Done. Everyone's password is "${PASSWORD}".`);
  console.log(
    `Try ${emailOf(student.name)}, alex@atria.test, company@atria.test or admin@atria.test.`,
  );
}

async function addWorkshop(admin: DbConnection) {
  await new Promise<void>((resolve) => {
    admin
      .subscriptionBuilder()
      .onApplied(() => resolve())
      .subscribe([tables.track, tables.trackModule]);
  });
  const { lessons, ...track } = workshop;
  await admin.reducers.adminCreateTrack(track);
  const { id: trackId } = [...admin.db.track.iter()].find(
    (t) => t.title === track.title,
  )!;
  for (const { question, ...lesson } of lessons) {
    await admin.reducers.adminCreateModule({ trackId, ...lesson });
    const { id: moduleId } = [...admin.db.trackModule.iter()].find(
      (m) => m.title === lesson.title,
    )!;
    await admin.reducers.adminCreateQuestion({ moduleId, ...question });
  }
}
