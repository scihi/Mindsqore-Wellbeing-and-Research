fetch('http://localhost:3000/api/research/sync-state', {
  headers: {
    'X-User-Id': 'discussionsolutionspakka@gmail.com'
  }
}).then(r => r.json()).then(data => {
  console.log("Projects:", data.projects);
}).catch(console.error);
