import { expect, it, test } from "vitest";
import { inappropriate } from "./moderation";
it.each([
  "SHIT!",
  "f.u.c.k",
  "sh1t",
  "shít",
  "ＦＵＣＫ",
  "shiiiit",
  "b!tch",
  "f**k",
  "sh\u200bit",
  "kill yourself",
  "go kill yourself!",
  "f u c k",
  "you sh.it",
  "f***",
  "my skill is bullshit",
  "5hit",
  "a55",
  "@$$",
])("flags %s", (s) => expect(inappropriate(s)).toBe(true));
test("leaves ordinary names and academic terms alone", () => {
  for (const s of [
    "class assistant",
    "passionate about accessibility",
    "Dickinson College",
    "Scunthorpe",
    "C++ and C#",
    "assessment and analysis",
    "my assignment is overdue",
  ])
    expect(inappropriate(s)).toBe(false);
});
it.each([
  "Can we meet at 4:55 PM?",
  "My GPA is 4.55",
  "a 55 minute session",
  "I teach this as 5 students listen",
  "Room 455, with a $5 budget",
  "* Hit every sales target in 2026",
  "*** Experience ***",
  "**********",
  "Managed S&P 500 funds",
  "My project was graded as S tier",
  "Plan B, as SAT scores are due",
])("leaves %s alone", (s) => expect(inappropriate(s)).toBe(false));
