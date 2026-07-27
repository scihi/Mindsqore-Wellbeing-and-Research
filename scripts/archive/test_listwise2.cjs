const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const crypto = require('crypto');

const baseUrl = 'http://localhost:3000';
const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
const projectId = 'p-demo-project';

const verificationData = [
  { group: "Control", pre: 10, post: 12, cat: "A", missing_var: 1, zero_var: 5, outlier: 10 },
  { group: "Control", pre: 11, post: 13, cat: "A", missing_var: null, zero_var: 5, outlier: 11 },
  { group: "Control", pre: 12, post: 11, cat: "B", missing_var: 3, zero_var: 5, outlier: 12 },
  { group: "Tx",      pre: 10, post: 15, cat: "B", missing_var: 4, zero_var: 5, outlier: 10 },
];
const mockSource = verificationData.map((d, i) => ({ submissionId: "sub-" + i, values: d }));
console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);
const versionId = "dsv-listwise-" + crypto.randomUUID().substring(0, 8);
const now = new Date().toISOString();

db.prepare(`
  INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  versionId, "dsd-verif-123", 99, projectId, "Listwise Dataset", "Test", "u-demo-researcher", now,
  "{}", "[]", "{}", "{}", "{}", "[]", "{}", JSON.stringify(mockSource), "fp-listwise", "{}"
);

async function main() {
  let draftRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/analysis-drafts`, {
    method: 'POST', headers, body: JSON.stringify({ name: `Test listwise`, datasetVersionId: versionId })
  });
  const draftId = (await draftRes.json()).id;
  
  await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}`, {
    method: 'PUT', headers, body: JSON.stringify({ method: 'descriptive', variables: {var1: "pre", var2: "post", var3: "missing_var"}, missingDataPolicy: "listwise" })
  });
  
  const testRes = await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}/test`, { method: 'POST', headers });
  console.log(await testRes.json());
}
main();
