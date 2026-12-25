# Browser regression checks

Node 24 (`.nvmrc`) is the runtime CI and production use. The suite drives the local production standalone server. It does not open golo.golf, send email or SMS, or write to the database.

## Commands

```sh
npm ci
npx playwright install chromium            # Linux CI adds --with-deps
npm run build                              # repo .next, then:
npm run check:cron                         # standalone cron from that build
npm run build:browser                      # isolated .browser-work build
npm run test:browser                       # local: no retries
npm run test:browser:ci                    # sets CI itself: one retry, flaky runs fail
npm run check:cron:browser                 # cron script from the isolated build
npm run test:browser:headed -- --grep privacy
npm run test:browser:debug -- --grep privacy
npx playwright show-report
```

`npm run test:browser:ci` is `CI=true playwright test`. It does not need `CI` to be set already. Local `npm run test:browser` leaves retries off. Both use the same Playwright config.

Rebuild with `npm run build:browser` after changing app code. Port 3100 is fixed. If it is already in use, the server exits with `EADDRINUSE` instead of attaching to another process. Playwright waits for `http://127.0.0.1:3100/privacy` and does not reuse an existing server. A server that exits before that URL answers fails the run with `Process from config.webServer was not able to start`.

## Isolated build

`scripts/browser-build.mjs` copies only listed source and config into `.browser-work`, skipping every `.env` file. It symlinks the installed `node_modules`. The dev server's `.next` is a different directory and is not read or written. Both the build and the server get a fresh environment: synthetic `G-BROWSERTEST`, analytics enabled, no integration keys, and dummy Postgres URLs at `127.0.0.1:1`. The root `.env` is not copied and is not passed through.

The copied Next config sets `outputFileTracingRoot` to that directory so the standalone trace does not walk up into the real checkout. Production `next.config.mjs` is unchanged. The copy has no `.git` directory, and `safeEnv()` does not pass `GOLO_SOURCE_REVISION`, `GITHUB_SHA`, or any credential, so that build does not publish a source revision. `scripts/browser-server.mjs` refuses to start when `browser-build.json` is missing (`Run npm run build:browser first`). The server process loads `scripts/browser-no-egress.cjs` through Node's `--require`. That patch refuses outbound TCP sockets, UDP send, and Node DNS queries. `localhost` and IP literals can still be looked up. The error text does not include the name or address. Prisma's native engine only receives the dummy URL. `npm run test:browser-egress` checks the patch without sending a query, and it fails if the probe exits before its checks finish.

Stopping the server on purpose (Playwright teardown, Ctrl-C) exits 0. If the server process crashes, or the listen fails, the wrapper exits non-zero.

## Caching

The browser build keeps Next's compiler cache at `.browser-work/.next/cache`. A later build moves that cache aside, wipes the rest of `.browser-work`, copies current source, and puts the cache back. Deleting the cache still produces a full build. On 15 December 2026, with Node 24.21.0 on this Mac, a cold isolated build took 22.4s and the next build, which printed `Reusing the isolated Next.js build cache`, took 16.2s. Those are local observations, not GitHub Actions timings.

A changed footer line was present in 216 built files, including `index.html`, on a build that reused the cache. Restoring the source and building again removed it. The cache does not replace the source copy.

GitHub Actions restores that cache with a key of OS, architecture, the lockfile hash, then a hash of the app source and build config (`app`, `components`, `lib`, `middleware.ts`, `next.config.mjs`, `prisma/schema.prisma`). The lockfile hash leads so a source edit can restore the previous cache for the same lockfile. Next still rebuilds changed modules from that cache. The Playwright browser download is cached separately with a key of OS, architecture, and the lockfile. The lockfile hash changes when the pinned Playwright version changes. A missing cache only makes the step download or compile again. It cannot skip the tests or mark them passed.

The first two hosted runs missed both caches. The failed run did not save one. The successful run saved both, but its Next key was one combined hash, so the restore prefix could not match it. The corrected key leads with the lockfile hash. The run that introduced it missed that new Next key, saved it, and restored the Playwright cache (`Cache hit for: playwright-Linux-X64-…`). That job took 1m11s, against 1m46s for the earlier run that had to download Chromium. 26 tests passed in 14.2s. The following run restored the exact Next key, printed `Reusing the isolated Next.js build cache.`, and compiled in 4.0s. The two misses compiled in 9.1s and 7.8s. That job was still 1m22s, so the compiler cache is not the job's main cost.

`.browser-work/`, `.browser-work-cache/`, `playwright-report/`, and `test-results/` are gitignored. The isolated tree is not uploaded as a CI artifact.

