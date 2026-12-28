/** Writes the first version of an email to a professor from what the student saved. */
import type { Person } from "./people";

export type Writer = {
  name: string;
  school: string;
  interests: string[];
  skills: string[];
  project: string;
  goals: string;
};

/** "a", "a and b", or "a, b and c" */
export const listed = (items: string[]) =>
  items.length < 2
    ? (items[0] ?? "")
    : items.slice(0, -1).join(", ") + " and " + items.at(-1);

const sentence = (text: string) => {
  const clean = text.trim();
  return !clean || /[.!?]$/.test(clean) ? clean : clean + ".";
};

export function firstEmail(person: Person, me: Writer) {
  const lastName = person.name.trim().split(" ").at(-1);
  const intro = [
    `My name is ${me.name}`,
    me.school && `and I'm a student at ${me.school}`,
  ]
    .filter(Boolean)
    .join(" ");
  const middle = [
    me.interests.length > 0 &&
      `I'm interested in ${listed(me.interests.slice(0, 3))}, which is how I found your work on ${person.topic}.`,
    sentence(me.project) &&
      `Right now I'm working on this: ${sentence(me.project)}`,
    me.skills.length > 0 && `I've used ${listed(me.skills.slice(0, 3))}.`,
  ].filter(Boolean);
  return {
    subject: `Student interested in ${person.topic.length > 120 ? person.field : person.topic}`,
    body: [
      `Dear Professor ${lastName},`,
      `${intro}. ${middle.join(" ")}`.trim(),
      "Do you ever take students who want to help with research, even in a small way? If not, I'd be glad to hear what you think I should read or learn first.",
      `Thank you for your time,\n${me.name}`,
    ].join("\n\n"),
  };
}

/** Opens the student's own email app. Line breaks must be %0D%0A in these links. */
export const mailto = (to: string, subject: string, body: string) =>
  `mailto:${encodeURIComponent(to).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`;
