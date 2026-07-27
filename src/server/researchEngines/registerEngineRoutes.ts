import { db } from "../db.ts";
import crypto from "node:crypto";
import type { Express } from "express";
import { authorizeUser, authorizeResearcher, checkProjectAccess } from "../middleware/auth.ts";
import { getJoinedData } from "./getJoinedData.ts";
import type { EngineConfig, FieldSpec } from "./types.ts";
import { EngineRepository } from "../repositories/engine.repository.ts";

// ==========================================================================
// Research Engine Framework — generic route layer
//
// Registers the full draft -> version -> result lifecycle for one engine:
//   POST   /api/research/projects/:projectId/{key}-drafts
//   GET    /api/research/projects/:projectId/{key}-drafts
//   GET    /api/research/{key}-drafts/:draftId
//   PUT    /api/research/{key}-drafts/:draftId
//   DELETE /api/research/{key}-drafts/:draftId
//   POST   /api/research/{key}-drafts/:draftId/test
//   POST   /api/research/{key}-drafts/:draftId/publish
//   GET    /api/research/projects/:projectId/{key}-versions
//   GET    /api/research/{key}-versions/:versionId
//   PUT    /api/research/{key}-versions/:versionId      -> 405 (immutable)
//   DELETE /api/research/{key}-versions/:versionId      -> 405 (immutable)
//   POST   /api/research/{key}-versions/:versionId/run
//   GET    /api/research/projects/:projectId/{key}-results
//   GET    /api/research/{key}-results/:resultId
//   PUT    /api/research/{key}-results/:resultId        -> 405 (immutable)
//   DELETE /api/research/{key}-results/:resultId        -> 405 (immutable)
//
// This replaces four ~280-line copy-pasted blocks that used to live inline
// in server.ts (one per engine). Every engine gets the same access-control
// checks, the same try/catch error handling, and the same CRUD surface
// (including DELETE on drafts, which two of the four engines were
// previously missing) from one place, instead of four places that could
// silently drift out of sync with each other.
// ==========================================================================

function safeParseJson(value: any, fallback: any = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch (e) {
    return fallback;
  }
}

function parseFields(row: Record<string, any>, fields: FieldSpec[]): Record<string, any> {
  const parsed = { ...row };
  for (const f of fields) {
    if (f.json) {
      const raw = row[f.column];
      if (raw === null || raw === undefined) {
        parsed[f.column] = typeof f.default === "object" ? f.default : null;
      } else if (typeof raw === "object") {
        parsed[f.column] = raw;
      } else {
        try {
          parsed[f.column] = JSON.parse(raw) ?? (typeof f.default === "object" ? f.default : null);
        } catch (e) {
          parsed[f.column] = raw;
        }
      }
    }
    if (f.key !== f.column) {
      parsed[f.key] = parsed[f.column];
    }
  }
  return parsed;
}

function stringifyField(f: FieldSpec, value: unknown): any {
  return f.json ? JSON.stringify(value) : value;
}

function defaultCaseCounts(result: any, joinedData: any[]) {
  const original = result?.originalN ?? joinedData.length;
  const analyzed = result?.analyzedN ?? result?.N ?? joinedData.length;
  const excluded = result?.excludedN ?? Math.max(0, original - analyzed);
  return { original, analyzed, excluded };
}

interface ImmutabilityGuardResult {
  isCosmeticOnly: boolean;
  modifiedKeys: string[];
  forbiddenKeys: string[];
}

