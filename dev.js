import { spawn } from 'node:child_process';

const serverProc = spawn(process.execPath, ['server.js'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: '3000' },
});

const viteProc = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', '--port', '5173'],
  {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }
);

function shutdown() {
  serverProc.kill();
  viteProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
