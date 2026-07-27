async function main() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';
  const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
  const projectId = 'p-demo-project';
  
  let dsRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/dataset-versions`, { headers });
  const datasetVersion = (await dsRes.json())[0];
  
  let instVRes = await fetch(`${baseUrl}/api/research/instruments/i-demo-gad7/versions`, { headers });
  let instVersion = (await instVRes.json())[0];

  let draftRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/scoring-drafts`, {
    method: 'POST', headers, body: JSON.stringify({ name: "Valid Final Stage 6 Verification", instrumentVersionId: instVersion.id })
  });
  let draft = await draftRes.json();

  const draftPayload = {
    ...draft,
    outputs: [
      { id: "weighted_sum", name: "Weighted Sum" },
      { id: "weighted_mean", name: "Weighted Mean" },
      { id: "avail_mean", name: "Avail Mean" },
      { id: "difference", name: "Diff" }
    ],
    itemMemberships: {
      "weighted_sum": ["gad-q1", "gad-q2"],
      "weighted_mean": ["gad-q1", "gad-q2"],
      "avail_mean": ["gad-q1", "gad-q2"],
      "difference": ["gad-q1", "gad-q2"]
    },
    formulas: {
      "weighted_sum": { type: "weighted_sum", weights: { "gad-q1": 1.5, "gad-q2": 0.5 } },
      "weighted_mean": { type: "weighted_mean", weights: { "gad-q1": 2, "gad-q2": 1 } },
      "avail_mean": { type: "available_item_mean" },
      "difference": { type: "difference" }
    },
    missingItemPolicies: {
      "avail_mean": { type: "min_count", threshold: 1 }
    }
  };
  
  await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}`, { method: 'PUT', headers, body: JSON.stringify(draftPayload) });

  const testCases = [{
    submissionId: "tc-2",
    values: { "gad-q1": 2, "gad-q2": 3 }
  }];

  let testRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}/test`, {
    method: 'POST', headers, body: JSON.stringify({ cases: testCases })
  });
  let testData = await testRes.json();
  console.log("Outputs (Q1=2, Q2=3):", testData.results[0].outputs);
}
main();
