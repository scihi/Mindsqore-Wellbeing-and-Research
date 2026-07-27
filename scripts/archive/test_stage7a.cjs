async function main() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';
  const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
  const projectId = 'p-demo-project';

  // 1. Get Dataset Versions
  let res = await fetch(`${baseUrl}/api/research/projects/${projectId}/dataset-versions`, { headers });
  const ds = (await res.json())[0];
  
  if (!ds) {
    console.log("No dataset found!");
    return;
  }

  // 2. Create Draft
  res = await fetch(`${baseUrl}/api/research/projects/${projectId}/analysis-drafts`, {
    method: 'POST', headers, body: JSON.stringify({ name: "Demo Analysis", datasetVersionId: ds.id })
  });
  const draftRes = await res.json();
  const draftId = draftRes.id;
  
  // 3. Update Draft for Pearson
  await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}`, {
    method: 'PUT', headers, body: JSON.stringify({
      method: "pearson",
      variables: { var1: "gad-q1", var2: "gad-q2" }
    })
  });
  
  // 4. Test Draft (Preview)
  res = await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}/test`, { method: 'POST', headers });
  const testRes = await res.json();
  console.log("Preview Result:", testRes);
  
  // 5. Publish
  res = await fetch(`${baseUrl}/api/research/analysis-drafts/${draftId}/publish`, { method: 'POST', headers });
  const pubRes = await res.json();
  const versionId = pubRes.id;
  console.log("Published Version ID:", versionId);
  
  // 6. Run Analysis
  res = await fetch(`${baseUrl}/api/research/analysis-versions/${versionId}/run`, { method: 'POST', headers });
  const runRes = await res.json();
  const resultId = runRes.id;
  console.log("Analysis Run Result ID:", resultId);
  
  // 7. Test Immutability
  res = await fetch(`${baseUrl}/api/research/analysis-versions/${versionId}`, { method: 'PUT', headers, body: JSON.stringify({ name: 'Hack' }) });
  console.log("Immutability Check Status:", res.status, await res.text());
  
  // 8. Fetch Result
  res = await fetch(`${baseUrl}/api/research/analysis-results/${resultId}`, { headers });
  console.log("Final Result Record:", await res.json());
}
main();
