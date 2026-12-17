/**
 * Public pages the browser suite opens. scripts/check-browser-routes.mjs
 * compares this file with app/**\/page.tsx, so a new page fails lint until it
 * is added here and a spec actually visits it.
 *
 * Dynamic routes are sampled, not enumerated. The sample has to be a path a
 * spec already loads.
 */

export const establishedPages = [
  '/',
  '/games',
  '/games/nassau',
  '/blog',
  '/blog/who-pays-first',
  '/privacy',
  '/cookies',
  '/faq',
  '/glossary',
  '/rules',
  '/games/chooser',
] as const;

/** Pages added after the first suite. `heading` is a stable part of the h1. */
export const addedPages = [
  { path: '/features', heading: 'A scorecard that does the arithmetic' },
  { path: '/how-it-works', heading: 'One round, from the parking lot to settled up.' },
  { path: '/contact', heading: 'Talk to the people who built it.' },
  { path: '/about', heading: 'A scorekeeper for the games your group already plays.' },
  { path: '/terms', heading: 'Terms of Service' },
  { path: '/delete-account', heading: 'Delete your account' },
  { path: '/acceptable-use', heading: 'Acceptable Use Policy' },
] as const;

/** Pattern from the app directory, then one real slug the suite loads. */
export const dynamicSamples: Record<string, string> = {
  '/games/[slug]': '/games/nassau',
  '/blog/[slug]': '/blog/who-pays-first',
};
