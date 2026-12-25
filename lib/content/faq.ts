/**
 * /faq content: categories, each holding questions with stable ids so
 * individual answers can be deep-linked (/faq#q-settle).
 *
 * This file is the single source of FAQ copy. The home page's short list is
 * the same six as the "most asked" panel and is re-exported from here through
 * home.ts — an answer is never written down twice.
 *
 * Three answers deviate from the design handoff because the handoff copy
 * contradicted the shipped privacy policy or pointed at a route that doesn't
 * exist. Each one is flagged inline. The policy wins.
 */

import { siteConfig } from "@/lib/siteConfig";
import { capability } from "./capabilities";

export type FaqItem = {
  /** Anchor id — the whole point of this page. `/faq#q-settle` opens this one. */
  id: string;
  q: string;
  a: string;
  /** Uppercase tag on the callout under the answer, e.g. "STATUS". */
  noteTag?: string;
  note?: string;
  link?: { label: string; href: string };
};

export type FaqCategory = {
  id: string;
  /**
   * Short form for the rail chip below 1100px, in sentence case like `label`;
   * the chip shows it in capitals with CSS. It's also the chip's accessible
   * name there (the full label is display: none), read in this sentence case
   * rather than the capitals, so it has to stand on its own.
   */
  short: string;
  label: string;
  blurb: string;
  items: FaqItem[];
};

