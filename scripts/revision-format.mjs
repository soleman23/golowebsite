const SHA = /^[0-9a-f]{40}$/i;

/** A full git SHA, or "". Anything else, including a trailing newline, is rejected. */
export function normalizeRevision(value) {
  return typeof value === "string" && SHA.test(value) ? value.toLowerCase() : "";
}
