const http = require('http');

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: body ? JSON.parse(body) : null }));
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

(async () => {
    let res = await request(
      { hostname: 'localhost', port: 3000, path: '/api/research/dataset-versions/fake_id', method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer test' } }
    );
    console.log("PUT status:", res.status);
    let res2 = await request(
      { hostname: 'localhost', port: 3000, path: '/api/research/dataset-versions/fake_id', method: 'DELETE', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer test' } }
    );
    console.log("DELETE status:", res2.status);
})();
