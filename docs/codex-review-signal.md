# Codex review signal

A check named `Codex review` that says whether Codex has finished reviewing a pull request's current commit. It's information only: it isn't required, and it doesn't change the `Protect main` ruleset (`29920662`).

`.github/workflows/codex-review.yml` runs when the Codex bot posts or edits a comment on a pull request. It reads the bot's newest summary comment and posts the check on the pull request's head. It checks out its own ref, never the pull request's code, and has no repository secrets.

## What it shows

| Check | Means |
|---|---|
| `success` | Codex finished a review of this commit and its summary marks nothing unresolved |
| `failure` | Codex finished a review of this commit, and its summary marks at least one finding on the pull request unresolved |
| `neutral` | Not a finished review of this commit: Codex is still running, failed, hit its usage limit or read an older commit, or its summary couldn't be read |
| no check | Nothing has been posted for this commit. **Treat it as not reviewed by Codex** |

**A `failure` can be about an earlier commit.** Codex's flag covers the whole pull request, and resolving a thread doesn't change it: only Codex's next review does. On soleman23/golowebsite#258, Codex found no major issues in the last commit and the flag still said unresolved. Read the threads before treating it as a problem.

GitHub may list this check under the `CI` heading. It isn't part of CI.

A push doesn't start the workflow, so a new head has no check until Codex next comments. To read the state at any time, run Actions → Codex review signal with the pull request number (once this workflow is on `main`), or locally:

```bash
GH_TOKEN=$(gh auth token) REPOSITORY=soleman23/golowebsite PR_NUMBER=338 node scripts/check-codex-review.mjs
```

The local run prints the answer and posts nothing.

## How it decides

- Only comments by `chatgpt-codex-connector[bot]` (user id `199175422`, type `Bot`) count. A person pasting the same text doesn't.
- Only a comment that opens with Codex's summary marker is a summary. A reply that quotes one isn't.
- The newest summary wins. If it can't be read, the result is `neutral`; an older pass is never used in its place.
- If the summary says anything about a security review, that has to be finished, for this commit and with nothing unresolved, too. No security review has been seen here yet, so its shape is untested.

The summary is Codex's own record. `success` isn't a count of open review threads; the ruleset's resolved-conversation rule covers those.

## What it doesn't replace

- **The review rule in `AGENTS.md`.** Every pull request still needs an independent review of its final head. When Codex is unavailable, another reviewer that didn't write the change does it, and that review is recorded on the pull request, not in this check.
- **The owner's approval.** Codex doesn't post a GitHub approval.
- **CI.** `lint · typecheck · build` is separate.

## Keep it out of the ruleset

GitHub counts `neutral` as passing for a required check, so making this one required wouldn't enforce a review, and a head with no check would block every merge until Codex commented. If a required review check is wanted, design it for that and decide it separately.

The parser's tests are `npm run test:codex-review`. They run in CI and don't call GitHub.
