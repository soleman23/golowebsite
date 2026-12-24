# Rules Center checkpoints (#248): run sheet

The four post-launch readings of `/rules`, with the same definitions each time (spec §10). This file holds the procedure, the date windows, the prelaunch baseline and the status. The results go in the monthly reports; this file records where. The metrics are defined once, in `docs/analytics-data-notes.md` § Rules Center events and reporting definitions (#244). Where this file is silent, `glossary-checkpoints.md` applies.

**Launch date L: 2026-11-07.** The launch PR #269 merged as `f27675b` at 11:04:03 PST on November 7, 2026, after the owner's go in chat at 11:03 PST (#247). `/rules` first returned 200 on www.golo.golf at 11:05:53 PST. `docs/rules/launch-packet.md` § Live results has the checks.

**Status on 2026-11-07:** live since 11:05 PST. No checkpoint is due yet. Indexing was requested at about 11:09 PST, and the sitemap was resubmitted the same day.

**Status on 2026-12-15:**
- Launch + 7 is filed.
- Launch + 28 is late and partly filed: read E only. Reads A–D wait for the owner's dashboard session listed on #316.
- Launch + 56 runs on 2027-01-02.

**Status on 2026-12-24:** launch + 28 is filed in `2027-01.md`, reads A–E. Launch + 56 is next, on 2027-01-02. No L+56 figure exists yet.

| Checkpoint | Run on | Window (Pacific days) | Filed in | Status |
|---|---|---|---|---|
| Launch + 7 days | 2026-11-14 | 2026-11-07 – 2026-11-13 (7 days) | `2026-12.md` | filed in `2026-12.md` (#311, merged 2026-11-17; follow-up #312) |
| Launch + 28 days | 2026-12-05 | 2026-11-07 – 2026-12-04 (28 days) | `2027-01.md` | filed in `2027-01.md` (#316 and its continuation): read 2026-12-15, late against the 2026-12-05 run date |
| Launch + 56 days | 2027-01-02 | 2026-11-07 – 2027-01-01 (56 days) | `2027-02.md` | scheduled |
| Launch + 90 days | 2027-02-05 | 2026-11-07 – 2027-02-04 (90 days) | `2027-03.md` | scheduled |

Each date comes from `date -j -v+Nd -f %F <L> +%F`: N is 7, 28, 56 or 90 for the run date, and one less for the window's last day. Day 1 of every window is L, so it holds only part of a day of the live page. A late run keeps its window and records the day it actually ran. When a checkpoint is filed, change its status to "filed in `<file>` (#<PR>)".

## Where each checkpoint is filed

The glossary's convention (owner, 2026-10-29): a report file is named for the month it's **filed** in and reports the month before, so `2026-12.md` reports November. A checkpoint goes in the report for the month its run date falls in, which is the file named for the following month. A November run goes in `2026-12.md`, not `2026-11.md`.

If the file doesn't exist on the run date, copy `TEMPLATE.md` to it and add a status line: "Monthly sections not filled until <first week of next month>; the Rules Center checkpoint below is filed." Add the checkpoint as `## Rules Center checkpoint: launch + N days (#248)`, after section 7 and after any glossary checkpoint, before Actions. Actions stays last, and each checkpoint action is an issue link there.

## Before launch (#247)

Two things the launch depends on. Without the first, L+28 has nothing to compare against; without the second, GA4 has no Rules splits.

1. **The prelaunch baseline.** Exported provisionally on 2026-11-07 (§ Baseline). On or after L, export Search Console for the 28 days **L-28 – L-1**, property-wide, to `~/gsc/rules-baseline/`, and run:

   ```bash
   node scripts/gsc-groups.mjs ~/gsc/rules-baseline
   ```

   Paste the property total and the **Rules of Golf** row below, under Baseline. Before L, no page on the site answers a rules query, so this row is what the site drew without the Rules Center.

2. **GA4 custom definitions.** Done: the five Rules dimensions were registered on 2026-11-07, before launch (§ GA4 custom definitions). Confirmed at L: a read-only check of Admin → Custom definitions on 2026-11-07 listed all five, 29 of 50.

### Baseline

| Window | Property clicks | Property impressions | Rules of Golf queries | Impressions | Clicks | Position |
|---|---:|---:|---:|---:|---:|---:|
| L-28 – L-1 (2026-10-10 – 2026-11-06), complete days confirmed 2026-11-09 | 6 | 684 | 0 | 0 | 0 | – |

**Provisional, exported 2026-11-07** (Web, no other filters; property CTR 0.9%, position 28.6) to `~/gsc/rules-baseline/`. On the export day, Search Console still marked Nov 5 and Nov 6 "Data is still being collected". Re-export the same window into the same folder once both are complete, at the latest with the L+7 run, rerun `gsc-groups.mjs`, and replace this row. L+28 compares against the complete export.

**Re-read 2026-11-09, 11:40 PST** (agent, the owner's Chrome, read-only; Performance → Search results, Web, 2026-10-10 – 2026-11-06, no other filters). Nov 5 and Nov 6 no longer carry the marker, and their rows read the same as in the export (0 clicks and 42 impressions; 0 and 39). Property totals unchanged: 6 clicks, 684 impressions, CTR 0.9%, position 28.6. The Queries tab at 500 rows listed 107 queries (the export had 105); run through `queryGroup` in `scripts/gsc-groups.mjs` at 0a8394b, none falls in Rules of Golf, so that row stays 0. The row above stands as the complete baseline. Not yet done: a fresh CSV export of the complete days to `~/gsc/rules-baseline/` (the folder still holds the 2026-11-07 export, whose totals match). Do it with the L+7 run on 2026-11-14 so L+28 compares file to file. Before launch, the Rules of Golf group had no queries: no page on the site answered a rules query.

**Re-exported 2026-11-14, 09:38 PST, with the L+7 run** (agent, the owner's Chrome; Web, 2026-10-10 – 2026-11-06, no other filters) to `~/gsc/rules-baseline/complete-2026-11-14/`; the 2026-11-07 export stays in place. `gsc-groups.mjs` on it matches: 6 clicks, 684 impressions, Rules of Golf 0. `Chart.csv` is identical to the 2026-11-07 export's; `Queries.csv` has 106 rows against 105, the one new row outside Rules of Golf. The row above stands; L+28 compares against this export.

The "Rules of Golf" group was added to `scripts/gsc-groups.mjs` with #244. It sits after every other named group, so it takes only queries that were Unassigned before it existed. Every other group's numbers are unchanged. A report filed earlier counts those queries under Unassigned.

## GA4 custom definitions

**Registered 2026-11-07**, with the owner's yes in chat. All five are Event scope, and the property is at 29 of 50 event-scoped dimensions. Rules splits are "not available before 2026-11-07". GA4 doesn't backfill, but `/rules` sends nothing until launch, so every Rules event GA4 ever receives can be split.

The owner chose these display names (GA4 doesn't allow hyphens in them):

| Display name | Event parameter | Values |
|---|---|---|
| Rule number | `rule_number` | `1`–`25`; `none` for a page-level official link |
| Opened from | `source` | `browse`, `search`, `related`, `deep_link` |
| Rules situation | `scenario_id` | the 12 situation ids, such as `lost-ball` |
| Official document | `document_type` | `rules`, `definitions`, `clarifications`, `local-rule`, `handicapping` |
| Related content | `content_id` | `rule-N`, a situation id, a glossary slug, or a site path |

**Shared dimensions.** These were already registered and keep their names; the owner declined renaming them:
- `result_bucket` (Glossary result count).
- `match_type` (Glossary match type). Rules searches add the value `fuzzy`.
- `category` (Blog category). It carries the Rules topics too.
- `destination_type` (Glossary destination). It carries the Rules related and CTA links too.
- `placement` (Placement).
- `channel` (Share channel).

Read each by its parameter, not its display name.

The side-game chooser's five (#224) are still unregistered.

`source` isn't on GA4's reserved parameter list (checked 2026-11-07). If GA4 refuses it anyway, say so on #248 rather than renaming the param in code: a rename changes every report.

## Rules for every checkpoint

`glossary-checkpoints.md` § Rules for every checkpoint applies: every number names its source and date range; Search Console and GA4 in separate tables, with no rate mixing the two; a store click isn't an install; Pacific days, and UTC bounds for `leads.sql`; incomplete Search Console days read once complete, without shortening the window; exports outside the repo. Also:

- **No search text.** The events never carry it. Failed searches are read from `result_bucket`, `match_type` and `category`, never from what was typed.
- **One URL.** In Release A every situation and rule is a fragment of `/rules`. Search Console can't split them, so per-situation demand comes from the queries (read B) and from GA4's opens, never from page rows.
- **Known non-visitor traffic.** Read `docs/analytics-data-notes.md` § Test traffic first, and leave out sessions with medium `qa`. The #244 consent harness (2026-11-07) ran against a local build with every Google request answered locally, and sent nothing to GA4. Any live check on launch day that allows analytics is recorded in § Test traffic by #247; report day L on its own line wherever GA4 allows. Also leave out hostname `localhost`. A local build sent `/rules` hits on 2026-11-07 and 2026-11-09, recorded there on 2026-11-17. The "Exclude local builds" data filter has been active since 2026-11-17, but it isn't retroactive, so every window that starts on L still includes those hits.
- **Opens are once per entry per page load,** and the first source wins. A second open of the same entry on the same page isn't counted. Read them as "entries reached", not "times read".

## Shared reads

Each checkpoint below lists which of these it uses.

### A. Search Console, property-wide

Performance → Search results, search type Web, custom range = the window, no other filters. Export to `~/gsc/rules-L<N>/property`, then:

```bash
node scripts/gsc-groups.mjs ~/gsc/rules-L<N>/property --baseline ~/gsc/rules-baseline
```

Read the **Rules of Golf** row against the baseline. The Δ columns compare equal lengths only at L+28; at L+7, L+56 and L+90, say the lengths differ.

### B. Search Console, the `/rules` page

Same range, with a Page filter: URL is exactly `https://www.golo.golf/rules`. Export the Queries, Pages and Dates tabs to `~/gsc/rules-L<N>/page`, then:

```bash
node scripts/gsc-groups.mjs ~/gsc/rules-L<N>/page
```

- **Page totals** from the chart: clicks, impressions, CTR, position.
- **Non-brand organic clicks:** the page's clicks from queries outside the Branded group, summed from the script's groups. Anonymized queries have no group, so also give the page total and the remainder no exported query accounts for.
- **First impression date:** the earliest date with impressions in the Dates tab.
- Repeat with "URL contains" `/rules`. If it returns more than the exact filter (fragment or `?category=` URLs), report the difference on its own line.

### C. Search Console, indexing

- **URL Inspection** on `https://www.golo.golf/rules`: on Google or not, last crawl, user-declared and Google-selected canonical (it should be `/rules`, with or without `?category=`), and whether the sitemap is listed as a referring source. Record the date checked.
- **Indexing request:** made on launch day, with the owner's yes (#247). Record when; requesting it again is the owner's call too.
- **Sitemaps:** last read date and discovered count for `https://www.golo.golf/sitemap.xml`.
- **Indexation rate:** indexed Rules Center URLs divided by submitted ones. In Release A that's `/rules` alone: 0 of 1 or 1 of 1.
- **Generative AI features** report, Pages tab: the `/rules` row, impressions only. "Not shown" if it isn't listed.
- **Links** report → Top linked pages: the `/rules` row's linking sites (referring domains).

### D. GA4, the consented sample

Property "GoLo Golf" (README § Where the dashboards live). Date range = the window.

- **First, the custom definitions.** Admin → Custom definitions: the five in § GA4 custom definitions, and the six shared ones. Quote each one's registration date. A rate that needs one registered after the window opened is "not available before <date>".
- **Rules landing visits:** sessions whose landing page is `/rules`, and engaged sessions.
- **Event counts:** `rules_search`, `rules_filter`, `rules_rule_open`, `rules_scenario_open`, `rules_official_click`, `rules_related_click`, `rules_cta_click`, `share_click` with a `scenario_id` or `rule_number`, and on page path `/rules` `store_button_click`.
- **Rates,** exactly as `docs/analytics-data-notes.md` defines them: qualified app-download clicks, rules-to-product CTR, search success, no-result rate, typo rescues. Print each with its numerator and denominator.
- **No-result rate, split:** by `category`. The `match_type: none` count must equal the `result_bucket: 0` count; if not, say so. A zero inside a topic can be an entry that lives in another topic (the no-results block offers "Search all").
- **Opens by source:** `rules_scenario_open` and `rules_rule_open` by `source`. A high `deep_link` share means shared and inbound links are doing the work; a high `search` share means the field is.

### E. Leads

`docs/seo-reports/leads.sql`, read-only, `start_at` = L, `end_at` = the day after the window's last day. Query 2's rows with landing path `/rules`. The lead table is the volume source; it isn't the GA4 population, so the two aren't divided into each other.

### F. Live site

On `https://www.golo.golf` (the apex 308s; use the www host or `curl -L`):

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://www.golo.golf/rules
curl -s https://www.golo.golf/sitemap.xml | grep -A1 '<loc>https://www.golo.golf/rules</loc>'
curl -s https://www.golo.golf/llms.txt | grep -n -i rules
```

Broken links. Save the page once, then check every internal path and every in-page fragment. Each loop prints nothing when everything resolves:

```bash
mkdir -p ~/gsc/rules-L<N>
curl -s https://www.golo.golf/rules -o ~/gsc/rules-L<N>/rules.html
F=~/gsc/rules-L<N>/rules.html
grep -o 'href="/[^"]*"' "$F" | sed 's/^href="//;s/"$//;s/#.*//' | sort -u |
  while read -r p; do printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' "https://www.golo.golf$p")" "$p"; done | grep -v '^200 '
grep -o 'href="\(/rules\)\?#[^"]*"' "$F" | sed 's/^href="[^#]*#//;s/"$//' | sort -u |
  while read -r id; do grep -q "id=\"$id\"" "$F" || echo "missing #$id"; done
```

Official links: the latest run of the monthly `rules-sources` workflow (`docs/rules/maintenance.md`) or `npm run check:rules-sources` on the day; the USGA links by hand in a browser, since they refuse scripts. Inbound links: each page in `docs/rules/canonical-map.md`'s link map still has its link to `/rules`, and its fragment is in the list above.

## Launch + 7 days

**Status: filed in `2026-12.md` on 2026-11-14 (#311, merged 2026-11-17).** Window L – L+6. Reads: C, F, D (events firing and custom definitions only), B (first impression only).

| Check | Expected | Result (date checked) |
|---|---|---|
| `/rules` status | 200 | |
| In the live sitemap, with lastmod | yes | |
| In `llms.txt` | yes | |
| Sitemap last read by Google | after L | |
| URL Inspection | on Google, declared canonical | |
| Indexing request | made on L with the owner's yes (#247) | |
| Internal links and fragments | nothing printed | |
| Official links | source check green; USGA links open | |
| Inbound links (link map) | all present | |
| GA4 custom definitions for the five Rules params | registered 2026-11-07 | |
| Each Rules event seen in GA4 at least once | yes | |
| First impression date for `/rules` | | |

Then the actions, as issue links: anything broken, a dimension missing from the list (for the owner), and anything not on Google.

## Launch + 28 days

**Status: filed in `2027-01.md`, read 2026-12-15.** Window L – L+27, the same length as the baseline. Reads: A, B, C, D, E. Before 2026-12-15, `leads.sql` didn't list `/rules`, so a lead landing there would have shown as "(other path)" (#315).

| Table | Source |
|---|---|
| Property total and query groups, Rules of Golf against the baseline | A |
| `/rules` page totals, its query groups, non-brand clicks, top queries | B |
| Indexing status, indexation rate, Generative AI features row, referring domains | C |
| Landing visits, engaged sessions, event counts, the rates, no-result rate by topic, opens by source | D |
| `rules_official_click` by `document_type`; `rules_cta_click` and `store_button_click` on `/rules` | D |
| Leads landing on `/rules` | E |

## Launch + 56 days

**Status: scheduled for 2027-01-02.** Window L – L+55 (2026-11-07 – 2027-01-01). Reads: A, B, C, D, E.

**Before the run.** January 1 won't be complete in Search Console on January 2; read A–C once it is, about January 4, and keep the window. Then, in order:

| Read | Dates | Export to |
|---|---|---|
| A, property | 2026-11-07 – 2027-01-01 | `~/gsc/rules-L56/property` |
| B, exact URL, whole window | 2026-11-07 – 2027-01-01 | `~/gsc/rules-L56/page` |
| B, first half | 2026-11-07 – 2026-12-04 | already in `~/gsc/rules-L28/page` (0 clicks, 345 impressions, 46.1) |
| B, second half | 2026-12-05 – 2027-01-01 | `~/gsc/rules-L56/page-half2` |
| C | with A and B, about January 4 | notes only |
| D | 2026-11-07 – 2027-01-01, `localhost` and medium `qa` left out, `store_button_click` split by `store` if that dimension is registered | notes only |
| E | `start_at=2026-11-07`, `end_at=2027-01-02` | notes only |

```bash
node scripts/gsc-groups.mjs ~/gsc/rules-L56/property --baseline ~/gsc/rules-baseline/complete-2026-11-14
node scripts/gsc-groups.mjs ~/gsc/rules-L56/page-half2 --baseline ~/gsc/rules-L28/page
```

The window is twice the baseline's length, so say so next to the first command's Δ columns. `~/gsc/rules-L28/page` holds only `Queries.csv` and `Dates.csv`, which is enough for the query groups. For the position comparison use the chart totals, not the groups.

- **Ranking movement:** run B twice, for L – L+27 and L+28 – L+55 (28 days each), and pass the first as `--baseline` to the second. Compare `/rules`' position and the Rules of Golf row.
- **Which situations and rules draw queries:** from B's queries, list the ones that ask about one situation or rule and map each to its record id by hand (`lost-ball`, `rule-18`). From D, `rules_scenario_open` by `scenario_id` and `rules_rule_open` by `rule_number`, each by `source`.
- **Candidates for #249:** a situation qualifies only if B shows Search Console demand for it (queries mapped to it above, with their impressions) and a standalone page would add something the hub can't hold, such as an original diagram or a worked example (#249's gate). List each candidate with its queries and impressions, and what the page would add. The agent drafts; the owner decides whether #249 starts.
- **Content-quality issues:** no-result searches by topic; `fuzzy` share; correction issues opened under `docs/rules/maintenance.md` (a count, with links); anything a reading of the cited records turns up. Each becomes an issue link.

## Launch + 90 days

**Status: scheduled.** Window L – L+89. Reads: A, B, C, D, E. Also run B for the latest 28 days, L+62 – L+89, against L – L+27.

The section ends with a written decision for the Rules Center: **expand, improve, consolidate or stop.** The agent drafts the evidence and the options; the decision is the owner's, recorded with the date the owner gave it. Then list the issues it opens or closes, including what it means for #249 (standalone situation pages) and #250 (a guided finder, gated on #249 and on the search behaviour and no-result evidence here).

#248 closes when all four sections are filed and this one has its decision.
