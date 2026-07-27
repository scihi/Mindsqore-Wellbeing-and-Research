import { DatabaseAdapter } from "../db/adapter.ts";

export const InstrumentsRepository = {
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM instrument_versions WHERE id = ?", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run("UPDATE research_instruments SET status = 'published', updated_at = ? WHERE id = ?", ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO instrument_versions (id, instrument_id, version, title, description, questions, subscales, score_ranges, published_at, published_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  getMaxInstrumentVersions: (...args: any[]) => DatabaseAdapter.get("SELECT MAX(version) as max_v FROM instrument_versions WHERE instrument_id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT owner_id FROM workspaces WHERE id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_instruments WHERE id = ?", ...args),
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM instrument_versions WHERE instrument_id = ? ORDER BY version DESC", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT project_id FROM research_instruments WHERE id = ?", ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE research_instruments
    SET title = ?, description = ?, status = ?, config = ?, updated_at = ?
    WHERE id = ?
  `, ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO research_instruments (id, project_id, title, description, status, config, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM research_instruments WHERE project_id = ?", ...args),
};
