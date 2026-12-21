# Codex review signal

This is a proposal. It is not a required check, and it does not change ruleset `Protect main` (`29920662`).

`.github/workflows/codex-review.yml` reads the Codex bot's `codex-review-state:v1` comment and posts a check named `Codex review` on the pull request's current head. The workflow checks out its own ref. It does not check out the pull request branch and it does not receive repository secrets.

## What passes

All of these have to be true:

- The comment author is `chatgpt-codex-connector[bot]`, user id `199175422`, type `Bot`. A person pasting the same HTML does not count. GitHub is what authenticates that bot. The comment is not signed, so this is not a separate cryptographic proof.
- `code_review.status` is `completed`. `failed` does not pass. The usage-limit message is a failed review, including when the text says to add credits.
- `code_review.commit_sha` is the pull request's current head. A review of an older commit does not pass.
- `code_review.has_unresolved_findings` is false. Findings Codex still marks unresolved do not pass. Findings it marks resolved can pass. The ruleset's resolved-conversation rule is separate and stays in force.
- If `security_review.status` is present, that review also has to be `completed`, for this head when it names a commit, and without unresolved findings. A null security review means one was not requested.

The newest matching bot comment wins.

## What it does not do

- It does not merge.
- It does not approve the pull request. Codex does not post a GitHub approval, which is why a required approving review would deadlock the only author.
- It is not `lint · typecheck · build`.
- It does not run on `pull_request`, because that would fail every push before Codex had commented. It runs when that bot comments or is edited, and from Actions → Codex review signal with the pull request number.
- Until this workflow is on `main`, a comment will not start it. `workflow_dispatch` on this branch can post the check before that.

## If it is made required later

A Codex outage or a usage limit would then block every merge. That is a one-person deadlock with an outside service. Do not add the check to the ruleset, and do not add a bypass actor, without a separate decision.

Recovery is the one already used for ruleset `29920662`: an admin sets `enforcement` to `disabled`, removes this context if it was added, and sets `enforcement` back to `active`. There is no standing bypass.

The parser tests are `npm run test:codex-review`. They do not call GitHub. A failure there is a normal CI failure. The live signal is the separate workflow.
