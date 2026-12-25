# Operations

How to check this site, read CI, undo a bad release, and run the recurring website schedule. Production is Hostinger managed Node.js for `soleman23/golowebsite`. Merging to `main` deploys. This file does not change hosting settings. Roles and permissions are in `AGENTS.md`.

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
- The home response and `/api/health` both carry the 40-character commit that Hostinger built. The header is `X-Source-Revision`. A missing header means that build could not read a full SHA. Do not invent one from the GitHub branch tip.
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

Repository ruleset `Protect main`, id `29920662`, targets `refs/heads/main`. It was applied on 18 December 2026.

GitHub enforces:

- A pull request before merging. Approving reviews are not required. The pull request author is the only person available, and GitHub will not let that person approve their own pull request.
- The check `lint · typecheck · build` from GitHub Actions (integration id 15368). The weekly `webkit and firefox` job is not required. Don't require `Official sources` (`rules-sources.yml`): it runs only on a schedule, so it would never report on a pull request and every merge would hang.
- The branch must be up to date with `main` before merging.
- Review conversations must be resolved.
- No force-push. No deletion of `main`.
- No bypass actors. `current_user_can_bypass` is `never`.

**The solo-owner constraint.** Every agent works through the owner's GitHub account, so every pull request is authored by `soleman23`. GitHub doesn't let an author approve their own pull request, and the Codex connector posts comments, not approvals. A rule requiring one approving review would block every merge unless the owner bypassed it each time. Independent review is enforced by `AGENTS.md` and recorded on the pull request.

An agent still needs an independent review of the exact head SHA before merging. Codex is the default reviewer. If Codex is unavailable or over quota, follow the fallback in `AGENTS.md`. A Codex comment is not a GitHub approval. A usage-limit message is not a review. A skipped check is not a pass. A green local run is not production.

If the ruleset is wrong, an admin disables it and fixes it. That is the recovery. Do not add a permanent bypass to get one merge through.

```sh
gh api --method PUT repos/soleman23/golowebsite/rulesets/29920662 -f enforcement=disabled
```

Read it back with `gh api repos/soleman23/golowebsite/rules/branches/main` before relying on it again. Set `enforcement` back to `active` after the correction.

Deadlock checks:

| Situation | Result |
|---|---|
| Owner merges an agent's pull request with green CI | Allowed: no approval needed, check passed |
| Pull request with an unresolved review thread | Blocked until resolved, by design |
| Pull request only touching docs | CI still runs (no path filter), so the check reports |
| Scheduled workflow | Not required, so it can't block |
| CI job renamed in `ci.yml` | Every pull request blocks until the ruleset's check name is updated |

## CI and Codex

The required job is the one in `.github/workflows/ci.yml`. It runs on every pull request and push to `main`, with no path filter. Concurrency cancels the older run on the same ref. Actions permission is `contents: read`. The workflow has no secrets.

`Browser engines` is manual plus `15 7 * * 1`. It does not deploy. Linux WebKit is not Safari. Failure artifacts are kept seven days and only after the browser step fails.

Request Codex with a comment `@codex review` on the pull request after the last push. Quote the head SHA it reviewed. A usage-limit message is not a review. The `Codex review` check, when there is one, says whether Codex finished reviewing the current commit; it isn't required. If there is no check, treat the commit as not reviewed by Codex (`docs/codex-review-signal.md`). Merge with `gh pr merge --merge --match-head-commit <sha>` and do not pass `--admin`.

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
3. Get an independent review of that head, then merge it with `--match-head-commit`.
4. After Hostinger deploys, check `/` and `/api/health` again. The revision should be the revert merge, or the header should be absent if that commit is older than this mechanism.

## Weekly: website lead (Cursor), read-only

| Check | How |
|---|---|
| Availability | `/`, `/games`, `/glossary`, `/rules`, `/blog`, `/sitemap.xml`, `/robots.txt`, `/llms.txt` return 200 on `https://www.golo.golf`; the apex 308s to www. `/api/health` reports `"status":"ok"` and, when the build could read git, the merge commit as `revision`. |
| CI and workflows | `gh run list --workflow <file> --branch main --limit 5` for `ci.yml`, `browser-engines.yml` and `rules-sources.yml` (every issue or pull request comment starts a `Codex review signal` run, most of them skipped, so the plain list fills up): `CI` green on `main`; the Monday `Browser engines` run green, or its failure recorded; the monthly `Rules sources` run green, or its issue open with the owner. |
| Issues and PRs | `gh issue list`, `gh pr list`: red CI, stale holds, review status, anything whose gate date has passed (calendar below). |
| Dependencies | `npm audit` and `npm audit --omit=dev`. A patch or minor fix is its own PR; a major version is a migration plan for the owner. |
| Links | `npm run lint:content` covers internal links and fragments in the content layer; run the live loop in `docs/seo-reports/rules-checkpoints.md` § F on `/rules` and `/glossary`. |
| App releases | soleman23/golo releases, tags and the issues behind any release-gated PR here (§ Release). |

Findings go on the owning issue, or a new one if none exists. A quiet week needs no comment.

## Monthly: first week

