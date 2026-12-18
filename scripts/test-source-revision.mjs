import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { normalizeRevision, sourceRevision } from "./source-revision.mjs";

const full = "a".repeat(40);
const other = "b".repeat(40);
const third = "c".repeat(40);

assert.equal(normalizeRevision(full), full);
assert.equal(normalizeRevision(full.toUpperCase()), full);
assert.equal(normalizeRevision("short"), "");
assert.equal(normalizeRevision(`${full}\n`), "");
assert.equal(normalizeRevision(undefined), "");

assert.equal(
  sourceRevision(
    { GOLO_SOURCE_REVISION: other, GITHUB_SHA: third },
    {
      existsSync: () => {
        throw new Error("git should not be consulted");
      },
      execFileSync: () => {
        throw new Error("git should not be consulted");
      },
    },
  ),
  other,
);

assert.equal(
  sourceRevision({ GITHUB_SHA: third }, { existsSync: () => false }),
  third,
);
assert.equal(
  sourceRevision({ GITHUB_SHA: "not-a-sha" }, { existsSync: () => false }),
  "",
);

let gitCalls = 0;
assert.equal(
  sourceRevision(
    { GITHUB_SHA: third },
    {
      existsSync: () => true,
      execFileSync: () => {
        gitCalls += 1;
        return `${other}\n`;
      },
    },
  ),
  other,
);
assert.equal(gitCalls, 1);

assert.equal(
  sourceRevision(
    { GITHUB_SHA: third },
    {
      existsSync: () => true,
      execFileSync: () => {
        throw new Error("git unavailable");
      },
    },
  ),
  third,
);

const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
assert.equal(sourceRevision({ GITHUB_SHA: third }), head);

console.log("source revision ok");
