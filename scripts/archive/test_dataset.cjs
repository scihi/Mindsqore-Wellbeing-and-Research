const fs = require('fs');
async function main() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';
  const headers = {
    'X-User-Id': 'u-demo-researcher',
    'Content-Type': 'application/json'
  };
  let projRes2 = await fetch(`${baseUrl}/api/research/projects?workspaceId=w-demo-workspace`, { headers });
  let projects = await projRes2.json();
  let project = projects.find(p => p.id === 'p-demo-project') || projects[0];

  let newDraftRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/dataset-drafts`, {
    method: 'POST', headers, body: JSON.stringify({
      name: "Test Dataset", description: "", publicationId: "pub-demo-anxiety", sourceScope: {}, selectedVariables: [], variableOverrides: {}, caseExclusionRules: {}, explicitExclusions: {}, transformations: [], missingDataConfig: {}
    })
  });
  console.log(newDraftRes.status);
  console.log(await newDraftRes.text());
}
main();
