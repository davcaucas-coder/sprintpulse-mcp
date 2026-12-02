import { execSync } from 'child_process';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const nodeForge = 'C:/Users/PC HOME/AppData/Roaming/npm/node_modules/@forge/cli/out/bin/cli.js';

console.log('Running forge lint --fix...');
try {
  const out = execSync(`node "${nodeForge}" lint --fix`, {
    cwd: 'C:/Users/PC HOME/codegeist-sprintpulse/sprintpulse-mcp',
    timeout: 90000,
    env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' },
    stdio: 'pipe',
  });
  console.log('LINT OK:', out.toString());
} catch(e) {
  if (e.stdout) console.log('STDOUT:', e.stdout.toString());
  if (e.stderr) console.log('STDERR:', e.stderr.toString().slice(0, 300));
  console.log('MSG:', e.message.slice(0, 500));
}
