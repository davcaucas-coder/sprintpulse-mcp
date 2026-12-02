import { execSync } from 'child_process';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const nodeForge = 'C:/Users/PC HOME/AppData/Roaming/npm/node_modules/@forge/cli/out/bin/cli.js';

// Install on demo site
console.log('Installing on demo site...');
try {
  const out = execSync(
    `node "${nodeForge}" install --demo-site --product Jira --confirm-scopes --non-interactive`,
    {
      cwd: 'C:/Users/PC HOME/codegeist-sprintpulse/sprintpulse-mcp',
      timeout: 120000,
      env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' },
      stdio: 'pipe',
    }
  );
  console.log('INSTALL OK:', out.toString());
} catch(e) {
  if (e.stdout) console.log('STDOUT:', e.stdout.toString());
  if (e.stderr) console.log('STDERR:', e.stderr.toString().slice(0, 300));
  console.log('MSG:', e.message.slice(0, 500));
}

// Get webtrigger URL
console.log('\nGetting webtrigger URL...');
try {
  const wtOut = execSync(`node "${nodeForge}" webtrigger`, {
    cwd: 'C:/Users/PC HOME/codegeist-sprintpulse/sprintpulse-mcp',
    timeout: 30000,
    env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' },
    stdio: 'pipe',
  });
  console.log('WEBTRIGGER:', wtOut.toString());
} catch(e) {
  if (e.stdout) console.log(e.stdout.toString());
  if (e.stderr) console.log(e.stderr.toString().slice(0, 200));
}
