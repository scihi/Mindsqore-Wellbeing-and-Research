import { runLinearRegression, runBinaryLogisticRegression } from "../../../services/modelingEngine.ts";
import type { EngineConfig } from "../types.ts";

// Was a local function inside server.ts; unchanged in behavior.
function runModeling(
  modelFamily: string,
  joinedData: any[],
  outcomeVariable: string,
  predictorVariables: string[],
  categoricalCoding: Record<string, string>,
  logisticEventCoding: string | number,
  missingDataPolicy: string,
  confidenceLevel: number,
  modelOptions?: { maxIterations?: number; tolerance?: number }
) {
  if (modelFamily === "simple-linear" || modelFamily === "multiple-linear") {
    return runLinearRegression(joinedData, outcomeVariable, predictorVariables, categoricalCoding, missingDataPolicy as any, confidenceLevel);
  } else if (modelFamily === "binary-logistic") {
    return runBinaryLogisticRegression(joinedData, outcomeVariable, predictorVariables, categoricalCoding, logisticEventCoding, missingDataPolicy as any, confidenceLevel, modelOptions);
  }
  return { error: `Unsupported model family: ${modelFamily}` };
}

export const modelingEngineConfig: EngineConfig = {
  key: "model",
  label: "Model Configuration",
  draftsTable: "model_configuration_drafts",
  versionsTable: "model_configuration_versions",
  resultsTable: "model_result_sets",
  resultsFkColumn: "model_version_id",
  idPrefix: { draft: "mcd", version: "mcv", result: "mrs" },
  defaultDraftName: "Untitled Model Draft",

  // Modeling's wire keys were already snake_case matching the DB columns,
  // so key === column throughout (kept as-is for frontend compatibility).
  fields: [
    { key: "model_family", column: "model_family", json: false, default: "simple-linear" },
    { key: "outcome_variable", column: "outcome_variable", json: false, default: "" },
    { key: "predictor_variables", column: "predictor_variables", json: true, default: [] },
    { key: "categorical_coding", column: "categorical_coding", json: true, default: {} },
    { key: "logistic_event_coding", column: "logistic_event_coding", json: false, default: "" },
    { key: "missing_data_policy", column: "missing_data_policy", json: false, default: "listwise" },
    { key: "confidence_level", column: "confidence_level", json: false, default: 0.95 },
    { key: "model_options", column: "model_options", json: true, default: {} },
  ],

  compute: (joinedData, row) =>
    runModeling(
      row.model_family,
      joinedData,
      row.outcome_variable,
      row.predictor_variables,
      row.categorical_coding,
      row.logistic_event_coding,
      row.missing_data_policy || "listwise",
      row.confidence_level || 0.95,
      row.model_options
    ),
};
