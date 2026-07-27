import { DatabaseAdapter } from "../db/adapter.ts";

export const DashboardsRepository = {
  runQuery: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE raw_submissions
    SET responses = ?
    WHERE id = ?
  `, ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO response_amendments (id, submission_id, question_id, original_value, new_value, amended_by, amended_at, reason)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT owner_id FROM workspaces WHERE id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM raw_submissions WHERE id = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM participant_sessions WHERE id = ?", ...args),
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT DISTINCT session_id FROM participant_responses", ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM raw_submissions WHERE publication_id = ?", ...args),
  allQuery2: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM participant_sessions WHERE publication_id = ?", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE id = ?", ...args),
};
