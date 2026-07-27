import { db } from "../db.ts";
import express from "express";
import crypto from "node:crypto";
import { authorizeUser, authorizeResearcher } from "../middleware/auth.ts";
import { testScoringDraft, publishScoringVersion, executeScoringComputation } from "../services/scoringService.ts";
import { ScoringRepository } from "../repositories/scoring.repository.ts";
import { safeParse } from "../../services/serverUtils.ts";

export const scoringRouter = express.Router();

function checkProjectAccess(userId: string, projectId: string): boolean {
  const pm = ScoringRepository.getQuery3(projectId, userId);
  if (pm) return true;
  const project = ScoringRepository.getQuery2(projectId);
  if (!project) return false;
  const isOwner = ScoringRepository.getQuery1(project.workspace_id, userId);
  return !!isOwner;
}

scoringRouter.get("/projects/:projectId/scoring-drafts", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const pm = ScoringRepository.getQuery3(projectId, req.user.id);
  const project = ScoringRepository.getQuery2(projectId);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const drafts = ScoringRepository.allQuery2(projectId);
  res.json(drafts.map(d => ({
    ...d,
    outputs: safeParse((d as any).outputs, []),
    itemMemberships: safeParse((d as any).item_memberships, {}),
    responseCoding: safeParse((d as any).response_coding, {}),
    reverseCoding: safeParse((d as any).reverse_coding, {}),
    formulas: safeParse((d as any).formulas, {}),
    missingItemPolicies: safeParse((d as any).missing_item_policies, {})
  })));
});

scoringRouter.post("/projects/:projectId/scoring-drafts", authorizeResearcher, (req: any, res) => {
  const { projectId } = req.params;
  const { name, description, instrumentVersionId } = req.body;
  
  const pm = ScoringRepository.getQuery3(projectId, req.user.id);
  const project = ScoringRepository.getQuery2(projectId);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const draftId = "scd-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  ScoringRepository.runQuery1(draftId, projectId, instrumentVersionId, name, description || "", req.user.id, now, now, "[]", "{}", "{}", "{}", "{}", "{}");
  
  res.json({ id: draftId });
});

scoringRouter.get("/scoring-drafts/:draftId", authorizeUser, (req: any, res) => {
  const { draftId } = req.params;
  const draft = ScoringRepository.getQuery6(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  if (!checkProjectAccess(req.user.id, (draft as any).project_id)) return res.status(403).json({ error: "Access denied." });
  
  const pm = ScoringRepository.getQuery3(draft.project_id, req.user.id);
  const project = ScoringRepository.getQuery2(draft.project_id);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  res.json({
    ...draft,
    outputs: safeParse((draft as any).outputs, []),
    itemMemberships: safeParse((draft as any).item_memberships, {}),
    responseCoding: safeParse((draft as any).response_coding, {}),
    reverseCoding: safeParse((draft as any).reverse_coding, {}),
    formulas: safeParse((draft as any).formulas, {}),
    missingItemPolicies: safeParse((draft as any).missing_item_policies, {})
  });
});

scoringRouter.put("/scoring-drafts/:draftId", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const draft = ScoringRepository.getQuery6(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = ScoringRepository.getQuery3(draft.project_id, req.user.id);
  const project = ScoringRepository.getQuery2(draft.project_id);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const { name, description, outputs, itemMemberships, responseCoding, reverseCoding, formulas, missingItemPolicies } = req.body;
  const now = new Date().toISOString();
  
  ScoringRepository.runQuery(name || draft.name, description !== undefined ? description : draft.description, now, JSON.stringify(outputs || []), JSON.stringify(itemMemberships || {}), JSON.stringify(responseCoding || {}), JSON.stringify(reverseCoding || {}), JSON.stringify(formulas || {}), JSON.stringify(missingItemPolicies || {}), draftId);
  
  res.json({ success: true });
});


scoringRouter.post("/scoring-drafts/:draftId/test", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const { cases } = req.body;
  
  const draft = ScoringRepository.getQuery6(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = ScoringRepository.getQuery3(draft.project_id, req.user.id);
  const project = ScoringRepository.getQuery2(draft.project_id);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const computedResults = testScoringDraft(draft, cases);
  
  res.json({ results: computedResults });
});


scoringRouter.post("/scoring-drafts/:draftId/publish", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const draft = ScoringRepository.getQuery6(draftId);
  if (!draft) return res.status(404).json({ error: "Draft not found" });
  
  const pm = ScoringRepository.getQuery3(draft.project_id, req.user.id);
  const project = ScoringRepository.getQuery2(draft.project_id);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  // Basic domain validation
  const outputs = safeParse((draft as any).outputs, []);
  if (!Array.isArray(outputs) || outputs.length === 0) return res.status(400).json({ error: "Cannot publish configuration without outputs." });
  
  const versionId = publishScoringVersion(draft, req.user, db, crypto);
  
  res.json({ id: versionId });
});

