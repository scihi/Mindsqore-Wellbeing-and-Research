import { runAnalysis } from "../../../services/statisticalEngine.ts";
import type { EngineConfig } from "../types.ts";

export const analysisEngineConfig: EngineConfig = {
  key: "analysis",
  label: "Analysis Configuration",
  draftsTable: "analysis_configuration_drafts",
  versionsTable: "analysis_configuration_versions",
  resultsTable: "analysis_result_sets",
  resultsFkColumn: "analysis_version_id",
  idPrefix: { draft: "acd", version: "acv", result: "ars" },
  defaultDraftName: "Untitled Analysis Draft",

  fields: [
    { key: "method", column: "method", json: false, default: "" },
    { key: "variables", column: "variables", json: true, default: {} },
    { key: "options", column: "options", json: true, default: {} },
    // NOTE: unlike the other three engines, Analysis historically stored
    // missing_data_policy as a JSON-encoded string (it ran the column
    // through JSON.parse before use). Preserved here rather than silently
    // changed to plain text, since a live SQLite file may already contain
    // rows in that JSON-encoded shape. The original draft default of the
    // literal string "{}" was itself a latent bug (it produced an empty
    // object where a policy string like "pairwise" was expected); fixed
    // here to default to "pairwise".
    { key: "missingDataPolicy", column: "missing_data_policy", json: true, default: "pairwise" },
  ],

  compute: (joinedData, row) => runAnalysis(row.method, joinedData, row.variables, row.options, row.missing_data_policy || "pairwise"),
};
