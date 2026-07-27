// ==========================================================================
// Research Engine Framework — shared types
//
// This is the config contract every engine (Analysis, Modeling, Psychometric,
// EFA, and any future engine) implements. One generic route layer
// (registerEngineRoutes.ts) reads this config and produces the full
// draft -> version -> result lifecycle for that engine. See
// src/server/researchEngines/README.md for the full rationale.
// ==========================================================================

/** One engine-specific column shared by the drafts and versions tables. */
export interface FieldSpec {
  /** The JSON key used on the wire (request body + response). Kept as the
   *  exact key each engine already used historically so existing frontend
   *  code keeps working unchanged. */
  key: string;
  /** The snake_case SQLite column name. */
  column: string;
  /** True if the column stores JSON.stringify'd data and needs parsing. */
  json: boolean;
  /** Default JS value used when a new draft is created and the field is
   *  omitted from the request body. */
  default: unknown;
}

export interface CaseCounts {
  original: number;
  analyzed: number;
  excluded: number;
}

export interface ValidationIssue {
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  issues: ValidationIssue[];
}

export interface EngineConfig {
  /** URL segment, e.g. "analysis" -> /api/research/.../analysis-drafts */
  key: string;
  /** Human label used in immutability / not-found error messages. */
  label: string;

  draftsTable: string;
  versionsTable: string;
  resultsTable: string;
  /** Column on the results table that references the version id,
   *  e.g. "analysis_version_id" / "model_version_id". */
  resultsFkColumn: string;

  idPrefix: { draft: string; version: string; result: string };

  /** Engine-specific columns shared by drafts + versions tables. */
  fields: FieldSpec[];
  /** Extra columns on the results table beyond the common base columns
   *  (id, project_id, {fk}, dataset_version_id, computation_result_set_id,
   *  creator_id, created_at, cases_*, results, diagnostics, provenance_manifest). */
  resultExtraFields?: FieldSpec[];

  defaultDraftName: string;

  /** Optional pre-flight validation shared by /test and /publish. Return
   *  isValid=false to reject with a 400 and the issue messages. */
  validate?: (joinedData: any[], row: Record<string, any>) => ValidationResult;

  /** Runs the actual statistical computation. `row` has all `fields`
   *  already parsed (JSON columns turned back into objects/arrays). */
  compute: (joinedData: any[], row: Record<string, any>) => any;

  /** Derive case counts from a compute() result. Defaults to reading
   *  result.originalN/analyzedN/excludedN, falling back to result.N and
   *  joinedData.length when absent. */
  caseCounts?: (result: any, joinedData: any[]) => CaseCounts;

  /** Extra columns to persist on the result row beyond resultExtraFields'
   *  defaults, computed from the actual run result. */
  buildRunResultExtra?: (result: any, row: Record<string, any>) => Record<string, any>;
}
