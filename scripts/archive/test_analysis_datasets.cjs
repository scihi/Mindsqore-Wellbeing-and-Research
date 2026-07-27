const http = require('http');

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/research/projects/p-depression-14-17/dataset-versions',
  method: 'GET',
  headers: {
    'x-user-id': 'u-demo-researcher'
  }
}, (res) => {
  let body = '';
  console.log(`STATUS: ${res.statusCode}`);
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => console.log(`BODY: ${body}`));
});

req.on('error', (e) => console.error(`problem with request: ${e.message}`));
req.end();
