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
    let res1 = await request(
      { hostname: 'localhost', port: 3000, path: '/api/auth/demo-login', method: 'POST', headers: { 'Content-Type': 'application/json' } }
    );
    let cookie = res1.status === 200 ? '' : ''; 
    // Wait, the API doesn't use cookies, it just trusts the userId passed in some way or maybe session?
    // How does auth work?
})();
