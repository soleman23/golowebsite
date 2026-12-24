/**
 * What GoLo does, in one place. Every public claim about the app — page copy,
 * FAQ answers, guide CTAs, metadata, structured data — should agree with the
 * status recorded here, and the /features roadmap is generated from it.
 *
 * Why it exists: status used to live in prose across a dozen files, and they
 * drifted. The FAQ described a "Trip mode" that /features listed as not built
 * (fixed in soleman23/golowebsite#83), and Wolf was "in testing" on one page
 * and fully supported on another.
 *
 * The rule: when an app release changes what's true, change the entry here
 * first — status and `verified` — then the copy that mentions it. Don't
 * promote a capability on a page's say-so; check the build or ask the owner,
 * and record which in `verified`.
 *
 * - live         in the app people are using today
 * - testing      built, being tried with real groups, not yet dependable
 * - planned      on the list, not built
 * - not-offered  not in the app and not on the list (including things cut)
 *
 * One entry follows siteConfig instead of a fixed status: the iPhone app is
 * live exactly when siteConfig.iosLive says its App Store listing is public,
 * so flipping that moves it on the roadmap, in the FAQ, on /about and in the
 * SoftwareApplication schema together.
 */

import { siteConfig } from "@/lib/siteConfig";

export type CapabilityStatus = "live" | "testing" | "planned" | "not-offered";

export type Capability = {
  id: string;
  /** Public name, as the roadmap shows it. */
  label: string;
  status: CapabilityStatus;
  /** Approved one-line public description. */
  summary: string;
  /** What it doesn't do, stated plainly wherever the capability is described. */
  limits?: string[];
  /**
   * How the status was established. `app-check` = read from the app's code at
   * that version; `owner` = confirmed by the owner on that date; `site-copy` =
   * carried over from what the site already said, not yet checked against the
   * app. Check a `site-copy` entry before building new copy on it.
   */
  verified: {
    by: "app-check" | "owner" | "site-copy";
    date: string;
    appVersion?: string;
  };
  /** Shown as a line in the /features roadmap column for its status. */
  roadmap?: boolean;
  /**
   * Phrases that would present this capability as working. While its status
   * isn't `live`, `npm run lint` (scripts/check-content.mjs) fails on any of
   * them in site copy unless the sentence says it isn't built, and on any of
   * them in a title, meta description or the site description at all.
   * Lower-case; matched case-insensitively.
   */
  claimPhrases?: readonly string[];
  /**
   * Extra words that, in the same clause, mark this capability as not out yet
   * ("coming soon"). Only for a built capability waiting on a store; the
   * checker's shared status words stay strict for everything else.
   */
  statusPhrases?: readonly string[];
  /**
   * Phrases that overstate a capability even while it's live: it does
   * something, just not this. `npm run lint` fails on any of them in site
   * copy and metadata, whatever the status, unless the sentence denies it or
   * the line carries `claim-ok: <reason>` (a worked example that really is
   * the minimum, say). Lower-case; matched case-insensitively.
   */
  overclaims?: readonly string[];
};

/** soleman23/golowebsite#27: golo `main` 291c545, GoLo 0.6.2. */
const APP_CHECK_062 = {
  by: "app-check",
  date: "2026-10-11",
  appVersion: "0.6.2",
} as const;

/**
 * The glossary launch recheck (soleman23/golowebsite#166, #154 rows 1-13):
 * golo `main` 2237c1d (GoLo 1.2.1, build 28), read by an agent on 2026-10-29
 * at the owner's request; the owner didn't test the app. Presses in
 * src/engines/pressBets.js; Closest to Pin in src/engines/ctp.js and
 * src/lib/roundBets.js ctpHolesOn; strokes in src/engines/handicap.js and the
 * one round tee in src/pages/SetupWizard.jsx; scramble in
 * src/lib/scrambleTeams.js; settle-up in src/engines/payouts.js and
 * src/lib/venmo.js; skins and carries in src/engines/skins.js and
 * src/engines/betStatus.js; saved groups in migrations/0060_crew_groups.sql and
 * src/lib/db/crew.js. The planned and not-offered entries stamped with it were
 * searched for and not found. It replaces the earlier stamps on those
 * entries: settle-up's at 1.0.0 (acd6eee, soleman23/golowebsite#103) and
 * scramble's at 1.2.1 (2026-10-28), whose findings it confirms.
 *
 * The same check, applied in soleman23/golowebsite#200: the game list in
 * src/pages/SetupWizard.jsx GAME_DEFS and src/engines/betResults.js; Greenie
 * and Sandie in src/engines/skins.js calculateManualSkins, the Skins types in
 * SetupWizard.jsx and the per-hole flags in src/pages/ScoringPage.jsx; one
 * scorer per scramble team in src/lib/teamScorers.js; Wolf's rotation in
 * src/engines/wolf.js getWolfOrder; Longest Drive in
 * src/engines/longestDrive.js. Where it differs from the owner's answers of
 * 2026-10-29 (no junk board, #172 and #154 Q-a; a press on a press, Q-b; a
 * Closest to Pin carry, #195), the code wins.
 */
