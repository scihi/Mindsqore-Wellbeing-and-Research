import crypto from "node:crypto";
import { getJoinedData } from "./getJoinedData.ts";
import { publishScoringVersion, executeScoringComputation } from "../services/scoringService.ts";
import { psychometricEngineConfig } from "./engines/psychometric.engine.ts";
import { efaEngineConfig } from "./engines/efa.engine.ts";
import { modelingEngineConfig } from "./engines/modeling.engine.ts";
import type { EngineConfig, FieldSpec } from "./types.ts";
import { Worker } from "node:worker_threads";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { EngineRepository } from "../repositories/engine.repository.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to parse database fields
function parseFields(row: Record<string, any>, fields: FieldSpec[]): Record<string, any> {
  const parsed = { ...row };
  for (const f of fields) {
    if (f.json) {
      try {
        const raw = row[f.column];
        if (typeof raw === "object" && raw !== null) {
          parsed[f.column] = raw;
        } else {
          parsed[f.column] = JSON.parse(raw ?? "null") ?? (typeof f.default === "object" ? f.default : null);
        }
      } catch (e) {
        parsed[f.column] = row[f.column] ?? (typeof f.default === "object" ? f.default : null);
      }
    }
    if (f.key !== f.column) {
      parsed[f.key] = parsed[f.column];
    }
  }
  return parsed;
}

// Helper to stringify fields for database storage
function stringifyField(f: FieldSpec, value: unknown): any {
  return f.json ? JSON.stringify(value) : value;
}

// Helper to calculate default case counts
function defaultCaseCounts(result: any, joinedData: any[]) {
  const original = result?.originalN ?? joinedData.length;
  const analyzed = result?.analyzedN ?? result?.N ?? joinedData.length;
  const excluded = result?.excludedN ?? Math.max(0, original - analyzed);
  return { original, analyzed, excluded };
}

// Logging helper for pipeline_logs
export function logPipelineStep(
  db: any,
  projectId: string,
  datasetVersionId: string,
  stage: string,
  status: string,
  message: string
) {
  const logId = "pll-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  try {
    EngineRepository.runQuery2(logId, projectId, datasetVersionId, stage, status, message, now);
    console.log(`[Pipeline Log] Project: ${projectId}, Stage: ${stage}, Status: ${status}, Msg: ${message}`);
  } catch (err: any) {
    console.error("Failed to write log to pipeline_logs table:", err.message);
  }
}

