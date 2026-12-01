/** Toast copy (decided 1 Dec 2026, the toast checklist's style rules): IDs and names go in
 *  curly quotes; statuses, cycles, counts and a domain named as context don't. */
export const quoted = (name: string) => `“${name}”`;

/** The unavailable-assignee toast's message, naming the person. DS `unavailableAssignee()` takes no name yet,
 *  so its message is passed in (a DS PR after review: the toast checklist's Follow-up PRs). */
export const unavailableLine = (name: string) =>
  `${quoted(name)} is unavailable during the chosen dates. Please change the dates or remove this assignee before submitting.`;
