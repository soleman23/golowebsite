# Operations

How to check this site, read CI, and undo a bad release. Production is Hostinger managed Node.js for `soleman23/golowebsite`. Merging to `main` deploys. This file does not change hosting settings.

## Verify production after a merge

Wait until Hostinger has finished the deployment, then:

```sh
curl -sS -D - -o /dev/null --max-redirs 0 https://golo.golf/
curl -sS -D - -o /tmp/golo-home.html --max-redirs 0 https://www.golo.golf/
curl -sS https://www.golo.golf/api/health
curl -sS -o /dev/null -w '%{http_code}\n' https://www.golo.golf/no-such-page
```

Healthy means:

- `https://golo.golf/` answers 308 to `https://www.golo.golf`. `http://` answers 301 to the https host.
- `https://www.golo.golf/` answers 200, the title is `Golf Side-Game Scorecard App for Skins, Nassau & More · GoLo`, and the canonical is `https://www.golo.golf`. There is no `noindex` on that page.
- `/api/health` answers 200 and JSON `"status":"ok"`. It does not touch the database.
- After the revision change is deployed, the home response and `/api/health` both carry the 40-character commit that Hostinger built. The header is `X-Source-Revision`. A missing header means that build could not read a full SHA. Do not invent one from the GitHub branch tip.
- `/no-such-page`, `/games/not-a-real-guide`, and `/blog/not-a-real-post` answer 404 with the title `Page not found · GoLo`, `noindex`, and no canonical.
- The body is the GoLo page, not Hostinger's `This Page Does Not Exist` page (`server: hcdn`).

`/acceptable-use` stays `noindex, nofollow` while it is unpublished. It is not in the sitemap.

## Deployed commit

Hostinger does not write the git SHA to GitHub, and this site does not invent one. `next build` calls `scripts/source-revision.mjs` once. When `.git` is present (a directory, or the file a worktree uses), the value is `git rev-parse --verify HEAD`, including a detached HEAD. `GIT_DIR` and `GIT_WORK_TREE` are removed for that call. `GOLO_SOURCE_REVISION` and `GITHUB_SHA` cannot replace a readable checkout, and they are not used when `.git` is present but git fails. When `.git` is absent, a SHA is published only if those two variables are empty, equal, or only one is set. Two different values are omitted. The value is the commit git reported, not a hash of the built files, so uncommitted changes are invisible.

That string is stored in the build's header manifest as `X-Source-Revision` and inlined into `/api/health`. Production does not call git again at startup. Changing either environment variable on the running process does not change the header or the JSON. If the build could not read one SHA, both are absent. Uptime in `/api/health` is the process age, not the deploy time. A short uptime only means the process restarted.

## A failed or stale deployment

1. Compare `X-Source-Revision` with the merge commit. If the header is absent, the running build predates this mechanism or could not see git.
2. Read the deployment in hPanel → golo.golf → Deployments. Note the commit, the Node version (24.x), and the last lines of the build log. Do not paste secrets out of that log.
3. CI on the merge commit must be green before treating a host failure as an application defect. `.github/workflows/ci.yml` does not deploy.
4. Do not change DNS, purge caches, rotate credentials, or edit environment variables to see what happens. Those need a separate authorization.
5. Roll back with a revert pull request. Do not force-push `main`.

`scripts/deploy.sh` is the old VPS path. Do not use it for golo.golf.

## Main branch protection

Repository ruleset `Protect main`, id `29920662`, targets `refs/heads/main`.

GitHub enforces:

- A pull request before merging. Approving reviews are not required. The pull request author is the only person available, and GitHub will not let that person approve their own pull request.
- The check `lint · typecheck · build` from GitHub Actions (integration id 15368). The weekly `webkit and firefox` job is not required.
- The branch must be up to date with `main` before merging.
- Review conversations must be resolved.
- No force-push. No deletion of `main`.
- No bypass actors. `current_user_can_bypass` is `never`.

An agent still needs an independent Codex review of the exact head SHA before merging. A Codex comment is not a GitHub approval. A skipped check is not a pass. A green local run is not production.

If the ruleset is wrong, an admin disables it and fixes it. That is the recovery. Do not add a permanent bypass to get one merge through.

```sh
gh api --method PUT repos/soleman23/golowebsite/rulesets/29920662 -f enforcement=disabled
```

Read it back with `gh api repos/soleman23/golowebsite/rules/branches/main` before relying on it again. Set `enforcement` back to `active` after the correction.

## CI and Codex

The required job is the one in `.github/workflows/ci.yml`. It runs on every pull request and push to `main`, with no path filter. Concurrency cancels the older run on the same ref. Actions permission is `contents: read`. The workflow has no secrets.

`Browser engines` is manual plus `15 7 * * 1`. It does not deploy. Linux WebKit is not Safari. Failure artifacts are kept seven days and only after the browser step fails.

Request Codex with a comment `@codex review` on the pull request after the last push. Quote the head SHA it reviewed. A usage-limit message is not a review. Merge with `gh pr merge --merge --match-head-commit <sha>` and do not pass `--admin`.

Action references are full commit SHAs, with the version in a trailing comment. Dependabot opens at most two Actions PRs and three npm PRs a week (`.github/dependabot.yml`). npm minors and patches are grouped. Every npm major is ignored, so an ungrouped major cannot take one of those three slots. Action majors can still open, up to the Actions limit. Dependabot security updates are a separate repository setting and stay disabled, so a vulnerable dependency does not open its own pull request.

## A failing browser test

1. Open the failed job. Download `browser-failure-evidence` or `browser-engines-failure` if the browser step failed. Other failures do not upload that artifact.
2. `npx playwright show-trace` on the `trace.zip` named in the log. The artifact expires after seven days.
3. Reproduce with `npm run build:browser` and `npm run test:browser`. The server is `http://127.0.0.1:3100` and refuses outbound sockets and non-local DNS. See `docs/browser-testing.md`.
4. Do not loosen an audit exemption to make one engine pass. `tests/browser/audit-rules.spec.ts` lists the exemptions that are allowed.

## Previews

Hostinger comments a `*.hostingersite.com` URL on pull requests. That comment is not evidence the app is running. On 18 December 2026 the open preview hosts still answered with Hostinger's own 404 page, `server: hcdn`, including `/faq` and `/privacy`. Issue #320 tracks that. Do not use a preview URL as the pre-merge check. Use CI and a local `npm run build:browser`.

A preview must not receive production database credentials.

## Newsletter

Pull request #124 stays draft and on hold. Do not merge it, rebase it, enable Reach, run a backfill, or apply its database migration from this runbook. The restart plan is issue #327. Sync stays off until the owner authorizes each stage there.

## When the owner has to act

- hPanel, DNS, environment variables, credentials, or the Hostinger plan.
- Applying a database migration, or any production write.
- Sending email, SMS, or a newsletter, or submitting the production contact form.
- Enabling newsletter sync.
- Merging #124 or the press-start copy that has to ship with an app release (#314).
- A physical iPhone pass. Linux WebKit does not replace it.

iPhone, when someone has the device: open `https://www.golo.golf/` in Safari, confirm the homepage title, open the nav, scroll `/faq` and `/games` without horizontal overflow, and open `/no-such-page`. Do not submit a form.

## Rollback

1. Open a revert pull request onto `main`. Do not push to `main` directly and do not force-push.
2. Wait for `lint · typecheck · build` on that pull request.
3. Get a Codex review of that head, then merge it with `--match-head-commit`.
4. After Hostinger deploys, check `/` and `/api/health` again. The revision should be the revert merge, or the header should be absent if that commit is older than this mechanism.