const APP_CHECK_1029 = {
  by: "app-check",
  date: "2026-10-29",
  appVersion: "1.2.1",
} as const;

/**
 * The blog pair-1 check (2026-10-30): golo `main` 2237c1d (GoLo 1.2.1) read
 * again for the Skins-vs-Nassau and match-play posts. Team Play in
 * src/pages/SetupWizard.jsx (the "Fixed partners · Team Play · 2v2" toggle,
 * TEAM_GAME_KEYS, Wolf locked out) and src/engines/teamScoring.js
 * deriveTeamHole (each team's lower gross and lower net on the hole); the
 * head-to-head pairings in src/engines/nassau.js calculateNassauGroup and
 * src/engines/overallPurse.js.
 */
const APP_CHECK_1030 = {
  by: "app-check",
  date: "2026-10-30",
  appVersion: "1.2.1",
} as const;
/**
 * The blog pair-5 check (2026-10-30): golo `main` 2237c1d (GoLo 1.2.1).
 * Round formats in src/pages/SetupWizard.jsx (Stroke Play, Match Play,
 * Stableford); concessions in src/pages/ScoringPage.jsx canConcedeMatch and
 * src/components/scoring/MatchPanel.jsx ("Concede hole"), honoured by
 * src/engines/betResults.js matchConcessions for Overall Match, Nassau and
 * presses only; Skins skips a hole without every score (skins.js) and Best
 * Score waits for even cards (strokePurse.js). Nine holes: SetupWizard.jsx
 * [9, 18], holesOnly(st.pars, 9) and nineHoleDesc, nassau.js (one match,
 * GOLO-187), handicap.js courseHandicapTerms (the eighteen-hole value
 * halved, GOLO-124/148), roundBets.js ctpHolesOn. ScoringPage.jsx
 * seedParForHole writes par for a player left unscored when the scorer moves on.
 */
const APP_CHECK_1030_FORMATS = {
  by: "app-check",
  date: "2026-10-30",
  appVersion: "1.2.1",
} as const;
/**
 * The Overall Match guide check (soleman23/golowebsite#205, 2026-11-03):
 * golo `main` 2237c1d (GoLo 1.2.1) read again, and one round scored through
 * its own UI in a local-only build with two presses. The per-round limit is
 * from the code: src/engines/pressBets.js activePressCount counts every press
 * whose status is `active`, and nothing ever changes that status or removes
 * a press (src/store/roundStore.js only appends them), so a decided press
 * still counts. The replay only showed the limit with both presses still
 * running ("2/2 presses", no third offered at 2 down on 13), which fits
 * either reading. src/components/scoring/PressSheet.jsx keeps the original
 * running or closes it through the hole.
 */
const APP_CHECK_1103 = {
  by: "app-check",
  date: "2026-11-03",
  appVersion: "1.2.1",
} as const;
/**
 * Read from soleman23/golo `main` at 398a08b2 (2026-11-05, GoLo 1.2.2,
 * Android build 34) on 2026-11-09 by an agent, read-only. A source check,
 * not the owner's confirmation. Player counts: src/lib/scrambleTeams.js:10-14
 * (2 to 12 players; stroke play, match play and Stableford up to 4; 2 to 6
 * teams of 1 to 4), enforced in Setup at src/pages/SetupWizard.jsx:2116,
 * :3488 and :3535 (Team Play exactly 4, not in a scramble). Games in a
 * scramble: src/engines/betResults.js:208+ (team against team) and :309-320
 * (Closest to Pin and Longest Drive player by player, at least 2).
 */
