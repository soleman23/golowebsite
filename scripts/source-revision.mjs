import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeRevision } from "./revision-format.mjs";

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The commit this build was started from.
 *
 * A readable checkout wins. `.git` may be a directory or a worktree file.
 * `git rev-parse --verify HEAD` is that commit, including a detached HEAD.
 * GIT_DIR and GIT_WORK_TREE are removed before that call, so a leftover
 * pointer cannot label a different tree. There is no environment override.
 *
 * If `.git` is present and git cannot be read, the result is "" — not
 * GITHUB_SHA and not GOLO_SOURCE_REVISION.
 *
 * If `.git` is absent, the result is a 40-hex SHA from the environment only
 * when GOLO_SOURCE_REVISION and GITHUB_SHA are missing, identical, or only
 * one of them is set. Two different SHAs are omitted. This is not a content
 * hash: uncommitted files are not detected, and a host that strips `.git`
 * before the build does not get a SHA invented from the branch tip.
 */
export function sourceRevision(env = process.env, options = {}) {
  const root = options.root ?? defaultRoot;
  const exists = options.existsSync ?? existsSync;
  if (exists(path.join(root, ".git"))) {
    try {
      const exec = options.execFileSync ?? execFileSync;
      const sha = exec("git", ["rev-parse", "--verify", "HEAD"], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        env: options.gitEnv ?? withoutGitOverrides(process.env),
      });
      return normalizeRevision(String(sha).trim());
    } catch {
      return "";
    }
  }
  return unambiguousEnvRevision(env);
}

function unambiguousEnvRevision(env) {
  const explicit = normalizeRevision(env.GOLO_SOURCE_REVISION);
  const github = normalizeRevision(env.GITHUB_SHA);
  if (explicit && github && explicit !== github) return "";
  return explicit || github;
}

function withoutGitOverrides(base) {
  const copy = { ...base };
  for (const key of [
    "GIT_DIR",
    "GIT_WORK_TREE",
    "GIT_INDEX_FILE",
    "GIT_OBJECT_DIRECTORY",
    "GIT_ALTERNATE_OBJECT_DIRECTORIES",
  ]) {
    delete copy[key];
  }
  return copy;
}

export { normalizeRevision };
