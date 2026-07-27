const http = require('http');
http.get('http://localhost:3000', (res) => {
  console.log('Status:', res.statusCode);
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Response body length:', data.length);
  });
}).on('error', (err) => {
  console.log('Error:', err.message);
});
