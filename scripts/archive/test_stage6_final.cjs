async function main() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';

  let logs = [];
  function log(msg) {
    console.log(msg);
    logs.push(msg);
  }

  try {
    const headers = {
      'X-User-Id': 'u-demo-researcher',
      'Content-Type': 'application/json'
    };

    const projectId = 'p-demo-project';

    // O. Inspect corrected GAD-7
    let versionsRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/scoring-versions`, { headers });
    let scoringVersions = await versionsRes.json();
    let gad7Version = scoringVersions.find(v => v.id === 'scv-demo-gad7-v1');
    log("GAD-7 Configuration Version Items: " + (gad7Version ? gad7Version.itemMemberships["gad7_total"].length : "NOT FOUND"));
    log("GAD-7 Aggregation Type: " + (gad7Version ? gad7Version.formulas["gad7_total"].type : "NOT FOUND"));

    // Find Dataset Version
    let dsRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/dataset-versions`, { headers });
    let datasetVersions = await dsRes.json();
    const datasetVersion = datasetVersions[0];
    
    // Find Instrument Version
    let instRes = await fetch(`${baseUrl}/api/research/instruments?projectId=${projectId}`, { headers });
    let instruments = await instRes.json();
    let instrument = instruments.find(i => i.id === 'i-demo-gad7');
    let instVRes = await fetch(`${baseUrl}/api/research/instruments/${instrument.id}/versions`, { headers });
    let instVersions = await instVRes.json();
    let instVersion = instVersions.find(v => v.id === 'iv-demo-gad7-v1') || instVersions[0];

    // Create Draft
    let draftRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/scoring-drafts`, {
      method: 'POST', headers, body: JSON.stringify({ name: "Final Stage 6 Verification", instrumentVersionId: instVersion.id })
    });
    let draft = await draftRes.json();

    // D, E, H, I, J, K, L, M: Configure Draft
    const draftPayload = {
      ...draft,
      outputs: [
        { id: "weighted_sum", name: "Weighted Sum" },
        { id: "weighted_mean", name: "Weighted Mean" },
        { id: "zero_weight", name: "Zero Weight Mean" },
        { id: "invalid_weight", name: "Invalid Weight" },
        { id: "min_prop_pass", name: "Min Prop Pass" },
        { id: "min_prop_fail", name: "Min Prop Fail" },
        { id: "avail_mean", name: "Avail Mean" },
        { id: "req_comp", name: "Require Complete" },
        { id: "min_count", name: "Min Count" },
        { id: "prorated", name: "Prorated" }
      ],
      itemMemberships: {
        "weighted_sum": ["gad-q1", "gad-q2"],
        "weighted_mean": ["gad-q1", "gad-q2"],
        "zero_weight": ["gad-q1"],
        "invalid_weight": ["gad-q1"],
        "min_prop_pass": ["gad-q1", "gad-q2"],
        "min_prop_fail": ["gad-q1", "gad-q2"],
        "avail_mean": ["gad-q1", "gad-q2"],
        "req_comp": ["gad-q1", "gad-q2"],
        "min_count": ["gad-q1", "gad-q2"],
        "prorated": ["gad-q1", "gad-q2"]
      },
      formulas: {
        "weighted_sum": { type: "weighted_sum", weights: { "gad-q1": 1.5, "gad-q2": 0.5 } },
        "weighted_mean": { type: "weighted_mean", weights: { "gad-q1": 2, "gad-q2": 1 } },
        "zero_weight": { type: "weighted_mean", weights: { "gad-q1": 0 } },
        "invalid_weight": { type: "weighted_mean", weights: { "gad-q1": "invalid" } },
        "min_prop_pass": { type: "sum" },
        "min_prop_fail": { type: "sum" },
        "avail_mean": { type: "available_item_mean" },
        "req_comp": { type: "sum" },
        "min_count": { type: "sum" },
        "prorated": { type: "sum" }
      },
      missingItemPolicies: {
        "min_prop_pass": { type: "min_proportion", threshold: 0.5 },
        "min_prop_fail": { type: "min_proportion", threshold: 1.0 },
        "req_comp": { type: "require_complete" },
        "min_count": { type: "min_count", threshold: 1 },
        "prorated": { type: "min_count", threshold: 1, prorate: true }
      }
    };
    
    await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}`, {
      method: 'PUT', headers, body: JSON.stringify(draftPayload)
    });

    const testCases = [{
      submissionId: "test-case-1",
      values: { "gad-q1": 2, "gad-q2": null } // Q2 missing
    }];

    let testRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}/test`, {
      method: 'POST', headers, body: JSON.stringify({ cases: testCases })
    });
    let testData = await testRes.json();
    log("Test Runner Outputs (Q1=2, Q2=null): " + JSON.stringify(testData.results[0].outputs));
    log("Test Runner Missing Outputs: " + JSON.stringify(testData.results[0].missing));
    log("Test Runner Warnings: " + JSON.stringify(testData.results[0].warnings));

    // Publish V1
    let pubRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}/publish`, { method: 'POST', headers });
    let pubData = await pubRes.json();
    log("Published version: " + pubData.id);

    // A, B. Explicit Immutable Rejection
    let mutRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}`, {
      method: 'PUT', headers, body: JSON.stringify({ name: "Hacked" })
    });
    log("Mutation response status: " + mutRes.status + " " + JSON.stringify(await mutRes.json()));
    
    let delRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}`, {
      method: 'DELETE', headers
    });
    log("Deletion response status: " + delRes.status + " " + JSON.stringify(await delRes.json()));

    // C. V1 unchanged after V2
    let v2DraftRes = await fetch(`${baseUrl}/api/research/projects/${projectId}/scoring-drafts`, {
      method: 'POST', headers, body: JSON.stringify({ name: "V2 Draft", instrumentVersionId: instVersion.id })
    });
    let v2Draft = await v2DraftRes.json();
    
    let pub2Res = await fetch(`${baseUrl}/api/research/scoring-drafts/${v2Draft.id}/publish`, { method: 'POST', headers });
    let pub2Data = await pub2Res.json();
    
    let v1RefetchRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}`, { headers });
    let v1Refetch = await v1RefetchRes.json();
    log("V1 Fingerprint post V2 publication: " + v1Refetch.fingerprint + " (exists: " + !!v1Refetch.id + ")");

    // Run Computation
    let compRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}/compute`, {
      method: 'POST', headers, body: JSON.stringify({ datasetVersionId: datasetVersion.id })
    });
    let compData = await compRes.json();
    log("Computation Run result ID: " + compData.id);

    let resultRes = await fetch(`${baseUrl}/api/research/computation-results/${compData.id}`, { headers });
    let resultData = await resultRes.json();
    // N. verify Test Runner matches Computation
    log("Computation Run executed on " + resultData.cases_count + " cases.");
    
  } catch(e) {
    log("ERROR: " + e.message);
    console.error(e);
  }
}

main();
