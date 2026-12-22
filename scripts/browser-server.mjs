import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { safeEnv } from './browser-env.mjs';
const root = resolve('.browser-work');
const markerPath = `${root}/browser-build.json`;
if (!existsSync(markerPath)) throw new Error('Run npm run build:browser first');
const marker = JSON.parse(readFileSync(markerPath, 'utf8'));
if (marker.ga !== 'G-BROWSERTEST') throw new Error('Run npm run build:browser first');
const child = spawn(process.execPath, ['--require', resolve('scripts/browser-no-egress.cjs'), `${root}/.next/standalone/server.js`], { cwd: root, env: { ...safeEnv(), HOSTNAME: '127.0.0.1', PORT: '3100' }, stdio: 'inherit' });
// Playwright and Ctrl-C stop this wrapper on purpose. The child's missing
// exit code is the signal, not a failed server.
let shuttingDown = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    child.kill(signal);
  });
}
child.on('exit', (code) => process.exit(shuttingDown ? 0 : (code ?? 1)));
