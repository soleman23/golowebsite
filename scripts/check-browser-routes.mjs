#!/usr/bin/env node
/**
 * Fails when a public page.tsx is missing from tests/browser/routes.ts, or
 * when that list names a path the app does not have. The specs import the
 * same lists, so the check is also that those imports are still wired.
 *
 * Route groups such as (content) are not part of the URL. Dynamic segments
 * need one sample that a spec already opens.
 *
 * route.ts handlers are not pages: /api, /mcp, robots.txt, the sitemap,
 * the blog feed, and the markdown/llms responses. They are not opened here.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const routesSource = readFileSync(join(root, "tests/browser/routes.ts"), "utf8");

function quotedIn(exportName) {
  const at = routesSource.indexOf(`export const ${exportName}`);
  if (at === -1) throw new Error(`tests/browser/routes.ts: missing export ${exportName}`);
  const next = routesSource.indexOf("\nexport ", at + 1);
  const body = routesSource.slice(at, next === -1 ? undefined : next);
  return [...body.matchAll(/['"]([^'"]+)['"]/g)].map((match) => match[1]);
}

function walk(dir, parts, found) {
  for (const name of readdirSync(dir)) {
    if (name === "api" || name.startsWith("_")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      const segment = name.startsWith("(") && name.endsWith(")") ? null : name;
      walk(path, segment ? [...parts, segment] : parts, found);
      continue;
    }
    if (name !== "page.tsx") continue;
    const url = `/${parts.join("/")}` || "/";
    const normalized = url.length > 1 ? url.replace(/\/$/, "") : url;
    (normalized.includes("[") ? found.dynamic : found.static).add(normalized);
  }
}

const found = { static: new Set(), dynamic: new Set() };
walk(join(root, "app"), [], found);

const established = quotedIn("establishedPages").filter((value) => value.startsWith("/"));
const added = quotedIn("addedPages").filter((value) => value.startsWith("/"));
const listed = new Set([...established, ...added]);
const sampleEntries = quotedIn("dynamicSamples");
const samples = new Map();
for (let i = 0; i < sampleEntries.length; i += 2) samples.set(sampleEntries[i], sampleEntries[i + 1]);

const problems = [];
for (const route of found.static) {
  if (!listed.has(route)) problems.push(`public page ${route} is not in tests/browser/routes.ts`);
}
for (const pattern of found.dynamic) {
  const sample = samples.get(pattern);
  if (!sample) problems.push(`dynamic page ${pattern} has no sample in dynamicSamples`);
  else if (!listed.has(sample)) problems.push(`sample ${sample} for ${pattern} is not opened by a spec list`);
}
for (const route of listed) {
  if (found.static.has(route) || [...samples.values()].includes(route)) continue;
  problems.push(`${route} is listed for browser coverage but is not a public page or a dynamic sample`);
}
for (const pattern of samples.keys()) {
  if (!found.dynamic.has(pattern)) problems.push(`dynamic sample ${pattern} does not match a page.tsx route`);
}

const specs = ["journeys.spec.ts", "pages.spec.ts", "errors.spec.ts", "chips.spec.ts"]
  .map((name) => readFileSync(join(root, "tests/browser", name), "utf8"))
  .join("\n");
if (!specs.includes("establishedPages")) problems.push("no browser spec imports establishedPages");
if (!specs.includes("addedPages")) problems.push("no browser spec imports addedPages");

if (problems.length) {
  console.error("Browser route coverage is out of date:");
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log(`Browser routes: ${found.static.size} static pages, ${found.dynamic.size} dynamic samples.`);
