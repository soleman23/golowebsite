import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeRevision, sourceRevision } from "./source-revision.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const full = "a".repeat(40);
const other = "b".repeat(40);
const third = "c".repeat(40);

assert.equal(normalizeRevision(full), full);
assert.equal(normalizeRevision(full.toUpperCase()), full);
assert.equal(normalizeRevision("short"), "");
assert.equal(normalizeRevision(`${full}\n`), "");
assert.equal(normalizeRevision(`${full} `), "");
assert.equal(normalizeRevision(` ${full}`), "");
assert.equal(normalizeRevision(full.slice(0, 39)), "");
assert.equal(normalizeRevision(`${full}a`), "");
assert.equal(normalizeRevision(undefined), "");
assert.equal(normalizeRevision(null), "");
assert.equal(normalizeRevision(1), "");

assert.equal(
  sourceRevision({ GITHUB_SHA: third }, { root: "/build", existsSync: () => false }),
  third,
);
assert.equal(
  sourceRevision({ GOLO_SOURCE_REVISION: other.toUpperCase() }, { root: "/build", existsSync: () => false }),
  other,
);
assert.equal(
  sourceRevision(
    { GOLO_SOURCE_REVISION: other, GITHUB_SHA: other },
    { root: "/build", existsSync: () => false },
  ),
  other,
);
assert.equal(
  sourceRevision(
    { GOLO_SOURCE_REVISION: other, GITHUB_SHA: third },
    { root: "/build", existsSync: () => false },
  ),
  "",
);
assert.equal(
  sourceRevision({ GITHUB_SHA: "not-a-sha", GOLO_SOURCE_REVISION: "also-not" }, { existsSync: () => false }),
  "",
);

let seen = "";
assert.equal(
  sourceRevision({ GITHUB_SHA: third }, {
    root: "/build",
    existsSync: (candidate) => {
      seen = candidate;
      return false;
    },
  }),
  third,
);
assert.equal(seen, path.join("/build", ".git"));

assert.equal(
  sourceRevision(
    { GOLO_SOURCE_REVISION: third, GITHUB_SHA: third },
    {
      root: "/repo",
      existsSync: () => true,
      execFileSync: () => `${other}\n`,
    },
  ),
  other,
);

assert.equal(
  sourceRevision(
    { GOLO_SOURCE_REVISION: other, GITHUB_SHA: third },
    {
      root: "/repo",
      existsSync: () => true,
      execFileSync: () => {
        throw new Error("git unavailable");
      },
    },
  ),
  "",
);

assert.equal(
  sourceRevision(
    { GITHUB_SHA: third },
    {
      root: "/repo",
      existsSync: () => true,
      execFileSync: () => "not-a-commit\n",
    },
  ),
  "",
);

const previousGitDir = process.env.GIT_DIR;
process.env.GIT_DIR = "/tmp/not-a-git-checkout";
try {
  let cwd = "";
  let gitDir = "missing";
  assert.equal(
    sourceRevision(
      { GOLO_SOURCE_REVISION: third, GITHUB_SHA: third },
      {
        root: "/repo",
        existsSync: () => true,
        execFileSync: (_command, _args, options) => {
          cwd = options.cwd;
          gitDir = options.env.GIT_DIR;
          return `${other}\n`;
        },
      },
    ),
    other,
  );
  assert.equal(cwd, "/repo");
  assert.equal(gitDir, undefined);
} finally {
  if (previousGitDir === undefined) delete process.env.GIT_DIR;
  else process.env.GIT_DIR = previousGitDir;
}

const gitMeta = statSync(path.join(root, ".git"));
assert.equal(gitMeta.isFile() || gitMeta.isDirectory(), true);
const head = execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const savedGitDir = process.env.GIT_DIR;
process.env.GIT_DIR = "/tmp/not-a-git-checkout";
try {
  assert.equal(sourceRevision({ GOLO_SOURCE_REVISION: other, GITHUB_SHA: third }), head);
} finally {
  if (savedGitDir === undefined) delete process.env.GIT_DIR;
  else process.env.GIT_DIR = savedGitDir;
}

console.log("source revision ok");
