const http = require('http');

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/research/analysis-drafts/acd-ae9a615b',
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'x-user-id': 'u-demo-researcher'
  }
}, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => console.log(`BODY: ${body}`));
});

req.on('error', (e) => console.error(`problem with request: ${e.message}`));
req.write(JSON.stringify({
  name: "Updated Draft",
  description: "Desc",
  method: "descriptive",
  variables: {target: "gad_q1"},
  options: {},
  missingDataPolicy: "pairwise"
}));
req.end();
