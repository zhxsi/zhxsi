import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const viteBin = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const vitepressBin = fileURLToPath(
  new URL('../node_modules/vitepress/bin/vitepress.js', import.meta.url)
);

const modeFlagIndex = process.argv.indexOf('--mode');
const mode =
  modeFlagIndex !== -1 ? (process.argv[modeFlagIndex + 1] ?? 'development') : 'development';

const env = {
  ...process.env,
  APP_ENV_MODE: mode,
};

const children: ChildProcess[] = [
  spawn(process.execPath, [viteBin, '--mode', mode], {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  }),
  spawn(process.execPath, [vitepressBin, 'dev', 'docs'], {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  }),
];

let shuttingDown = false;

function shutdown(exitCode = 0): void {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(exitCode);
}

for (const child of children) {
  child.on('exit', (code) => {
    if (!shuttingDown) {
      shutdown(code ?? 0);
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
