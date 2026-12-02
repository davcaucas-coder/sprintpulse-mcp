import { execSync } from 'child_process';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const nodeForge = 'C:/Users/PC HOME/AppData/Roaming/npm/node_modules/@forge/cli/out/bin/cli.js';

// Try install with verbose to understand the error
console.log('Installing on demo site (verbose)...');
try {
  const out = execSync(
    `node "${nodeForge}" install --demo-site --product Jira --confirm-scopes --non-interactive --verbose`,
    {
      cwd: 'C:/Users/PC HOME/codegeist-sprintpulse/sprintpulse-mcp',
      timeout: 120000,
      env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0' },
      stdio: 'pipe',
    }
  );
  console.log('INSTALL OK:', out.toString());
} catch(e) {
  if (e.stdout) console.log('STDOUT:', e.stdout.toString().slice(-2000));
  if (e.stderr) console.log('STDERR:', e.stderr.toString().slice(0, 300));
}
