import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CHECK_NAME,
  CODEX_BOT_ID,
  CODEX_BOT_LOGIN,
  checkRunFor,
  evaluateCodexReview,
} from "./codex-review-state.mjs";

const head = "19e04b58d15ce562cf8f9022664ba4c57584a75d";
const other = "09879055ad3a70a76ea1afd74dbcb61f4ed0a6cb";
const bot = { id: CODEX_BOT_ID, login: CODEX_BOT_LOGIN, type: "Bot" };
const NO_SECURITY = { commit_sha: null, has_any_findings: null, has_unresolved_findings: null, status: null };
const EARLY = "2026-12-18T17:00:00Z";
const LATE = "2026-12-18T18:00:00Z";
const LIMIT = "You have reached your Codex usage limits for code reviews.";

const completed = {
  commit_sha: head,
  has_any_findings: false,
  has_unresolved_findings: false,
  status: "completed",
};

/** The shape Codex posts: the summary marker, then the state marker, then prose. */
function state(code, security = NO_SECURITY) {
  return [
    "<!-- codex-pull-request-review-summary -->",
    `<!-- codex-review-state:v1 ${JSON.stringify({ code_review: code, security_review: security })} -->`,
    "",
    "<details>",
    "<summary><strong>Codex Review Summary</strong></summary>",
  ].join("\n");
}

function comment(body, updatedAt = EARLY, user = bot) {
  return { user, body, updated_at: updatedAt, created_at: updatedAt };
}

const judge = (comments, headSha = head) => evaluateCodexReview({ headSha, comments });

