import { DatabaseAdapter } from "../db/adapter.ts";

export const AnalysisRepository = {
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM ai_study_reports WHERE publication_id = ? ORDER BY created_at DESC LIMIT 1", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run(`
          UPDATE ai_study_reports 
          SET status = 'failed', error_message = ?, completed_at = ?
          WHERE id = ?
        `, ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
          UPDATE ai_study_reports 
          SET status = 'complete', report_text = ?, completed_at = ?, source_result_set_ids = ?
          WHERE id = ?
        `, ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM instrument_versions WHERE id = ?", ...args),
  allQuery: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery1: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery2: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery3: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM computation_result_sets WHERE id = ?", ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO ai_study_reports (id, publication_id, dataset_version_id, status, created_at)
      VALUES (?, ?, ?, ?, ?)
    `, ...args),
  allQuery4: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM dataset_versions WHERE project_id = ? ORDER BY created_at DESC", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE id = ?", ...args),
  allQuery5: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM raw_submissions WHERE publication_id = ?", ...args),
  allQuery6: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM participant_sessions WHERE publication_id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id, name, description FROM research_projects WHERE id = ?", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT owner_id FROM workspaces WHERE id = ?", ...args),
  getQuery7: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  getQuery8: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_versions WHERE id = ?", ...args),
  execQuery: (...args: any[]) => DatabaseAdapter.exec(`
  CREATE TABLE IF NOT EXISTS ai_study_reports (
    id TEXT PRIMARY KEY,
    publication_id TEXT,
    dataset_version_id TEXT,
    source_result_set_ids TEXT,
    status TEXT,
    report_text TEXT,
    error_message TEXT,
    created_at TEXT,
    completed_at TEXT
  );
`),
};
