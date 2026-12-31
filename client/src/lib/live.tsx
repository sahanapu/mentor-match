/**
 * Everything the signed-in person may see, kept up to date by the server.
 *
 *   const { me, requests, nameOf } = useLive();
 *
 * Each `useTable` is a live subscription: when a row changes on the server, the page redraws.
 * The server decides which rows each person gets, so there is nothing to hide here.
 */
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useSpacetimeDB, useTable } from "spacetimedb/react";
import { tables } from "../module_bindings";

/**
 * True when the server ended a session this page was using: the account was suspended, or the
 * person logged out everywhere else. Choosing Log out loads a new page, so it stays false.
 */
function useLoggedOut(ready: boolean, signedIn: boolean) {
  const [was, setWas] = useState(false);
  if (signedIn && !was) setWas(true);
  return was && ready && !signedIn;
}

function useRows() {
  const { isActive, connectionError } = useSpacetimeDB();
  const [accounts, accountReady] = useTable(tables.myAccount);
  const [profiles, profilesReady] = useTable(tables.profiles);
  const [details, detailsReady] = useTable(tables.visibleProfileDetails);
  const [interests, interestsReady] = useTable(tables.interest);
  const [tags, tagsReady] = useTable(tables.profileInterest);
  const [resumes, resumesReady] = useTable(tables.myResume);
  const [recommendations] = useTable(tables.mentorRecommendations);
  const [facultySources] = useTable(tables.facultySources);
  const [professors] = useTable(tables.professors);
  const [saved] = useTable(tables.mySaved);
  const [drafts] = useTable(tables.myDrafts);
  const [requests] = useTable(tables.myRequests);
  const [settings] = useTable(tables.mentorSettings);
  const [slots] = useTable(tables.availabilitySlot);
  const [proposals] = useTable(tables.myStudentProposals);
  const studentSent = (id: bigint) =>
    proposals.some((row) => row.bookingId === id);
  const [bookings] = useTable(tables.myBookings);
  const [cancellations] = useTable(tables.myCancellations);
  const [resumeReviews] = useTable(tables.myResumeReviews);
  const [directChats] = useTable(tables.myDirectChats);
  const [judges] = useTable(tables.competitionJudge);
  const [messages] = useTable(tables.myMessages);
  const [chatsSeen] = useTable(tables.myChatsSeen);
  const [marks, marksReady] = useTable(tables.myMarks);
  const [reviews] = useTable(tables.visibleReviews);
  const [competitions] = useTable(tables.competition);
  const [mySubmissions] = useTable(tables.mySubmissions);
  const [hostSubmissions] = useTable(tables.hostSubmissions);
  const [projects, projectsReady] = useTable(tables.entryProjects);
  const [savedCompetitions] = useTable(tables.mySavedCompetitions);
  const [externships] = useTable(tables.externship);
  const [myApplications] = useTable(tables.myApplications);
  const [companyApplications] = useTable(tables.companyApplications);
  const [contacts] = useTable(tables.applicationContacts);
  const [tracks] = useTable(tables.track);
  const [modules] = useTable(tables.trackModule);
  const [quizPrompts] = useTable(tables.quizPrompts);
  const [attempts] = useTable(tables.myQuizAttempts);
  const [badges] = useTable(tables.badge);
  const [posts] = useTable(tables.posts);
  const [replies] = useTable(tables.replies);
  const [likes] = useTable(tables.replyLikes);

  const me = accounts[0];
  const loggedOut = useLoggedOut(accountReady, !!me);
  const profileOf = (id: bigint) => profiles.find((p) => p.userId === id);
  const names = new Map(interests.map((i) => [i.id, i.name]));
  return {
    isActive,
    connectionError,
    loggedOut,
    /** True once the server has said who is signed in and sent their profile. */
    ready: accountReady && (!me || profilesReady),
    /**
     * True once every part of the person's own profile is here. A profile form waits for this:
     * one that opened early would start empty, and saving it would erase what they wrote.
     */
    profileReady:
      profilesReady &&
      detailsReady &&
      interestsReady &&
      tagsReady &&
      resumesReady,
    me,
    profile: me && profileOf(me.id),
    detail: details.find((d) => d.userId === me?.id),
    resume: resumes[0],
    profiles,
    details,
    interests,
    recommendations,
    professors,
    facultySources,
    saved,
    drafts,
    requests,
    settings,
    slots,
    bookings,
    studentSent,
    cancellations,
    resumeReviews,
    messages,
    chatsSeen,
    marks,
    /** True once finished objectives and read alerts are here, so none is counted twice. */
    marksReady,
    directChats,
    judges,
    reviews,
    competitions,
    mySubmissions,
    hostSubmissions,
    projects,
    /** True once saved projects are here. A form that opened early would start empty. */
    projectsReady,
    savedCompetitions,
    externships,
    myApplications,
    companyApplications,
    contacts,
    tracks,
    modules,
    quizPrompts,
    attempts,
    badges,
    posts,
    replies,
    likes,
    profileOf,
    nameOf: (id: bigint) => profileOf(id)?.displayName ?? "Former member",
    tagsOf: (id: bigint, kind: "Interest" | "Skill") =>
      tags
        .filter((tag) => tag.userId === id && tag.kind.tag === kind)
        .map((tag) => names.get(tag.interestId) ?? "")
        .filter(Boolean),
  };
}

export type Live = ReturnType<typeof useRows>;
const LiveContext = createContext<Live | null>(null);

export function LiveProvider({ children }: { children: ReactNode }) {
  return <LiveContext value={useRows()}>{children}</LiveContext>;
}

export function useLive() {
  const live = useContext(LiveContext);
  if (!live) throw new Error("useLive needs a LiveProvider above it.");
  return live;
}

/** The live data on a screen that only signed-in people reach. */
export type Member = Live & {
  me: NonNullable<Live["me"]>;
  profile: NonNullable<Live["profile"]>;
  role: "Student" | "Mentor" | "Company" | "Admin";
};

/** The same rows for someone signed in, or undefined when nobody is. */
export function asMember(live: Live): Member | undefined {
  const { me, profile } = live;
  return me && profile
    ? { ...live, me, profile, role: me.role.tag }
    : undefined;
}

export function useMember() {
  const member = asMember(useLive());
  if (!member) throw new Error("This screen needs a signed-in user.");
  return member;
}

/** The current time, redrawn every 20 seconds so "Join" and "Closed" change on their own. */
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