scoringRouter.get("/projects/:projectId/scoring-versions", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const versions = ScoringRepository.allQuery1(projectId);
  res.json(versions.map(v => ({
    ...v,
    outputs: safeParse((v as any).outputs, []),
    itemMemberships: safeParse((v as any).item_memberships, {}),
    responseCoding: safeParse((v as any).response_coding, {}),
    reverseCoding: safeParse((v as any).reverse_coding, {}),
    formulas: safeParse((v as any).formulas, {}),
    missingItemPolicies: safeParse((v as any).missing_item_policies, {})
  })));
});

scoringRouter.get("/scoring-versions/:versionId", authorizeUser, (req: any, res) => {
  const { versionId } = req.params;
  const version = ScoringRepository.getQuery5(versionId);
  if (!version) return res.status(404).json({ error: "Version not found" });
  
  res.json({
    ...version,
    outputs: safeParse((version as any).outputs, []),
    itemMemberships: safeParse((version as any).item_memberships, {}),
    responseCoding: safeParse((version as any).response_coding, {}),
    reverseCoding: safeParse((version as any).reverse_coding, {}),
    formulas: safeParse((version as any).formulas, {}),
    missingItemPolicies: safeParse((version as any).missing_item_policies, {})
  });
});

interface ScoringImmutabilityGuardResult {
  isCosmeticOnly: boolean;
  modifiedKeys: string[];
  forbiddenKeys: string[];
}

function evaluateScoringMutation(
  existingRecord: Record<string, any>,
  incomingPayload: Record<string, any>
): ScoringImmutabilityGuardResult {
  const modifiedKeys: string[] = [];
  const forbiddenKeys: string[] = [];

  // 1. Compare name and description
  const allowedCosmeticKeys = ["name", "description"];
  for (const cosmeticKey of allowedCosmeticKeys) {
    const incomingVal = incomingPayload[cosmeticKey];
    if (incomingVal !== undefined && incomingVal !== existingRecord[cosmeticKey]) {
      modifiedKeys.push(cosmeticKey);
    }
  }

  // 2. Compare structural keys
  const fields = [
    { key: "outputs", column: "outputs", json: true },
    { key: "itemMemberships", column: "item_memberships", json: true },
    { key: "responseCoding", column: "response_coding", json: true },
    { key: "reverseCoding", column: "reverse_coding", json: true },
    { key: "formulas", column: "formulas", json: true },
    { key: "missingItemPolicies", column: "missing_item_policies", json: true },
  ];

  for (const f of fields) {
    let existingVal = existingRecord[f.column];
    if (f.json) {
      try {
        existingVal = JSON.parse(existingVal ?? "null");
      } catch (e) {
        existingVal = null;
      }
    }

    const incomingVal = incomingPayload[f.key] !== undefined ? incomingPayload[f.key] : incomingPayload[f.column];

    if (incomingVal !== undefined) {
      const existingStr = JSON.stringify(existingVal);
      const incomingStr = JSON.stringify(incomingVal);
      if (existingStr !== incomingStr) {
        modifiedKeys.push(f.key);
        forbiddenKeys.push(f.key);
      }
    }
  }

  return {
    isCosmeticOnly: modifiedKeys.length > 0 && forbiddenKeys.length === 0,
    modifiedKeys,
    forbiddenKeys
  };
}

