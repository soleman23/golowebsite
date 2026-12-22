/** Narrow exemptions for the browser audit. Anything else is a failure. */

const cancelledRequestErrors = new Set([
  "net::ERR_ABORTED",
  "cancelled",
  "NS_BINDING_ABORTED",
  // Linux WebKit's exact text for a load the browser itself aborted.
  "Load request cancelled",
]);

export function isCancelledRequest(errorText: string | undefined): boolean {
  return cancelledRequestErrors.has(errorText ?? "");
}

/** WebKit reports a cancelled Next prefetch as an uncaught access-control error. */
export function isIgnoredPageError(message: string): boolean {
  return message.includes("?_rsc=") && message.includes("due to access control checks");
}

export function isIgnoredConsoleError(message: string, allowedDocumentStatuses: ReadonlySet<number>): boolean {
  // WebKit logs this when it cancels a Next prefetch. The page then loads normally.
  if (message.includes("Failed to fetch RSC payload") && message.includes("Falling back to browser navigation")) return true;
  // Chromium's document-404 line does not name a URL, so it is ignored only when the spec allowed that status.
  if (allowedDocumentStatuses.has(404) && message === "Failed to load resource: the server responded with a status of 404 (Not Found)") return true;
  return false;
}

/** A 404 document can be the page under test. A 404 stylesheet cannot. */
export function isIgnoredHttpStatus(status: number, resourceType: string, allowedDocumentStatuses: ReadonlySet<number>): boolean {
  return resourceType === "document" && allowedDocumentStatuses.has(status);
}
