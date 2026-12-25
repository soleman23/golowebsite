# GoLo Golf: entity reference and launch checklist

"GoLo" collides with GOLO (the diet company), a GOLO dice game and GOLO putters. Search engines and AI systems tell entities apart by consistent names, descriptions and links to official profiles. This file holds the wording every profile should use, the list of profiles, and the launch-day steps that change what the site says about availability.

## Names

- **GoLo Golf**: the company and the website. Use it for the Organization and WebSite in structured data, `og:site_name`, profile names, directory listings and press mentions.
- **GoLo Golf LLC**: the legal name. Use it only where a legal name is asked for.
- **GoLo**: the app. Use it in copy about what the app does ("GoLo nets every game…") and as the SoftwareApplication's name.
- Never "Golo", "GOLO" or "Go-Lo".

## Description

Use this wording everywhere a profile or listing asks for a description. It matches `lib/content/capabilities.ts`, so it changes only when that file does.

**Long (about 60 words):**

> GoLo Golf makes GoLo, a golf scorekeeping app for groups that play side games. One phone keeps the card; GoLo runs Nassau, skins, Wolf and the rest, applies handicap strokes, and works out who owes whom in a short list of payments. It does not hold, move or process money. GoLo Golf LLC is based in Bend, Oregon.

**Short (under 160 characters):**

> GoLo is a golf scorekeeping app that runs side games, applies handicaps and works out who owes whom. It never holds or moves money.

Where a profile has a status field, GoLo is released: on the web, on Google Play (2026-10-26) and on the US App Store (2026-12-23). Don't describe a feature the registry doesn't list as live, and don't give user counts, round counts or ratings unless there's a record behind them.

## Profiles

`sameAs` in `lib/siteConfig.ts` feeds the Organization's structured data: the company's own profiles, live and official, nothing else. The App Store and Google Play listings describe the app, not the company, so they belong to the home page's `SoftwareApplication` node instead. That node picks them up on its own: Google Play from `siteConfig.googlePlayUrl` (live), the App Store from `siteConfig.appStoreUrl` while `siteConfig.iosLive` is true (live).

| Profile | URL | Status | In `sameAs` |
|---|---|---|---|
| Instagram | https://www.instagram.com/gologolfapp/ | Live | Yes |
| Apple App Store | https://apps.apple.com/us/app/golo-golf-skins-side-games/id6827364597 | Live since 2026-12-23 (US) | No: on the SoftwareApplication (`siteConfig.appStoreUrl`) |
| Google Play | https://play.google.com/store/apps/details?id=golf.golo.app | Live since 2026-10-26 | No: on the SoftwareApplication (`siteConfig.googlePlayUrl`) |
| Product Hunt | — | Optional, at launch | Only if a listing is made |
| Other social accounts | — | Only if someone will actually post there | Only when live |

Use this file's description for every profile, link back to https://www.golo.golf, and use the logo at `/images/brand/golo-logo-600.png`.

**Not wanted:** paid directory listings, link exchanges, review swaps, posts under personas, and accounts nobody maintains. An empty profile is a weaker signal than none.

## Launch-day checklist

**Split launch (2026-10-26):** Android went live on Google Play before iOS. The
download row, CTA labels, closing-band copy, FAQ availability answers, `/about`
status and the home `SoftwareApplication` were moved off `appLive` and onto the
`android-app` / `ios-app` capabilities, so the steps
below describe only what `appLive` still controls. **App Store (2026-12-23):** `iosLive` is true and both listings are in
`lib/siteConfig.ts`. Neither `NEXT_PUBLIC_APP_STORE_URL` nor
`NEXT_PUBLIC_GOOGLE_PLAY_URL` is read any more, so hPanel needs no change.

`NEXT_PUBLIC_*` values are inlined at build time. In hPanel, **Apply changes** immediately redeploys whatever `main` is at that moment. A merge to `main` also deploys on its own, a few minutes later, with the flags as they were.

What's left is `NEXT_PUBLIC_APP_LIVE`, the switch for final pricing and approved Terms:

1. **Preconditions.**
   - The price is decided. Today it's free, with no ads and no in-app purchases, and /features says so. The FAQ still says pricing isn't set.
   - The Terms are approved or replaced by counsel. README and `app/(content)/terms/page.tsx` make this a condition of setting `NEXT_PUBLIC_APP_LIVE=true`.
2. **Merge any copy change first.** It deploys with `appLive` still false, so gate it on `siteConfig.appLive`. If something can't be gated, run Apply as soon as the merge deploy finishes, so the ungated copy isn't live alone for long.
3. **Set the environment in hPanel** (Websites → golo.golf → Environment variables), then Apply once with all of these set:
   - `NEXT_PUBLIC_APP_LIVE=true`
   - `NEXT_PUBLIC_TERMS_PUBLISHED=true`, if the approved Terms go public at the same time. This links /terms, indexes it and adds it to the sitemap.
4. **What changes on its own** when `appLive` is true. Check each on the live site:
   - **/features:** the "FREE · NO ADS" pill, the pricing note (`#pricing`) and the "Where do I get it, and what does it cost?" quick answer disappear.
   - **Home:** the "What it costs" link under the FAQ disappears, and the `SoftwareApplication` offer's URL becomes `/features` instead of `/features#pricing`.
   - **/blog:** the status pill disappears.
   - **Not driven by `appLive`:** the store buttons, the "Get the app" labels, the closing band, the FAQ's availability answers, `capabilities.ts` and the `SoftwareApplication`'s platforms and store listings. Android's are on in code; the iPhone's follow `siteConfig.iosLive`.
5. **What doesn't change on its own.** Once the price is decided, even if it stays free, update the FAQ's pricing answers (`lib/content/faq.ts`): they say "We haven’t set pricing" and don't follow `appLive`. The flag also takes the price off /features while the home offer links there, so state the decided price on /features in the same change. If the price isn't free, also update `pricing` in `lib/content/features.ts` (`/index.md` prints it whatever the flag says), the home `offers` block, which states a price of 0, and `/blog/golo-on-the-app-store`. Don't add `aggregateRating` until real ratings exist.
6. **The waiting list.** The owner said on 2026-12-24 that nobody had signed up for a launch text. `docs/seo-reports/2026-11.md` § 6 counts one phone lead that wasn't matched to a test, on 2026-10-15, so the owner should confirm it isn't owed one.
7. **Afterwards:**
   - Run `npm run lint:content` with `NEXT_PUBLIC_APP_LIVE=true`. It should pass.
   - Ask the owner before requesting indexing of `/` in Search Console.
   - The Instagram bio link and the launch post (`/blog/golo-on-the-app-store`) were done for the iPhone launch.