## What the 26 tests cover

Chromium only, two workers, reduced motion. One test per case below.

- Page health, no horizontal overflow, and no analytics request before consent: `/`, `/games`, `/games/nassau`, `/blog`, `/blog/who-pays-first`, `/privacy`, `/cookies`, `/faq`, `/glossary`, `/rules`, `/games/chooser`.
- Navigation and FAQ keyboard behavior at 320, 390, 760, and 1280. The drawer is used where the menu button is visible. The FAQ check includes the `::after` focus ring.
- Game filter `Match play` and blog filter `Side-game etiquette`: the result list and the URL change, and the choice survives reload.
- Glossary and Rules Center search, including a query with no match, Escape to clear, and a visible bunker result.
- Side-game chooser: choosing 4 players updates the recommendation and `players=4` survives reload.
- Newsletter: an invalid address never leaves the browser; `browser@example.test` is posted only to the mocked `/api/subscribe` and the success message renders. No analytics request is made.
- Privacy: the historical `id="clarity"` collision on `/privacy`, decline across reload and the footer link, grant then withdrawal (cookies cleared, no further tag requests), Global Privacy Control over a saved grant, storage that throws, and the real `#clarity` heading on `/cookies`.

Every test fails on an uncaught exception, a console error, a local HTTP error, or an unexpected request. The only ignored resource failure is Chromium's `net::ERR_ABORTED` from a cancelled navigation or prefetch. There is no exception allowlist.

Consent, grant, withdrawal, GPC, and blocked storage are browser tests. The offline script `npm run test:analytics` covers the named-element guard, cookie expiry, and the Clarity stop sequence without a browser. Newsletter server validation stays in `npm run test:guard`. This suite does not repeat those cases.

## Analytics and other outbound calls

The route gate allows ordinary same-origin GETs. It fulfills only `https://www.googletagmanager.com/gtag/js?id=G-BROWSERTEST` and `https://www.google-analytics.com/g/collect`, and records both. Every other external request, and every same-origin non-GET, is aborted and fails the test. The newsletter test replaces that one POST with a local fake `{ ok: true }`. No real form handler runs.

Pages that never grant consent assert the provider list is empty, so a tag request before "Allow analytics" fails. The grant test expects exactly the synthetic tag, a dataLayer entry for `G-BROWSERTEST` and no `@` in that payload, and no `clarity.ms` script. Clarity's project id is hardcoded empty in `lib/siteConfig.ts`. `NEXT_PUBLIC_CLARITY_ID` is not read, so the suite does not set it. After withdrawal the provider list is still only the two tag loads from the grant and the reload, and the analytics cookies planted for the test are gone.

The synthetic tag body does not run Google's script, so the test proves the app requested the tag and queued config. It does not prove Google received anything. Production measurement ids, email, and SMS are not part of this environment.

## CI

Browser steps run inside the existing `lint · typecheck · build` job, which is the check current pull requests report. The job name stays that way so the check keeps reporting. Splitting the browser suite into its own required check would mean changing branch protection, which this work does not do.

Lint, typecheck, and the offline tests still run when an earlier step failed. The isolated build runs unless the job was cancelled. Chromium install, the browser run, and the cron check run only after that build succeeds. A build that does not finish cannot produce a passing browser run or a passing cron check. Failure screenshots, traces, and the request/error attachment upload only when the browser step itself fails, and they are kept for seven days. The upload paths are `playwright-report/` and `test-results/`. Build output and env files are not in that upload. On GitHub, the `github` reporter also annotates the failing spec file and line.

`failOnFlakyTests` is on when `CI` is set. Playwright 1.65.2 supports it. A temporary spec that failed once and passed on the single retry was reported as `1 flaky`, annotated with `::error`, and exited 1. That spec was deleted. The real suite's Node 24 run was 26 passed, with no retries.

## Routes added after the first 26 tests

`tests/browser/routes.ts` is the list. `npm run lint` runs `scripts/check-browser-routes.mjs`, which reads `app/**/page.tsx` and fails when a public page is missing from that list, or when the list names a path that is not a page. Route groups such as `(content)` are not part of the URL. `/games/[slug]` and `/blog/[slug]` are covered by the samples `/games/nassau` and `/blog/who-pays-first`, which the established specs already open. Route handlers are not pages and are not in this list: `/api`, `/mcp`, `robots.txt`, the sitemap, the blog feed, and the markdown and llms responses.

