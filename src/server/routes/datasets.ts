import { db } from "../db.ts";
import express from "express";
import crypto from "node:crypto";
import { authorizeUser, authorizeResearcher } from "../middleware/auth.ts";
import { compileDataset, executeDatasetFreeze, executeDatasetRedraft } from "../services/datasetService.ts";
import { calculateFingerprint, safeParse } from "../../services/serverUtils.ts";
import { runAutomatedPipeline } from "../researchEngines/pipeline.engine.ts";
import { DatasetsRepository } from "../repositories/datasets.repository.ts";

export const datasetsRouter = express.Router();

function safeParseJson(value: any, fallback: any = {}) {
  return safeParse(value, fallback);
}

// Route logic will be populated next

// Helper to compile dataset cases

// 1. Raw Data Registry
datasetsRouter.get("/projects/:projectId/raw-registry", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const { publicationId, instrumentVersionId, search, qualityFlag, amendmentPresence, limit = 50, offset = 0 } = req.query;

  // Verify membership
  const project = DatasetsRepository.getQuery4(projectId) as any;
  if (!project) return res.status(404).json({ error: "Project not found" });
  
  const isMember = DatasetsRepository.getQuery9(project.workspace_id, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied" });
  }

  let sql = "SELECT r.* FROM raw_submissions r WHERE r.project_id = ?";
  const params: any[] = [projectId];

  if (publicationId) {
    sql += " AND r.publication_id = ?";
    params.push(publicationId);
  }
  if (instrumentVersionId) {
    sql += " AND r.instrument_version_id = ?";
    params.push(instrumentVersionId);
  }
  if (search) {
    sql += " AND (r.participant_id LIKE ? OR r.id LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }

  const submissions = DatasetsRepository.allQuery4(sql, ...params) as any[];

  const formatted = submissions.map(sub => {
    const session = DatasetsRepository.getQuery7(sub.session_id) as any;
    const amendments = DatasetsRepository.allQuery3(sub.id) as any[];
    
    let durationSeconds = 0;
    if (session?.started_at && sub.submitted_at) {
      durationSeconds = Math.round((new Date(sub.submitted_at).getTime() - new Date(session.started_at).getTime()) / 1000);
    }

    let responses: any = [];
    try { responses = safeParseJson(sub.responses, []); } catch(e) {}

    const answeredCount = Array.isArray(responses) 
      ? responses.length 
      : (typeof responses === "object" && responses !== null ? Object.keys(responses).length : 0);

    return {
      id: sub.id,
      sessionId: sub.session_id,
      participantId: sub.participant_id || "Pseudonymous",
      publicationId: sub.publication_id,
      instrumentVersionId: sub.instrument_version_id,
      submittedAt: sub.submitted_at,
      durationSeconds,
      hasAmendments: amendments.length > 0,
      answeredCount,
      amendmentsCount: amendments.length,
      isSpeeder: durationSeconds > 0 && durationSeconds < 30
    };
  });

  let filtered = formatted;
  if (qualityFlag === "speeder") {
    filtered = filtered.filter(f => f.isSpeeder);
  }
  if (amendmentPresence === "yes") {
    filtered = filtered.filter(f => f.hasAmendments);
  } else if (amendmentPresence === "no") {
    filtered = filtered.filter(f => !f.hasAmendments);
  }

  const total = filtered.length;
  const paginated = filtered.slice(Number(offset), Number(offset) + Number(limit));

  res.json({
    total,
    submissions: paginated
  });
});

// 2. Raw Submission Detail View
datasetsRouter.get("/submissions/:submissionId/detail", authorizeUser, (req: any, res) => {
  const { submissionId } = req.params;
  const sub = DatasetsRepository.getQuery8(submissionId) as any;
  if (!sub) return res.status(404).json({ error: "Submission not found" });

  const amendments = DatasetsRepository.allQuery3(submissionId) as any[];
  const session = DatasetsRepository.getQuery7(sub.session_id) as any;

  let rawResp = safeParseJson(sub.responses, []);
  let formattedResponses: any[] = [];
  if (Array.isArray(rawResp)) {
    formattedResponses = rawResp.map((r: any) => {
      if (typeof r === 'object' && r !== null) {
        return { questionId: r.questionId || r.question_id || 'q', value: String(r.value ?? '') };
      }
      return { questionId: 'q', value: String(r) };
    });
  } else if (typeof rawResp === 'object' && rawResp !== null) {
    formattedResponses = Object.entries(rawResp).map(([qId, val]) => ({
      questionId: qId,
      value: String(val)
    }));
  } else if (rawResp) {
    formattedResponses = [{ questionId: 'raw', value: String(rawResp) }];
  }

  res.json({
    submission: {
      id: sub.id,
      sessionId: sub.session_id,
      participantId: sub.participant_id || "Pseudonymous",
      publicationId: sub.publication_id,
      instrumentVersionId: sub.instrument_version_id,
      submittedAt: sub.submitted_at,
      responses: formattedResponses
    },
    amendments,
    session
  });
});

