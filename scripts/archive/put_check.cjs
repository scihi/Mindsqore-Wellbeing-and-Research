async function go() {
  const fetch = (await import('node-fetch')).default;
  const baseUrl = 'http://localhost:3000';
  const headers = { 'X-User-Id': 'u-demo-researcher', 'Content-Type': 'application/json' };
  
  let draftRes = await fetch(`${baseUrl}/api/research/projects/p-demo-project/scoring-drafts`, {
    method: 'POST', headers, body: JSON.stringify({ name: "Final Stage 6 Verification PUT Check", instrumentVersionId: "iv-demo-gad7-v1" })
  });
  let draft = await draftRes.json();

  const draftPayload = {
    ...draft,
    outputs: [{ id: "zero_weight", name: "Zero Weight Mean" }],
    itemMemberships: { "zero_weight": ["gad-q1"] },
    formulas: { "zero_weight": { type: "weighted_mean", weights: { "gad-q1": 0 } } },
    missingItemPolicies: { "zero_weight": { type: "require_complete" } }
  };
  
  let putRes = await fetch(`${baseUrl}/api/research/scoring-drafts/${draft.id}`, {
    method: 'PUT', headers, body: JSON.stringify(draftPayload)
  });
  console.log("PUT status:", putRes.status);
  console.log("PUT body:", await putRes.json());
}
go();
