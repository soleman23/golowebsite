import { test, expect } from "./fixtures";

// Disposable. This spec exists only to fail the browser step and must not merge.
test("intentional disposable browser failure", async ({ page }) => {
  await page.goto("/privacy");
  expect(1, "intentional disposable failure for upload-artifact verification").toBe(2);
});
