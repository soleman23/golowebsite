# Repository maintenance review — December 5, 2026

Reviewed `soleman23/golowebsite` at `39f7305`, with a clean local checkout
matching `origin/main`. GitHub CI run 44195718906 passed on that commit.
Changes were prepared on `codex/repository-maintenance`. This records the local
review; subsequent CI and release status are tracked in the maintenance pull request.

## Changes

- Updated Next.js and its ESLint configuration from 15.5.28 to 15.5.29.
- Refreshed compatible dependencies in the existing lockfile, including
  cross-spawn 7.1.2, minimatch 11.0.10, sharp 0.35.6 and PostCSS 8.5.34.
- Aligned Node types with the Node 24 runtime; updated React 18 types.
- Removed the minimatch override: typescript-estree now requests `^11.0.1`
  itself. Kept the PostCSS override because Next still pins an older version.
- Replaced deprecated `next lint` with the ESLint CLI, covering application
  code, middleware and Next/ESLint configuration, followed by existing checks.
- Added the 40 offline Rules source-checker cases to pull-request CI.
- Fixed a browser error on `/privacy`: its `id="clarity"` section becomes a
  named window property. Tracker calls now require a function. Added regression
  coverage for that collision, missing trackers, cookie cleanup and stop/restart
  behavior, and wired it into `npm test` and CI.
- Corrected README setup, managed Hostinger deployment, route rendering and
  cookie-policy status. Preserved historical references and legacy VPS helpers.

The initial npm audit reported three vulnerable packages: cross-spawn
(critical), Next.js (moderate), and minimatch (low). The updated lockfile reports
zero known vulnerabilities. This is an npm advisory check, not a comprehensive
security audit.

## Verification

On Node 24.21.0:

- Clean `npm ci` and explicit Prisma client generation succeeded.
- Lint (including CSS filters and content/link checks), typecheck and all 1,055
  existing offline test cases passed, along with the new analytics regression suite.
- Production build passed and generated 65 static pages.
- The standalone cron packaging check passed with sync disabled.
- Browser smoke checks passed for 18 routes at 320, 760, 1100 and 1440 px:
  all 72 visits returned 200, had one H1, no document-width overflow and no
  uncaught page errors after the privacy fix. External requests were blocked.
- Home-page Tab walks passed at all four widths (49 mobile / 54 desktop stops),
  including the accordion card rings. Full-page captures are kept locally under
  `output/maintenance-review/` (ignored); mobile and desktop captures were inspected.
- `npm ls --depth=0` reports a valid dependency tree. No direct dependency is
  behind its currently declared compatible range.

The local review performed no database writes, migrations, notification sends or
hosting changes. Production integrations were not retested.

## Remaining work

These are migrations or existing product work, not completed by this maintenance
pass. Versions below are the npm registry results observed on December 5.

| Area | Current | Newer version | Follow-up |
| --- | --- | --- | --- |
| Next.js / React | 15.5.29 / 18.3.1 | 16.5.0 / 19.3.1 | Migrate together and verify middleware, metadata, image behavior and deployment output. |
| ESLint | 9.39.5 | 10.16.0 | npm marks ESLint 9 unsupported; Next 15's config only declares ESLint 7–9 support. Upgrade the lint configuration with the framework. |
| TypeScript | 5.9.3 | 7.0.2 | Check compiler, Next plugin and tooling compatibility as a dedicated migration. |
| Prisma | 5.22.0 | Client 7.10.1; CLI latest tag 8.0.0-rc.40 | Keep client and CLI aligned on a stable release; review generation, adapters, pooling and standalone packaging before changing production database access. |

Upgrade references: [Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16)
and [Prisma 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7).

The only open PR found was [#124](https://github.com/soleman23/golowebsite/pull/124),
the draft Reach newsletter sync explicitly marked on hold. It remains untouched;
its production schema, credentials, end-to-end test and activation gates remain.
Open product issues also include evidence-dependent studies and Rules Center
measurement/expansion work; this review does not close or complete those tasks.
