import assert from "node:assert/strict";
import { evaluateCodexReview, CODEX_BOT_ID, CODEX_BOT_LOGIN } from "./codex-review-state.mjs";

const head = "19e04b58d15ce562cf8f9022664ba4c57584a75d";
const other = "09879055ad3a70a76ea1afd74dbcb61f4ed0a6cb";
const bot = { id: CODEX_BOT_ID, login: CODEX_BOT_LOGIN, type: "Bot" };

function state(code, security = { commit_sha: null, has_any_findings: null, has_unresolved_findings: null, status: null }) {
  return `<!-- codex-review-state:v1 ${JSON.stringify({ code_review: code, security_review: security })} -->`;
}

function comment(body, updatedAt, user = bot) {
  return { user, body, updated_at: updatedAt, created_at: updatedAt };
}

const completed = {
  commit_sha: head,
  has_any_findings: false,
  has_unresolved_findings: false,
  status: "completed",
};

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [comment(state(completed), "2026-12-17T16:06:34Z")],
  }).pass,
  true,
);

const failed = evaluateCodexReview({
  headSha: other,
  comments: [
    comment(
      state({
        commit_sha: other,
        has_any_findings: true,
        has_unresolved_findings: true,
        status: "failed",
      }),
      "2026-12-18T17:29:34Z",
    ),
    comment("You have reached your Codex usage limits for code reviews.", "2026-12-18T17:29:36Z"),
  ],
});
assert.equal(failed.pass, false);
assert.equal(failed.reason.includes("status is failed"), true);

const limitedOnly = evaluateCodexReview({
  headSha: other,
  comments: [comment("You have reached your Codex usage limits for code reviews.", "2026-12-18T17:29:36Z")],
});
assert.equal(limitedOnly.pass, false);
assert.equal(limitedOnly.reason.includes("usage limit"), true);

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [comment(state({ ...completed, commit_sha: other }), "2026-12-17T16:06:34Z")],
  }).pass,
  false,
);

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [
      comment(state({ ...completed, has_unresolved_findings: true, has_any_findings: true }), "2026-12-17T16:06:34Z"),
    ],
  }).pass,
  false,
);

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [comment(state(completed), "2026-12-17T16:06:34Z", { id: 1, login: "someone", type: "User" })],
  }).pass,
  false,
);

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [
      comment(state({ ...completed, commit_sha: other, status: "failed", has_unresolved_findings: true }), "2026-12-18T17:00:00Z"),
      comment(state(completed), "2026-12-18T18:00:00Z"),
    ],
  }).pass,
  true,
);

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [
      comment(state(completed), "2026-12-18T17:00:00Z"),
      comment(state({ ...completed, status: "failed", has_unresolved_findings: true }), "2026-12-18T18:00:00Z"),
    ],
  }).pass,
  false,
);

assert.equal(
  evaluateCodexReview({
    headSha: head,
    comments: [
      comment(
        state(completed, {
          commit_sha: head,
          has_any_findings: true,
          has_unresolved_findings: true,
          status: "failed",
        }),
        "2026-12-17T16:06:34Z",
      ),
    ],
  }).pass,
  false,
);

assert.equal(evaluateCodexReview({ headSha: "abc", comments: [] }).pass, false);
assert.equal(evaluateCodexReview({ headSha: head, comments: [] }).pass, false);

console.log("codex review state ok");
