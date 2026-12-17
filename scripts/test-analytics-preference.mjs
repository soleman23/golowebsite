/** Offline regression coverage for browser named properties and tracker shutdown. */
import "./register-ts.mjs";
import assert from "node:assert/strict";
const { applyAnalyticsState, grantClarity } = await import("../lib/analyticsPreference.ts");

const originalWindow = globalThis.window;
const originalDocument = globalThis.document;
try {
  // Browsers expose an element with id="clarity" as window.clarity. Here that
  // element is the cookies-page heading, not a Clarity function.
  const cookieWrites = [];
  globalThis.document = {
    get cookie() { return "_ga=old; _clck=old"; },
    set cookie(value) { cookieWrites.push(value); },
  };
  for (const clarity of [undefined, { id: "clarity", tagName: "SECTION" }]) {
    globalThis.window = { clarity, location: { hostname: "localhost" } };
    grantClarity();
    applyAnalyticsState("G-TESTONLY00", false);
    assert.equal(window["ga-disable-G-TESTONLY00"], true);
    assert.equal(window.__goloAnalyticsAllowed, false);
  }
  assert.ok(cookieWrites.some(value => value.startsWith("_ga=")));
  assert.ok(cookieWrites.some(value => value.startsWith("_clck=")));

  const calls = [];
  globalThis.window = {
    clarity: (...args) => calls.push(args),
    location: { hostname: "localhost" },
  };
  applyAnalyticsState("G-TESTONLY00", false);
  assert.deepEqual(calls, [
    ["consentv2", { ad_Storage: "denied", analytics_Storage: "denied" }],
    ["consent", false],
    ["stop"],
  ]);
  applyAnalyticsState("G-TESTONLY00", false);
  assert.equal(calls.length, 3, "a stopped tracker is not stopped twice");
  grantClarity();
  assert.deepEqual(calls.slice(3), [
    ["start"],
    ["consentv2", { ad_Storage: "denied", analytics_Storage: "granted" }],
  ]);
  assert.equal(window.__goloClarityStopped, false);
  console.log("Analytics preference: named element, absent tracker, cookie cleanup and tracker lifecycle passed.");
} finally {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
}
