import https from 'https';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const EMAIL = 'davcaucas@gmail.com';
const TOKEN = 'ATATT3xFfGF0dWmLSLmY7vZQ4OztJLCCmRa7s8O60gFFE5BfEqmCc44qtTxP6CnSDMe2BRO0JlNNzUHTOM6tfx8K5BlQ2KHmqax5yoQq7MACPJOOEEkRCGz78K7peX-1JuNBskCeXUfnm5Y0-UVzDhmTYQ42fVGzklf13su8iv5t_YGWKcfebRA=639A3EEE';
const AUTH = Buffer.from(`${EMAIL}:${TOKEN}`).toString('base64');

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
        'Accept': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      }
    };
    const req = https.request(opts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve(JSON.parse(d)); }
        catch(e) { reject(new Error('JSON parse: ' + d.substring(0, 400))); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// Step 1: Get DevConsoleCreateDeveloperSpaceInput fields
const inputSchema = await gql('{ __type(name: "DevConsoleCreateDeveloperSpaceInput") { inputFields { name type { name kind ofType { name } } } } }');
console.log('Input type fields:', JSON.stringify(inputSchema.data?.__type?.inputFields, null, 2));

// Step 2: Get DevConsoleDeveloperSpace fields
const spaceType = await gql('{ __type(name: "DevConsoleDeveloperSpace") { fields { name type { name kind } } } }');
console.log('DevConsoleDeveloperSpace fields:', JSON.stringify(spaceType.data?.__type?.fields?.map(f => f.name), null, 2));

// Step 3: Create the developer space
const createMutation = `
mutation CreateDevSpace($input: DevConsoleCreateDeveloperSpaceInput!) {
  ecosystem {
    devConsole {
      createDeveloperSpace(input: $input) {
        success
        errors { message }
        devSpace {
          id
          name
        }
      }
    }
  }
}`;

const createResult = await gql(createMutation, { input: { name: 'SprintPulse Dev' } });
console.log('Create dev space result:', JSON.stringify(createResult, null, 2));

const devSpaceId = createResult.data?.ecosystem?.devConsole?.createDeveloperSpace?.devSpace?.id;
if (devSpaceId) {
  console.log('\n✅ Developer Space ID:', devSpaceId);
  
  // Step 4: Create the app
  // First get CreateAppInput fields
  const appInputSchema = await gql('{ __type(name: "DevConsoleCreateAppInput") { inputFields { name type { name kind ofType { name } } } } }');
  console.log('CreateAppInput fields:', JSON.stringify(appInputSchema.data?.__type?.inputFields?.map(f => f.name), null, 2));
}
