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
  
  let instRes = await fetch(`${baseUrl}/api/research/instruments?projectId=${project.id}`, { headers });
  let instruments = await instRes.json();
  let instrument = instruments[0];
  console.log("Instrument ID:", instrument.id);
  
  let instVRes = await fetch(`${baseUrl}/api/research/instruments/${instrument.id}/versions`, { headers });
  console.log(instVRes.status);
  let text = await instVRes.text();
  console.log(text);
}

main();