// Helper to execute math in OS-level Worker threads
function runMathWorker(payload: any): Promise<any> {
  return new Promise((resolve, reject) => {
    let workerPath = "";
    if (process.env.NODE_ENV === "production") {
      workerPath = path.resolve(__dirname, "./math.worker.cjs");
      if (!fs.existsSync(workerPath)) {
        workerPath = path.resolve(__dirname, "../dist/math.worker.cjs");
      }
    } else {
      workerPath = path.resolve(__dirname, "./math.worker.ts");
    }

    const worker = new Worker(workerPath, { workerData: payload });

    worker.on("message", (msg: any) => {
      if (msg.success) {
        resolve(msg.result);
      } else {
        reject(new Error(msg.error || "Unknown worker error"));
      }
    });

    worker.on("error", (err) => {
      reject(err);
    });

    worker.on("exit", (code) => {
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}

// Run a single generic engine stage
async function runPipelineStage(
  db: any,
  config: EngineConfig,
  draft: any,
  datasetVersionId: string,
  computationResultSetId: string | null,
  user: any
) {
  const fields = config.fields;
  const parsedRow = parseFields(draft, fields);

  // Run pre-flight validation if defined
  if (config.validate) {
    const joinedData = getJoinedData(db, datasetVersionId, computationResultSetId);
    const validation = config.validate(joinedData, parsedRow);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.issues.map(i => i.message).join("; ")}`);
    }
  }

  // Create configuration version
  const versionId = `${config.idPrefix.version}-${crypto.randomUUID().substring(0, 8)}`;
  const currentMax = EngineRepository.getMax_(`SELECT MAX(version_number) as max_v FROM ${config.versionsTable} WHERE draft_id = ?`, draft.id) as any;
  const nextV = (currentMax?.max_v || 0) + 1;
  const now = new Date().toISOString();

  const fingerprintPayload: Record<string, any> = {
    dataset_version_id: datasetVersionId,
    computation_result_set_id: computationResultSetId,
  };
  for (const f of fields) {
    fingerprintPayload[f.column] = draft[f.column];
  }
  const fingerprint = crypto.createHash("sha256").update(JSON.stringify(fingerprintPayload)).digest("hex").substring(0, 16);

  const provenance = {
    publishedBy: user.name || "Automated Pipeline",
    publishedAt: now,
    sourceDraftId: draft.id,
    versionNumber: nextV,
    datasetVersionId: datasetVersionId,
    computationResultSetId: computationResultSetId,
  };

  const columns = ["id", "draft_id", "version_number", "project_id", "dataset_version_id", "computation_result_set_id", "name", "description", "creator_id", "created_at", ...fields.map((f) => f.column), "fingerprint", "provenance_manifest"];
  const values = [versionId, draft.id, nextV, draft.project_id, datasetVersionId, computationResultSetId, draft.name || `Version ${nextV}`, draft.description || "", user.id, now, ...fields.map((f) => draft[f.column]), fingerprint, JSON.stringify(provenance)];

  EngineRepository.runQuery1(`INSERT INTO ${config.versionsTable} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, ...values);

  // Run the computation in the Worker Thread
  const joinedData = getJoinedData(db, datasetVersionId, computationResultSetId);
  const result = await runMathWorker({
    type: config.key,
    joinedData,
    isSynthetic: (joinedData as any).isSynthetic,
    row: parsedRow
  });
  if (result?.error) {
    throw new Error(result.error);
  }

  // Save the result
  const counts = (config.caseCounts ?? defaultCaseCounts)(result, joinedData);
  const runId = `${config.idPrefix.result}-${crypto.randomUUID().substring(0, 8)}`;

  const resultProvenance = {
    creator: user.name || "Automated Pipeline",
    runAt: now,
    sourceVersionId: versionId,
    datasetVersionId,
    computationResultSetId,
    fingerprint,
  };

  const extra = config.buildRunResultExtra ? config.buildRunResultExtra(result, parsedRow) : {};
  const resultExtraFields = config.resultExtraFields || [];

  const resultColumns = ["id", "project_id", config.resultsFkColumn, "dataset_version_id", "computation_result_set_id", "creator_id", "created_at", "cases_original", "cases_analyzed", "cases_excluded", "results", "diagnostics", "provenance_manifest", ...resultExtraFields.map((f) => f.column)];
  const resultValues = [
    runId,
    draft.project_id,
    versionId,
    datasetVersionId,
    computationResultSetId,
    user.id,
    now,
    counts.original,
    counts.analyzed,
    counts.excluded,
    JSON.stringify(result),
    JSON.stringify(result?.diagnostics || []),
    JSON.stringify(resultProvenance),
    ...resultExtraFields.map((f) => stringifyField(f, extra[f.key] ?? f.default)),
  ];

  EngineRepository.runQuery(`INSERT INTO ${config.resultsTable} (${resultColumns.join(", ")}) VALUES (${resultColumns.map(() => "?").join(", ")})`, ...resultValues);

  return runId;
}

// The main export to trigger the automated pipeline execution sequentially
export async function runAutomatedPipeline(db: any, projectId: string, datasetVersionId: string, user: any) {
  console.log(`Triggering automated pipeline for project ${projectId} and dataset version ${datasetVersionId}...`);

  // Log start
  logPipelineStep(db, projectId, datasetVersionId, "pipeline_init", "success", "Automated analysis pipeline sequence initialized.");

  // Retrieve dataset version
  const datasetVersion = EngineRepository.getQuery1(datasetVersionId);
  if (!datasetVersion) {
    logPipelineStep(db, projectId, datasetVersionId, "pipeline_init", "failed", `Dataset version ${datasetVersionId} not found.`);
    return null;
  }

  let computationResultSetId: string | null = null;
  const psychometricIds: string[] = [];
  const efaIds: string[] = [];
  const regressionIds: string[] = [];

  // --- STAGE 1: SCORING ---
  const scoringDrafts = EngineRepository.allQuery3(projectId) as any[];
  if (scoringDrafts.length > 0) {
    for (const draft of scoringDrafts) {
      try {
        const versionId = publishScoringVersion(draft, user, db, crypto);
        const scoringVersion = EngineRepository.getQuery(versionId);
        computationResultSetId = executeScoringComputation(scoringVersion, datasetVersion, user, db, crypto);
        logPipelineStep(db, projectId, datasetVersionId, "scoring", "success", `Scoring completed successfully. Created computation result set ${computationResultSetId}`);
      } catch (err: any) {
        logPipelineStep(db, projectId, datasetVersionId, "scoring", "failed", `Scoring draft "${draft.name}" execution failed: ${err.message}`);
      }
    }
  } else {
    logPipelineStep(db, projectId, datasetVersionId, "scoring", "warning", "No active scoring configuration draft found for this project. Skipping subscale scoring.");
  }

  // --- STAGE 2: PSYCHOMETRICS & RELIABILITY ---
  const psychometricDrafts = EngineRepository.allQuery2(projectId) as any[];
  if (psychometricDrafts.length > 0) {
    for (const draft of psychometricDrafts) {
      try {
        const runId = await runPipelineStage(db, psychometricEngineConfig, draft, datasetVersionId, computationResultSetId, user);
        psychometricIds.push(runId);
        logPipelineStep(db, projectId, datasetVersionId, "psychometrics", "success", `Psychometric reliability analysis ("${draft.name}") completed successfully. Created result set ${runId}`);
      } catch (err: any) {
        logPipelineStep(db, projectId, datasetVersionId, "psychometrics", "failed", `Psychometric reliability draft "${draft.name}" failed: ${err.message}`);
      }
    }
  } else {
    logPipelineStep(db, projectId, datasetVersionId, "psychometrics", "warning", "No active psychometric draft found. Skipping reliability analysis.");
  }

  // --- STAGE 3: EXPLORATORY FACTOR ANALYSIS (EFA) ---
  const efaDrafts = EngineRepository.allQuery1(projectId) as any[];
  if (efaDrafts.length > 0) {
    for (const draft of efaDrafts) {
      try {
        const runId = await runPipelineStage(db, efaEngineConfig, draft, datasetVersionId, computationResultSetId, user);
        efaIds.push(runId);
        logPipelineStep(db, projectId, datasetVersionId, "efa", "success", `EFA ("${draft.name}") completed successfully. Created result set ${runId}`);
      } catch (err: any) {
        logPipelineStep(db, projectId, datasetVersionId, "efa", "failed", `EFA draft "${draft.name}" failed: ${err.message}`);
      }
    }
  } else {
    logPipelineStep(db, projectId, datasetVersionId, "efa", "warning", "No active EFA draft found. Skipping Exploratory Factor Analysis.");
  }

  // --- STAGE 4: REGRESSION / MODELING ---
  const modelDrafts = EngineRepository.allQuery(projectId) as any[];
  if (modelDrafts.length > 0) {
    for (const draft of modelDrafts) {
      try {
        const runId = await runPipelineStage(db, modelingEngineConfig, draft, datasetVersionId, computationResultSetId, user);
        regressionIds.push(runId);
        logPipelineStep(db, projectId, datasetVersionId, "regression", "success", `Regression modeling ("${draft.name}") completed successfully. Created result set ${runId}`);
      } catch (err: any) {
        logPipelineStep(db, projectId, datasetVersionId, "regression", "failed", `Regression draft "${draft.name}" failed: ${err.message}`);
      }
    }
  } else {
    logPipelineStep(db, projectId, datasetVersionId, "regression", "warning", "No active regression model draft found. Skipping OLS modeling.");
  }

  logPipelineStep(db, projectId, datasetVersionId, "pipeline_complete", "success", "Automated analysis pipeline sequence completed.");

  return {
    computationResultSetId,
    psychometricIds,
    efaIds,
    regressionIds
  };
}
