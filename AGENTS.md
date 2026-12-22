# GoLo Golf website: shared agent rules

This repository is the GoLo marketing website (soleman23/golowebsite), separate from the GoLo golf app repository (soleman23/golo). It uses Next.js App Router, TypeScript, CSS Modules, and Prisma 5 with Supabase Postgres. These rules apply to every agent working here. Code style, tokens, structure and content voice are in `CLAUDE.md`; follow them too.

Machine-specific notes (local tool paths, how this machine's `.env` was obtained) belong in an untracked `AGENTS.local.md` next to this file, listed in `.git/info/exclude`. Read it if it exists. Nothing in this file may depend on it.

## Who does what

| Role | Who | Owns | Elsewhere |
|---|---|---|---|
| Owner, final approval | Devin (soleman23) | Merges, deploys, repository and hosting settings, credentials, production data, scope and gates | |
| Website and growth lead | Cursor | This repository: engineering, technical SEO, conversion, growth experiments, maintenance, measurement, backlog | Read-only in soleman23/golo, plus handoff comments on app issues |
| App and release lead | Claude Code | soleman23/golo: architecture, Supabase, scoring engines, auth, native builds, app releases | Read-only here unless the owner assigns website work |
| Independent reviewer | Codex | Reviews, regression analysis, security review, architecture audits, verification, in both repositories | Writes only review comments unless assigned a change |

GitHub (issues, milestones, PRs, review threads) is the shared record. Decisions, handoffs and evidence go there, not only in chat.

## Production and permissions

- **Merging to `main` is a production deploy.** Hostinger's managed Node.js hosting builds and publishes every merge; there's no deploy workflow, and `.github/workflows/ci.yml` only checks. Hostinger comments a `*.hostingersite.com` preview URL on each pull request. That comment is not evidence the app is running: issue #320 tracks previews that answered with Hostinger's own 404. Use CI and a local `npm run build:browser`. After a merge, `/api/health` and `X-Source-Revision` name the commit Hostinger built, when that build could read git. The production Node version is set in hPanel (golo.golf → Settings) and should match `.nvmrc`; changing `.nvmrc` alone doesn't change it. Only the owner merges, deploys, enables auto-merge, or changes repository settings, rulesets, hPanel, domains or environment variables, each with authorization for that task.
- The website lead may publish task branches, open draft PRs, request reviews, and post factual comments on this repository's issues and PRs. Every comment and PR body an agent writes through the owner's account starts with the agent's name, so it isn't read as an owner decision.
- An agent never pushes to `main` or to another agent's branch without the owner's go, never force-pushes, and never deletes branches, resets, removes untracked files or edits another agent's worktree. Read `git status` and `git worktree list` first. Preserve the owner's local design, SEO and output reference files, and keep unrelated files out of commits.
- One issue's worth of change per PR, on a task branch named for the agent (`cursor/`, `claude/`, `codex/`), in its own worktree.
- A denied permission or blocked command is reported, not worked around.

## Holds and releases

- A PR marked `[hold]`, release-gated or owner-gated stays unmerged until the owner says otherwise in writing, whatever its CI and reviews say.
- Website copy describing app behavior merges only after the app change is publicly available: merged to golo `main`, released, and live in the build users get. A staging merge isn't a release. The app lead posts that evidence on the app issue; the website lead verifies it, then asks the owner.
- Hostinger's build runs `prisma generate`, not `db push`. A schema change reaches the production database, with the owner's approval, before the code that uses it reaches `main`.

## Product truth

- `lib/content/capabilities.ts` is the registry of what the app does and its status. Copy may not claim a capability beyond its status; `npm run lint:content` enforces it. GoLo calculates results and who owes whom; it never processes, transfers or holds money.
- A registry entry's `verified` stamp names the app version and date someone actually checked. Don't move it forward before that check.

## Data, secrets and measurement

- The ignored root `.env` holds credentials for the production website database. Never print, commit or copy them into `NEXT_PUBLIC_*`. Use read-only checks by default; `docs/seo-reports/leads.sql` runs in a `READ ONLY` transaction. A storage check uses a transaction that rolls back and sends no email or SMS. No `db:push`, migration, cleanup or persistent write without authorization.
- `DATABASE_URL` uses the Supabase transaction pooler and needs `pgbouncer=true` for Prisma 5; keep it when adjusting local settings. `DIRECT_URL` is for migration tooling and psql.
- Without email and SMS keys those integrations run in stub mode. Don't send real notifications, newsletter mail or SMS. Real delivery hasn't been verified.
- Reports follow `docs/seo-reports/TEMPLATE.md` and the checkpoint run sheets. Keep the original date windows when a reading is late, record the day it ran, and write "pending" or "not available" rather than a zero or an estimate. Search Console and GA4 stay in separate tables. A store click isn't an install. Exports stay outside the repo; paste aggregate counts only.
- Don't change GA4 properties, filters or key events, request indexing or resubmit sitemaps without the owner's approval.

## Quality gates

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Use the Node major in `.nvmrc` (24); CI and production build on it. Run `npm run typecheck` after code changes and the build for anything that affects compilation, routing or configuration. Stop `npm run dev` (http://localhost:3000, `golo-dev` in `.claude/launch.json`) before a build; both use `.next`. If port 3000 is taken, find what holds it and reuse that preview rather than starting a second one. Reinstall with `npm ci`, keeping `package-lock.json`, then `npm exec prisma generate`. For visual changes, also check 320, 760, 1100 and 1440 px and tab through for the lime focus ring. Report only tests that actually ran.

## Review

- Every PR gets an independent review of its final head before the owner is asked to merge. That includes changes to agent instructions, workflows, governance and security, not only application code.
- Codex is the default reviewer: comment `@codex review` once the head is stable. Draft PRs don't trigger it automatically.
- If Codex is unavailable or over quota, say so on the PR and don't re-trigger it. Then use another reviewer that didn't write the change: a different agent or model, or the owner. The author never approves its own work, and a review that didn't run isn't a pass.
- A new head after review: re-run CI and decide on the PR whether the earlier review still covers the change. Anything substantive gets a fresh review.

## Handoffs

Cross-repository and cross-agent work is handed off in a GitHub comment on the issue or PR that owns it, in this form:

```markdown
**Handoff: <from> → <to>** (<date>)
- Objective:
- Issues and PRs:
- Verified state: <what was checked, how, when>
- Commit: <repo>@<sha> (branch)
- Acceptance criteria:
- Dependencies:
- Restrictions: <holds, what not to touch>
- Review: <required reviewer, status>
- Owner decisions outstanding:
```

## Where things are

- `README.md`: setup, routes, deployment, dashboards. `BUILD-SPEC.md`: the original build spec. Use the existing design system and components.
- `docs/operations.md`: how to verify production, read CI, undo a bad release, the recurring checks and who runs them, the measurement calendar, security header notes, and the `main` ruleset.
- `docs/seo-reports/`: monthly reports and checkpoint run sheets. `docs/glossary/`, `docs/rules/`: those features' specs and maintenance.