// 3. Variable Dictionary
datasetsRouter.get("/projects/:projectId/variable-dictionary", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;

  const versions = DatasetsRepository.allQuery2(projectId) as any[];

  const dictionary: any[] = [];
  versions.forEach(ver => {
    let parsedQuestions: any[] = [];
    try {
      const parsed = safeParseJson(ver.questions, []);
      if (Array.isArray(parsed)) {
        parsedQuestions = parsed;
      } else if (parsed && Array.isArray(parsed.sections)) {
        parsed.sections.forEach((s: any) => {
          if (s && Array.isArray(s.questions)) {
            parsedQuestions.push(...s.questions);
          }
        });
      }
    } catch (e) {
      console.error("Error parsing questions in variable dictionary:", e);
    }

    parsedQuestions.forEach((q: any) => {
      dictionary.push({
        id: q.id,
        questionId: q.id,
        text: q.text || q.title || q.label || "Untitled Question",
        section: q.section || "General",
        type: q.type,
        required: !!q.required,
        options: q.options || [],
        instrumentVersionId: ver.id,
        instrumentTitle: ver.title,
        measurementLevel: "Inferred — Review Recommended"
      });
    });
  });

  res.json(dictionary);
});

// 4. Dataset Draft CRUD
datasetsRouter.get("/projects/:projectId/dataset-drafts", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const drafts = DatasetsRepository.allQuery1(projectId) as any[];
  res.json(drafts.map(d => ({
    ...d,
    sourceScope: safeParseJson((d as any).source_scope, {}),
    selectedVariables: safeParseJson((d as any).selected_variables, []),
    variableOverrides: safeParseJson((d as any).variable_overrides, {}),
    caseExclusionRules: safeParseJson((d as any).case_exclusion_rules, {}),
    explicitExclusions: safeParseJson((d as any).explicit_exclusions, {}),
    transformations: safeParseJson((d as any).transformations, []),
    missingDataConfig: safeParseJson((d as any).missing_data_config, {}),
    isSynthetic: d.synthetic_data_marker === 1
  })));
});

datasetsRouter.post("/projects/:projectId/dataset-drafts", authorizeResearcher, (req: any, res) => {
  const { projectId } = req.params;
  const { name, description, sourceScope, selectedVariables, variableOverrides, caseExclusionRules, explicitExclusions, transformations, missingDataConfig, isSynthetic } = req.body;

  if (!name) return res.status(400).json({ error: "Dataset name is required" });
  if (!selectedVariables || !Array.isArray(selectedVariables) || selectedVariables.length === 0) {
    return res.status(400).json({ error: "At least one variable must be selected before saving a dataset draft." });
  }

  const draftId = "dsd-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  DatasetsRepository.runQuery2(draftId, projectId, name, description || "", req.user.id, now, now, JSON.stringify(sourceScope || {}), JSON.stringify(selectedVariables || []), JSON.stringify(variableOverrides || {}), JSON.stringify(caseExclusionRules || {}), JSON.stringify(explicitExclusions || {}), JSON.stringify(transformations || []), JSON.stringify(missingDataConfig || {}), isSynthetic ? 1 : 0);

  const created = DatasetsRepository.getQuery6(draftId) as any;
  res.json({
    ...created,
    sourceScope: safeParseJson(created.source_scope, {}),
    selectedVariables: safeParseJson(created.selected_variables, []),
    variableOverrides: safeParseJson(created.variable_overrides, {}),
    caseExclusionRules: safeParseJson(created.case_exclusion_rules, {}),
    explicitExclusions: safeParseJson(created.explicit_exclusions, {}),
    transformations: safeParseJson(created.transformations, []),
    missingDataConfig: safeParseJson(created.missing_data_config, {}),
    isSynthetic: created.synthetic_data_marker === 1
  });
});

