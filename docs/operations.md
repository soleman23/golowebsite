# Operating the website

The recurring checks that keep golo.golf accurate and measurable, who runs them, the release procedure, security header notes and the protection proposed for `main`. Roles and permissions are in `AGENTS.md`; this file is the schedule.

## Weekly: website lead (Cursor), read-only

| Check | How |
|---|---|
| Availability | `/`, `/games`, `/glossary`, `/rules`, `/blog`, `/sitemap.xml`, `/robots.txt`, `/llms.txt` return 200 on `https://www.golo.golf`; the apex 308s to www. |
| CI and workflows | `gh run list --limit 20`: `CI` green on `main`; the monthly `Rules sources` run green, or its issue open with the owner. |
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

The existing workflows cover what automation should: `CI` on every PR and push to `main`, and `Rules sources` monthly. The weekly and monthly checks above need judgement or the owner's dashboards, so they stay with the website lead rather than a new workflow. A new scheduled job is worth adding only for a check that's mechanical, free to run, and has missed a real problem.

## Security headers (reviewed 2026-12-15)

Set in `next.config.mjs` `headers()`, plus what Hostinger adds.

| Header | Live value | Why it's like this | Risk now |
|---|---|---|---|
| Strict-Transport-Security | `max-age=31536000` | No `includeSubDomains` or `preload` until every golo.golf subdomain is confirmed to serve HTTPS; otherwise browsers would refuse those that don't. | Low. The www host and apex are HTTPS-only and redirect from http. A first visit to a subdomain over plain http is unprotected. Still applies: no subdomain inventory has been recorded. |
| Content-Security-Policy | `upgrade-insecure-requests` (from the hosting layer) | A full policy needs testing against GA, Clarity and the forms first. | Low to moderate. There's no user-generated content and React escapes output, so XSS exposure is small, but nothing limits script sources if a dependency or tag were compromised. The rationale still applies: no policy has been tested. |
| X-Frame-Options | `SAMEORIGIN` | Clickjacking protection without CSP `frame-ancestors`. | Low. |
| X-Content-Type-Options, Referrer-Policy, Permissions-Policy | `nosniff`; `strict-origin-when-cross-origin`; camera, microphone, geolocation off | Standard. | Low. |

Recommended later, each in its own PR, with owner approval:

1. A `Content-Security-Policy-Report-Only` header naming the actual script, connect and frame sources (self, Google Analytics, Clarity), watched for a few weeks, then enforced with `frame-ancestors 'self'`.
2. An inventory of golo.golf subdomains, then `includeSubDomains`. Add `preload` only after that's been stable.
3. `Cache-Control: no-store` on `/api/health`, and consider dropping `uptime` from its response.

Hosting: `http://golo.golf/` takes two hops (Hostinger's https redirect, then the app's 308 to www). It's low priority unless it shows up in indexing, performance or usability data, and fixing it is an hPanel change that needs approval. Hostinger PR previews send `X-Robots-Tag: noindex, nofollow` and disallow Googlebot. On 2026-12-15 they answered every route with Hostinger's "This Page Does Not Exist" 404, so they can't stand in for a local production build.

## Proposed ruleset for `main` (owner decision, not applied)

`main` had no branch protection and no rulesets on 2026-12-15.

**The solo-owner constraint.** Every agent works through the owner's GitHub account, so every PR is authored by `soleman23`. GitHub doesn't let an author approve their own PR, and the Codex connector posts comments, not approvals. A rule requiring one approving review would block every merge unless the owner bypassed it each time, which defeats the rule. So the ruleset doesn't require approvals. Independent review is enforced by `AGENTS.md` and recorded on the PR, and the owner checks for it before merging.

Rules:

- Pull request required to change `main`, with 0 required approvals and conversation resolution required.
- Required status check **`lint · typecheck · build`**: the `verify` job in `.github/workflows/ci.yml`, posted by GitHub Actions on every PR to `main`. Don't require `Official sources` (`rules-sources.yml`): it runs only on a schedule, so it would never report on a PR and every merge would hang.
- Branch must be up to date with `main` before merging. With several PRs queued, each needs an update after the one before merges; that's a few clicks and catches semantic conflicts.
- Force pushes and deletion of `main` blocked.
- No bypass actors. Recovery if CI itself breaks (a GitHub Actions outage, say) is a deliberate, recorded edit to the ruleset by the owner, not a standing bypass.

Deadlock checks:

| Situation | Result |
|---|---|
| Owner merges an agent's PR with green CI | Allowed: no approval needed, check passed |
| PR with an unresolved review thread | Blocked until resolved, by design |
| PR only touching docs | CI still runs (no path filter), so the check reports |
| Scheduled workflow | Not required, so it can't block |
| CI job renamed in `ci.yml` | Every PR blocks until the ruleset's check name is updated. Re-check after any `ci.yml` change, including the pending browser-test work on `codex/browser-regression-ci`. |

Exact configuration, for the owner to apply:

```bash
gh api -X POST repos/soleman23/golowebsite/rulesets --input - <<'JSON'
{
  "name": "main: PRs with green CI",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          { "context": "lint · typecheck · build", "integration_id": 15368 }
        ]
      }
    }
  ]
}
JSON
```

`integration_id` 15368 is GitHub Actions. Repository settings that stay as they are: auto-merge off, delete branch on merge on, default workflow permissions read-only, and Actions can't approve PRs. Workflows keep `contents: read`; only `rules-sources.yml` adds `issues: write`.
