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
  { group: "Tx",      pre: 11, post: 18, cat: "B", missing_var: 5, zero_var: 5, outlier: 11 },
  { group: "Tx",      pre: 12, post: 17, cat: "A", missing_var: 6, zero_var: 5, outlier: 999 }, // Extreme outlier
  { group: "Other",   pre: 14, post: 14, cat: "A", missing_var: 7, zero_var: 5, outlier: 14 },
  { group: "Other",   pre: 15, post: 15, cat: "B", missing_var: 8, zero_var: 5, outlier: 15 },
  { group: "Control", pre: 9,  post: 10, cat: "A", missing_var: 2, zero_var: 5, outlier: 9 },
  { group: "Control", pre: 10, post: 11, cat: "A", missing_var: 2, zero_var: 5, outlier: 10 },
  { group: "Tx",      pre: 10, post: 16, cat: "B", missing_var: 4, zero_var: 5, outlier: 10 },
  { group: "Tx",      pre: 12, post: 19, cat: "B", missing_var: 5, zero_var: 5, outlier: 12 },
  { group: "Other",   pre: 16, post: 16, cat: "C", missing_var: 9, zero_var: 5, outlier: 16 },
  { group: "Other",   pre: 14, post: 14, cat: "C", missing_var: 8, zero_var: 5, outlier: 14 }
];

const verificationData2Groups = verificationData.filter(d => d.group !== "Other");

const mockSource = verificationData.map((d, i) => ({ submissionId: "sub-" + i, values: d }));
const mockSource2Groups = verificationData2Groups.map((d, i) => ({ submissionId: "sub2-" + i, values: d }));

console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);
const versionId = "dsv-verif-" + crypto.randomUUID().substring(0, 8);
const versionId2G = "dsv-verif2g-" + crypto.randomUUID().substring(0, 8);
const now = new Date().toISOString();

db.prepare(`
  INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  versionId, "dsd-verif-123", 1, projectId, "Verification Dataset V1", "Synthetic Development Data", "u-demo-researcher", now,
  "{}", "[]", "{}", "{}", "{}", "[]", "{}", JSON.stringify(mockSource), "fp-verif", "{}"
);

db.prepare(`
  INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  versionId2G, "dsd-verif-123", 2, projectId, "Verification Dataset V1 (2 Groups)", "Synthetic Development Data", "u-demo-researcher", now,
  "{}", "[]", "{}", "{}", "{}", "[]", "{}", JSON.stringify(mockSource2Groups), "fp-verif-2g", "{}"
);

async function createAndTest(method, variables, options = {}, missingPolicy = "pairwise", vId = versionId) {
  let draftRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/analysis-drafts`, {
    method: 'POST', headers, body: JSON.stringify({ name: `Test ${method}`, datasetVersionId: vId })
  });
  if (!draftRes.ok) throw new Error("Failed to create draft");
  const draftId = (await draftRes.json()).id;
  
  await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}`, {
    method: 'PUT', headers, body: JSON.stringify({ method, variables, options, missingDataPolicy: missingPolicy })
  });
  
  const testRes = await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}/test`, { method: 'POST', headers });
  if (!testRes.ok) throw new Error("Test failed: " + await testRes.text());
  const result = await testRes.json();
  
  const pubRes = await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}/publish`, { method: 'POST', headers });
  if (!pubRes.ok) throw new Error("Publish failed: " + await pubRes.text());
  const pubData = await pubRes.json();
  
  const runRes = await fetch(`${baseUrl}/api/research/analysis-versions/${pubData.id}/run`, { method: 'POST', headers });
  if (!runRes.ok) throw new Error("Run failed: " + await runRes.text());
  const runData = await runRes.json();
  
  const storedRes = await fetch(`${baseUrl}/api/research/analysis-results/${runData.id}`, { headers });
  if (!storedRes.ok) throw new Error("Fetch result failed: " + await storedRes.text());
  const storedData = await storedRes.json();
  
  return { preview: result.result, versionId: pubData.id, runId: runData.id, storedData };
}

async function main() {
  console.log("Dataset injected. Version:", versionId);

  try {
    console.log("\n--- A. Descriptive Summary ---");
    let res = await createAndTest('descriptive', { var1: "pre", var2: "post", var3: "missing_var" }, {}, "pairwise");
    console.log(res.preview);

    console.log("\n--- B. Pearson Correlation ---");
    res = await createAndTest('pearson', { var1: "pre", var2: "post" }, { confLevel: 0.95 });
    console.log(res.preview);

    console.log("\n--- C. Spearman Correlation (with ties) ---");
    res = await createAndTest('spearman', { var1: "pre", var2: "post" });
    console.log(res.preview);

    console.log("\n--- D. Independent T-Test (Welch) ---");
    res = await createAndTest('independent-t', { dep: "post", group: "group" }, { welch: true, confLevel: 0.95 }, "pairwise", versionId2G);
    console.log(res.preview);

    console.log("\n--- E. Paired T-Test ---");
    res = await createAndTest('paired-t', { var1: "pre", var2: "post" }, { confLevel: 0.95 });
    console.log(res.preview);

    console.log("\n--- F. One-Way ANOVA ---");
    res = await createAndTest('anova', { dep: "post", group: "group" });
    console.log(res.preview);

    console.log("\n--- G. Mann-Whitney U ---");
    res = await createAndTest('mann-whitney', { dep: "post", group: "group" }, {}, "pairwise", versionId2G);
    console.log(res.preview);
    
    console.log("\n--- H. Wilcoxon Signed-Rank ---");
    res = await createAndTest('wilcoxon', { var1: "pre", var2: "post" });
    console.log(res.preview);
    
    console.log("\n--- I. Kruskal-Wallis ---");
    res = await createAndTest('kruskal-wallis', { dep: "post", group: "group" });
    console.log(res.preview);

    console.log("\n--- J. Chi-Square Test of Independence ---");
    res = await createAndTest('chi-square', { var1: "group", var2: "cat" });
    console.log(res.preview);
    
    console.log("\n--- K. Multiple Comparison Correction ---");
    res = await createAndTest('anova', { dep: "post", group: "group" }, { multipleComparison: "bonferroni" });
    console.log(res.preview);
    
    console.log("\n--- L. Check Immutability ---");
    let putRes = await fetch(`${baseUrl}/api/research/analysis-versions/${res.versionId}`, { method: 'PUT', headers, body: JSON.stringify({ name: 'Hacked' }) });
    console.log("PUT status:", putRes.status, await putRes.text());
    
    console.log("\n--- M. Test Preview vs Real Run Parity ---");
    console.log("Preview == Real Run Result?", JSON.stringify(res.preview) === JSON.stringify(res.storedData.results));

  } catch (e) {
    console.error(e);
  }
}
main();