function evaluateVersionMutation(
  existingRecord: Record<string, any>,
  incomingPayload: Record<string, any>,
  fields: FieldSpec[],
  allowedCosmeticKeys: string[] = ["name", "description"]
): ImmutabilityGuardResult {
  const modifiedKeys: string[] = [];
  const forbiddenKeys: string[] = [];

  // Parse existing fields
  const parsedExisting: Record<string, any> = {
    name: existingRecord.name,
    description: existingRecord.description,
  };
  for (const f of fields) {
    let val = existingRecord[f.column];
    if (f.json) {
      try {
        val = JSON.parse(val ?? "null");
      } catch (e) {
        val = null;
      }
    }
    parsedExisting[f.key] = val;
  }

  // 1. Compare name and description
  for (const cosmeticKey of allowedCosmeticKeys) {
    const incomingVal = incomingPayload[cosmeticKey];
    if (incomingVal !== undefined && incomingVal !== existingRecord[cosmeticKey]) {
      modifiedKeys.push(cosmeticKey);
    }
  }

  // 2. Compare fields
  for (const f of fields) {
    const existingVal = parsedExisting[f.key];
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

  // 3. Compare dataset / computation FKs
  const datasetKeys = ["dataset_version_id", "datasetVersionId"];
  for (const dk of datasetKeys) {
    const incomingVal = incomingPayload[dk];
    if (incomingVal !== undefined && incomingVal !== existingRecord.dataset_version_id) {
      modifiedKeys.push("dataset_version_id");
      forbiddenKeys.push("dataset_version_id");
    }
  }

  const computationKeys = ["computation_result_set_id", "computationResultSetId"];
  for (const ck of computationKeys) {
    const incomingVal = incomingPayload[ck];
    if (incomingVal !== undefined && incomingVal !== existingRecord.computation_result_set_id) {
      modifiedKeys.push("computation_result_set_id");
      forbiddenKeys.push("computation_result_set_id");
    }
  }

  return {
    isCosmeticOnly: modifiedKeys.length > 0 && forbiddenKeys.length === 0,
    modifiedKeys,
    forbiddenKeys
  };
}

export function registerEngineRoutes(app: Express, config: EngineConfig) {
  const { key, fields, resultExtraFields = [] } = config;

  const notFound = (label: string) => ({ error: `${label} not found` });
  const immutable = (label: string, action: string) => ({ error: `Published ${label} ${action} are immutable.` });

  function requireProjectAccess(userId: string, projectId: string): boolean {
    return checkProjectAccess(userId, projectId);
  }

  function runValidation(joinedData: any[], row: Record<string, any>): string | null {
    if (!config.validate) return null;
    const result = config.validate(joinedData, row);
    if (!result.isValid) {
      return result.issues.map((i) => i.message).join("; ");
    }
    return null;
  }

  // ---- Drafts ------------------------------------------------------------

  app.post(`/api/research/projects/:projectId/${key}-drafts`, authorizeResearcher, (req: any, res: any) => {
    const { projectId } = req.params;
    if (!requireProjectAccess(req.user.id, projectId)) return res.status(403).json({ error: "Access denied." });

    const { name, datasetVersionId, computationResultSetId } = req.body;
    const draftId = `${config.idPrefix.draft}-${crypto.randomUUID().substring(0, 8)}`;
    const now = new Date().toISOString();

    const columns = ["id", "project_id", "dataset_version_id", "computation_result_set_id", "name", "description", "creator_id", "created_at", "updated_at", ...fields.map((f) => f.column)];
    const values = [
      draftId,
      projectId,
      datasetVersionId ?? null,
      computationResultSetId ?? null,
      name || config.defaultDraftName,
      req.body.description || "",
      req.user.id,
      now,
      now,
      ...fields.map((f) => stringifyField(f, req.body[f.key] !== undefined ? req.body[f.key] : f.default))
    ];

    EngineRepository.runQuery6(`INSERT INTO ${config.draftsTable} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, ...values);
    res.json({ id: draftId });
  });

  app.get(`/api/research/projects/:projectId/${key}-drafts`, authorizeUser, (req: any, res: any) => {
    const { projectId } = req.params;
    if (!requireProjectAccess(req.user.id, projectId)) return res.status(403).json({ error: "Access denied." });

    const drafts = EngineRepository.allQuery6(`SELECT * FROM ${config.draftsTable} WHERE project_id = ? ORDER BY created_at DESC`, projectId) as any[];
    res.json(drafts.map((d) => parseFields(d, fields)));
  });

  app.get(`/api/research/${key}-drafts/:draftId`, authorizeUser, (req: any, res: any) => {
    const draft = EngineRepository.getQuery4(`SELECT * FROM ${config.draftsTable} WHERE id = ?`, req.params.draftId) as any;
    if (!draft) return res.status(404).json(notFound(`${config.label} draft`));
    if (!requireProjectAccess(req.user.id, draft.project_id)) return res.status(403).json({ error: "Access denied." });
    res.json(parseFields(draft, fields));
  });

  app.put(`/api/research/${key}-drafts/:draftId`, authorizeResearcher, (req: any, res: any) => {
    const draft = EngineRepository.getQuery4(`SELECT * FROM ${config.draftsTable} WHERE id = ?`, req.params.draftId) as any;
    if (!draft) return res.status(404).json(notFound(`${config.label} draft`));
    if (!requireProjectAccess(req.user.id, draft.project_id)) return res.status(403).json({ error: "Access denied." });

    const now = new Date().toISOString();
    const { name, description } = req.body;
    const setCols = ["name = ?", "description = ?", ...fields.map((f) => `${f.column} = ?`), "updated_at = ?"];
    const setVals = [
      name !== undefined ? name : draft.name,
      description !== undefined ? description : draft.description,
      ...fields.map((f) => (req.body[f.key] !== undefined ? stringifyField(f, req.body[f.key]) : draft[f.column])),
      now,
    ];

    EngineRepository.runQuery5(`UPDATE ${config.draftsTable} SET ${setCols.join(", ")} WHERE id = ?`, ...setVals, req.params.draftId);
    res.json({ success: true });
  });

  app.delete(`/api/research/${key}-drafts/:draftId`, authorizeResearcher, (req: any, res: any) => {
    const draft = EngineRepository.getQuery4(`SELECT * FROM ${config.draftsTable} WHERE id = ?`, req.params.draftId) as any;
    if (!draft) return res.status(404).json(notFound(`${config.label} draft`));
    if (!requireProjectAccess(req.user.id, draft.project_id)) return res.status(403).json({ error: "Access denied." });

    EngineRepository.runQuery4(`DELETE FROM ${config.draftsTable} WHERE id = ?`, req.params.draftId);
    res.json({ success: true });
  });

  // ---- Test (transient run against a draft) -------------------------------

  app.post(`/api/research/${key}-drafts/:draftId/test`, authorizeResearcher, (req: any, res: any) => {
    const draft = EngineRepository.getQuery4(`SELECT * FROM ${config.draftsTable} WHERE id = ?`, req.params.draftId) as any;
    if (!draft) return res.status(404).json(notFound(`${config.label} draft`));
    if (!requireProjectAccess(req.user.id, draft.project_id)) return res.status(403).json({ error: "Access denied." });

    try {
      const joinedData = getJoinedData(db, draft.dataset_version_id, draft.computation_result_set_id);
      const row = parseFields(draft, fields);

      const issue = runValidation(joinedData, row);
      if (issue) return res.status(400).json({ error: `Validation failed: ${issue}` });

      const result = config.compute(joinedData, row);
      res.json({ result });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // ---- Publish (draft -> immutable version) -------------------------------

  app.post(`/api/research/${key}-drafts/:draftId/publish`, authorizeResearcher, (req: any, res: any) => {
    const draft = EngineRepository.getQuery4(`SELECT * FROM ${config.draftsTable} WHERE id = ?`, req.params.draftId) as any;
    if (!draft) return res.status(404).json(notFound(`${config.label} draft`));
    if (!requireProjectAccess(req.user.id, draft.project_id)) return res.status(403).json({ error: "Access denied." });

    try {
      const joinedData = getJoinedData(db, draft.dataset_version_id, draft.computation_result_set_id);
      const row = parseFields(draft, fields);

      const issue = runValidation(joinedData, row);
      if (issue) return res.status(400).json({ error: `Cannot publish invalid configuration: ${issue}` });

      const versionId = `${config.idPrefix.version}-${crypto.randomUUID().substring(0, 8)}`;
      const currentMax = EngineRepository.getMax_(`SELECT MAX(version_number) as max_v FROM ${config.versionsTable} WHERE draft_id = ?`, req.params.draftId) as any;
      const nextV = (currentMax?.max_v || 0) + 1;
      const now = new Date().toISOString();

      const fingerprintPayload: Record<string, any> = {
        dataset_version_id: draft.dataset_version_id,
        computation_result_set_id: draft.computation_result_set_id,
      };
      for (const f of fields) fingerprintPayload[f.column] = row[f.column];
      const fingerprint = crypto.createHash("sha256").update(JSON.stringify(fingerprintPayload)).digest("hex").substring(0, 16);

      const provenance = {
        publishedBy: req.user.name,
        publishedAt: now,
        sourceDraftId: req.params.draftId,
        versionNumber: nextV,
        datasetVersionId: draft.dataset_version_id,
        computationResultSetId: draft.computation_result_set_id,
      };

      const columns = ["id", "draft_id", "version_number", "project_id", "dataset_version_id", "computation_result_set_id", "name", "description", "creator_id", "created_at", ...fields.map((f) => f.column), "fingerprint", "provenance_manifest"];
      const values = [versionId, req.params.draftId, nextV, draft.project_id, draft.dataset_version_id, draft.computation_result_set_id, draft.name || `Version ${nextV}`, draft.description || "", req.user.id, now, ...fields.map((f) => draft[f.column]), fingerprint, JSON.stringify(provenance)];

      EngineRepository.runQuery1(`INSERT INTO ${config.versionsTable} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, ...values);
      res.json({ id: versionId });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // ---- Versions (immutable) -----------------------------------------------

  app.get(`/api/research/projects/:projectId/${key}-versions`, authorizeUser, (req: any, res: any) => {
    const { projectId } = req.params;
    if (!requireProjectAccess(req.user.id, projectId)) return res.status(403).json({ error: "Access denied." });

    const versions = EngineRepository.allQuery5(`SELECT * FROM ${config.versionsTable} WHERE project_id = ? ORDER BY created_at DESC`, projectId) as any[];
    res.json(
      versions.map((v) => ({
        ...parseFields(v, fields),
        provenance_manifest: safeParseJson(v.provenance_manifest, {}),
      }))
    );
  });

  app.get(`/api/research/${key}-versions/:versionId`, authorizeUser, (req: any, res: any) => {
    const version = EngineRepository.getQuery3(`SELECT * FROM ${config.versionsTable} WHERE id = ?`, req.params.versionId) as any;
    if (!version) return res.status(404).json(notFound(`${config.label} version`));
    if (!requireProjectAccess(req.user.id, version.project_id)) return res.status(403).json({ error: "Access denied." });
    res.json({ ...parseFields(version, fields), provenance_manifest: safeParseJson(version.provenance_manifest, {}) });
  });

  app.put(`/api/research/${key}-versions/:versionId`, authorizeResearcher, (req: any, res: any) => {
    const version = EngineRepository.getQuery3(`SELECT * FROM ${config.versionsTable} WHERE id = ?`, req.params.versionId) as any;
    if (!version) return res.status(404).json(notFound(`${config.label} version`));
    if (!requireProjectAccess(req.user.id, version.project_id)) return res.status(403).json({ error: "Access denied." });

    const guard = evaluateVersionMutation(version, req.body, fields);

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

    EngineRepository.runQuery(`UPDATE ${config.versionsTable} SET name = ?, description = ? WHERE id = ?`, nameToSet, descToSet, req.params.versionId);

    // Audit Event logging
    const auditId = "aud-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const project = EngineRepository.getQuery2(`SELECT workspace_id FROM research_projects WHERE id = ?`, version.project_id) as any;
    const workspaceId = project?.workspace_id || null;

    EngineRepository.runQuery(`
      INSERT INTO research_audit_events (id, workspace_id, project_id, user_id, action, resource_type, resource_id, details, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      auditId,
      workspaceId,
      version.project_id,
      req.user.id,
      "TYPO_CORRECTION",
      "version_cosmetic_edit",
      req.params.versionId,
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

  app.delete(`/api/research/${key}-versions/:versionId`, authorizeUser, (_req: any, res: any) => {
    res.status(405).json(immutable(config.label, "Configuration Versions"));
  });

  // ---- Run (version -> immutable result) -----------------------------------

  app.post(`/api/research/${key}-versions/:versionId/run`, authorizeResearcher, (req: any, res: any) => {
    const version = EngineRepository.getQuery3(`SELECT * FROM ${config.versionsTable} WHERE id = ?`, req.params.versionId) as any;
    if (!version) return res.status(404).json(notFound(`${config.label} version`));
    if (!requireProjectAccess(req.user.id, version.project_id)) return res.status(403).json({ error: "Access denied." });

    try {
      const joinedData = getJoinedData(db, version.dataset_version_id, version.computation_result_set_id);
      const row = parseFields(version, fields);

      const result = config.compute(joinedData, row);
      if (result?.error) return res.status(400).json({ error: result.error });

      const counts = (config.caseCounts ?? defaultCaseCounts)(result, joinedData);
      const runId = `${config.idPrefix.result}-${crypto.randomUUID().substring(0, 8)}`;
      const now = new Date().toISOString();

      const provenance = {
        creator: req.user.name,
        runAt: now,
        sourceVersionId: req.params.versionId,
        datasetVersionId: version.dataset_version_id,
        computationResultSetId: version.computation_result_set_id,
        fingerprint: version.fingerprint,
      };

      const extra = config.buildRunResultExtra ? config.buildRunResultExtra(result, row) : {};

      const columns = ["id", "project_id", config.resultsFkColumn, "dataset_version_id", "computation_result_set_id", "creator_id", "created_at", "cases_original", "cases_analyzed", "cases_excluded", "results", "diagnostics", "provenance_manifest", ...resultExtraFields.map((f) => f.column)];
      const values = [
        runId,
        version.project_id,
        req.params.versionId,
        version.dataset_version_id,
        version.computation_result_set_id,
        req.user.id,
        now,
        counts.original,
        counts.analyzed,
        counts.excluded,
        JSON.stringify(result),
        JSON.stringify(result?.diagnostics || []),
        JSON.stringify(provenance),
        ...resultExtraFields.map((f) => stringifyField(f, extra[f.key] ?? f.default)),
      ];

      EngineRepository.runQuery3(`INSERT INTO ${config.resultsTable} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, ...values);
      res.json({ id: runId });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // ---- Results (immutable) -------------------------------------------------

  app.get(`/api/research/projects/:projectId/${key}-results`, authorizeUser, (req: any, res: any) => {
    const { projectId } = req.params;
    if (!requireProjectAccess(req.user.id, projectId)) return res.status(403).json({ error: "Access denied." });

    const results = EngineRepository.allQuery4(`SELECT * FROM ${config.resultsTable} WHERE project_id = ? ORDER BY created_at DESC`, projectId) as any[];
    res.json(
      results.map((r) => ({
        ...r,
        results: safeParseJson(r.results, {}),
        diagnostics: safeParseJson(r.diagnostics, []),
        provenance_manifest: safeParseJson(r.provenance_manifest, {}),
      }))
    );
  });

  app.get(`/api/research/${key}-results/:resultId`, authorizeUser, (req: any, res: any) => {
    const result = EngineRepository.getQuery2(`SELECT * FROM ${config.resultsTable} WHERE id = ?`, req.params.resultId) as any;
    if (!result) return res.status(404).json(notFound(`${config.label} result`));
    if (!requireProjectAccess(req.user.id, result.project_id)) return res.status(403).json({ error: "Access denied." });
    res.json({
      ...result,
      results: safeParseJson(result.results, {}),
      diagnostics: safeParseJson(result.diagnostics, []),
      provenance_manifest: safeParseJson(result.provenance_manifest, {}),
    });
  });

  app.put(`/api/research/${key}-results/:resultId`, authorizeUser, (_req: any, res: any) => {
    res.status(405).json(immutable(config.label, "Result Sets"));
  });
  app.delete(`/api/research/${key}-results/:resultId`, authorizeUser, (_req: any, res: any) => {
    res.status(405).json(immutable(config.label, "Result Sets"));
  });
}
