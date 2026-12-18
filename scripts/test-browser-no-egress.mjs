import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { safeEnv } from "./browser-env.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const hook = path.join(root, "browser-no-egress.cjs");
const probe = path.join(root, "browser-egress-probe.cjs");
const secretName = "token.invalid";
const literal = "203.0.113.5";

assert.deepEqual(Object.keys(safeEnv()).sort(), [
  "DATABASE_URL",
  "DIRECT_URL",
  "HOME",
  "NEXT_PUBLIC_ACCEPTABLE_USE_PUBLISHED",
  "NEXT_PUBLIC_ANALYTICS_ENABLED",
  "NEXT_PUBLIC_APP_LIVE",
  "NEXT_PUBLIC_GA_ID",
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_TERMS_PUBLISHED",
  "NEXT_TELEMETRY_DISABLED",
  "NODE_ENV",
  "PATH",
]);
assert.equal(safeEnv().DATABASE_URL.includes("127.0.0.1"), true);
assert.equal(Object.values(safeEnv()).some((value) => String(value).includes("GITHUB")), false);

const early = spawnSync(process.execPath, ["-e", "process.exit(0)"], { encoding: "utf8" });
const earlyChecks = Number(early.stdout?.match(/^checks=(\d+)$/m)?.[1] ?? "0");
assert.equal(
  early.status === 0 && early.stdout?.includes("browser egress ok") && earlyChecks >= 12,
  false,
);

process.env.GOLO_EGRESS_SENTINEL = "present-in-parent";
const result = spawnSync(process.execPath, ["--require", hook, probe], {
  encoding: "utf8",
  timeout: 15000,
  env: { PATH: process.env.PATH ?? "" },
});
delete process.env.GOLO_EGRESS_SENTINEL;

const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
if (result.error) {
  process.stderr.write(`${result.error.message}\n`);
  process.exit(1);
}
process.stdout.write(result.stdout ?? "");
process.stderr.write(result.stderr ?? "");
const checks = Number(result.stdout?.match(/^checks=(\d+)$/m)?.[1] ?? "0");
if (result.status !== 0 || !result.stdout?.includes("browser egress ok") || checks < 12) {
  process.exit(result.status || 1);
}
if (output.includes(secretName) || output.includes(literal) || output.includes("present-in-parent")) {
  process.stderr.write("egress output included a blocked name\n");
  process.exit(1);
}

console.log("browser egress ok");