The added pages are `/features`, `/how-it-works`, `/contact`, `/about`, `/terms`, `/delete-account`, and `/acceptable-use`. Each one is checked at 320, 760, 1100, and 1440: HTTP 200, its own h1, no horizontal overflow, the primary nav control for that width, the footer Privacy Policy link, a canonical URL, and no analytics request. Keyboard focus is checked at 320 and 1440. The contact page also tabs to the name field and leaves the form unsent. `/acceptable-use` is noindex while `acceptableUsePublished` is false in the isolated env. The other added pages are not.

Unknown URLs `/no-such-page`, `/games/not-a-real-guide`, and `/blog/not-a-real-post` must answer 404, show "That one's out of bounds.", carry `noindex`, and have no canonical. The link back to `/` must leave the error page, and `/faq` must still answer 200. The document 404 is the only HTTP error the audit allows, and only in that spec. Chromium also logs that response as `Failed to load resource: the server responded with a status of 404 (Not Found)`. The audit ignores that one console line in the same spec, because the message does not name a URL. Any other console error still fails. An unknown game or blog slug prints Next's `NoFallbackError` on the server while it renders the 404. That line is the framework's not-found path, and the test still requires the HTTP 404 page. The title is exactly `Page not found · GoLo`. The earlier dual-title assertion was removed when that metadata reached main.

The games and blog chip strips at 320 must keep the last chip outside the strip, scroll it in with a mouse wheel rather than `locator.click`, select it with a coordinate click, keep that choice across reload, ignore a second click, and return to the first chip from the keyboard with a visible outline. The page itself must not grow a horizontal scrollbar. These chips use `aria-current`. They do not toggle off.

On 15 December 2026, Node v24.21.0, `npm run test:browser:ci` ran 38 tests in 17.2s with no retries. That count is the original 26 plus these pages, the three 404 routes, and the two chip strips. A throwaway checkout that copied only pull request 318's `not-found` metadata onto this suite rendered `Page not found · GoLo`, stayed `noindex`, and still had no canonical. Those two files were not kept.

The home page's App Store and Google Play buttons, in the hero and the closing band, must link to the live listings in a new tab, and each click must queue `store_button_click` with its `store` and `placement`. The test grants consent to the synthetic tag and stops the new tab from opening.

## Adding a page

Add the path to `establishedPages` or `addedPages` in `tests/browser/routes.ts`. A new static page goes in `addedPages` with a heading the h1 actually contains, and `tests/browser/pages.spec.ts` picks it up from that array. A new dynamic route needs a `dynamicSamples` entry whose sample is a path a spec opens. Then run `npm run lint:browser-routes` and `npm run test:browser`. Do not keep a second copy of the route list in a spec.

## Adding an interaction

Put it in a spec under `tests/browser/` that imports `test` from `./fixtures`. Drive the control with the keyboard or a mouse coordinate when the bug is that the control is off-screen or has no hit target. `locator.click` scrolls those into view and will not catch that bug. Assert the URL or the selected state the product actually keeps. These chip rows do not deselect on a second click.

## Adding a test

Add a `*.spec.ts` file under `tests/browser/`. Import `test` and `expect` from `./fixtures`, not from `@playwright/test` directly, so the request gate and the console/HTTP audit apply. Call `ready(page)` after a navigation that should settle. If the test does not grant analytics, assert `audit.providers` is empty. Grant analytics only in a privacy test, and then expect only the synthetic tag URL. Mock any POST locally. Do not point a test at production, and do not weaken an assertion to hide a flake.

## Troubleshooting

- `Run npm run build:browser first` means the isolated build marker is missing.
- `EADDRINUSE` on `127.0.0.1:3100` means something else is listening. Stop it. The suite will not reuse it.
- `Process from config.webServer was not able to start` means the server exited before `/privacy` responded.
- An unexpected request in the attached `browser-audit` JSON is the request gate. Same-origin GETs are allowed. Anything else needs an explicit mock in that test.
- `npx playwright show-trace test-results/.../trace.zip` opens a failed test's trace. Traces are kept on failure only.
- A horizontal-overflow failure names the element that crosses the viewport. A chip strip does not: its own scroller clips the chips.

## Other browser engines

The required pull-request check runs Chromium only. `npm run test:browser:engines` runs the same specs on WebKit and Firefox, through `playwright.engines.config.ts`. It does not add those browsers to `playwright.config.ts`, because `npm run test:browser:ci` would then run them on every pull request.

```sh
npx playwright install webkit firefox
npm run test:browser:engines
```

