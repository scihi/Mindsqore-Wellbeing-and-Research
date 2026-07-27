const fs = require('fs');

async function main() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';
  const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };

  let compRes = await fetch(`${baseUrl}/api/research/scoring-versions/scv-8647a9d8/compute`, {
    method: 'POST', headers, body: JSON.stringify({ datasetVersionId: 'dsv-f168b554' })
  });
  console.log(compRes.status);
  console.log(await compRes.text());
}
main();
