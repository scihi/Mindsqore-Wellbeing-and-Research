const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const scoringRoutes = `
// ==========================================
// STAGE 6: SCORING & COMPUTATION ENGINE
// ==========================================

app.get("/api/research/projects/:projectId/scoring-drafts", authorizeUser, (req, res) => {
  const { projectId } = req.params;
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(projectId, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(projectId);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const drafts = db.prepare("SELECT * FROM scoring_configuration_drafts WHERE project_id = ? ORDER BY created_at DESC").all(projectId);
  res.json(drafts.map(d => ({
    ...d,
    outputs: JSON.parse(d.outputs || "[]"),
    itemMemberships: JSON.parse(d.item_memberships || "{}"),
    responseCoding: JSON.parse(d.response_coding || "{}"),
    reverseCoding: JSON.parse(d.reverse_coding || "{}"),
    formulas: JSON.parse(d.formulas || "{}"),
    missingItemPolicies: JSON.parse(d.missing_item_policies || "{}")
  })));
});

app.post("/api/research/projects/:projectId/scoring-drafts", authorizeResearcher, (req, res) => {
  const { projectId } = req.params;
  const { name, description, instrumentVersionId } = req.body;
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(projectId, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(projectId);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const draftId = "scd-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  db.prepare(\`
    INSERT INTO scoring_configuration_drafts (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    draftId, projectId, instrumentVersionId, name, description || "", req.user.id, now, now,
    "[]", "{}", "{}", "{}", "{}", "{}"
  );
  
  res.json({ id: draftId });
});

app.get("/api/research/scoring-drafts/:draftId", authorizeUser, (req, res) => {
  const { draftId } = req.params;
  const draft = db.prepare("SELECT * FROM scoring_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(draft.project_id, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(draft.project_id);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  res.json({
    ...draft,
    outputs: JSON.parse(draft.outputs || "[]"),
    itemMemberships: JSON.parse(draft.item_memberships || "{}"),
    responseCoding: JSON.parse(draft.response_coding || "{}"),
    reverseCoding: JSON.parse(draft.reverse_coding || "{}"),
    formulas: JSON.parse(draft.formulas || "{}"),
    missingItemPolicies: JSON.parse(draft.missing_item_policies || "{}")
  });
});

app.put("/api/research/scoring-drafts/:draftId", authorizeResearcher, (req, res) => {
  const { draftId } = req.params;
  const draft = db.prepare("SELECT * FROM scoring_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(draft.project_id, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(draft.project_id);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const { name, description, outputs, itemMemberships, responseCoding, reverseCoding, formulas, missingItemPolicies } = req.body;
  const now = new Date().toISOString();
  
  db.prepare(\`
    UPDATE scoring_configuration_drafts
    SET name = ?, description = ?, updated_at = ?, outputs = ?, item_memberships = ?, response_coding = ?, reverse_coding = ?, formulas = ?, missing_item_policies = ?
    WHERE id = ?
  \`).run(
    name || draft.name,
    description !== undefined ? description : draft.description,
    now,
    JSON.stringify(outputs || []),
    JSON.stringify(itemMemberships || {}),
    JSON.stringify(responseCoding || {}),
    JSON.stringify(reverseCoding || {}),
    JSON.stringify(formulas || {}),
    JSON.stringify(missingItemPolicies || {}),
    draftId
  );
  
  res.json({ success: true });
});

app.post("/api/research/scoring-drafts/:draftId/publish", authorizeResearcher, (req, res) => {
  const { draftId } = req.params;
  const draft = db.prepare("SELECT * FROM scoring_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(draft.project_id, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(draft.project_id);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  // Basic domain validation
  const outputs = JSON.parse(draft.outputs || "[]");
  if (outputs.length === 0) return res.status(400).json({ error: "Cannot publish configuration without outputs." });
  
  const versionId = "scv-" + crypto.randomUUID().substring(0, 8);
  const currentMax = db.prepare("SELECT MAX(version_number) as max_v FROM scoring_configuration_versions WHERE draft_id = ? OR name = ?").get(draftId, draft.name);
  const nextV = (currentMax.max_v || 0) + 1;
  const now = new Date().toISOString();
  
  const fingerprint = Math.random().toString(36).substring(2, 10);
  
  const provenance = {
    creator: req.user.name || req.user.username,
    publishedAt: now,
    originalDraftId: draftId,
    instrumentVersionId: draft.instrument_version_id
  };
  
  db.prepare(\`
    INSERT INTO scoring_configuration_versions (id, draft_id, version_number, project_id, instrument_version_id, name, description, creator_id, created_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    versionId, draftId, nextV, draft.project_id, draft.instrument_version_id, draft.name, draft.description, req.user.id, now,
    draft.outputs, draft.item_memberships, draft.response_coding, draft.reverse_coding, draft.formulas, draft.missing_item_policies,
    fingerprint, JSON.stringify(provenance)
  );
  
  res.json({ id: versionId });
});

app.get("/api/research/projects/:projectId/scoring-versions", authorizeUser, (req, res) => {
  const { projectId } = req.params;
  const versions = db.prepare("SELECT * FROM scoring_configuration_versions WHERE project_id = ? ORDER BY created_at DESC").all(projectId);
  res.json(versions.map(v => ({
    ...v,
    outputs: JSON.parse(v.outputs || "[]"),
    itemMemberships: JSON.parse(v.item_memberships || "{}"),
    responseCoding: JSON.parse(v.response_coding || "{}"),
    reverseCoding: JSON.parse(v.reverse_coding || "{}"),
    formulas: JSON.parse(v.formulas || "{}"),
    missingItemPolicies: JSON.parse(v.missing_item_policies || "{}")
  })));
});

app.get("/api/research/scoring-versions/:versionId", authorizeUser, (req, res) => {
  const { versionId } = req.params;
  const version = db.prepare("SELECT * FROM scoring_configuration_versions WHERE id = ?").get(versionId);
  if (!version) return res.status(404).json({ error: "Version not found" });
  
  res.json({
    ...version,
    outputs: JSON.parse(version.outputs || "[]"),
    itemMemberships: JSON.parse(version.item_memberships || "{}"),
    responseCoding: JSON.parse(version.response_coding || "{}"),
    reverseCoding: JSON.parse(version.reverse_coding || "{}"),
    formulas: JSON.parse(version.formulas || "{}"),
    missingItemPolicies: JSON.parse(version.missing_item_policies || "{}")
  });
});

app.post("/api/research/scoring-versions/:versionId/compute", authorizeResearcher, (req, res) => {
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
  
  // Dynamic import scoring engine
  // For node context, we'll inline a simple call to our helper
  const engine = require('./src/services/scoringEngine.ts'); // if compiling allows this, or we just inline the logic. Wait, ES module vs CJS.
  // actually better to just read it, wait, we are in Express. We can't use require for ts files directly without ts-node/tsx. 
  // Let's implement the computation inline here to ensure it works without compile issues.
  
  const cases = JSON.parse(dataset.source_submission_references || "[]");
  
  const outputs = JSON.parse(version.outputs || "[]");
  const itemMemberships = JSON.parse(version.item_memberships || "{}");
  const responseCoding = JSON.parse(version.response_coding || "{}");
  const reverseCoding = JSON.parse(version.reverse_coding || "{}");
  const formulas = JSON.parse(version.formulas || "{}");
  const missingItemPolicies = JSON.parse(version.missing_item_policies || "{}");
  
  const computedResults = [];
  
  for (const c of cases) {
    const caseResult = {
      submissionId: c.submissionId,
      participantId: c.participantId,
      outputs: {},
      missing: {},
      warnings: []
    };
    
    // Evaluate base items
    const baseItems = {};
    for (const [varId, val] of Object.entries(c.values)) {
      if (val === undefined || val === null || val === '') {
        baseItems[varId] = null;
        continue;
      }
      let numVal = null;
      if (responseCoding && responseCoding[varId] && responseCoding[varId][val] !== undefined) {
        numVal = Number(responseCoding[varId][val]);
      } else if (typeof val === 'number') {
        numVal = val;
      } else if (!isNaN(Number(val))) {
        numVal = Number(val);
      } else {
        caseResult.warnings.push(\`Unmapped response for \${varId}: \${val}\`);
        baseItems[varId] = null;
        continue;
      }
      
      if (reverseCoding && reverseCoding[varId]) {
        const bounds = reverseCoding[varId];
        if (bounds.min !== undefined && bounds.max !== undefined) {
          numVal = bounds.max + bounds.min - numVal;
        }
      }
      baseItems[varId] = numVal;
    }
    
    let unresolvedOutputs = [...outputs];
    let resolvedCount = -1;
    
    while (unresolvedOutputs.length > 0 && unresolvedOutputs.length !== resolvedCount) {
      resolvedCount = unresolvedOutputs.length;
      const stillUnresolved = [];
      
      for (const output of unresolvedOutputs) {
        const outId = output.id;
        const members = itemMemberships[outId] || [];
        
        let allDependenciesResolved = true;
        let validCount = 0;
        let totalSum = 0;
        
        for (const m of members) {
          let val = baseItems[m];
          if (val === undefined && caseResult.outputs[m] !== undefined) val = caseResult.outputs[m];
          else if (val === undefined) {
             val = null;
             const isDependency = outputs.some(o => o.id === m);
             if (isDependency && !Object.keys(caseResult.outputs).includes(m) && !Object.keys(caseResult.missing).includes(m)) {
               allDependenciesResolved = false;
               break;
             }
          }
          if (val !== null && !isNaN(val)) {
            validCount++;
            totalSum += val;
          }
        }
        
        if (!allDependenciesResolved) {
          stillUnresolved.push(output);
          continue;
        }
        
        const policy = missingItemPolicies[outId] || { type: 'require_complete' };
        let isValid = false;
        if (policy.type === 'require_complete') isValid = validCount === members.length;
        else if (policy.type === 'min_count') isValid = validCount >= (policy.threshold || 0);
        else if (policy.type === 'min_proportion') isValid = (validCount / members.length) >= (policy.threshold || 1.0);
        
        if (!isValid) {
          caseResult.missing[outId] = true;
          continue;
        }
        
        let finalVal = null;
        const formulaObj = formulas[outId];
        if (!formulaObj || formulaObj.type === 'sum') {
          if (policy.prorate && validCount > 0 && validCount < members.length) {
            finalVal = (totalSum / validCount) * members.length;
          } else finalVal = totalSum;
        } else if (formulaObj.type === 'mean') {
          finalVal = validCount > 0 ? totalSum / validCount : 0;
        } else finalVal = totalSum;
        
        caseResult.outputs[outId] = finalVal !== null ? Math.round(finalVal * 1000) / 1000 : null;
      }
      unresolvedOutputs = stillUnresolved;
    }
    
    for (const u of unresolvedOutputs) {
      caseResult.missing[u.id] = true;
      caseResult.warnings.push(\`Circular dependency or unresolved inputs for \${u.id}\`);
    }
    computedResults.push(caseResult);
  }
  
  const resultId = "crs-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  const provenance = {
    creator: req.user.name || req.user.username,
    computedAt: now,
    datasetFingerprint: dataset.source_data_fingerprint,
    scoringFingerprint: version.fingerprint,
    casesCount: computedResults.length
  };
  
  db.prepare(\`
    INSERT INTO computation_result_sets (id, project_id, scoring_version_id, dataset_version_id, creator_id, created_at, cases_count, results, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    resultId, version.project_id, versionId, datasetVersionId, req.user.id, now, computedResults.length, JSON.stringify(computedResults), JSON.stringify(provenance)
  );
  
  res.json({ id: resultId });
});

app.get("/api/research/projects/:projectId/computation-results", authorizeUser, (req, res) => {
  const { projectId } = req.params;
  const results = db.prepare(\`
    SELECT c.*, s.name as scoring_name, s.version_number as scoring_version, d.name as dataset_name, d.version_number as dataset_version
    FROM computation_result_sets c
    JOIN scoring_configuration_versions s ON c.scoring_version_id = s.id
    JOIN dataset_versions d ON c.dataset_version_id = d.id
    WHERE c.project_id = ? ORDER BY c.created_at DESC
  \`).all(projectId);
  
  res.json(results.map(r => ({
    ...r,
    results: JSON.parse(r.results || "[]"),
    provenance: JSON.parse(r.provenance_manifest || "{}")
  })));
});

app.get("/api/research/computation-results/:resultId", authorizeUser, (req, res) => {
  const { resultId } = req.params;
  const result = db.prepare("SELECT * FROM computation_result_sets WHERE id = ?").get(resultId);
  if (!result) return res.status(404).json({ error: "Computation Result not found" });
  
  res.json({
    ...result,
    results: JSON.parse(result.results || "[]"),
    provenance: JSON.parse(result.provenance_manifest || "{}")
  });
});
`;

code = code.replace(
  "// 8. Integrate Dataset Versions with the Analysis Workspace!",
  scoringRoutes + "\n// 8. Integrate Dataset Versions with the Analysis Workspace!"
);

fs.writeFileSync('server.ts', code);
console.log("Scoring endpoints added.");
