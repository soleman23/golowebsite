# Operating the website

The recurring checks that keep golo.golf accurate and measurable, who runs them, and the protection proposed for `main`. Agents follow `AGENTS.md`; this file is the schedule.

## Weekly (agent, about 20 minutes, read-only)

- **CI and workflows:** `gh run list --limit 20`. Every `CI` run on `main` green; the monthly `Rules sources` run green or its issue open with the owner.
- **Open work:** `gh pr list` and `gh issue list`. Note PRs with red CI, stale holds and anything whose gate date has passed (calendar below).
- **Production:** `/`, `/games`, `/glossary`, `/rules`, `/blog`, `/sitemap.xml`, `/robots.txt` and `/llms.txt` return 200 on `https://www.golo.golf`, and the apex 308s to it.
- **Links:** `npm run lint:content` checks every internal link and fragment in the content layer. Run the live-page loop from `docs/seo-reports/rules-checkpoints.md` § F against `/rules` and `/glossary`.
- **Dependencies:** `npm audit` and `npm audit --omit=dev`. A patch or minor fix goes in its own PR. A major version is a migration plan for the owner.
- **App releases:** check soleman23/golo for a production release that affects website copy. Release-gated PRs here wait for it (§ Release).

## Monthly (first week; agent prepares, owner reads the dashboards)

- **SEO/AIO report:** copy `docs/seo-reports/TEMPLATE.md` to the file named for the month it's filed in. The agent fills the database reads (`leads.sql`, read-only), the live-site checks and the AI-features eligibility check. The owner, or an agent in the owner's browser with approval, reads Search Console, GA4 and the AI-answer spot checks.
- **Content:** content maintenance as `docs/rules/maintenance.md` and `docs/glossary/` describe; any copy that contradicts `lib/content/capabilities.ts` becomes an issue.
- **Accessibility and performance:** the four widths and a Tab walk on any page changed that month. Record lab numbers separately from field data.
- **Roadmap:** update #106 with what the month's numbers changed.

## Release (whenever the app ships to production)

1. Confirm the app change is in a production release, not only on staging: a release tag or store build, with acceptance evidence on the app issue.
2. Check the website PR's head SHA, green CI on that SHA, and a completed independent review.
3. Merge the website PR only with the owner's go, after the app release is live.
4. Verify the live wording on `https://www.golo.golf` once Hostinger finishes building, and record it on the PR.
5. Rollback: revert the merge commit in a PR. Hostinger redeploys `main` on merge.

Store destinations: confirm the App Store and Google Play links in `lib/siteConfig` resolve before and after any launch-state change.

## Measurement calendar

| Date | What | Window | Files in |
|---|---|---|---|
| 2026-12-24 | Glossary L+56 (#167) | 2026-10-29 – 2026-12-23 | `2027-01.md` |
| 2027-01-02 | Rules Center L+56 (#248) | 2026-11-07 – 2027-01-01 | `2027-02.md` |
| 2027-01-01 – 07 | December SEO/AIO report | 2026-12-01 – 31 | `2027-01.md` |
| 2027-01-27 | Glossary L+90 and owner decision (#167; gates #170) | 2026-10-29 – 2027-01-26 | `2027-02.md` |
| 2027-02-05 | Rules Center L+90 and owner decision (#248; gates #249, #250) | 2026-11-07 – 2027-02-04 | `2027-03.md` |
| Monthly, 8th | `Rules sources` workflow; quarterly review issue in Jan, Apr, Jul, Oct | | issues |

A late run keeps its window and records the day it ran.

## Proposed protection for `main` (owner decision, not applied)

`main` has no branch protection and no ruleset (checked 2026-12-15). Because every merge deploys, a repository ruleset on `main` is proposed:

- Changes only through a pull request. Require at least 1 approval only if a second GitHub account exists to give it; otherwise rely on the review rule in `AGENTS.md`, since an owner-only repository would block its own merges.
- Required status check: **`lint · typecheck · build`** (job in `.github/workflows/ci.yml`, runs on every PR to `main`). Don't require `Official sources` from `rules-sources.yml`: it runs only on a schedule and would block every PR.
- Require branches to be up to date before merging, and require conversation resolution.
- Block force pushes and deletion of `main`.
- No bypass actors. If the owner wants an emergency bypass, add the owner alone, in "pull request only" mode.
- Workflows keep `contents: read` by default. Only `rules-sources.yml` adds `issues: write`.

Hostinger deploys `main` on push, which the ruleset doesn't change. Any Hostinger preview builds from PR branches, which the ruleset doesn't govern. Re-check the required check name if `ci.yml` gains or renames jobs.
