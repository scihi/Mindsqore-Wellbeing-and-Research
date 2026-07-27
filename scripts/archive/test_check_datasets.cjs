const fs = require('fs');
async function main() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';
  const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
  let projRes = await fetch(`${baseUrl}/api/research/workspaces`, { headers });
  let workspaces = await projRes.json();
  let workspace = workspaces[0];
  let projRes2 = await fetch(`${baseUrl}/api/research/projects?workspaceId=${workspace.id}`, { headers });
  let projects = await projRes2.json();
  let project = projects.find(p => p.id === 'p-demo-project') || projects[0];
  let dsRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/dataset-versions`, { headers });
  let datasetVersions = await dsRes.json();
  console.log("Dataset versions:", datasetVersions);
  
  // also check GAD-7 version
  let versionsRes = await fetch(`${baseUrl}/api/research/projects/${project.id}/scoring-versions`, { headers });
  let scoringVersions = await versionsRes.json();
  console.log("Scoring versions:", scoringVersions.map(v => v.id));
}
main();