const cases = {
  "a completed review of this head with nothing unresolved succeeds"() {
    assert.equal(judge([comment(state(completed))]).conclusion, "success");
  },
  "findings Codex marks resolved still succeed"() {
    assert.equal(judge([comment(state({ ...completed, has_any_findings: true }))]).conclusion, "success");
  },
  "a success tells the reader to check the threads too"() {
    assert.match(judge([comment(state(completed))]).reason, /threads/);
  },
  "unresolved findings on this head fail"() {
    const result = judge([comment(state({ ...completed, has_any_findings: true, has_unresolved_findings: true }))]);
    assert.equal(result.conclusion, "failure");
  },
  "unresolved security findings on this head fail"() {
    const security = { ...completed, has_any_findings: true, has_unresolved_findings: true };
    assert.equal(judge([comment(state(completed, security))]).conclusion, "failure");
  },
  "a failure says the flag covers the pull request, not only this commit"() {
    const result = judge([comment(state({ ...completed, has_unresolved_findings: true }))]);
    assert.match(result.reason, /earlier commit/);
    assert.match(checkRunFor(head, result).output.title, /on this pull request/);
  },
  "a running review is neutral"() {
    const result = judge([comment(state({ ...completed, status: "running" }))]);
    assert.equal(result.conclusion, "neutral");
    assert.match(result.reason, /running/);
  },
  "a failed review is neutral, even when its state says findings are unresolved"() {
    const failed = { commit_sha: head, has_any_findings: true, has_unresolved_findings: true, status: "failed" };
    assert.equal(judge([comment(state(failed))]).conclusion, "neutral");
  },
  "a usage limit is neutral and named"() {
    const result = judge([comment(LIMIT)]);
    assert.equal(result.conclusion, "neutral");
    assert.match(result.reason, /usage limit/);
  },
  "a review of an older commit is neutral, whatever it found"() {
    const older = { ...completed, commit_sha: other };
    assert.equal(judge([comment(state(older))]).conclusion, "neutral");
    assert.equal(judge([comment(state({ ...older, has_unresolved_findings: true }))]).conclusion, "neutral");
  },
  "no Codex comment is neutral"() {
    assert.equal(judge([]).conclusion, "neutral");
  },
  "a null findings flag on a completed review is neutral, not a pass"() {
    assert.equal(judge([comment(state({ ...completed, has_unresolved_findings: null }))]).conclusion, "neutral");
  },
  "a security review that didn't finish, or read another commit, is neutral"() {
    assert.equal(judge([comment(state(completed, { ...completed, status: "running" }))]).conclusion, "neutral");
    assert.equal(judge([comment(state(completed, { ...completed, commit_sha: other }))]).conclusion, "neutral");
  },
  "a person pasting the same comment doesn't count"() {
    const person = { id: 1, login: "someone", type: "User" };
    assert.equal(judge([comment(state(completed), EARLY, person)]).conclusion, "neutral");
  },
  "the bot's login or id alone doesn't count"() {
    assert.equal(judge([comment(state(completed), EARLY, { ...bot, id: 1 })]).conclusion, "neutral");
    assert.equal(judge([comment(state(completed), EARLY, { ...bot, login: "x[bot]" })]).conclusion, "neutral");
  },
  "a marker quoted inside a Codex reply doesn't count"() {
    const quoted = `The comment said:\n\n${state(completed)}`;
    assert.equal(judge([comment(quoted)]).conclusion, "neutral");
  },
  "the newest summary wins, in either order"() {
    const pass = comment(state(completed), LATE);
    const open = comment(state({ ...completed, has_unresolved_findings: true }), EARLY);
    assert.equal(judge([open, pass]).conclusion, "success");
    assert.equal(judge([pass, open]).conclusion, "success");
    assert.equal(
      judge([comment(state(completed), EARLY), comment(state({ ...completed, status: "failed" }), LATE)]).conclusion,
      "neutral",
    );
  },
  "a newest summary that can't be read never falls back to an older pass"() {
    const old = comment(state(completed), EARLY);
    const marker = "<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:";
    for (const broken of [`${marker}v1 {not json} -->`, `${marker}v2 {"code_review":{}} -->`, `${marker}v1 {"code_review":null} -->`]) {
      const result = judge([old, comment(broken, LATE)]);
      assert.equal(result.conclusion, "neutral", broken);
      assert.match(result.reason, /couldn't be read/, broken);
    }
  },
  "a security review that doesn't say whether findings are unresolved is neutral"() {
    assert.equal(judge([comment(state(completed, { ...completed, has_unresolved_findings: null }))]).conclusion, "neutral");
  },
  "a security review in a shape we don't know is neutral"() {
    assert.equal(judge([comment(state(completed, { ...NO_SECURITY, has_unresolved_findings: true }))]).conclusion, "neutral");
    assert.equal(judge([comment(state(completed, "running"))]).conclusion, "neutral");
  },
  "a newer summary without a state marker is unreadable, not skipped"() {
    const bare = "<!-- codex-pull-request-review-summary -->\n\n## Codex Review Summary";
    const result = judge([comment(state(completed), EARLY), comment(bare, LATE)]);
    assert.equal(result.conclusion, "neutral");
    assert.match(result.reason, /couldn't be read/);
  },
  "a newer reply that quotes a summary doesn't replace the real one"() {
    const quoted = `The comment said:\n\n${state({ ...completed, status: "running" })}`;
    assert.equal(judge([comment(state(completed), EARLY), comment(quoted, LATE)]).conclusion, "success");
  },
  "newest means last edited, not last created"() {
    const edited = { ...comment(state({ ...completed, status: "running" }), LATE), created_at: EARLY };
    const created = { ...comment(state(completed), "2026-12-18T17:30:00Z") };
    assert.equal(judge([edited, created]).conclusion, "neutral");
  },
  "a short head is refused even if the summary names it"() {
    assert.equal(judge([comment(state({ ...completed, commit_sha: "abc" }))], "abc").conclusion, "neutral");
  },
  "Windows line endings read the same"() {
    assert.equal(judge([comment(state(completed).replaceAll("\n", "\r\n"))]).conclusion, "success");
  },
  "a head that isn't a full SHA is neutral"() {
    assert.equal(judge([comment(state(completed))], "abc").conclusion, "neutral");
  },
  "the check run carries the conclusion, the head and a title that matches"() {
    const run = (code) => checkRunFor(head, judge([comment(state(code))]));
    const pass = run(completed);
    assert.deepEqual([pass.name, pass.head_sha, pass.status, pass.conclusion], [CHECK_NAME, head, "completed", "success"]);
    const titles = [
      pass.output.title,
      run({ ...completed, has_unresolved_findings: true }).output.title,
      run({ ...completed, status: "running" }).output.title,
    ];
    assert.equal(new Set(titles).size, 3);
    assert.match(titles[2], /no finished codex review/i);
  },
  "the workflow's own job isn't named like the check it posts"() {
    const workflow = readFileSync(new URL("../.github/workflows/codex-review.yml", import.meta.url), "utf8");
    const names = [...workflow.matchAll(/^ {4}name: (.+)$/gm)].map((match) => match[1].trim());
    assert.equal(names.length, 1);
    assert.notEqual(names[0], CHECK_NAME);
  },
  "the workflow listens to the same bot, and can post"() {
    const workflow = readFileSync(new URL("../.github/workflows/codex-review.yml", import.meta.url), "utf8");
    assert.ok(workflow.includes(`github.event.comment.user.id == ${CODEX_BOT_ID})`));
    assert.match(workflow, /^ {4}types: \[created, edited\]$/m);
    assert.doesNotMatch(workflow, /^ {2}pull_request_target:/m);
    assert.match(workflow, /^ {2}checks: write$/m);
    assert.match(workflow, /^ {10}POST_CHECK: "1"$/m);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(cases)) {
  try {
    run();
  } catch (error) {
    failed += 1;
    console.error(`✖ ${name}\n  ${error.message.split("\n")[0]}`);
  }
}
if (failed) {
  console.error(`${failed} of ${Object.keys(cases).length} codex review state cases failed`);
  process.exit(1);
}
console.log(`codex review state ok (${Object.keys(cases).length} cases)`);
