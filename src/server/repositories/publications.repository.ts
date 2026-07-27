import { DatabaseAdapter } from "../db/adapter.ts";

export const PublicationsRepository = {
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM instrument_versions WHERE id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE id = ?", ...args),
  getQueryByPublicId: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE public_id = ?", ...args),
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM research_publications WHERE status = 'active' AND (is_discovery = 1 OR access_policy = 'public')", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run("DELETE FROM research_publications WHERE id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT owner_id FROM workspaces WHERE id = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE research_publications
    SET title = ?, description = ?, status = ?, is_discovery = ?, require_eligibility = ?, require_consent = ?,
        informed_consent = ?, eligibility_config = ?, duplicate_participation_policy = ?, access_policy = ?,
        collection_window = ?, session_config = ?, discovery_tags = ?, public_id = ?
    WHERE id = ?
  `, ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO research_publications (
      id, project_id, instrument_id, instrument_version_id, title, description, status,
      is_discovery, require_eligibility, require_consent, informed_consent, eligibility_config,
      duplicate_participation_policy, access_policy, collection_window, session_config, discovery_tags, public_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM research_publications WHERE project_id = ?", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM published_research_papers WHERE slug = ?", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO published_research_papers (id, project_id, dataset_version_id, title, authors, ai_diagnostic_report, published_at, slug)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
};
