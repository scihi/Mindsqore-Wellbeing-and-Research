import { DatabaseAdapter } from "../db/adapter.ts";

export const EngineRepository = {
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM model_configuration_drafts WHERE project_id = ?", ...args),
  allQuery1: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM efa_configuration_drafts WHERE project_id = ?", ...args),
  allQuery2: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM psychometric_configuration_drafts WHERE project_id = ?", ...args),
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM scoring_configuration_versions WHERE id = ?", ...args),
  allQuery3: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM scoring_configuration_drafts WHERE project_id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_versions WHERE id = ?", ...args),
  runQuery: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
  runQuery1: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
  getMax_: (sql: string, ...args: any[]) => DatabaseAdapter.get(sql, ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO pipeline_logs (id, project_id, dataset_version_id, stage, status, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery2: (sql: string, ...args: any[]) => DatabaseAdapter.get(sql, ...args),
  allQuery4: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  runQuery3: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
  getQuery3: (sql: string, ...args: any[]) => DatabaseAdapter.get(sql, ...args),
  allQuery5: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  getQuery4: (sql: string, ...args: any[]) => DatabaseAdapter.get(sql, ...args),
  runQuery4: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
  runQuery5: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
  allQuery6: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  runQuery6: (sql: string, ...args: any[]) => DatabaseAdapter.run(sql, ...args),
};
