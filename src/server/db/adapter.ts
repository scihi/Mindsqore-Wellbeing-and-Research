import { db } from "../db.ts";
import path from "path";
import fs from "fs";
import { createSyncFn } from "synckit";

export interface IDatabaseAdapter {
  get(sql: string, ...params: any[]): any;
  all(sql: string, ...params: any[]): any[];
  run(sql: string, ...params: any[]): any;
  exec(sql: string): void;
}

class SQLiteAdapter implements IDatabaseAdapter {
  get(sql: string, ...params: any[]): any {
    return db.prepare(sql).get(...params);
  }
  
  all(sql: string, ...params: any[]): any[] {
    return db.prepare(sql).all(...params);
  }
  
  run(sql: string, ...params: any[]): any {
    return db.prepare(sql).run(...params);
  }
  
  exec(sql: string): void {
    db.exec(sql);
  }
}

class PostgresAdapter implements IDatabaseAdapter {
  private syncFn: any;

  constructor() {
    let pgWorkerPath = path.resolve(process.cwd(), 'src/server/db/pg_worker.cjs');
    if (!fs.existsSync(pgWorkerPath)) {
      pgWorkerPath = path.resolve(process.cwd(), 'dist/pg_worker.cjs');
    }
    this.syncFn = createSyncFn(pgWorkerPath);
  }

  get(sql: string, ...params: any[]): any {
    return this.syncFn('get', sql, params);
  }

  all(sql: string, ...params: any[]): any[] {
    return this.syncFn('all', sql, params);
  }

  run(sql: string, ...params: any[]): any {
    return this.syncFn('run', sql, params);
  }

  exec(sql: string): void {
    this.syncFn('exec', sql, []);
  }
}

class DatabaseAdapterFactory {
  static getAdapter(): IDatabaseAdapter {
    // Replace implicit NODE_ENV / partial SQL_HOST selection with explicit configuration value DATABASE_PROVIDER
    const provider = (process.env.DATABASE_PROVIDER || (process.env.NODE_ENV === "production" ? "postgres" : "sqlite")).toLowerCase();

    if (provider === "postgres") {
      // Validate all required PostgreSQL configuration before startup
      const required = ["SQL_HOST", "SQL_USER", "SQL_PASSWORD", "SQL_DB_NAME"];
      const missing = required.filter(v => !process.env[v]);
      if (missing.length > 0) {
        throw new Error(`CRITICAL CONFIGURATION ERROR: DATABASE_PROVIDER is "postgres", but missing variables: ${missing.join(", ")}`);
      }
      console.log("Using PostgresAdapter for database connection (Primary Production Database).");
      return new PostgresAdapter();
    } else if (provider === "sqlite") {
      console.log("Using SQLiteAdapter for database connection (Development Fallback Database).");
      return new SQLiteAdapter();
    } else {
      throw new Error(`CRITICAL CONFIGURATION ERROR: Unsupported DATABASE_PROVIDER "${provider}". Must be "postgres" or "sqlite".`);
    }
  }
}

export const DatabaseAdapter = DatabaseAdapterFactory.getAdapter();

