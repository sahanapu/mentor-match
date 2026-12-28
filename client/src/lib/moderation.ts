import {
  inappropriate,
  moderationMessage,
} from "../../../shared/moderation.mjs";
export { inappropriate, moderationMessage };

// Capture before React dispatches local demo writes or live reducers. Never
// inspect show-password fields, credentials, search boxes or file contents here.
export function checkSubmission(event: SubmitEvent) {
  if (!(event.target instanceof HTMLFormElement)) return;
  for (const field of event.target.elements) {
    if (!(
      field instanceof HTMLTextAreaElement ||
      (field instanceof HTMLInputElement &&
        (field.type === "text" || field.matches("[data-moderate]")))
    ))
      continue;
    if (
      field.disabled ||
      field.readOnly ||
      field.closest(".passwordInput") ||
      !inappropriate(field.value)
    )
      continue;
    event.preventDefault();
    event.stopPropagation();
    field.setCustomValidity(moderationMessage);
    field.reportValidity();
    field.setCustomValidity("");
    return;
  }
}
