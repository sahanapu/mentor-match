export const passwordRule = "10 or more characters with a letter and a number.";

/** Checks a new password as someone types. The server checks it again. */
export const passwordProblem = (password: string) =>
  password.length < 10
    ? "Use at least 10 characters."
    : !/\p{L}/u.test(password)
      ? "Add a letter."
      : !/\d/.test(password)
        ? "Add a number."
        : "";
