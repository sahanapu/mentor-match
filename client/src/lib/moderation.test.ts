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
  "my skill is bullshit",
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
