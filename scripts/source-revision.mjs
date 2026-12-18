import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const SHA = /^[0-9a-f]{40}$/i;

/** A full git SHA, or an empty string. Anything else is rejected. */
export function normalizeRevision(value) {
  return typeof value === "string" && SHA.test(value) ? value.toLowerCase() : "";
}

/**
 * The commit this build came from.
 * An explicit GOLO_SOURCE_REVISION wins. Otherwise a local checkout wins over
 * GITHUB_SHA, because Actions checks out that same commit and a leftover
 * GITHUB_SHA must not label a different tree. GITHUB_SHA is only the fallback
 * when there is no .git directory, which is how some hosts build.
 */
export function sourceRevision(env = process.env, options = {}) {
  const explicit = normalizeRevision(env.GOLO_SOURCE_REVISION);
  if (explicit) return explicit;

  const exists = options.existsSync ?? existsSync;
  if (exists(".git")) {
    try {
      const exec = options.execFileSync ?? execFileSync;
      const sha = exec("git", ["rev-parse", "HEAD"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      const fromGit = normalizeRevision(sha);
      if (fromGit) return fromGit;
    } catch {
      // Fall through to GITHUB_SHA.
    }
  }

  return normalizeRevision(env.GITHUB_SHA);
}
