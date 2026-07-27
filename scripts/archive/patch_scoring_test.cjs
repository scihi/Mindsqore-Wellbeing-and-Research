const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const testRoute = `
app.post("/api/research/scoring-drafts/:draftId/test", authorizeResearcher, (req, res) => {
  const { draftId } = req.params;
  const { cases } = req.body;
  
  const draft = db.prepare("SELECT * FROM scoring_configuration_drafts WHERE id = ?").get(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = db.prepare("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?").get(draft.project_id, req.user.id);
  const project = db.prepare("SELECT workspace_id FROM research_projects WHERE id = ?").get(draft.project_id);
  const isWorkspaceOwner = project ? db.prepare("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?").get(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const outputs = JSON.parse(draft.outputs || "[]");
  const itemMemberships = JSON.parse(draft.item_memberships || "{}");
  const responseCoding = JSON.parse(draft.response_coding || "{}");
  const reverseCoding = JSON.parse(draft.reverse_coding || "{}");
  const formulas = JSON.parse(draft.formulas || "{}");
  const missingItemPolicies = JSON.parse(draft.missing_item_policies || "{}");
  
  const computedResults = [];
  
  for (const c of cases) {
    const caseResult = {
      submissionId: c.submissionId,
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
  
  res.json({ results: computedResults });
});
`;

code = code.replace(
  "app.post(\"/api/research/scoring-drafts/:draftId/publish\"",
  testRoute + "\n\napp.post(\"/api/research/scoring-drafts/:draftId/publish\""
);

fs.writeFileSync('server.ts', code);
console.log("Test runner endpoint added.");
