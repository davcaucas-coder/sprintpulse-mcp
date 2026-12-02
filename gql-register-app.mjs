import https from 'https';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const EMAIL = 'davcaucas@gmail.com';
const TOKEN = 'ATATT3xFfGF0dWmLSLmY7vZQ4OztJLCCmRa7s8O60gFFE5BfEqmCc44qtTxP6CnSDMe2BRO0JlNNzUHTOM6tfx8K5BlQ2KHmqax5yoQq7MACPJOOEEkRCGz78K7peX-1JuNBskCeXUfnm5Y0-UVzDhmTYQ42fVGzklf13su8iv5t_YGWKcfebRA=639A3EEE';
const AUTH = Buffer.from(`${EMAIL}:${TOKEN}`).toString('base64');
const DEV_SPACE_ID = 'd6ce4778-7b6e-4f88-ad5d-3c77791a5f98';

async function gql(query, variables) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query, variables: variables ?? {} });
    const opts = {
      hostname: 'api.atlassian.com',
      path: '/graphql',
      method: 'POST',
      headers: {
        'Authorization': `Basic ${AUTH}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      }
    };
    const req = https.request(opts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// List all DevConsoleMutation fields (mutations available)
const mutFields = await gql('{ __type(name: "DevConsoleMutation") { fields { name args { name type { name kind ofType { name } } } } } }');
console.log('All DevConsoleMutation fields:');
mutFields.data?.__type?.fields?.forEach(f => {
  const argStr = f.args.map(a => `${a.name}: ${a.type?.ofType?.name ?? a.type?.name}`).join(', ');
  console.log(`  ${f.name}(${argStr})`);
});
