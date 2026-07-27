import { DatabaseAdapter } from "../db/adapter.ts";

export const DatasetsRepository = {
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM computation_result_sets WHERE id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_versions WHERE id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT owner_id FROM workspaces WHERE id = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM dataset_versions WHERE project_id = ? ORDER BY created_at DESC", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT auto_pipeline_enabled FROM research_projects WHERE id = ?", ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_drafts WHERE id = ?", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run("DELETE FROM dataset_drafts WHERE id = ?", ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE dataset_drafts
    SET name = ?, description = ?, updated_at = ?, source_scope = ?, selected_variables = ?, variable_overrides = ?, case_exclusion_rules = ?, explicit_exclusions = ?, transformations = ?, missing_data_config = ?, synthetic_data_marker = ?
    WHERE id = ?
  `, ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO dataset_drafts (id, project_id, name, description, creator_id, created_at, updated_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, synthetic_data_marker)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM dataset_drafts WHERE project_id = ? ORDER BY created_at DESC", ...args),
  allQuery2: (...args: any[]) => DatabaseAdapter.all(`
    SELECT iv.* FROM instrument_versions iv
    JOIN research_instruments ri ON iv.instrument_id = ri.id
    WHERE ri.project_id = ?
  `, ...args),
  getQuery7: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM participant_sessions WHERE id = ?", ...args),
  allQuery3: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM response_amendments WHERE submission_id = ?", ...args),
  getQuery8: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM raw_submissions WHERE id = ?", ...args),
  allQuery4: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  getQuery9: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest, synthetic_data_marker)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  countResponseAmendments: (...args: any[]) => DatabaseAdapter.get("SELECT COUNT(*) as cnt FROM response_amendments WHERE submission_id IN (SELECT id FROM raw_submissions WHERE project_id = ?)", ...args),
  allQuery5: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM raw_submissions WHERE project_id = ?", ...args),
  getMaxDatasetVersions: (...args: any[]) => DatabaseAdapter.get("SELECT MAX(version_number) as max_v FROM dataset_versions WHERE dataset_id = ?", ...args),
  allQuery6: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery7: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
};