| Task | Who |
|---|---|
| SEO/AIO report: copy `docs/seo-reports/TEMPLATE.md` to the file named for the month it's filed in; fill the database reads (`leads.sql`, read-only), live-site checks and AI-features eligibility check | Website lead |
| Search Console, GA4 and AI-answer spot checks for that report, from one consolidated list the website lead prepares | Owner, or an agent in the owner's browser with approval |
| Organic search, conversion and content analysis; growth backlog update on #106 | Website lead, owner decides priorities |
| Content maintenance (`docs/rules/maintenance.md`, `docs/glossary/`); anything contradicting `lib/content/capabilities.ts` becomes an issue | Website lead |
| Accessibility and performance: four widths and a Tab walk on pages changed that month; lab numbers recorded apart from field data | Website lead |

## Release: whenever the app ships

1. **App lead (Claude Code):** posts on the app issue the release evidence: the golo `main` commit, the tag or store build, the acceptance tests run, and where users can get it.
2. **Website lead:** checks which website claims the release affects (`lib/content/capabilities.ts`, guides, posts, FAQ, glossary, `llms.txt`, Markdown output), prepares or updates the release-gated PR, and confirms the app change is publicly available, not only on staging.
3. **Reviewer (Codex, or the fallback in `AGENTS.md`):** reviews the website PR's final head. CI is green on that head.
4. **Owner:** merges after the app is live. Hostinger deploys `main`.
5. **Website lead:** checks the live wording on `https://www.golo.golf` once the build finishes, records it on the PR and the app issue, and moves the registry's `verified` stamp only to the version actually checked.
6. **Rollback:** revert the merge commit in a PR; Hostinger redeploys on merge.

Store links: check the App Store and Google Play destinations in `lib/siteConfig.ts` before and after any launch-state change.

## Measurement calendar

| Date | What | Window | Files in |
|---|---|---|---|
| 2026-12-24 | Glossary L+56 (#167; gates #169, with #78's plan) | 2026-10-29 – 2026-12-23 | `2027-01.md` |
| 2027-01-02 | Rules Center L+56 (#248; gates #249 on Search Console demand) | 2026-11-07 – 2027-01-01 | `2027-02.md` |
| 2027-01-01 – 07 | December SEO/AIO report | 2026-12-01 – 31 | `2027-01.md` |
| 2027-01-27 | Glossary L+90 and owner decision (#167; gates #170) | 2026-10-29 – 2027-01-26 | `2027-02.md` |
| 2027-02-05 | Rules Center L+90 and owner decision (#248). #250 waits for #249 and UX evidence from #248 | 2026-11-07 – 2027-02-04 | `2027-03.md` |
| Monthly, 8th | `Rules sources` workflow; quarterly review issue in Jan, Apr, Jul, Oct | | issues |

A late run keeps its window and records the day it ran. Search Console days are Pacific; `leads.sql` bounds are UTC midnights, so a window's edges differ by 7–8 hours between the two.

## Automation

The existing workflows cover what automation should: `CI` on every PR and push to `main`, `Browser engines` on Monday morning UTC, and `Rules sources` monthly. The weekly and monthly checks above need judgement or the owner's dashboards, so they stay with the website lead rather than a new workflow. A new scheduled job is worth adding only for a check that's mechanical, free to run, and has missed a real problem.

## Security headers (reviewed 2026-12-15)

Set in `next.config.mjs` `headers()`, plus what Hostinger adds.

| Header | Live value | Why it's like this | Risk now |
|---|---|---|---|
| Strict-Transport-Security | `max-age=31536000` | No `includeSubDomains` or `preload` until every golo.golf subdomain is confirmed to serve HTTPS; otherwise browsers would refuse those that don't. | Low. The www host and apex are HTTPS-only and redirect from http. A first visit to a subdomain over plain http is unprotected. Still applies: no subdomain inventory has been recorded. |
| Content-Security-Policy | `upgrade-insecure-requests` (from the hosting layer) | A full policy needs testing against GA, Clarity and the forms first. | Low to moderate. There's no user-generated content and React escapes output, so XSS exposure is small, but nothing limits script sources if a dependency or tag were compromised. The rationale still applies: no policy has been tested. |
| X-Frame-Options | `SAMEORIGIN` | Clickjacking protection without CSP `frame-ancestors`. | Low. |
| X-Content-Type-Options, Referrer-Policy, Permissions-Policy | `nosniff`; `strict-origin-when-cross-origin`; camera, microphone, geolocation off | Standard. | Low. |
| X-Source-Revision | the 40-character build commit, when git was readable | Names the commit Hostinger built. It is public on purpose. | Low. |

Recommended later, each in its own PR, with owner approval:

1. A `Content-Security-Policy-Report-Only` header naming the actual script, connect and frame sources (self, Google Analytics, Clarity), watched for a few weeks, then enforced with `frame-ancestors 'self'`.
2. An inventory of golo.golf subdomains, then `includeSubDomains`. Add `preload` only after that's been stable.
3. `Cache-Control: no-store` on `/api/health`, and consider dropping `uptime` from its response.

Hosting: `http://golo.golf/` takes two hops (Hostinger's https redirect, then the app's 308 to www). It's low priority unless it shows up in indexing, performance or usability data, and fixing it is an hPanel change that needs approval. Hostinger PR previews send `X-Robots-Tag: noindex, nofollow` and disallow Googlebot. On 18 December 2026 they answered every route with Hostinger's "This Page Does Not Exist" 404, so they can't stand in for a local production build.
