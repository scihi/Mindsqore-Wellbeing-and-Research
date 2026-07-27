async function go() {
  const fetch = (await import('node-fetch')).default;
  const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
  let ws = await (await fetch('http://localhost:3000/api/research/workspaces', {headers})).json();
  let ps = await (await fetch(`http://localhost:3000/api/research/projects?workspaceId=${ws[0].id}`, {headers})).json();
  for (let p of ps) {
     let ds = await (await fetch(`http://localhost:3000/api/research/projects/${p.id}/dataset-versions`, {headers})).json();
     console.log(p.id, p.name, "Datasets:", ds.length);
  }
}
go();
