/** GitHub user id of chatgpt-codex-connector[bot], observed 18 December 2026. */
export const CODEX_BOT_ID = 199175422;
export const CODEX_BOT_LOGIN = "chatgpt-codex-connector[bot]";
/** The check posted on the pull request. The workflow's job must not share it. */
export const CHECK_NAME = "Codex review";

const SHA = /^[0-9a-f]{40}$/;

/**
 * Codex's summary comment opens with this marker, then its state. Anchored to
 * the start, so a reply that quotes the marker isn't read as a summary. All 171
 * state comments on this repository to 24 December 2026 open this way. Older
 * summaries have no state: they still count as summaries, and can't be read.
 */
const SUMMARY = /^\s*<!-- codex-pull-request-review-summary -->/;
const STATE = /^\s*<!-- codex-pull-request-review-summary -->\s*<!-- codex-review-state:v1 ([\s\S]*?) -->/;

function isCodexBot(user) {
  return Boolean(
    user &&
      user.type === "Bot" &&
      user.login === CODEX_BOT_LOGIN &&
      Number(user.id) === CODEX_BOT_ID,
  );
}

function parseState(body) {
  try {
    const parsed = JSON.parse(STATE.exec(body)[1]);
    return parsed.code_review ? parsed : null;
  } catch {
    return null;
  }
}

const neutral = (reason) => ({ conclusion: "neutral", reason });
const failure = (reason) => ({ conclusion: "failure", reason });

/**
 * `failure` means one thing: Codex finished reading this commit, and its
 * summary marks a finding on the pull request unresolved. That flag isn't tied
 * to this commit. On #258 Codex found nothing in the last commit and still said
 * `true`. Anything that isn't a finished review of this commit (running,
 * failed, out of quota, an older commit, nothing at all) is `neutral`, so an
 * outage never looks like a problem with the change.
 *
 * @param {{ headSha: string, comments: Array<{ user?: object, body?: string, updated_at?: string, created_at?: string }> }} input
 * @returns {{ conclusion: "success" | "failure" | "neutral", reason: string }}
 */
export function evaluateCodexReview({ headSha, comments }) {
  if (typeof headSha !== "string" || !SHA.test(headSha)) {
    return neutral("The pull request head is not a full commit SHA.");
  }
  const fromCodex = (comments ?? []).filter(
    (comment) => isCodexBot(comment.user) && typeof comment.body === "string",
  );
  const at = (comment) => String(comment.updated_at || comment.created_at || "");
  const newest = fromCodex
    .filter((comment) => SUMMARY.test(comment.body))
    .sort((left, right) => at(left).localeCompare(at(right)))
    .at(-1);
  if (!newest) {
    return neutral(
      fromCodex.some((comment) => comment.body.includes("usage limits"))
        ? "Codex reported a usage limit. That is not a review."
        : "Codex has posted no review summary on this pull request.",
    );
  }
  const state = parseState(newest.body);
  if (!state) return neutral("Codex's newest summary couldn't be read, so nothing is assumed from it.");

  const { code_review: code, security_review: security } = state;
  if (code.status !== "completed") {
    return neutral(`Codex's code review status is "${code.status ?? "missing"}". That is not a finished review.`);
  }
  if (code.commit_sha !== headSha) return neutral("Codex's last review is of a different commit.");
  if (code.has_unresolved_findings === true) {
    return failure(
      "Codex reviewed this commit, and its summary marks at least one finding on this pull request unresolved. It can be from an earlier commit, or resolved since, so read the threads.",
    );
  }
  if (code.has_unresolved_findings !== false) {
    return neutral("Codex's summary doesn't say whether findings are unresolved.");
  }
  // No security review is an object of nulls. Anything else has to read as a finished pass.
  if (security && Object.values(security).some((value) => value !== null)) {
    if (security.status !== "completed") return neutral("Codex's security review hasn't finished.");
    if (security.commit_sha !== headSha) return neutral("Codex's security review is of a different commit.");
    if (security.has_unresolved_findings === true) {
      return failure("Codex's security review marks at least one finding on this pull request unresolved.");
    }
    if (security.has_unresolved_findings !== false) {
      return neutral("Codex's security summary doesn't say whether findings are unresolved.");
    }
  }
  return {
    conclusion: "success",
    reason:
      "Codex reviewed this commit and its summary marks nothing unresolved. Read the review threads as well: the summary is Codex's own record, not a count of open threads.",
  };
}

const TITLES = {
  success: "Codex reviewed this commit",
  failure: "Codex marks findings unresolved on this pull request",
  neutral: "No finished Codex review found for this commit",
};

/** The body for POST /repos/{owner}/{repo}/check-runs. */
export function checkRunFor(headSha, { conclusion, reason }) {
  return {
    name: CHECK_NAME,
    head_sha: headSha,
    status: "completed",
    conclusion,
    output: { title: TITLES[conclusion], summary: reason },
  };
}