datasetsRouter.put("/dataset-drafts/:draftId", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const { name, description, sourceScope, selectedVariables, variableOverrides, caseExclusionRules, explicitExclusions, transformations, missingDataConfig, isSynthetic } = req.body;

  const draft = DatasetsRepository.getQuery6(draftId) as any;
  if (!draft) return res.status(404).json({ error: "Dataset draft not found" });

  if (!selectedVariables || !Array.isArray(selectedVariables) || selectedVariables.length === 0) {
    return res.status(400).json({ error: "At least one variable must be selected before saving a dataset draft." });
  }

  let authorized = req.user.role === "administrator";
  const project = DatasetsRepository.getQuery4(draft.project_id) as any;
  if (!authorized && project) {
    const workspace = DatasetsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DatasetsRepository.getQuery2(draft.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const now = new Date().toISOString();

  DatasetsRepository.runQuery1(name || draft.name, description !== undefined ? description : draft.description, now, JSON.stringify(sourceScope || {}), JSON.stringify(selectedVariables || []), JSON.stringify(variableOverrides || {}), JSON.stringify(caseExclusionRules || {}), JSON.stringify(explicitExclusions || {}), JSON.stringify(transformations || []), JSON.stringify(missingDataConfig || {}), isSynthetic !== undefined ? (isSynthetic ? 1 : 0) : draft.synthetic_data_marker, draftId);

  const updated = DatasetsRepository.getQuery6(draftId) as any;
  res.json({
    ...updated,
    sourceScope: safeParseJson(updated.source_scope, {}),
    selectedVariables: safeParseJson(updated.selected_variables, []),
    variableOverrides: safeParseJson(updated.variable_overrides, {}),
    caseExclusionRules: safeParseJson(updated.case_exclusion_rules, {}),
    explicitExclusions: safeParseJson(updated.explicit_exclusions, {}),
    transformations: safeParseJson(updated.transformations, []),
    missingDataConfig: safeParseJson(updated.missing_data_config, {}),
    isSynthetic: updated.synthetic_data_marker === 1
  });
});

datasetsRouter.delete("/dataset-drafts/:draftId", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;
  const draft = DatasetsRepository.getQuery6(draftId) as any;
  if (!draft) return res.status(404).json({ error: "Dataset draft not found" });

  let authorized = req.user.role === "administrator";
  const project = DatasetsRepository.getQuery4(draft.project_id) as any;
  if (!authorized && project) {
    const workspace = DatasetsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DatasetsRepository.getQuery2(draft.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  DatasetsRepository.runQuery(draftId);
  res.json({ success: true });
});

// 5. Dataset Draft computed preview and validation
datasetsRouter.post("/dataset-drafts/:draftId/preview", authorizeUser, (req: any, res) => {
  const { draftId } = req.params;
  const draft = DatasetsRepository.getQuery6(draftId) as any;
  if (!draft) return res.status(404).json({ error: "Dataset draft not found" });

  let authorized = req.user.role === "administrator";
  const project = DatasetsRepository.getQuery4(draft.project_id) as any;
  if (!authorized && project) {
    const workspace = DatasetsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DatasetsRepository.getQuery2(draft.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const sourceScope = safeParseJson((draft as any).source_scope, {});
  const selectedVariables = safeParseJson((draft as any).selected_variables, []);
  const variableOverrides = safeParseJson((draft as any).variable_overrides, {});
  const caseExclusionRules = safeParseJson((draft as any).case_exclusion_rules, {});
  const explicitExclusions = safeParseJson((draft as any).explicit_exclusions, {});
  const transformations = safeParseJson((draft as any).transformations, []);
  const missingDataConfig = safeParseJson((draft as any).missing_data_config, {});

  const compiled = compileDataset(
    draft.project_id,
    sourceScope,
    selectedVariables,
    variableOverrides,
    caseExclusionRules,
    explicitExclusions,
    transformations,
    missingDataConfig
  );

  res.json(compiled);
});

// 6. Freeze Dataset Version
datasetsRouter.post("/dataset-drafts/:draftId/freeze", authorizeResearcher, (req: any, res) => {
  const { draftId } = req.params;

  const draft = DatasetsRepository.getQuery6(draftId) as any;
  if (!draft) return res.status(404).json({ error: "Dataset draft not found" });

  let authorized = req.user.role === "administrator";
  const project = DatasetsRepository.getQuery4(draft.project_id) as any;
  if (!authorized && project) {
    const workspace = DatasetsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DatasetsRepository.getQuery2(draft.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }
  try {
    const result = executeDatasetFreeze(draft, req.user, db, compileDataset, calculateFingerprint, crypto);

    // Check if auto-pipeline is enabled for this project
    const projectRow = DatasetsRepository.getQuery5(draft.project_id) as { auto_pipeline_enabled: number } | undefined;
    if (projectRow && projectRow.auto_pipeline_enabled === 1) {
      // Run the pipeline asynchronously in the background so it does not block the HTTP response
      runAutomatedPipeline(db, draft.project_id, result.id, req.user)
        .then(() => console.log(`Automated pipeline completed successfully for project ${draft.project_id}, dataset version ${result.id}`))
        .catch((err: any) => console.error(`Automated pipeline error for project ${draft.project_id}:`, err));
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to freeze dataset", details: error.message });
  }
});

// 7. Get Dataset Versions list and detail
datasetsRouter.get("/projects/:projectId/dataset-versions", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const versions = DatasetsRepository.allQuery(projectId) as any[];
  res.json(versions.map(v => ({
    ...v,
    sourceScope: safeParseJson((v as any).source_scope, {}),
    selectedVariables: safeParseJson((v as any).selected_variables, []),
    variableOverrides: safeParseJson((v as any).variable_overrides, {}),
    caseExclusionRules: safeParseJson((v as any).case_exclusion_rules, {}),
    explicitExclusions: safeParseJson((v as any).explicit_exclusions, {}),
    transformations: safeParseJson((v as any).transformations, []),
    missingDataConfig: safeParseJson((v as any).missing_data_config, {}),
    provenance: safeParseJson((v as any).provenance_manifest, {}),
    isSynthetic: v.synthetic_data_marker === 1
  })));
});

datasetsRouter.get("/dataset-versions/:versionId", authorizeUser, (req: any, res) => {
  const { versionId } = req.params;
  const v = DatasetsRepository.getQuery1(versionId) as any;
  if (!v) return res.status(404).json({ error: "Dataset version not found" });

  let authorized = req.user.role === "administrator";
  const project = DatasetsRepository.getQuery4(v.project_id) as any;
  if (!authorized && project) {
    const workspace = DatasetsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DatasetsRepository.getQuery2(v.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const compiledCases = safeParseJson((v as any).source_submission_references, []);

  const currentCompiled = compileDataset(
    v.project_id,
    safeParseJson((v as any).source_scope, {}),
    safeParseJson((v as any).selected_variables, []),
    safeParseJson((v as any).variable_overrides, {}),
    safeParseJson((v as any).case_exclusion_rules, {}),
    safeParseJson((v as any).explicit_exclusions, {}),
    safeParseJson((v as any).transformations, []),
    safeParseJson((v as any).missing_data_config, {})
  );
  
  const currentFingerprint = calculateFingerprint(currentCompiled.cases);
  const isSourceChanged = currentFingerprint !== v.source_data_fingerprint;

  res.json({
    version: {
      ...v,
      sourceScope: safeParseJson((v as any).source_scope, {}),
      selectedVariables: safeParseJson((v as any).selected_variables, []),
      variableOverrides: safeParseJson((v as any).variable_overrides, {}),
      caseExclusionRules: safeParseJson((v as any).case_exclusion_rules, {}),
      explicitExclusions: safeParseJson((v as any).explicit_exclusions, {}),
      transformations: safeParseJson((v as any).transformations, []),
      missingDataConfig: safeParseJson((v as any).missing_data_config, {}),
      provenance: safeParseJson((v as any).provenance_manifest, {}),
      isSourceChanged,
      casesCount: Array.isArray(compiledCases) ? compiledCases.length : 0,
      isSynthetic: v.synthetic_data_marker === 1
    },
    cases: compiledCases
  });
});

datasetsRouter.put("/dataset-versions/:versionId", authorizeResearcher, (req: any, res) => {
  return res.status(405).json({ error: "Frozen Dataset Versions are immutable. Use Re-draft to create a new editable Dataset Draft." });
});

datasetsRouter.delete("/dataset-versions/:versionId", authorizeResearcher, (req: any, res) => {
  return res.status(405).json({ error: "Frozen Dataset Versions are immutable and cannot be deleted." });
});

// Re-draft version: Create a new draft using the frozen parameters of a version!
datasetsRouter.post("/dataset-versions/:versionId/re-draft", authorizeResearcher, (req: any, res) => {
  const { versionId } = req.params;
  const v = DatasetsRepository.getQuery1(versionId) as any;
  if (!v) return res.status(404).json({ error: "Version not found" });

  let authorized = req.user.role === "administrator";
  const project = DatasetsRepository.getQuery4(v.project_id) as any;
  if (!authorized && project) {
    const workspace = DatasetsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DatasetsRepository.getQuery2(v.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }
  try {
    const result = executeDatasetRedraft(v, req.user, db, crypto);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: "Failed to create draft", details: error.message });
  }
});


// ==========================================
