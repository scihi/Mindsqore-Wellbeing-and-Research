const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const crypto = require('crypto');

const baseUrl = 'http://localhost:3000';
const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
const projectId = 'p-demo-project';

async function main() {
  console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);
  const dv = db.prepare("SELECT id FROM dataset_versions LIMIT 1").get();
  
  let draftRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/analysis-drafts`, {
    method: 'POST', headers, body: JSON.stringify({ name: `Test listwise`, datasetVersionId: dv.id })
  });
  const draftId = (await draftRes.json()).id;
  
  await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}`, {
    method: 'PUT', headers, body: JSON.stringify({ method: 'descriptive', variables: {var1: "pre", var2: "post", var3: "missing_var"}, missingDataPolicy: "listwise" })
  });
  
  const testRes = await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}/test`, { method: 'POST', headers });
  console.log(await testRes.json());
}
main();