scoringRouter.put("/scoring-versions/:versionId", authorizeUser, (req: any, res) => {
  const { versionId } = req.params;
  const version = ScoringRepository.getQuery5(versionId) as any;
  if (!version) return res.status(404).json({ error: "Version not found" });

  const pm = ScoringRepository.getQuery3(version.project_id, req.user.id);
  const project = ScoringRepository.getQuery2(version.project_id);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });

  const guard = evaluateScoringMutation(version, req.body);

  if (guard.modifiedKeys.length === 0) {
    return res.json({ success: true, message: "No changes detected." });
  }

  if (!guard.isCosmeticOnly) {
    return res.status(405).json({
      error: "Structural changes to published versions are forbidden. Create a new draft.",
      forbiddenFieldsModified: guard.forbiddenKeys,
      message: "To alter formulas, variables, or statistical parameters, mint a new draft version."
    });
  }

  const nameToSet = req.body.name !== undefined ? req.body.name : version.name;
  const descToSet = req.body.description !== undefined ? req.body.description : version.description;

  ScoringRepository.runQuery(`UPDATE scoring_configuration_versions SET name = ?, description = ? WHERE id = ?`, nameToSet, descToSet, versionId);

  // Audit Event logging
  const auditId = "aud-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  const workspaceId = project?.workspace_id || null;

  ScoringRepository.runQuery(`
    INSERT INTO research_audit_events (id, workspace_id, project_id, user_id, action, resource_type, resource_id, details, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    auditId,
    workspaceId,
    version.project_id,
    req.user.id,
    "TYPO_CORRECTION",
    "version_cosmetic_edit",
    versionId,
    JSON.stringify({
      modifiedKeys: guard.modifiedKeys,
      previousValues: { name: version.name, description: version.description },
      newValues: { name: nameToSet, description: descToSet },
      userId: req.user.id,
      timestamp: now
    }),
    now
  );

  res.json({ success: true, message: "Cosmetic text update recorded successfully." });
});

scoringRouter.delete("/scoring-versions/:versionId", authorizeUser, (req: any, res) => {
  return res.status(405).json({ error: "Published Scoring Configuration Versions are immutable." });
});

scoringRouter.post("/scoring-versions/:versionId/compute", authorizeResearcher, (req: any, res) => {
  const { versionId } = req.params;
  const { datasetVersionId } = req.body;
  
  const version = ScoringRepository.getQuery5(versionId);
  if (!version) return res.status(404).json({ error: "Scoring version not found" });
  
  const dataset = ScoringRepository.getQuery4(datasetVersionId);
  if (!dataset) return res.status(404).json({ error: "Dataset version not found" });
  
  const pm = ScoringRepository.getQuery3(version.project_id, req.user.id);
  const project = ScoringRepository.getQuery2(version.project_id);
  const isWorkspaceOwner = project ? ScoringRepository.getQuery1(project.workspace_id, req.user.id) : null;
  if (!pm && !isWorkspaceOwner && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  try {
    const resultId = executeScoringComputation(version, dataset, req.user, db, crypto);
    res.json({ id: resultId });
  } catch (err: any) {
    if (err.unresolvedDependencies) {
      return res.status(400).json({
        error: err.message,
        unresolvedDependencies: err.unresolvedDependencies
      });
    }
    return res.status(500).json({ error: err.message || "Failed to execute scoring computation" });
  }
});

scoringRouter.get("/projects/:projectId/computation-results", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const results = ScoringRepository.allQuery(projectId);
  
  res.json(results.map(r => ({
    ...r,
    results: safeParse((r as any).results, []),
    provenance: safeParse((r as any).provenance_manifest, {})
  })));
});

scoringRouter.get("/computation-results/:resultId", authorizeUser, (req: any, res) => {
  const { resultId } = req.params;
  const result = ScoringRepository.getQuery(resultId);
  if (!result) return res.status(404).json({ error: "Computation Result not found" });
  
  res.json({
    ...result,
    results: safeParse((result as any).results, []),
    provenance: safeParse((result as any).provenance_manifest, {})
  });
});

// 8. Integrate Dataset Versions with the Analysis Workspace!
