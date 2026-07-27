import { runPsychometricAnalysis, validatePsychometricConfig } from "../../../services/psychometricEngine.ts";
import type { EngineConfig } from "../types.ts";

export const psychometricEngineConfig: EngineConfig = {
  key: "psychometric",
  label: "Psychometric Configuration",
  draftsTable: "psychometric_configuration_drafts",
  versionsTable: "psychometric_configuration_versions",
  resultsTable: "psychometric_result_sets",
  resultsFkColumn: "psychometric_version_id",
  idPrefix: { draft: "pmd", version: "pmv", result: "pmr" },
  defaultDraftName: "New Psychometric Draft",

  fields: [
    { key: "items", column: "items", json: true, default: [] },
    { key: "missingDataPolicy", column: "missing_data_policy", json: false, default: "listwise" },
    { key: "reliabilityOptions", column: "reliability_options", json: true, default: {} },
  ],

  validate: (joinedData, row) => validatePsychometricConfig(joinedData, row.items, row.missing_data_policy),

  compute: (joinedData, row) => runPsychometricAnalysis(joinedData, row.items, row.missing_data_policy || "listwise", row.reliability_options),
};
