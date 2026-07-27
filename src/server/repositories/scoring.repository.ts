import { DatabaseAdapter } from "../db/adapter.ts";

export const ScoringRepository = {
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM computation_result_sets WHERE id = ?", ...args),
  allQuery: (...args: any[]) => DatabaseAdapter.all(`
    SELECT c.*, s.name as scoring_name, s.version_number as scoring_version, d.name as dataset_name, d.version_number as dataset_version
    FROM computation_result_sets c
    JOIN scoring_configuration_versions s ON c.scoring_version_id = s.id
    JOIN dataset_versions d ON c.dataset_version_id = d.id
    WHERE c.project_id = ? ORDER BY c.created_at DESC
  `, ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspaces WHERE id = ? AND owner_id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_versions WHERE id = ?", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM scoring_configuration_versions WHERE id = ?", ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM scoring_configuration_versions WHERE project_id = ? ORDER BY created_at DESC", ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM scoring_configuration_drafts WHERE id = ?", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE scoring_configuration_drafts
    SET name = ?, description = ?, updated_at = ?, outputs = ?, item_memberships = ?, response_coding = ?, reverse_coding = ?, formulas = ?, missing_item_policies = ?
    WHERE id = ?
  `, ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO scoring_configuration_drafts (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  allQuery2: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM scoring_configuration_drafts WHERE project_id = ? ORDER BY created_at DESC", ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO computation_result_sets (id, project_id, scoring_version_id, dataset_version_id, creator_id, created_at, cases_count, results, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO scoring_configuration_versions (id, draft_id, version_number, project_id, instrument_version_id, name, description, creator_id, created_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  getMaxScoringConfigurationVersions: (...args: any[]) => DatabaseAdapter.get("SELECT MAX(version_number) as max_v FROM scoring_configuration_versions WHERE draft_id = ? OR name = ?", ...args),
  getComputationResultSetsByDatasetId: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM computation_result_sets WHERE dataset_version_id = ? ORDER BY created_at ASC", ...args),
};