const APP_CHECK_1109 = {
  by: "app-check",
  date: "2026-11-09",
  appVersion: "1.2.2",
} as const;
/** Owner's answers on 2026-10-15 (soleman23/golowebsite#61). */
const OWNER_1015 = { by: "owner", date: "2026-10-15" } as const;

/**
 * The Android launch, 2026-10-26: GoLo on Google Play
 * (play.google.com/store/apps/details?id=golf.golo.app); the web app at gologolf.netlify.app is open to
 * anyone. Relayed from soleman23/golo, where it was checked.
 */
const OWNER_1026 = { by: "owner", date: "2026-10-26" } as const;

/**
 * The iPhone launch, 2026-12-23: GoLo 1.3.0 on the US App Store
 * (apps.apple.com/us/app/golo-golf-skins-side-games/id6827364597), free,
 * iPhone only, iOS 16.4 or later. An agent read the version, price and minimum
 * iOS from Apple's public listing that day; not the owner's confirmation.
 */
const STORE_CHECK_1223 = {
  by: "app-check",
  date: "2026-12-23",
  appVersion: "1.3.0",
} as const;

/**
 * The 1.3.0 check (2026-12-23), asked for by the owner: golo at tag
 * `v1.3.0+36` (233d7f3), the commit the web app was serving that day. Google
 * Play listed 1.3.0 too; the App Store lists 1.3.0 without a build number.
 * Source read by an agent, app not run, and not the owner's confirmation.
 *
 * It confirms what the checks above found for every entry that now carries it:
 * the settle-up, Closest to Pin, Longest Drive, Bingo Bango Bongo, team-size,
 * team-scorer, Venmo and press-sheet files hadn't changed since 1.2.1, and the
 * changes to the other engines were read. The planned and not-offered entries
 * that carry it were searched for again and not found; individual tees are in
 * the code but off (src/lib/featureFlags.js MIXED_TEES_ENABLED = false).
 * Also read again: a joined player's card is read-only, and only the organizer
 * or a scramble team's scorer enters scores (src/pages/JoinRoundPage.jsx,
 * src/pages/ScoringPage.jsx); each tee's par, rating and slope and the card's
 * stroke index come with the course (src/lib/db/courses.js, SetupWizard.jsx).
 * The earlier constants above stay as the evidence notes comments refer to.
 *
 * New or corrected by it: tees, Indexes and the card lock once a round has a
 * press, a match closed by one or a locked settle-up (src/lib/
 * teeCorrections.js); a closed match keeps its stored result
 * (src/engines/overallPurse.js); Net or Gross is the round's, with a switch of
 * its own only on Skins (src/pages/SetupWizard.jsx); six notification switches,
 * invites always delivered (src/lib/db/notifications.js); the Locker and home
 * screen stats (src/pages/YouPage.jsx, src/pages/HomePage.jsx).
 */
const APP_CHECK_1223 = {
  by: "app-check",
  date: "2026-12-23",
  appVersion: "1.3.0",
} as const;

/** The site's own wording before the registry existed, unchecked. */
const SITE_COPY_1015 = { by: "site-copy", date: "2026-10-15" } as const;

