// Simple script to start Electron with proper environment
process.env.NODE_ENV = 'development';
process.env.VITE_DEV_SERVER_PORT = '5174';

const { spawn } = require('child_process');
const path = require('path');

console.log('Starting Electron with port 5174...');

const electronPath = path.join(__dirname, 'node_modules', '.bin', 'electron.cmd');
const electronProcess = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_PORT: '5174' }
});

electronProcess.on('close', (code) => {
  console.log(`Electron process exited with code ${code}`);
});

electronProcess.on('error', (err) => {
  console.error('Failed to start Electron:', err);
});