import https from 'https';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const EMAIL = 'davcaucas@gmail.com';
const TOKEN = 'ATATT3xFfGF0dWmLSLmY7vZQ4OztJLCCmRa7s8O60gFFE5BfEqmCc44qtTxP6CnSDMe2BRO0JlNNzUHTOM6tfx8K5BlQ2KHmqax5yoQq7MACPJOOEEkRCGz78K7peX-1JuNBskCeXUfnm5Y0-UVzDhmTYQ42fVGzklf13su8iv5t_YGWKcfebRA=639A3EEE';
const AUTH = Buffer.from(`${EMAIL}:${TOKEN}`).toString('base64');

async function gql(query) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query });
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

// getDeveloperSpaceWithLinkingAccess returns [String] (array of IDs)
const list = await gql('{ ecosystem { devConsole { getDeveloperSpaceWithLinkingAccess } } }');
console.log('Existing spaces:', JSON.stringify(list.data, null, 2));

// Try creating with timeout via Promise.race
const CREATE_TIMEOUT = 10000;
const createPromise = gql(`mutation {
  ecosystem {
    devConsole {
      createDeveloperSpace(input: { name: "SprintPulse" }) {
        success
        errors { message }
        devSpace { id name }
      }
    }
  }
}`);

const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('Timeout after 10s')), CREATE_TIMEOUT)
);

try {
  const createResult = await Promise.race([createPromise, timeoutPromise]);
  console.log('Create result:', JSON.stringify(createResult, null, 2));
} catch(e) {
  console.log('Create failed/timed out:', e.message);
}
