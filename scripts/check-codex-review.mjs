/**
 * Reads one pull request's Codex comments and says what they mean for its
 * current head. With POST_CHECK=1 it posts the result as a check run and exits
 * 0: the check carries the answer, and this process failing should only mean
 * that it couldn't ask GitHub or couldn't post. docs/codex-review-signal.md.
 */
import { checkRunFor, evaluateCodexReview } from "./codex-review-state.mjs";

const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const repository = process.env.REPOSITORY || process.env.GITHUB_REPOSITORY;
const pr = process.env.PR_NUMBER;

if (!token || !repository || !pr) {
  console.error("GH_TOKEN, REPOSITORY, and PR_NUMBER are required.");
  process.exit(1);
}
if (!/^[0-9]+$/.test(String(pr)) || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
  console.error("PR_NUMBER or REPOSITORY is not a plain identifier.");
  process.exit(1);
}

async function github(path, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "golo-codex-review-check",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`GitHub ${response.status} for ${path}`);
  }
  return text ? JSON.parse(text) : {};
}

async function comments() {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const batch = await github(
      `/repos/${repository}/issues/${pr}/comments?per_page=100&page=${page}`,
    );
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

const [thread, pull] = await Promise.all([
  comments(),
  github(`/repos/${repository}/pulls/${pr}`),
]);
const headSha = pull.head?.sha ?? "";
const result = evaluateCodexReview({ headSha, comments: thread });
console.log(`${result.conclusion}: ${result.reason}`);
console.log(headSha);

if (process.env.POST_CHECK === "1") {
  await github(`/repos/${repository}/check-runs`, {
    method: "POST",
    body: JSON.stringify(checkRunFor(headSha, result)),
  });
}
