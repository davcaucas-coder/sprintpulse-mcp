import { execSync } from 'child_process';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const nodeForge = 'C:/Users/PC HOME/AppData/Roaming/npm/node_modules/@forge/cli/out/bin/cli.js';

// Install on demo site with verbose
console.log('Installing on demo site (verbose)...');
try {
  const out = execSync(
    `node "${nodeForge}" install --demo-site --product Jira --confirm-scopes --environment development --non-interactive --verbose`,
    {
      cwd: 'C:/Users/PC HOME/codegeist-sprintpulse/sprintpulse-mcp',
      timeout: 120000,
      env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' },
      stdio: 'pipe',
    }
  );
  console.log('INSTALL OK:', out.toString());
} catch(e) {
  if (e.stdout) console.log('STDOUT:', e.stdout.toString().slice(-3000));
}

// List webtrigger URLs verbose
console.log('\nListing webtrigger URLs (verbose)...');
try {
  const wtOut = execSync(`node "${nodeForge}" webtrigger list --verbose`, {
    cwd: 'C:/Users/PC HOME/codegeist-sprintpulse/sprintpulse-mcp',
    timeout: 30000,
    env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' },
    stdio: 'pipe',
  });
  console.log('WEBTRIGGERS:', wtOut.toString());
} catch(e) {
  if (e.stdout) console.log(e.stdout.toString());
}