export const faqCategories: FaqCategory[] = [
  {
    id: "starting",
    short: "Getting started",
    label: "Getting started",
    blurb: "Where GoLo is today, and what the first round looks like.",
    items: [
      // Follows the ios-app entry in capabilities.ts (and so
      // siteConfig.iosLive), like q-devices below.
      capability("ios-app").status === "live"
        ? {
            id: "q-available",
            q: "Is GoLo available yet?",
            // claim-ok: only once the ios-app entry is live
            a: "Yes. GoLo is on the US App Store for iPhone (iOS 16.4 or later) and on Google Play for Android. It also runs in any phone browser, with the same account. The store links are on the home page.",
            link: { label: "GET THE APP →", href: "/#get" },
          }
        : {
            id: "q-available",
            q: "Is GoLo available yet?",
            a: "Yes, on Android: GoLo is on Google Play. The iPhone app is coming to the App Store. Until it’s out, iPhone owners can use GoLo in Safari, with the same account. Both links are on the home page.",
            link: { label: "GET THE APP →", href: "/#get" },
            noteTag: "STATUS",
            note: "Android: on Google Play. iPhone: coming soon to the App Store; the web app works today.",
          },
      {
        id: "q-everyone",
        q: "Do all four of us need the app?",
        a: "No. One person keeps the card and the rest just play. Anyone signed in can join the round and follow it live on their own phone, and the share card sends the games, the results and who owes whom to the group chat.",
        link: { label: "WHERE TO GET IT, AND WHO NEEDS IT →", href: "/blog/golo-on-the-app-store" },
      },
      {
        id: "q-start-round",
        q: "How do I start a round?",
        a: "Pick the course, pick the tees, add your players, stack the games you’re playing, and tee off. Setup is five short steps and takes about as long as loading the cart.",
      },
      {
        id: "q-need-first-tee",
        q: "What do I need before the first tee?",
        a: "Names and — if you’re playing net — handicap indexes. Everything else (course, tees, stroke index) comes from the course you pick. You can add a player after the round starts, too.",
      },
    ],
  },
  {
    id: "scoring",
    short: "Scoring & games",
    label: "Scoring & the games",
    blurb:
      "Stacking formats, entering scores, and fixing the ones you got wrong.",
    items: [
      {
        id: "q-which-games",
        q: "Which games can I run at once?",
        a: "Stack as many as you want in one round: Skins, Nassau, Overall Match, Best Score, Wolf, Bingo Bango Bongo, Closest to Pin and Longest Drive, with birdie, eagle, greenie and sandie skins as Skins settings. Each is scored on its own, then netted into a single number per player at the end. Play the round as a scramble and they run team against team, without Wolf or Bingo Bango Bongo.",
        link: { label: "SEE ALL THE GAMES →", href: "/games" },
      },
      {
        id: "q-hole-by-hole",
        q: "Do I have to enter scores hole by hole?",
        a: "That’s the fast path — one tap per player as you walk off the green, and every game updates instantly. If you got busy, you can back-fill a hole or three later without losing anything.",
      },
      {
        id: "q-fix-score",
        q: "Can I fix a score after the hole?",
        a: "Yes. Tap any hole, change the number, and the totals, games and presses recalculate. Everyone in the round sees the correction, so nobody is arguing from an old screen. One exception: a match you closed when you pressed keeps the amount it settled at.",
      },
      {
        id: "q-pickup",
        q: "What if somebody picks up and never holes out?",
        a: "Record their maximum for the hole — whatever the group agreed, usually net double bogey (the handicap system’s cap) or double par. Net scoring stays honest and the hole still counts in the games that need a number.",
      },
    ],
  },
  {
    id: "handicaps",
    short: "Handicaps",
    label: "Handicaps & fairness",
    blurb:
      "How strokes get allocated so a 20 and a 5 can play the same side games.",
    items: [
      {
        id: "q-handicaps",
        q: "Does it handle handicaps?",
        a: "Yes — enter each player’s index once and GoLo allocates strokes hole by hole using the course stroke index. Net and gross are both always live, so a 20-handicap and a 5 can play the same game fairly.",
      },
      {
        id: "q-gross-only",
        q: "Can we just play gross?",
        a: "Sure. Set the round to Gross and nobody gets strokes in any game. In a net round, Skins has its own Net or Gross setting, so gross skins can sit beside a net Nassau. Every other game follows the round.",
      },
      {
        id: "q-no-index",
        q: "What if someone doesn’t know their index?",
        a: "Put in an honest estimate and move on, or play the round gross. The organizer can change an index mid-round, and the strokes are dealt again on every hole already played. That stops once there’s a press, a match closed by one, or a locked settle-up, so have the “he’s not a 12” conversation early.",
      },
    ],
  },
  {
    id: "bets",
    short: "Side games & settling up",
    label: "Side games and settling up",
    blurb:
      "What GoLo does with the money question: the math, and nothing else.",
    items: [
      {
        id: "q-settle",
        q: "How does the settle-up work?",
        a: "When the last putt drops, GoLo totals every game, figures out who’s up and who’s down, and reduces it to a short who-owes-whom list for the group. Nobody settles game by game — each player sees who they owe, or who owes them.",
      },
      {
        id: "q-gambling",
        q: "Does GoLo handle money?",
        a: "No. GoLo is a scorekeeper for your group's side games. It never holds or moves money; it does the math and shows who owes whom. Your group settles up outside the app. Keep it friendly and play your local rules.",
        // /terms stays unlinked until it clears legal review, same rule the
        // footer follows. The answer reads fine without the link.
        ...(siteConfig.termsPublished
          ? { link: { label: "READ THE TERMS →", href: "/terms" } }
          : {}),
      },
      {
        id: "q-money-move",
        q: "Does money actually move through GoLo?",
        a: "Never. The settlement screen is a scoreboard, not a wallet — we don’t touch cards, balances or transfers. If you save a Venmo handle, a player who owes you sees a link to your Venmo profile on the payments screen; GoLo never sends the payment.",
      },
      {
        id: "q-dispute",
        q: "What if someone disputes the tally?",
        a: "Open the hole-by-hole ledger. Every skin, press and stroke is shown with the hole it came from, so the argument ends in about nine seconds.",
      },
      {
        id: "q-stakes",
        q: "Can we set a different amount per game?",
        a: "Yes — each game has its own amount, so a $5 Nassau and $2 skins live in the same round. Change them any time before the first tee shot.",
      },
    ],
  },
  {
    id: "trips",
    short: "Trips",
    label: "Trips & multi-day rounds",
    blurb: "What works across several rounds today, and what isn’t built yet.",
    // A tally across rounds is "Multi-day trip tallies" on the /features
    // roadmap: not built. Each round settles on its own (GoLo 0.6.2, checked in
    // soleman23/golowebsite#27). Don't describe a trip mode until it ships.
    items: [
      {
        id: "q-trips",
        q: "What about multi-day trips?",
        a: "Today each round settles on its own. A running tally across a trip’s rounds is on the list, not built. Until it is, settle each round in the app, or write down each player’s number after every round and net the totals once on the last day.",
        link: { label: "NETTING A 36-HOLE DAY AT BANDON →", href: "/blog/bandon#one-number" },
      },
      {
        id: "q-roster",
        q: "Can the group change from day to day?",
        a: "Yes. Each round has its own roster, so someone who only plays Thursday is only in Thursday’s round and Thursday’s settle-up.",
      },
      {
        id: "q-games-per-day",
        q: "Can we run different games each day?",
        a: "Yes. Every round is set up on its own, so Tuesday can be a Nassau and Wednesday can be Skins and Best Score. Each round nets its own games; adding the days together is the trip tally that isn’t built yet.",
      },
    ],
  },
  {
    id: "pricing",
    short: "Pricing",
    label: "Pricing & billing",
    blurb: "The honest answer: we haven’t set it.",
    items: [
      {
        id: "q-cost",
        q: "What will GoLo cost?",
        a: "We haven’t set pricing, so there’s nothing to buy and no plan to compare yet. When we decide, it gets announced here and on the home page before anyone is asked for a dollar.",
        noteTag: "NO PRICING YET",
        note: "No plans, no tiers, no trial — nothing is for sale today.",
      },
      {
        id: "q-subscription",
        q: "Is there a subscription?",
        a: "Not today. There’s nothing to subscribe to, and no free-trial clock running in the background.",
      },
      {
        id: "q-card",
        q: "Do I have to enter a card?",
        a: "No. GoLo doesn’t collect or store payment card information at all — not for the app, and not for anything your group settles between themselves.",
      },
    ],
  },
  {
    id: "account",
    short: "Account & privacy",
    label: "Account, privacy & your data",
    blurb: "What we collect, what we don’t, and how to leave.",
    items: [
      {
        id: "q-collect",
        q: "What data do you collect?",
        // Handoff copy claimed "no analytics vendor — we don't even collect
        // crash telemetry". /privacy §1 and §4 say the opposite (analytics,
        // logging and crash-reporting providers). Corrected to the policy.
        a: "Your account basics, the scores you enter, an optional photo, and location only while you’re searching for a course. No ads, no data brokers, nothing sold. We do use hosting, analytics and crash-reporting providers to keep the app running — the privacy policy says what each kind gets.",
        link: { label: "READ THE PRIVACY POLICY →", href: "/privacy" },
      },
      {
        id: "q-sell",
        q: "Do you sell my data or run ads?",
        a: "No, and no. GoLo shows no ads, sends no marketing pushes, and never sells personal information. Notifications cover live scoring, round activity, finished rounds, side-game terms, settle-up requests and your crew, each with its own switch. Invites to a round always arrive.",
      },
      {
        id: "q-delete",
        q: "How do I delete my account?",
        a: `You → Account → Delete Account, in the app. Locked out? Email ${siteConfig.supportEmail} and we’ll verify the account and handle the request. Active systems are cleared within 30 days; shared rounds remain de-identified for the other players and backups age out within 90 days.`,
        link: { label: "OPEN THE DELETION GUIDE →", href: "/delete-account" },
      },
      {
        id: "q-shared-rounds",
        q: "What happens to rounds I played with other people?",
        a: "They stay, because they’re your partners’ history too — but your name becomes “Former player” and your email, phone and photo come off. Their leaderboards stay intact; you disappear from them.",
      },
      {
        id: "q-location",
        q: "Are you tracking my location around the course?",
        a: "No. Location is used only in the moment you search for a course, so nearby ones sort to the top. It’s never attached to the round — the round records the course you picked.",
      },
    ],
  },
  {
    id: "offline",
    short: "Offline & battery",
    label: "Offline, signal & battery",
    blurb: "What happens on the back nine where there are no bars.",
    items: [
      {
        id: "q-offline",
        q: "Does it work with no signal?",
        a: "That’s the bar we’re building to: scoring stays on your phone and syncs to the group the moment signal comes back. Dead-spot behavior is one of the things we’re hammering on in testing right now.",
      },
      {
        id: "q-battery",
        q: "Will it drain my battery over 18 holes?",
        a: "It shouldn’t — there’s no continuous GPS tracking and no map running in the background. Location gets used once, when you search for the course, and then it’s done.",
      },
      {
        id: "q-devices",
        q: "Can I use it on a tablet or a cart screen?",
        // Follows the ios-app entry in capabilities.ts, which follows
        // siteConfig.iosLive.
        a:
          capability("ios-app").status === "live"
            ? // claim-ok: only once the ios-app entry is live
              "GoLo is built for iPhone and Android phones, thumb-first. Tablets and cart screens aren’t what we design against, so we don’t promise how it looks on one."
            : "GoLo is built for phones, thumb-first: the Android app, or the web app in any phone browser while the iPhone app is coming to the App Store. The web app opens on a tablet too, but tablets and cart screens aren’t what we design against, so we don’t promise how it looks on one.",
      },
    ],
  },
  {
    id: "trouble",
    short: "Troubleshooting",
    label: "Troubleshooting",
    blurb: "When it looks wrong, start here.",
    items: [
      {
        id: "q-not-syncing",
        q: "Scores aren’t showing up for the rest of the group.",
        a: "Usually signal. Refresh the round; the host device is the source of truth and will push the latest state. If it’s still stale after a refresh, send us the round name and roughly when it happened.",
      },
      {
        id: "q-wrong-course",
        q: "I picked the wrong course or the wrong tees.",
        a: "The organizer can change it in Setup during the round. Pars and stroke index reload from the right card, and the net scores and games recalculate. Once there’s a press, a match closed by one, or a locked settle-up, the tees and the card can’t change for that round, so check them before anyone presses.",
      },
      {
        id: "q-bug",
        q: "Something’s broken. What do you need from me?",
        // Handoff copy hardcoded support@gologolf.app; the address of record
        // lives in siteConfig.
        a: `Email ${siteConfig.supportEmail} with the round name, roughly what time it happened, and what you expected to see. A screenshot of the scorecard makes it about five times faster to fix.`,
        link: { label: "GET IN TOUCH →", href: "/contact" },
      },
    ],
  },
];

