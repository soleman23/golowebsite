#!/usr/bin/env node
/**
 * Checks scripts/testing-summary.mjs, which turns the owner's private round
 * log into the public summary (soleman23/golowebsite#276). `npm run
 * test:testing-summary` runs this and `npm test` includes it.
 *
 * Hermetic. Every row here is made up to exercise the script and lives in a
 * temporary folder for the length of the run. None of it is a real round, and
 * none of it may be quoted as one.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootUrl = new URL("..", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const base = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), rootUrl)
      : specifier.startsWith("./") && !/\.[cm]?[jt]sx?$/.test(specifier)
        ? new URL(specifier, context.parentURL)
        : null;
    const url = base && new URL(`${base.href}.ts`);
    return nextResolve(url && existsSync(fileURLToPath(url)) ? url.href : specifier, context);
  },
});
const { capability } = await import("@/lib/content/capabilities");

const script = fileURLToPath(new URL("./testing-summary.mjs", import.meta.url));
const claims = readFileSync(new URL("../docs/research/testing-claims.md", import.meta.url), "utf8");
const dir = mkdtempSync(join(tmpdir(), "golo-round-log-test-"));

/** The header the owner was given on #276, word for word. */
const HEADER =
  "date,group,group_size,own_team,formats,app_version,finished,holes,stopped_hole,settled,wager_changed,stakes,on_course,course,notes";

function run(...rows) {
  const path = join(dir, "log.csv");
  writeFileSync(path, [HEADER, ...rows].join("\n"));
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, path], { encoding: "utf8" });
  return { status, stdout, stderr };
}

/**
 * Where the registry says whether GoLo runs each game. A game with no entry of
 * its own is played inside the one named.
 */
const REGISTRY = {
  nassau: "game-library",
  skins: "game-library",
  wolf: "game-library",
  "bingo-bango-bongo": "game-library",
  "best-score": "game-library",
  "longest-drive": "game-library",
  "overall-match": "game-library",
  birdies: "game-library",
  "closest-to-pin": "closest-to-pin",
  "best-ball": "team-play",
  scramble: "scramble",
  "match-play": "round-formats",
  "stroke-play": "round-formats",
  stableford: "round-formats",
  junk: "junk-board",
  quota: "quota",
};

const cases = {
  "every listed game says what the registry says about GoLo running it"() {
    for (const [format, id] of Object.entries(REGISTRY)) {
      const { status, stdout, stderr } = run(`2020-01-01,G1,4,n,${format},1.0.0,y,18,,app,n,n,y,,`);
      assert.equal(status, 0, `${format}: ${stderr.trim()}`);
      const expected = capability(id).status === "live" ? "yes" : "no";
      assert.match(stdout, new RegExp(`\\| ${format} \\| 1 \\| ${expected} \\|`), `${format} should read "${expected}" (${id})`);
    }
  },
  "the guide lists the games the script accepts"() {
    const row = claims.split("\n").find((line) => line.trimStart().startsWith("| `formats` |"));
    const listed = [...row.split("A game not on the list")[0].matchAll(/`([a-z-]+)`/g)].map((m) => m[1]).slice(1);
    assert.deepEqual(listed.sort(), Object.keys(REGISTRY).sort());
  },
  "the guide never says to save over the existing record"() {
    assert.doesNotMatch(claims, /\*\*Save\*\* the output as `docs\/research\/testing-summary\.md`/);
  },
  "a demo row counts nowhere"() {
    const { stdout } = run("2020-01-01,G1,4,n,skins,1.0.0,y,18,,app,n,n,y,,", "2020-01-02,G2,4,n,wolf,1.0.0,y,18,,app,n,n,n,,");
    assert.match(stdout, /\| Rounds logged \| 1 \|/);
    assert.match(stdout, /\| Demo or desk-test rows left out \| 1 \|/);
    assert.doesNotMatch(stdout, /wolf/);
  },
  "a name in the group column stops the run and isn't repeated"() {
    const { status, stdout, stderr } = run("2020-01-01,Pat,4,n,skins,1.0.0,y,18,,app,n,n,y,,");
    assert.equal(status, 1);
    assert.doesNotMatch(stdout + stderr, /Pat/);
  },
  "courses and notes are never printed"() {
    const { status, stdout, stderr } = run("2020-01-01,G1,4,n,skins,1.0.0,y,18,,app,n,n,y,Somewhere Links,private words");
    assert.equal(status, 0);
    assert.match(stdout, /\| skins \| 1 \| yes \|/);
    assert.doesNotMatch(stdout + stderr, /Somewhere|private words|G1/);
  },
  "an unfinished round needs the hole it stopped on"() {
    assert.equal(run("2020-01-01,G1,4,n,skins,1.0.0,n,18,,none,n,n,y,,").status, 1);
  },
  "a log inside the repository is refused"() {
    const { status, stderr } = spawnSync(process.execPath, [script, fileURLToPath(new URL("../package.json", import.meta.url))], {
      encoding: "utf8",
    });
    assert.equal(status, 2);
    assert.match(stderr, /inside the repository/);
  },
};

let failed = 0;
try {
  for (const [name, check] of Object.entries(cases)) {
    try {
      check();
    } catch (error) {
      failed += 1;
      console.error(`✖ ${name}\n  ${error.message.split("\n")[0]}`);
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (failed) process.exit(1);
console.log(`✔ Testing summary: ${Object.keys(cases).length} cases passed (synthetic rows only).`);
