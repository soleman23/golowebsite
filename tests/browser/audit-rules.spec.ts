import { test, expect, origin } from "./fixtures";
import { isCancelledRequest, isIgnoredConsoleError, isIgnoredHttpStatus, isIgnoredPageError } from "./audit-rules";

const documentNotFound = "Failed to load resource: the server responded with a status of 404 (Not Found)";

test("audit exemptions stay narrow", async () => {
  const allowed = new Set([404]);
  const none = new Set<number>();

  expect(isIgnoredConsoleError(documentNotFound, allowed)).toBe(true);
  expect(isIgnoredConsoleError(documentNotFound, none)).toBe(false);
  expect(isIgnoredConsoleError("Failed to load resource: the server responded with a status of 500 (Internal Server Error)", allowed)).toBe(false);
  expect(isIgnoredConsoleError(`${documentNotFound} https://example.test/secret`, allowed)).toBe(false);
  expect(isIgnoredConsoleError("Failed to fetch RSC payload for /faq. Falling back to browser navigation.", none)).toBe(true);
  expect(isIgnoredConsoleError("Failed to fetch RSC payload", none)).toBe(false);
  expect(isIgnoredConsoleError("Falling back to browser navigation", none)).toBe(false);
  expect(isIgnoredConsoleError("TypeError: boom", allowed)).toBe(false);

  expect(isIgnoredPageError(`${origin}/faq?_rsc=abc due to access control checks`)).toBe(true);
  expect(isIgnoredPageError("?_rsc=abc")).toBe(false);
  expect(isIgnoredPageError("due to access control checks")).toBe(false);
  expect(isIgnoredPageError("TypeError: boom")).toBe(false);

  expect(isCancelledRequest("net::ERR_ABORTED")).toBe(true);
  expect(isCancelledRequest("cancelled")).toBe(true);
  expect(isCancelledRequest("NS_BINDING_ABORTED")).toBe(true);
  expect(isCancelledRequest("Load request cancelled")).toBe(true);
  expect(isCancelledRequest("net::ERR_CONNECTION_REFUSED")).toBe(false);
  expect(isCancelledRequest("net::ERR_FAILED")).toBe(false);
  expect(isCancelledRequest("net::ERR_ABORTED extra")).toBe(false);
  expect(isCancelledRequest("Load request cancelled https://example.test")).toBe(false);
  expect(isCancelledRequest(undefined)).toBe(false);

  expect(isIgnoredHttpStatus(404, "document", allowed)).toBe(true);
  expect(isIgnoredHttpStatus(404, "stylesheet", allowed)).toBe(false);
  expect(isIgnoredHttpStatus(404, "script", allowed)).toBe(false);
  expect(isIgnoredHttpStatus(500, "document", allowed)).toBe(false);
  expect(isIgnoredHttpStatus(404, "document", none)).toBe(false);
});

test("a real console error still fails the audit", async ({ page }) => {
  test.fail();
  await page.goto("/privacy");
  await page.evaluate(() => console.error("intentional audit failure"));
});

test("an unexpected external request still fails the audit", async ({ page }) => {
  test.fail();
  await page.goto("/privacy");
  await page.evaluate(() => fetch("https://example.test/not-allowed")).catch(() => undefined);
});
