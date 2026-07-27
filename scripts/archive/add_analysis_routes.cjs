const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const importStr = `import { runAnalysis } from "./src/services/statisticalEngine.ts";\n`;
if (!code.includes('runAnalysis')) {
  code = code.replace(/import \{ computeScoring \} [^\n]+\n/, match => match + importStr);
}

const routes = `
// ==========================================
// STAGE 7A: STATISTICAL ANALYSIS CORE
// ==========================================

app.post("/api/research/projects/:projectId/analysis-drafts", authorizeResearcher, (req: any, res) => {
  const { projectId } = req.params;
  const { name, datasetVersionId, computationResultSetId } = req.body;
  
  const draftId = "acd-" + require('crypto').randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  db.prepare(\`
    INSERT INTO analysis_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, method, variables, options, missing_data_policy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    draftId, projectId, datasetVersionId, computationResultSetId || null, name, "", req.user.id, now, now,
    "", "{}", "{}", "{}"
  );
  
  res.json({ id: draftId });
});

app.get("/api/research/projects/:projectId/analysis-drafts", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const drafts = db.prepare("SELECT * FROM analysis_configuration_drafts WHERE project_id = ? ORDER BY created_at DESC").all(projectId);
  res.json(drafts.map(d => ({
    ...d,
    variables: JSON.parse((d as any).variables || "{}"),
    options: JSON.parse((d as any).options || "{}"),
    missingDataPolicy: JSON.parse((d as any).missing_data_policy || "{}")
  })));
});

app.get("/api/research/projects/:projectId/analysis-versions", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const versions = db.prepare("SELECT * FROM analysis_configuration_versions WHERE project_id = ? ORDER BY created_at DESC").all(projectId);
  res.json(versions.map(v => ({
    ...v,
    variables: JSON.parse((v as any).variables || "{}"),
    options: JSON.parse((v as any).options || "{}"),
    missingDataPolicy: JSON.parse((v as any).missing_data_policy || "{}")
  })));
});

app.get("/api/research/projects/:projectId/analysis-results", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const results = db.prepare("SELECT * FROM analysis_result_sets WHERE project_id = ? ORDER BY created_at DESC").all(projectId);
  res.json(results.map(r => ({
    ...r,
    results: JSON.parse((r as any).results || "{}"),
    diagnostics: JSON.parse((r as any).diagnostics || "{}")
  })));
});

app.get("/api/research/analysis-drafts/:draftId", authorizeUser, (req: any, res) => {
  const { draftId } = req.params;
  const draft = db.prepare("SELECT * FROM analysis_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  res.json({
    ...draft,
    variables: JSON.parse((draft as any).variables || "{}"),
    options: JSON.parse((draft as any).options || "{}"),
    missingDataPolicy: JSON.parse((draft as any).missing_data_policy || "{}")
  });
});

app.put("/api/research/analysis-drafts/:draftId", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const { name, description, method, variables, options, missingDataPolicy } = req.body;
  const now = new Date().toISOString();
  const draft = db.prepare("SELECT * FROM analysis_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  db.prepare(\`
    UPDATE analysis_configuration_drafts
    SET name=?, description=?, method=?, variables=?, options=?, missing_data_policy=?, updated_at=?
    WHERE id=?
  \`).run(
    name || draft.name,
    description !== undefined ? description : draft.description,
    method !== undefined ? method : draft.method,
    variables ? JSON.stringify(variables) : draft.variables,
    options ? JSON.stringify(options) : draft.options,
    missingDataPolicy ? JSON.stringify(missingDataPolicy) : draft.missing_data_policy,
    now,
    draftId
  );
  res.json({ success: true });
});

app.post("/api/research/analysis-drafts/:draftId/publish", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const draft = db.prepare("SELECT * FROM analysis_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const versionId = "acv-" + require('crypto').randomUUID().substring(0, 8);
  const currentMax = db.prepare("SELECT MAX(version_number) as max_v FROM analysis_configuration_versions WHERE draft_id = ? OR name = ?").get(draftId, draft.name);
  const nextV = ((currentMax as any).max_v || 0) + 1;
  const now = new Date().toISOString();
  
  const provenance = {
    creator: req.user.name,
    publishedAt: now,
    sourceDraftId: draftId,
    datasetVersionId: draft.dataset_version_id
  };
  
  db.prepare(\`
    INSERT INTO analysis_configuration_versions (id, draft_id, version_number, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, method, variables, options, missing_data_policy, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    versionId, draftId, nextV, draft.project_id, draft.dataset_version_id, draft.computation_result_set_id, draft.name, draft.description, req.user.id, now,
    draft.method, draft.variables, draft.options, draft.missing_data_policy,
    Math.random().toString(36).substring(2, 10), JSON.stringify(provenance)
  );
  
  res.json({ id: versionId });
});

app.put("/api/research/analysis-versions/:versionId", authorizeUser, (req: any, res) => {
  return res.status(405).json({ error: "Published Analysis Configuration Versions are immutable." });
});
app.delete("/api/research/analysis-versions/:versionId", authorizeUser, (req: any, res) => {
  return res.status(405).json({ error: "Published Analysis Configuration Versions are immutable." });
});

app.get("/api/research/analysis-versions/:versionId", authorizeUser, (req: any, res) => {
  const { versionId } = req.params;
  const version = db.prepare("SELECT * FROM analysis_configuration_versions WHERE id = ?").get(versionId);
  if (!version) return res.status(404).json({ error: "Not found" });
  res.json({
    ...version,
    variables: JSON.parse((version as any).variables || "{}"),
    options: JSON.parse((version as any).options || "{}"),
    missingDataPolicy: JSON.parse((version as any).missing_data_policy || "{}")
  });
});

function getJoinedData(datasetVersionId: string, computationResultSetId: string | null) {
  const dataset = db.prepare("SELECT * FROM dataset_versions WHERE id = ?").get(datasetVersionId);
  if (!dataset) throw new Error("Dataset not found");
  
  const cases = JSON.parse((dataset as any).source_submission_references || "[]");
  let compMap = new Map();
  
  if (computationResultSetId) {
     const crs = db.prepare("SELECT * FROM computation_result_sets WHERE id = ?").get(computationResultSetId);
     if (crs) {
        const cResults = JSON.parse((crs as any).results || "[]");
        cResults.forEach((c: any) => compMap.set(c.submissionId, c.outputs));
     }
  }
  
  return cases.map((c: any) => ({
    ...c.values,
    ...(compMap.get(c.submissionId) || {})
  }));
}

app.post("/api/research/analysis-drafts/:draftId/test", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const draft = db.prepare("SELECT * FROM analysis_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const joinedData = getJoinedData((draft as any).dataset_version_id, (draft as any).computation_result_set_id);
  const result = runAnalysis((draft as any).method, joinedData, JSON.parse((draft as any).variables || "{}"), JSON.parse((draft as any).options || "{}"));
  
  res.json({ result });
});

app.post("/api/research/analysis-versions/:versionId/run", authorizeResearcher, (req: any, res) => {
  const { versionId } = req.params;
  const version = db.prepare("SELECT * FROM analysis_configuration_versions WHERE id = ?").get(versionId);
  if (!version) return res.status(404).json({ error: "Version not found" });
  
  const joinedData = getJoinedData((version as any).dataset_version_id, (version as any).computation_result_set_id);
  
  const method = (version as any).method;
  const variables = JSON.parse((version as any).variables || "{}");
  const options = JSON.parse((version as any).options || "{}");
  
  let result;
  try {
    result = runAnalysis(method, joinedData, variables, options);
  } catch(e: any) {
    result = { error: e.message };
  }
  
  const runId = "ars-" + require('crypto').randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  db.prepare(\`
    INSERT INTO analysis_result_sets (id, project_id, analysis_version_id, dataset_version_id, computation_result_set_id, creator_id, created_at, cases_original, cases_analyzed, cases_excluded, results, diagnostics, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    runId, version.project_id, versionId, version.dataset_version_id, version.computation_result_set_id,
    req.user.id, now, joinedData.length, (result as any).N || joinedData.length, 0,
    JSON.stringify(result), "{}", "{}"
  );
  
  res.json({ id: runId });
});

app.get("/api/research/analysis-results/:resultId", authorizeUser, (req: any, res) => {
  const { resultId } = req.params;
  const result = db.prepare("SELECT * FROM analysis_result_sets WHERE id = ?").get(resultId);
  if (!result) return res.status(404).json({ error: "Result not found" });
  res.json({
    ...result,
    results: JSON.parse((result as any).results || "{}")
  });
});
`;

const funcStart = code.indexOf("async function startServer() {");
code = code.substring(0, funcStart) + routes + "\n" + code.substring(funcStart);

fs.writeFileSync('server.ts', code);
console.log("Analysis routes added successfully.");
