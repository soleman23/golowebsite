/** GitHub user id of chatgpt-codex-connector[bot], observed 18 December 2026. */
export const CODEX_BOT_ID = 199175422;
export const CODEX_BOT_LOGIN = "chatgpt-codex-connector[bot]";

const SHA = /^[0-9a-f]{40}$/;

export function isCodexBot(user) {
  return Boolean(
    user &&
      user.type === "Bot" &&
      user.login === CODEX_BOT_LOGIN &&
      Number(user.id) === CODEX_BOT_ID,
  );
}

export function parseCodexReviewState(body) {
  if (typeof body !== "string") return null;
  const match = body.match(/<!-- codex-review-state:v1 ([\s\S]*?) -->/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    if (!parsed || typeof parsed !== "object" || !parsed.code_review) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * @param {{ headSha: string, comments: Array<{ user?: object, body?: string, updated_at?: string, created_at?: string }> }} input
 * @returns {{ pass: boolean, reason: string }}
 */
export function evaluateCodexReview({ headSha, comments }) {
  if (typeof headSha !== "string" || !SHA.test(headSha)) {
    return { pass: false, reason: "The pull request head is not a full commit SHA." };
  }
  const states = [];
  for (const comment of comments ?? []) {
    if (!isCodexBot(comment.user)) continue;
    const parsed = parseCodexReviewState(comment.body);
    if (!parsed) continue;
    states.push({
      parsed,
      updatedAt: String(comment.updated_at || comment.created_at || ""),
    });
  }
  if (states.length === 0) {
    const limited = (comments ?? []).some(
      (comment) =>
        isCodexBot(comment.user) &&
        typeof comment.body === "string" &&
        comment.body.includes("usage limits"),
    );
    return {
      pass: false,
      reason: limited
        ? "Codex reported a usage limit. That is not a completed review."
        : "No Codex review state from the Codex bot.",
    };
  }
  states.sort((left, right) => left.updatedAt.localeCompare(right.updatedAt));
  const code = states[states.length - 1].parsed.code_review;
  if (!code || code.status !== "completed") {
    return {
      pass: false,
      reason: `Codex code review status is ${code?.status ?? "missing"}. A failed or quota-limited review does not pass.`,
    };
  }
  if (code.commit_sha !== headSha) {
    return { pass: false, reason: "Codex reviewed a different commit than this head." };
  }
  if (code.has_unresolved_findings !== false) {
    return { pass: false, reason: "Codex still has unresolved findings." };
  }
  const security = states[states.length - 1].parsed.security_review;
  if (security && typeof security.status === "string") {
    if (security.status !== "completed") {
      return { pass: false, reason: "Codex security review did not complete." };
    }
    if (security.commit_sha && security.commit_sha !== headSha) {
      return { pass: false, reason: "Codex security review is for a different commit." };
    }
    if (security.has_unresolved_findings !== false) {
      return { pass: false, reason: "Codex security review has unresolved findings." };
    }
  }
  return {
    pass: true,
    reason: "Codex completed a review of this commit and reported no unresolved findings.",
  };
}
