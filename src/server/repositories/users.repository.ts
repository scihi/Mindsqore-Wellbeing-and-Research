import { DatabaseAdapter } from "../db/adapter.ts";

export const UsersRepository = {
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM workspace_memberships WHERE user_id = ? AND workspace_id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_projects WHERE id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM users WHERE id = ?", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run("INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run("INSERT INTO users (id, email, username, portals, researcher_profile) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run("INSERT INTO users (id, email, username, role, name, portals, researcher_profile, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
    `, ...args),
  runQuery4: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM workspaces WHERE owner_id = ?", ...args),
  runQuery5: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE users
    SET role = 'researcher', portals = ?, researcher_profile = ?
    WHERE id = ?
  `, ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM users WHERE id = 'u-demo-researcher'", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM users WHERE email = ?", ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT id, username, email, role, name, portals, researcher_profile FROM users WHERE id = ?", ...args),
  runQuery6: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO users (id, username, email, password_hash, role, name, verified, portals, researcher_profile, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  getQuery7: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM users WHERE email = ?", ...args),
};
