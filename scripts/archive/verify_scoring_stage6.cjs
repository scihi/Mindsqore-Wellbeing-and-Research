const fs = require('fs');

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

    let projRes2 = await fetch(`${baseUrl}/api/research/projects?workspaceId=w-demo-workspace`, { headers });
    let projects = await projRes2.json();
    let project = projects.find(p => p.id === 'p-demo-project') || projects[0];
    
    let instRes = await fetch(`${baseUrl}/api/research/instruments?projectId=${project.id}`, { headers });
    let instruments = await instRes.json();
    // Force use the demo GAD-7 instrument
    let instrument = instruments.find(i => i.id === 'i-demo-gad7');
    if (!instrument) throw new Error("Could not find i-demo-gad7 instrument");
    log("Instrument: " + instrument.id);
    
    // Create and freeze dataset version
    log("Creating Dataset...");
    let newDraftRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/dataset-drafts`, {
        method: 'POST', headers, body: JSON.stringify({
        name: "Test Dataset " + Date.now(), description: "", publicationId: "pub-demo-anxiety", sourceScope: {}, selectedVariables: [], variableOverrides: {}, caseExclusionRules: {}, explicitExclusions: {}, transformations: [], missingDataConfig: {}
        })
    });
    let newDraft = await newDraftRes.json();
    await fetch(`${baseUrl}/api/research/dataset-drafts/${newDraft.id}/freeze`, { method: 'POST', headers });

    let dsRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/dataset-versions`, { headers });
    let datasetVersions = await dsRes.json();
    const datasetVersion = datasetVersions[0];
    if (!datasetVersion) throw new Error("Failed to create dataset version");
    log("Dataset Version: " + datasetVersion.id);

    // Get instrument versions
    let instVRes = await fetch(`${baseUrl}/api/research/instruments/${instrument.id}/versions`, { headers });
    let instVersions = await instVRes.json();
    let instVersion = instVersions.find(v => v.id === 'iv-demo-gad7-v1') || instVersions[0];
    if (!instVersion) throw new Error("Could not find instrument version");
    log("Instrument Version: " + instVersion.id);

    // 4. Create Scoring Configuration Draft
    log("4. Creating Scoring Configuration Draft...");
    let draftRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/scoring-drafts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: "Test Scoring Config",
        description: "Testing stage 6",
        instrumentVersionId: instVersion.id
      })
    });
    let draft = await draftRes.json();
    if (!draft.id) {
       log(JSON.stringify(draft));
       throw new Error("Failed to create draft");
    }

    // 5-10. Define outputs, item memberships, response coding, reverse coding, dependencies, missing-item rules
    log("5-10. Configuring Draft Rules...");
    const draftPayload = {
      ...draft,
      outputs: [
        { id: "dep_output", name: "Dependency", label: "Dep", description: "" },
        { id: "gad7_total", name: "GAD-7 Total", label: "Total", description: "" }
      ],
      itemMemberships: {
        "gad7_total": ["gad-q1", "gad-q2", "gad-q3", "dep_output"],
        "dep_output": ["gad-q4", "gad-q5"]
      },
      formulas: {
        "gad7_total": { type: "sum" },
        "dep_output": { type: "mean" }
      },
      responseCoding: {
        "gad-q1": { "0": 0, "1": 1, "2": 2, "3": 3 }
      },
      reverseCoding: {
        "gad-q2": { min: 0, max: 3 }
      },
      missingItemPolicies: {
        "gad7_total": { type: "min_count", threshold: 3, prorate: true },
        "dep_output": { type: "require_complete" }
      }
    };

    let updateRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}`, {
      method: 'PUT', headers, body: JSON.stringify(draftPayload)
    });
    if (!updateRes.ok) throw new Error("Failed to update draft");

    // 13. Test Runner
    log("13. Running Test Runner Boundary Cases...");
    const testCases = [
      {
        submissionId: "test-min",
        values: { "gad-q1": "0", "gad-q2": "3", "gad-q3": 0, "gad-q4": 0, "gad-q5": 0 } // gad-q2 reverse coded: 3 -> 0
      },
      {
        submissionId: "test-max",
        values: { "gad-q1": "3", "gad-q2": "0", "gad-q3": 3, "gad-q4": 3, "gad-q5": 3 } // gad-q2 reverse coded: 0 -> 3
      },
      {
        submissionId: "test-missing-below-threshold",
        values: { "gad-q1": "3", "gad-q2": null, "gad-q3": null, "gad-q4": 3, "gad-q5": 3 }
      },
      {
        submissionId: "test-missing-allowed",
        values: { "gad-q1": "3", "gad-q2": "0", "gad-q3": null, "gad-q4": 3, "gad-q5": 3 }
      },
      {
        submissionId: "test-unmapped",
        values: { "gad-q1": "INVALID", "gad-q2": "0", "gad-q3": 3, "gad-q4": 3, "gad-q5": 3 }
      }
    ];

    let testRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}/test`, {
      method: 'POST', headers, body: JSON.stringify({ cases: testCases })
    });
    let testData = await testRes.json();
    log("Test Runner Results: " + JSON.stringify(testData.results, null, 2));

    // Circular dependency check
    log("Testing Circular Dependency Rejection...");
    const circPayload = {
      ...draftPayload,
      itemMemberships: {
        "gad7_total": ["dep_output"],
        "dep_output": ["gad7_total"]
      }
    };
    let circUpdate = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}`, {
      method: 'PUT', headers, body: JSON.stringify(circPayload)
    });
    let circTestRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}/test`, {
      method: 'POST', headers, body: JSON.stringify({ cases: testCases })
    });
    let circTestData = await circTestRes.json();
    log("Circular Warnings: " + JSON.stringify(circTestData.results[0]?.warnings));

    // Revert draft payload
    await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}`, {
      method: 'PUT', headers, body: JSON.stringify(draftPayload)
    });

    // 22. Publish Immutable Scoring Configuration Version
    log("22. Publishing Immutable Scoring Configuration Version...");
    let pubRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}/publish`, { method: 'POST', headers });
    let pubData = await pubRes.json();
    if (pubData.error) throw new Error(pubData.error);
    log("Published version: " + pubData.id);
    
    // Test backend/domain mutation rejection (attempt to PUT version)
    log("Testing rejection of version mutation...");
    let mutRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}`, {
      method: 'PUT', headers, body: JSON.stringify({ name: "Hacked" })
    });
    log("Mutation response status: " + mutRes.status);
    
    let delRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}`, {
      method: 'DELETE', headers
    });
    log("Deletion response status: " + delRes.status);

    // 25. Computation Run
    log("25. Executing Computation Run...");
    let compRes = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}/compute`, {
      method: 'POST', headers, body: JSON.stringify({ datasetVersionId: datasetVersion.id })
    });
    let compData = await compRes.json();
    if (compData.error) throw new Error(compData.error);
    log("Computation Run result ID: " + compData.id);

    // 28. Inspect per-case outputs
    let resultRes = await fetch(`${baseUrl}/api/research/computation-results/${compData.id}`, { headers });
    let resultData = await resultRes.json();
    log("Result set count: " + resultData.results?.length);
    
    // Re-run computation check
    let compRes2 = await fetch(`${baseUrl}/api/research/scoring-versions/${pubData.id}/compute`, {
      method: 'POST', headers, body: JSON.stringify({ datasetVersionId: datasetVersion.id })
    });
    let compData2 = await compRes2.json();
    log("Second Computation Run result ID (should be different): " + compData2.id);

    // 32. Auth checks
    log("32. Verifying Authorization restrictions...");
    const publicHeaders = { 'Content-Type': 'application/json' };
    let unauthRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/scoring-drafts`, { headers: publicHeaders });
    log("Unauth GET drafts status: " + unauthRes.status);

    log("SUCCESS: Stage 6 End-to-End Verification Completed.");
  } catch(e) {
    log("ERROR: " + e.message);
    console.error(e);
  }
}

main();
