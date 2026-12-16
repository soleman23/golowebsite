// Build only allowlisted source trees in a secret-free directory. Never copy .env.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { safeEnv } from './browser-env.mjs';
const root = resolve('.browser-work');
const cacheKeep = resolve('.browser-work-cache');
const cacheInWork = `${root}/.next/cache`;
// CI restores the cache into the work dir, and a crashed run may have left it
// in the sidecar. Keep that copy, then wipe everything else. This cache is the
// isolated build's own — never the dev server's .next.
if (existsSync(cacheInWork)) {
  rmSync(cacheKeep, { recursive: true, force: true });
  renameSync(cacheInWork, cacheKeep);
}
rmSync(root, { recursive: true, force: true });
mkdirSync(root);
for (const name of ['app', 'components', 'lib', 'public', 'prisma', 'scripts', 'middleware.ts', 'next.config.mjs', 'tsconfig.json', 'package.json', 'package-lock.json']) {
  cpSync(name, `${root}/${name}`, { recursive: true, filter: (path) => !/(^|\/)\.env(?:\.|$)/.test(path) });
}
// Pin tracing to this copy, so Next does not discover the parent's workspace.
const config = `${root}/next.config.mjs`;
const source = readFileSync(config, 'utf8');
if (!source.includes('export default nextConfig;')) throw new Error('Update browser build wrapper for the new Next config export');
writeFileSync(config, source.replace('export default nextConfig;', 'export default { ...nextConfig, outputFileTracingRoot: process.cwd() };'));
symlinkSync(resolve('node_modules'), `${root}/node_modules`, 'dir');
if (existsSync(cacheKeep)) {
  mkdirSync(`${root}/.next`, { recursive: true });
  renameSync(cacheKeep, cacheInWork);
  console.log('Reusing the isolated Next.js build cache.');
}
const result = spawnSync('npm', ['run', 'build'], { cwd: root, env: safeEnv(), stdio: 'inherit' });
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
if (result.status !== 0) process.exit(result.status ?? 1);
cpSync(`${root}/public`, `${root}/.next/standalone/public`, { recursive: true });
cpSync(`${root}/.next/static`, `${root}/.next/standalone/.next/static`, { recursive: true });
writeFileSync(`${root}/browser-build.json`, JSON.stringify({ ga: 'G-BROWSERTEST', node: process.versions.node }));