export const capabilities = [
  /* ------------------------------------------------------------- live */
  {
    id: "hole-scoring",
    label: "Hole-by-hole scoring, net and gross",
    status: "live",
    summary:
      "One scorer taps in each hole, or one per team in a scramble; net and gross are both kept for every player.",
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "game-library",
    // Closest to Pin has its own entry, and so do the Skins game's Greenie
    // and Sandie options (skins-greenie-sandie).
    label: "Nassau, Overall Match, skins, Best Score, Wolf, Bingo Bango Bongo, Longest Drive",
    status: "live",
    summary:
      "Run several games in one round, each with its own amount, netted into one number per player.",
    limits: [
      // APP_CHECK_1109 (2026-11-09, GoLo 1.2.2): source-checked, not owner
      // confirmed. Replaces "Without teams, a round takes two to four
      // players; a group of five or more plays as a scramble.", which the
      // side-game chooser (#224) carried from guide copy. lib/content/chooser.ts
      // finds this line by its opening words.
      "A round without teams (stroke play, match play or Stableford) takes two to four players; a group of five to twelve plays as a scramble.",
      "Birdie and eagle bounties are Skins settings (Birdie Skin, Eagle Skin), gross birdies only, no cap.",
      "No separate junk board: greenies and sandies are Skins settings, and barkies, poleys, snakes and arnies aren't scored.",
      "Longest Drive is played on one par 5 and doesn't record a measured distance.",
      "Wolf takes exactly four players, and the wolf rotates in player order; GoLo sets no tee order.",
      // From APP_CHECK_1030 (src/engines/nassau.js calculateNassauGroup).
      "Without teams, Nassau and the Overall Match are played head to head: with three or four players, every pair has its own match.",
      // App check 2026-10-31, golo `main` 2237c1d (GoLo 1.2.1):
      // src/engines/bingobangobongo.js calculateBBBPayouts nets each player's
      // points × value against an equal share of the total awarded, at any
      // group size. The engine can split a tied point, but the scoring screen
      // (src/pages/ScoringPage.jsx BBBPanel, src/store/roundStore.js flagBBB)
      // takes one winner per point, and an unmarked point isn't in the total.
      "Bingo Bango Bongo isn't settled head to head: each point's value goes to its winner and every player puts in an equal share of the total awarded, so 16 of 54 points at $1 in a foursome nets +$2.50.",
      "Each Bingo Bango Bongo point has one winner: the scorer can't split or carry a tied point, and a point left unmarked costs nobody anything. Handicap strokes do not affect these manually marked points.",
    ],
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "scramble",
    label: "Scramble with team handicaps",
    status: "live",
    summary:
      "Up to 12 players in 2 to 6 teams of up to four, one ball a team; Skins, Nassau, Best Score and Overall Match play team against team.",
    limits: [
      "Team handicaps follow the WHS percentages (30/20/10% for three players), or play Gross, or the organizer sets them.",
      "Teams of different sizes each use their own percentages, so an uneven split isn't fully evened out.",
      "Wolf and Bingo Bango Bongo aren't played in a scramble.",
      // APP_CHECK_1109: src/engines/betResults.js:309-320.
      "In a scramble, Closest to Pin and Longest Drive are still played player by player.",
      "No Texas scramble drive count and no shamble.",
    ],
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "team-play",
    label: "Team Play, two against two",
    status: "live",
    summary:
      "Four players in two fixed pairs; each team's better score on a hole counts, and Skins, Nassau, Best Score and the Overall Match play team against team.",
    limits: [
      "Exactly four players, two teams of two.",
      "Wolf isn't played in Team Play.",
    ],
    verified: APP_CHECK_1223,
  },
  {
    id: "round-formats",
    label: "Stroke play, match play and Stableford rounds",
    status: "live",
    summary:
      "Score a round as stroke play, match play or Stableford. In a match-play round between two sides, the scorer can mark a hole conceded.",
    limits: [
      "Concessions are for a match-play round between two players or two teams.",
      "A conceded hole counts in the Overall Match, Nassau and presses; Skins and Best Score use the scores entered.",
      "Whole holes only: there is no setting for conceding a single stroke.",
    ],
    verified: APP_CHECK_1223,
  },
  {
    id: "nine-hole-rounds",
    label: "Nine-hole rounds",
    status: "live",
    summary:
      "Play nine holes or eighteen; for nine holes GoLo halves the unrounded eighteen-hole handicap calculation, then rounds once.",
    limits: [
      "A nine-hole round plays holes 1 to 9 of the card; it can't score a course's back nine.",
      "This can differ from WHS Rule 6.1b: GoLo does not round half the index to a tenth first, and the front nine’s own ratings are not in the course data for an eighteen-hole course.",
      "Over nine holes a Nassau is one match, settled once, and Closest to Pin plays every par 3 on the card.",
    ],
    verified: APP_CHECK_1223,
  },
  {
    id: "overall-match-presses",
    label: "Presses on the Overall Match game",
    status: "live",
    summary:
      "A press can start once a side is 2 or more down, at two, three or four times the amount; two a round.",
    // The owner's "a side can press a press" (2026-10-29, #154 Q-b) isn't in
    // the code: every press hangs off the Overall Match, and a side qualifies
    // on the main match's standing, never on a press's (APP_CHECK_1029).
    limits: [
      "Entered by the scorer, never automatic.",
      "Nassau doesn't take presses.",
      "A press can't itself be pressed: a second press also needs a side 2 or more down in the main match.",
      // APP_CHECK_1103: a press is never retired, so the two are per round.
      "Two presses a round on the game, shared by every pairing; a decided press still counts, and a press can't be taken back.",
      "When a press starts, the original match either keeps running to the last hole or settles where it stands.",
      "A match settled that way keeps its result if a score is corrected later.",
    ],
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "handicap-strokes",
    label: "Handicap strokes by stroke index",
    status: "live",
    summary:
      "Index in, course handicap out for the group's tees, strokes placed by the card's stroke index.",
    limits: [
      "Everyone gets their full course handicap; no 90% or other allowance except a scramble's team handicap, and nobody plays off the low man.",
      "One set of tees per group.",
      "Net or Gross is set for the whole round; in a net round, Skins can be switched to Gross on its own.",
      "The organizer can correct an Index, the tees or the card after the start, until the round has a press, a match closed by one, or a locked settle-up.",
      // Owner-confirmed 2026-11-11 against the scoring engine of production
      // web build 1.2.2 (35) (golf-app src/engines/handicap.js:183): +1.5 on
      // par-72 tees rated 71.8 / Slope 131 gives +2, strokes back on stroke
      // index 18 and 17, gross 71 → net 73. Checked for a new 18-hole net
      // round with a complete stroke-index card; nine holes not stated.
      // Doesn't change `verified` (soleman23/golowebsite#283).
      "A plus Index is accepted: in an 18-hole net round, a plus course handicap adds strokes to the player's net score from stroke index 18, then 17, and so on.",
    ],
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "settle-up",
    label: "Netted settle-up and round history",
    status: "live",
    // The payment list is greedy: debtors and creditors are sorted biggest
    // first once, then both lists are walked, each payment settling the
    // smaller of the two balances, until every balance is zero. For n players
    // that never needs more than n − 1 payments, but it isn't always the
    // minimum: nets of +4, +3, −2, −2, −3 come out as 4 payments where 3
    // would do (the +3 and −3 can settle on their own).
    summary:
      "Every game netted into one number per player, then a short who-owes-whom list for the group; each round is saved.",
    limits: [
      "Each round settles on its own.",
      "For n players, never more than n − 1 settle-ups, but not always the fewest possible.",
      "GoLo never holds, moves or processes money.",
    ],
    verified: APP_CHECK_1223,
    roadmap: true,
    overclaims: [
      "fewest payments",
      "fewest settle-ups",
      "fewest possible settle-ups",
      "fewest transfers",
      "fewest possible payments",
      "fewest possible transfers",
      "fewest legible payments",
      "minimum number of payments",
      "minimal set of payments",
      "minimal set of transfers",
      "fewest number of payments",
      "fewest number of transfers",
      "fewest transactions",
      "minimum number of transfers",
      "minimum number of transactions",
      "as few payments as possible",
      "as few transfers as possible",
      "optimal set of payments",
      "optimal set of transfers",
      "smallest set of payments",
      "smallest set of transfers",
      "smallest number of payments",
      "smallest number of transfers",
    ],
  },
  {
    id: "closest-to-pin",
    label: "Closest to Pin",
    status: "live",
    summary:
      "The scorer marks the winner on each par 3 in the game (all of them, or the back nine's), and the amount is netted into the settle-up with every other game.",
    // A hole nobody wins is skipped (src/engines/ctp.js); the carry the owner
    // described on 2026-10-29 (#195) belongs to the Skins game's Greenie
    // option, not to this game (APP_CHECK_1029).
    limits: [
      "No measured distance is recorded.",
      "A hole nobody wins pays nothing; it doesn't carry.",
      "Par-to-win isn't checked in this game: the group decides before the scorer marks the winner. The Skins game's Greenie option does check it.",
    ],
    verified: APP_CHECK_1223,
    // These catch par-to-win presented as something GoLo's Closest to Pin
    // game checks. Copy about the Greenie option says "par or better" instead,
    // so it doesn't trip them.
    overclaims: [
      "enforces par",
      "enforces par-to-win",
      "checks par-to-win",
      "checks for par",
      "verifies par",
      "par-to-win check",
    ],
  },
  {
    id: "skins-greenie-sandie",
    label: "Greenie and Sandie skins",
    status: "live",
    summary:
      "Skins options: on a par 3, the closest tee shot wins a greenie if that player makes par or better, and an unclaimed greenie carries to the next par 3; every par-or-better sand save wins a sandie.",
    limits: [
      "The scorer flags the closest player and the players who were in a bunker; GoLo checks the par from the gross score.",
      "A greenie still carried after the last par 3 is lost.",
      "No barkies, poleys, snakes or arnies.",
    ],
    verified: APP_CHECK_1223,
  },
  {
    id: "live-skins",
    label: "Live skins and carries",
    status: "live",
    summary:
      "Skins and carries build hole by hole on the scoring screen and the live leaderboard.",
    verified: APP_CHECK_1223,
  },
  {
    id: "saved-groups",
    label: "Saved groups, teams included",
    status: "live",
    summary: "Save a regular group, teams and all, and load it next round.",
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "share-card",
    label: "Share card for the group chat",
    status: "live",
    summary:
      "One card with the course, the games, the results and who owes whom for the group's text thread, plus a text summary with the final standings to copy.",
    // App check 2026-11-09, golo `main` 398a08b2 (GoLo 1.2.2), read-only:
    // src/lib/receiptCard.js draws the course, date, games, up to six
    // settle-ups and highlights, no scores; formatRoundSummary is the text.
    // The owner's 2026-10-15 wording said "final scores".
    verified: APP_CHECK_1223,
    roadmap: true,
  },
  {
    id: "season-stats",
    label: "Season stats in the Locker",
    status: "live",
    // The owner's answer of 2026-10-15 listed a record per format and an
    // overall head-to-head record. Neither is in the app at 1.3.0, and a search
    // of 1.0.0, 1.2.1 and 1.2.2 found neither, so the code wins (APP_CHECK_1223).
    summary:
      "Season and all-time net, win rate and best round, and everyone you play with ranked by net.",
    limits: [
      "No handicap trend.",
      "No record per format and no head-to-head record.",
    ],
    verified: APP_CHECK_1223,
    roadmap: true,
    overclaims: [
      "record in each format",
      "record per format",
      "record against each",
      "head-to-head record",
    ],
  },
  {
    id: "live-follow",
    label: "Follow a round live",
    status: "live",
    summary:
      "Signed-in players can join a round and follow it live on their own phones.",
    limits: [
      "One scorer enters scores (one per team in a scramble).",
      "There's no public link for people outside the round.",
    ],
    verified: APP_CHECK_1223,
  },
  {
    id: "guests",
    label: "Guests without an account",
    status: "live",
    summary: "Add a guest with a name and an index; no account needed.",
    // golo main 2237c1d (1.2.1) SetupWizard.jsx incHdcp and the hdcp stepper:
    // a guest's index starts at 12 and moves in steps of 1.0 (2026-10-30).
    limits: ["A guest’s index is set with a stepper in whole numbers."],
    verified: APP_CHECK_1223,
  },
  {
    id: "notifications",
    label: "Round notifications",
    status: "live",
    summary:
      "Live scoring, round activity, finished rounds, side-game terms, settle-up requests and crew, each with its own switch.",
    limits: ["Invites to a round always arrive."],
    verified: APP_CHECK_1223,
  },
  {
    id: "payment-handle",
    label: "Venmo handle at settle-up",
    status: "live",
    summary:
      "A player can save a Venmo handle; whoever owes them sees a link to that Venmo profile on the payments screen, with the amount to copy.",
    limits: ["GoLo never sends or receives money, and doesn't fill in the payment."],
    // App check 2026-11-09, golo `main` 398a08b2 (GoLo 1.2.2), read-only:
    // src/pages/PaymentsPage.jsx (Open Venmo, Copy amount and note, for a
    // recipient with a GoLo account) and src/lib/venmo.js. The owner's
    // 2026-10-15 wording ("shown to the group at settle-up") overstated it:
    // the handle isn't on the Settle Up screen.
    verified: APP_CHECK_1223,
  },
  {
    id: "course-data",
    label: "Course database",
    status: "live",
    summary:
      "Pars, ratings, slopes and stroke index load from the course and tees you pick.",
    limits: ["No GPS yardages."],
    // The /how-it-works round picked Tetherow's Tan tees through 0.6.2's UI.
    verified: APP_CHECK_1223,
  },
  {
    id: "web-app",
    label: "Runs in a browser",
    status: "live",
    summary:
      "GoLo runs in a phone browser, iPhone included, with the same account as the iPhone and Android apps.",
    verified: OWNER_1026,
  },
  {
    id: "android-app",
    label: "Android app on Google Play",
    status: "live",
    summary: "The Android app, on Google Play.",
    verified: OWNER_1026,
    roadmap: true,
  },

  /* ---------------------------------------------------------- testing */
  {
    id: "ios-app",
    label: "iPhone app on the App Store",
    // Follows siteConfig.iosLive; see the note at the top of the file. While
    // that's false it stays off the /features columns: neither "in testing
    // with real groups" nor "on the list, not built" would be true of it.
    status: siteConfig.iosLive ? "live" : "testing",
    summary:
      // claim-ok: the listing is public (STORE_CHECK_1223)
      "The iPhone app, on the App Store. It needs iOS 16.4 or later.",
    verified: STORE_CHECK_1223,
    roadmap: siteConfig.iosLive,
    // Only this capability may be excused by "coming soon" / "coming to"
    // (scripts/check-content.mjs): it is built, and only a listing decides it.
    statusPhrases: ["coming soon", "coming to"],
    claimPhrases: [
      "iphone app",
      "ios app",
      "app for iphone",
      "on the app store",
      "in the app store",
      "from the app store",
      "download on the app store",
      "on iphone and android",
      "on iphone & android",
    ],
  },
  {
    id: "dead-spot-sync",
    label: "Scoring through dead spots",
    status: "testing",
    summary:
      "Scores stay on the phone with no signal and sync to the group when it returns.",
    verified: SITE_COPY_1015,
    roadmap: true,
    claimPhrases: [
      "works offline",
      "works with no signal",
      "works without signal",
      "works in dead spots",
    ],
  },

  /* ---------------------------------------------------------- planned */
  {
    id: "self-scoring",
    label: "Everyone entering their own scores",
    status: "planned",
    summary: "Each player enters their own scores instead of one scorer.",
    verified: APP_CHECK_1223,
    roadmap: true,
    claimPhrases: [
      "enter their own scores",
      "entering their own scores",
      "enters their own scores",
      "own scores",
    ],
  },
  {
    id: "trip-tally",
    label: "Multi-day trip tallies",
    status: "planned",
    summary: "One running tally across a trip's rounds, settled once.",
    verified: APP_CHECK_1223,
    roadmap: true,
    claimPhrases: [
      "trip mode",
      "trip tally",
      "trip total",
      "trip ledger",
      "ledger across",
      "across every round",
      "across rounds",
    ],
  },
  {
    id: "watch-app",
    label: "Watch app",
    status: "planned",
    summary: "Scoring from a watch.",
    verified: SITE_COPY_1015,
    roadmap: true,
    claimPhrases: ["watch app", "apple watch", "on your watch"],
  },
  {
    id: "auto-press",
    label: "Automatic presses",
    status: "planned",
    summary: "Presses that open on their own at 2 down.",
    verified: APP_CHECK_1223,
    claimPhrases: [
      "auto-press",
      "auto press",
      "automatic press",
      "presses automatically",
    ],
  },
  {
    id: "nassau-presses",
    label: "Presses on a Nassau",
    status: "planned",
    summary: "Presses on the Nassau game itself.",
    verified: APP_CHECK_1223,
    claimPhrases: [
      "press on a nassau",
      "presses on a nassau",
      "press the nassau",
      "nassau press",
    ],
  },
  {
    id: "handicap-allowances",
    label: "Handicap allowances",
    status: "planned",
    summary: "Percentage allowances such as 90%, and playing off the low man.",
    verified: APP_CHECK_1223,
    claimPhrases: ["90%", "95%", "low man", "allowance"],
  },
  {
    id: "mixed-tees",
    label: "Different tees per player",
    status: "planned",
    summary: "Players in one group on different tees.",
    verified: APP_CHECK_1223,
    claimPhrases: [
      "tees per player",
      "tee per player",
      "mixed tees",
      "players on different tees",
    ],
  },
  {
    id: "quota",
    label: "Quota game",
    status: "planned",
    summary: "A points quota game.",
    verified: APP_CHECK_1223,
    claimPhrases: ["quota"],
  },

  /* ------------------------------------------------------ not offered */
  {
    id: "gps-yardages",
    label: "GPS yardages",
    status: "not-offered",
    summary: "Cut. Not in the app and not on the list.",
    verified: OWNER_1015,
    claimPhrases: ["gps", "yardages"],
  },
  {
    id: "public-live-link",
    label: "Public live link",
    status: "not-offered",
    summary: "A link anyone outside the round can open to follow it.",
    verified: OWNER_1015,
    claimPhrases: ["live link", "public link", "share the link"],
  },
  {
    id: "junk-board",
    label: "Junk board",
    status: "not-offered",
    summary:
      "A separate board of junk side points (barkies, poleys, snakes, arnies). Greenies and sandies are Skins options, not a junk board.",
    verified: APP_CHECK_1223,
    // Golf copy may still explain junk; these catch a junk board presented as
    // something GoLo has (soleman23/golowebsite#172). "log a sandie" came out
    // in #200: the scorer does flag sandies, as a Skins option.
    claimPhrases: [
      // Any "junk" in product copy (education files only count strings that
      // name GoLo or the app); the rest catch the items by name.
      "junk",
      "log a barkie",
    ],
  },
  {
    id: "skins-validation",
    label: "Skins validation rules",
    status: "not-offered",
    summary:
      "House rules that carried skins only count on a birdie, a par minimum or a two-putt.",
    limits: [
      "The Greenie and Sandie options need par or better to pay; that's part of those skins, not a rule on carried skins.",
    ],
    verified: APP_CHECK_1223,
    // The guide can explain validation as golf; these catch it presented as
    // something GoLo applies (soleman23/golowebsite#176).
    claimPhrases: ["every validation", "validation rule", "tracks validation", "applies validation"],
  },
  {
    id: "distance-logging",
    label: "Distance logging",
    status: "not-offered",
    summary:
      "Recording the measured distance for Closest to Pin or Longest Drive.",
    verified: APP_CHECK_1223,
    claimPhrases: [
      "log the distance",
      "log the yardage",
      "log it in the app",
      "logs the distance",
      "record the distance",
    ],
  },
  {
    id: "rules-rulings",
    label: "Rules of Golf rulings",
    status: "not-offered",
    summary:
      "Deciding a Rules of Golf question: which Rule applies, what relief there is, what the penalty is. GoLo counts the strokes the scorer enters, penalty strokes included, and decides none of it.",
    // The owner, in chat on 2026-11-07 (#242), for the /rules closing band
    // (lib/content/rules/copy.ts rulesFinalCta). Spec §1 and RULES-015 keep a
    // ruling engine out of the site's plans as well.
    verified: { by: "owner", date: "2026-11-07" },
    // Rule titles name rulings by referees and Committees ("Rulings by
    // Referee and Committee"), so a bare "ruling" isn't a claim. These catch
    // GoLo presented as the one making or applying them.
    claimPhrases: [
      "make ruling",
      "makes ruling",
      "making ruling",
      "give ruling",
      "gives ruling",
      "ruling engine",
      "rules engine",
      "apply the rules",
      "applies the rules",
      "applying the rules",
      "enforce the rules",
      "enforces the rules",
    ],
  },
] as const satisfies readonly Capability[];

export type CapabilityId = (typeof capabilities)[number]["id"];

export function capability(id: CapabilityId): Capability {
  // Every CapabilityId is in the list, so this can't miss.
  return capabilities.find((c) => c.id === id) as Capability;
}

/** Capabilities with a given status, in registry order. */
export function capabilitiesWithStatus(
  status: CapabilityStatus,
): readonly Capability[] {
  return capabilities.filter((c) => c.status === status);
}
