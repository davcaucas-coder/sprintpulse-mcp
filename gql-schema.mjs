import https from 'https';
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const body = JSON.stringify({
  query: query {
    __type(name: "CreateDeveloperSpaceInput") {
      inputFields { name type { name kind ofType { name kind } } }
    }
  }
});

const opts = {
  hostname: 'api.atlassian.com',
  path: '/graphql',
  method: 'POST',
  headers: {
    'Authorization': 'Basic ZGF2Y2F1Y2FzQGdtYWlsLmNvbTpBVEFUVDN4RmZHRjBkV21MU0xtWTd2WlE0T3p0SkxDQ21SYTdzOE82MGdGRkU1QmZFcW1DYzQ0cXRUeFA2Q25TRE1lMkJSTzBKbE5OelVIVE9NNnRmeDhLNUJsUTJLSG1xYXg1eW9RcTdNQUNQSk9PRUVrUkNHejc4SzdwZVgtMUp1TkJza0NlWFVmbm01WTAtVVZ6RGhtVFlRNDJmVkd6a2xmMTNzdThpdjV0X1lHV0tjZmViUkE9NjM5QTNFRUU=',
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  }
};

const req = https.request(opts, res => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', () => {
    try {
      const r = JSON.parse(data);
      const fields = r.data?.__type?.inputFields ?? [];
      console.log('CreateDeveloperSpaceInput fields:', JSON.stringify(fields, null, 2));
      if (!fields.length) console.log('Raw:', data.substring(0, 500));
    } catch(e) { console.log('err:', data.substring(0,300)); }
  });
});
req.write(body);
req.end();
