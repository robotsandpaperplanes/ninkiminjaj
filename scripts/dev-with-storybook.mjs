import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const programs = [
  ['vite', 'vite', ['--host', '127.0.0.1', '--port', '5173', '--strictPort']],
  ['storybook', 'storybook', ['dev', '--host', '127.0.0.1', '-p', '6006', '--exact-port']],
];
const children = programs.map(([pkg, command, args]) => {
  const manifest = require.resolve(pkg + '/package.json');
  const bin = require(manifest).bin;
  return spawn(process.execPath, [resolve(dirname(manifest), typeof bin === 'string' ? bin : bin[command]), ...args], { stdio: 'inherit' });
});

let stopping = false;
function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) child.kill();
}

for (const child of children) {
  child.once('error', error => { console.error(error.message); stop(1); });
  child.once('exit', code => stop(code || 1));
}
process.once('SIGINT', () => stop(130));
process.once('SIGTERM', () => stop(143));
