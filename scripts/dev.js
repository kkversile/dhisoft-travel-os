const { spawn } = require('node:child_process');
const path = require('node:path');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const root = path.resolve(__dirname, '..');
const children = [
  spawn(npm, ['run', 'start:dev'], { cwd: path.join(root, 'dhisoft-travel-os-backend'), stdio: 'inherit', env: process.env }),
  spawn(npm, ['run', 'dev'], { cwd: path.join(root, 'dhisoft-travel-os-frontend'), stdio: 'inherit', env: process.env }),
];
const shutdown = () => children.forEach((child) => child.kill());
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
children.forEach((child) => child.on('exit', (code) => { if (code && code !== 0) process.exitCode = code; }));
