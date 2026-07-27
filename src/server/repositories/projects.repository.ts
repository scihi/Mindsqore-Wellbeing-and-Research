import { DatabaseAdapter } from "../db/adapter.ts";

export const ProjectsRepository = {
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM pipeline_logs WHERE project_id = ? ORDER BY created_at DESC", ...args),
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_projects WHERE id = ?", ...args),
  runQuery: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT role FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO project_memberships (id, project_id, user_id, role, joined_at)
    VALUES (?, ?, ?, ?, ?)
  `, ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO research_projects (id, workspace_id, name, description, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `, ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM research_projects WHERE workspace_id = ?", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at)
    VALUES (?, ?, ?, ?, ?)
  `, ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM users WHERE email = ?", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT role FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  allQuery2: (...args: any[]) => DatabaseAdapter.all(`
    SELECT wm.*, u.name as user_name, u.email as user_email
    FROM workspace_memberships wm
    JOIN users u ON wm.user_id = u.id
    WHERE wm.workspace_id = ?
  `, ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM workspaces WHERE id = ?", ...args),
  runQuery4: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `, ...args),
  allQuery3: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery4: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM workspace_memberships WHERE user_id = ?", ...args),
};