/** Ids of the six in the "most asked" panel, in the order they're shown. */
export const mostAskedFaqIds = [
  "q-handicaps",
  "q-which-games",
  "q-settle",
  "q-gambling",
  "q-everyone",
  "q-trips",
] as const;

/** Every question on the page, in reading order. Drives the count and the JSON-LD. */
export const faqItems: FaqItem[] = faqCategories.flatMap((c) => c.items);

export function findFaqItem(id: string): FaqItem | undefined {
  return faqItems.find((item) => item.id === id);
}

/**
 * The six most-asked, resolved. Also what the home page shows — see home.ts.
 * Filtered rather than asserted so a renamed id degrades to a shorter list
 * instead of an undefined blowing up at render.
 */
export const mostAskedFaqs: FaqItem[] = mostAskedFaqIds
  .map((id) => findFaqItem(id))
  .filter((item): item is FaqItem => Boolean(item));

/** Hero meta line: "33 questions · 9 categories". Never hand-typed. */
export const faqCountLine = `${faqItems.length} questions · ${faqCategories.length} categories`;

/**
 * Hero status pill. The page renders it only while the iPhone app isn't out
 * (siteConfig.iosLive is false).
 */
export const faqPrelaunchStatus = "On Google Play · iPhone app coming soon";

export type FaqReadNext = {
  label: string;
  blurb: string;
  cta: string;
  href: string;
};

export const faqKeepReading: FaqReadNext[] = [
  {
    label: "Features",
    blurb:
      "Round setup, live scoring, presses, handicaps and the settle-up — what the app actually does today.",
    cta: "SEE THE FEATURES",
    href: "/features",
  },
  {
    label: "The games",
    blurb:
      "Skins, Nassau, Wolf, Bingo Bango Bongo — every format and how it scores.",
    cta: "BROWSE THE GAMES",
    href: "/games",
  },
  {
    label: "Blog",
    blurb:
      "Game rules, settling etiquette, trip structures, and honest notes from building GoLo.",
    cta: "READ THE BLOG",
    href: "/blog",
  },
];
