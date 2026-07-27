const http = require('http');

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/research/projects/p-depression-14-17/analysis-drafts',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-user-id': 'u-demo-researcher'
  }
}, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  res.on('data', (chunk) => console.log(`BODY: ${chunk}`));
});

req.on('error', (e) => console.error(`problem with request: ${e.message}`));
req.write(JSON.stringify({
  name: "Test Draft",
  datasetVersionId: "dsv-depression-core-v1"
}));
req.end();
