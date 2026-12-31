import { DisconnectedError, UnknownCallResultError } from "spacetimedb";
import { expect, test } from "vitest";
import { messageOf } from "./action";

test("losing the connection is explained in plain words", () => {
  expect(messageOf(new DisconnectedError())).toMatch(/^You're offline/);
  expect(messageOf(new UnknownCallResultError())).toMatch(/dropped/);
});

test("the server's own reason is shown as it is", () => {
  expect(messageOf(new Error("This mentor just filled up."))).toBe(
    "This mentor just filled up.",
  );
  expect(messageOf(new Error(""))).toBe("Something went wrong. Try again.");
});
