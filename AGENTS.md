# GoLo Golf website: shared agent rules

This repository is the GoLo marketing website (soleman23/golowebsite), separate from the GoLo golf app repository (soleman23/golo). It uses Next.js App Router, TypeScript, CSS Modules, and Prisma 5 with Supabase Postgres. These rules apply to every agent (Claude Code, Codex, Cursor). Code style, tokens, structure and content voice are in `CLAUDE.md`; follow them too.

## Production and holds

- **Merging to `main` is a production deploy.** Hostinger's managed Node.js hosting builds and publishes every merge. Never push to `main`, merge a PR, deploy, or change hPanel, domains, environment variables or repository settings without the owner's authorization for that task.
- Work on a task branch (`cursor/`, `claude/` or `codex/` prefix) and open a draft PR. One issue's worth of change per PR.
- Read `git status` and `git worktree list` first. Other agents keep worktrees and uncommitted work here. Don't reset, force-push, delete branches or edit another agent's worktree.
- A PR marked `[hold]`, release-gated or owner-gated stays unmerged until the owner says otherwise in writing. A staging merge in the app repo isn't a release.
- Hostinger's build runs `prisma generate`, not `db push`. A schema change must reach the production database before the code that uses it reaches `main`, and only with the owner's approval.

## Product truth

- `lib/content/capabilities.ts` is the registry of what the app does and its status. Copy may not claim a capability beyond its status; `npm run lint:content` enforces it. GoLo calculates results and who owes whom; it never processes, transfers or holds money.
- When the app changes behavior, the website copy changes in a PR that merges with the app's production release, not before.

## Data, secrets and measurement

- The ignored root `.env` holds the production database credentials. Never print, commit or copy them into `NEXT_PUBLIC_*`. Database access is read-only by default: `docs/seo-reports/leads.sql` runs in a `READ ONLY` transaction. No `db:push`, migration, cleanup or persistent write without authorization.
- `DATABASE_URL` uses the Supabase transaction pooler and needs `pgbouncer=true` for Prisma 5. `DIRECT_URL` is for migration tooling and psql.
- Email and SMS keys are absent locally, so those integrations run in stub mode. Don't send real notifications, newsletter mail or SMS.
- Reports follow `docs/seo-reports/TEMPLATE.md` and the checkpoint run sheets. Keep the original date windows when a reading is late, record the day it ran, and write "pending" or "not available" rather than a zero or an estimate. Search Console and GA4 stay in separate tables. A store click isn't an install. Exports stay outside the repo; paste aggregate counts only.
- Don't change GA4 properties, filters or key events, request indexing or resubmit sitemaps without the owner's approval.

## Before a PR is ready

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Use Node 24 (`.nvmrc`). For visual changes, also check 320, 760, 1100 and 1440 px and tab through for the lime focus ring. Report the tests you actually ran. A test that didn't run didn't pass.

**Review.** Before a code PR is presented for merge, someone other than its author reviews the final head: the owner, or a different agent or model. A review that failed to run (usage limit, error) isn't a review; say so on the PR and don't re-trigger it repeatedly. CI must be green on the same head SHA.

## Local development on this Mac

- `npm run dev` serves http://localhost:3000 (the `golo-dev` entry in `.claude/launch.json`). If the port is busy, reuse the running preview. Stop the dev server before `npm run build`; both use `.next`.
- This Mac has Node 26 on the default path and Node 24 at `/opt/homebrew/opt/node@24/bin`. CI and production build on 24, so check anything version-sensitive there.
- Reinstall with `npm ci` (preserve `package-lock.json`), then `npm exec prisma generate`.

## Where things are

- `README.md`: setup, routes, deployment, dashboards. `BUILD-SPEC.md`: the original build spec.
- `docs/operations.md`: the weekly, monthly and release checks, the measurement calendar and the proposed `main` protection.
- `docs/seo-reports/`: monthly reports and checkpoint run sheets. `docs/glossary/`, `docs/rules/`: those features' specs and maintenance.
