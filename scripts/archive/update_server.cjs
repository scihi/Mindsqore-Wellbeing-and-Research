const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

// Replace inline test runner logic
const testMatch = code.match(/app\.post\("\/api\/research\/scoring-drafts\/:draftId\/test"[\s\S]+?res\.json\({ results: computedResults }\);\n}\);/);
if (testMatch) {
  const replacement = `app.post("/api/research/scoring-drafts/:draftId/test", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const { cases } = req.body;
  
  const draft = db.prepare("SELECT * FROM scoring_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(draft.project_id, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(draft.project_id);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const outputs = JSON.parse((draft as any).outputs || "[]");
  const itemMemberships = JSON.parse((draft as any).item_memberships || "{}");
  const responseCoding = JSON.parse((draft as any).response_coding || "{}");
  const reverseCoding = JSON.parse((draft as any).reverse_coding || "{}");
  const formulas = JSON.parse((draft as any).formulas || "{}");
  const missingItemPolicies = JSON.parse((draft as any).missing_item_policies || "{}");
  
  const computedResults = computeScoring(null, cases, outputs, itemMemberships, responseCoding, reverseCoding, formulas, missingItemPolicies);
  
  res.json({ results: computedResults });
});`;
  code = code.replace(testMatch[0], replacement);
}

// Replace inline compute route logic
const computeMatch = code.match(/app\.post\("\/api\/research\/scoring-versions\/:versionId\/compute"[\s\S]+?res\.json\({ id: runId }\);\n}\);/);
if (computeMatch) {
  const replacement = `app.post("/api/research/scoring-versions/:versionId/compute", authorizeResearcher, (req: any, res) => {
  const { versionId } = req.params;
  const { datasetVersionId } = req.body;
  
  const version = db.prepare("SELECT * FROM scoring_configuration_versions WHERE id = ?").get(versionId);
  if (!version) return res.status(404).json({ error: "Scoring version not found" });
  
  const dataset = db.prepare("SELECT * FROM dataset_versions WHERE id = ?").get(datasetVersionId);
  if (!dataset) return res.status(404).json({ error: "Dataset version not found" });
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(version.project_id, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(version.project_id);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const cases = JSON.parse((dataset as any).source_submission_references || "[]");
  
  const outputs = JSON.parse((version as any).outputs || "[]");
  const itemMemberships = JSON.parse((version as any).item_memberships || "{}");
  const responseCoding = JSON.parse((version as any).response_coding || "{}");
  const reverseCoding = JSON.parse((version as any).reverse_coding || "{}");
  const formulas = JSON.parse((version as any).formulas || "{}");
  const missingItemPolicies = JSON.parse((version as any).missing_item_policies || "{}");
  
  const computedResults = computeScoring(null, cases, outputs, itemMemberships, responseCoding, reverseCoding, formulas, missingItemPolicies);
  
  const runId = "crs-" + require('crypto').randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  const provenance = {
    creator: req.user.name,
    executedAt: now,
    scoringVersionId: versionId,
    datasetVersionId: datasetVersionId,
    casesCount: cases.length
  };
  
  db.prepare(\`
    INSERT INTO computation_result_sets (id, project_id, scoring_version_id, dataset_version_id, creator_id, created_at, cases_count, results, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    runId, version.project_id, versionId, datasetVersionId, req.user.id, now, cases.length,
    JSON.stringify(computedResults), JSON.stringify(provenance)
  );
  
  res.json({ id: runId });
});`;
  code = code.replace(computeMatch[0], replacement);
}

fs.writeFileSync('server.ts', code);
console.log("Updated server.ts successfully");