GitHub Actions runs that command from `.github/workflows/browser-engines.yml`. The job is named `webkit and firefox`. It is not `lint · typecheck · build` and it is not a required check. Start it by hand with `gh workflow run "Browser engines" --ref main`. The schedule is `15 7 * * 1`, Monday 07:15 UTC. The first Monday after the schedule landed is 21 December 2026 at 07:15 UTC, which is 20 December at 23:15 Pacific. A manual run does not prove the schedule. A second run waits instead of cancelling the one already going. The job times out at 30 minutes. Failure traces upload for seven days, under `browser-engines-failure`, and only after the browser step fails. The workflow does not deploy and does not send mail.

The green manual run is [49991645021](https://github.com/soleman23/golowebsite/actions/runs/49991645021), `main` `57822d6`, 17 December 2026, 06:24:14Z–06:27:23Z (3 minutes 9 seconds). Node 24.22.3. Playwright 1.65.2. WebKit 27.2 (build 2388) and Firefox 159.0 (build 1572). 82 passed, one worker, 2.0 minutes of tests. No failed, flaky, or skipped line. The npm cache hit. The WebKit and Firefox browser cache missed, the install downloaded both, and the job then saved that cache. The failure-artifact step was skipped. Install took 8 seconds, the isolated build 20 seconds, and the browser download 28 seconds. This repository is public, so GitHub does not bill those hosted minutes. Four weekly runs at this length are about 13 minutes a month. A later run that restores the browser cache should spend less than the 28 seconds this one spent downloading. That green run is the preceding commit, not `c6f6876`.

The manual run on `c6f6876`, [50336785075](https://github.com/soleman23/golowebsite/actions/runs/50336785075), finished 81 passed and 1 failed in 5.1 minutes. WebKit's `/how-it-works` check rendered the heading, then `document.fonts.ready` never settled, on the first try and the retry. Firefox passed that page. `ready()` now caps that wait at two seconds. A later green run has to be recorded against the commit that contains the cap. The failure artifact uploaded (`browser-engines-failure`, seven-day retention).

When that job fails, open the run, download `browser-engines-failure` if it is present, and use `npx playwright show-trace` on the `trace.zip` named in the log. The artifact expires after seven days. A red run does not deploy.

The hosted WebKit is the Linux build. It is not Safari on a Mac or an iPhone. Use it for engine differences in layout, scrolling, focus, and storage. A failure there is a real compatibility bug. A pass there is not proof of iOS Safari.

A cancelled same-origin load is ignored only when its error text is exactly `net::ERR_ABORTED` (Chromium), `cancelled`, `NS_BINDING_ABORTED` (Firefox), or `Load request cancelled` (Linux WebKit). The last of those was measured on the hosted run [49986367875](https://github.com/soleman23/golowebsite/actions/runs/49986367875): WebKit reported it for Next `?_rsc=` prefetches and for images and scripts the browser aborted while a page was still loading. A longer string, a connection error, and `net::ERR_FAILED` are not ignored. WebKit can also raise an uncaught error whose text contains both `?_rsc=` and `due to access control checks`. The audit ignores that pair, and it ignores Chromium's exact `Failed to load resource: the server responded with a status of 404 (Not Found)` console line only when the spec allowed a document 404. `tests/browser/audit-rules.spec.ts` locks those boundaries: a connection error, a 500, a 404 stylesheet, a partial RSC message, a real `console.error`, and a request to `https://example.test` still fail. Other request failures and other uncaught errors still fail the test.

Two hosted runs failed before that pass. [49986367875](https://github.com/soleman23/golowebsite/actions/runs/49986367875), `main` at `2137d8af`, started 82 tests and finished 9 failed, 2 flaky, 71 passed, in 3.1 minutes. [49989616437](https://github.com/soleman23/golowebsite/actions/runs/49989616437), `d535e08`, finished 5 failed and 77 passed in 4.1 minutes. WebKit's chip wheel moves the row less per event than Chromium, so the strip test repeats the wheel until the last chip is inside the row. `/how-it-works` rendered its heading while `load` never fired, so that page check waits for `domcontentloaded` and then for the heading. Firefox crashed on a second `locator.count()` after the filter list had already changed; the test now uses the text it already read.

On 15 December 2026 a local WebKit run reloaded the synthetic tag from cache, so the grant test requires two tag requests on Chromium and at least one on the other engines. It records that baseline only after the reloaded tag's load event, because a poll for "at least one" would succeed on the request from before the reload. Withdrawal must not add another request on any engine. That same local WebKit did not move document focus when Tab was pressed, so it is not evidence about the FAQ keyboard sequence.

## Not covered

Real Google or Clarity delivery, email, SMS, newsletter delivery, and database writes. The suite proves the site asked for the synthetic tag and that other outbound calls were blocked. It does not prove a third party received anything. Safari on macOS and iOS is not the Linux WebKit job. The green Linux run is recorded under "Other browser engines". A local WebKit Tab on this Mac did not move FAQ focus, and a local Firefox launch was blocked by the sandbox. Those are not the hosted results.

`scripts/browser-no-egress.cjs` replaces `net.Socket.prototype.connect`, `dgram.Socket` `send` and `connect`, `dns.lookup` / `dns.promises.lookup` (exact `localhost` or an IP literal only), `dns.lookupService`, every other query function on `node:dns` and `node:dns/promises`, and every method on both `Resolver` prototypes. The blocked DNS error is `Browser test server attempted DNS resolution` with code `EDNSBLOCKED`. The socket error is `Browser test server attempted outbound network access`. Neither string contains the name or address. `127.0.0.1`, `::1`, and `localhost` still resolve. This is a Node-level patch in the server process. It does not confine child processes, worker threads, native addons, or the browser. `npm run test:browser-egress` starts the probe with `exitCode` 1, a scrubbed environment, and a timeout, and accepts the run only when the probe prints `browser egress ok` after those checks.

The browser process is a separate limit. Playwright aborts unexpected requests inside the page, and `tests/browser/audit-rules.spec.ts` still fails the run when a page calls `https://example.test`. Chromium can resolve a name before that abort. The test environment has no production credentials: the analytics id is `G-BROWSERTEST`, and the database URLs use the password `browser` at `127.0.0.1:1`. A DNS query from the browser could only carry that synthetic data, or a name the page itself constructed. Blocking browser DNS with host-resolver rules was not added, because WebKit and Firefox do not share Chromium's flag and the page-level abort is already asserted.

## Local environment warnings

`Unknown env config "devdir"` is npm seeing `npm_config_devdir` in the process environment. This repo has no `.npmrc`. On the machine used for the December 2026 runs there was no `~/.npmrc` either, and `~/.zshrc` did not set it. The value points at a Cursor sandbox `node-gyp` directory. `FORCE_COLOR=0` and `NO_COLOR=1` are both set in that same process environment. Playwright warns that it ignores `NO_COLOR` because `FORCE_COLOR` is set. Neither warning fails a test. Do not change the machine's global npm or shell config to hide them.

## Verification on 15 December 2026

Node v24.21.0, npm 11.19.0, after `npm ci` from the lockfile.

| Check | Result |
| --- | --- |
| `npm run lint` | Passed. Filter CSS and content checks passed. |
| `npm run typecheck` | Passed. |
| `npm test` | Passed. Attribution 96, subscribe guard 37, subscribe route 22, glossary 143, rules 165, rules sources 40, chooser 552, analytics preference passed. |
| `npm run build` | Passed in 28.8s. |
| `npm run check:cron` | Passed against that root build. |
| `npm run build:browser` cold | Passed in 22.4s. Marker `G-BROWSERTEST`, Node 24.21.0. Did not change the root `.next` inode or mtime. |
| `npm run test:browser:ci` | 26 passed in 14.8s, then again in 10.6s after the nav fix below. No retries. |
| `npm run check:cron:browser` | Passed against the isolated build. |
| Warm `build:browser` | Passed in 16.2s and printed the cache reuse line. |
| Build with the cache directory removed | Passed and wrote `server.js`. |

npm printed `Unknown env config "devdir"` on each invocation, and Playwright printed that `NO_COLOR` was ignored because `FORCE_COLOR` was set. See "Local environment warnings" above. Neither failed a check.

The first GitHub-hosted run failed three checks at 320px, all with scroll width 332. The mobile nav was the element past the edge: `system-ui` on Ubuntu is wider than the Mac face, and the logo, "Get the app", and the menu button no longer fit. Under 400px the nav gap and the button's side padding give that row room. A local stand-in, 1.6px of extra letter-spacing, then kept the menu button inside 320 on the home, glossary, and rules pages. The hosted re-run is the confirmation.

A fresh checkout's hosted GitHub Actions run is the CI result. Local durations above are not that result.

### Earlier fault checks (6 December 2026)

These were temporary edits on Node 24.21.0 and are not in the tree. Replacing `typeof window.clarity !== "function"` with `!window.clarity` in the isolated copy made the `/privacy` and `/cookies` tests fail with `Uncaught: window.clarity is not a function`. A 2000px-wide element made `noOverflow` fail at the 1280 viewport. Both edits were removed before the passing runs recorded that day.
