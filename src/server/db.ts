import { DatabaseSync } from "node:sqlite";
import { existsSync, unlinkSync, copyFileSync } from "node:fs";

function isTransientLockError(err: unknown): boolean {
  const e = err as { code?: string; errcode?: number };
  return e?.code === "ERR_SQLITE_ERROR" && (e?.errcode === 5 || e?.errcode === 6);
}

const DB_PATH = process.env.DB_PATH || "mindscore.db";

function openWithIntegrityCheck(): InstanceType<typeof DatabaseSync> {
  let database: InstanceType<typeof DatabaseSync>;
  let result;
  
  try {
    database = new DatabaseSync(DB_PATH);
    // Execute PRAGMAs immediately so subsequent statements (including CREATE TABLE) benefit from WAL and busy_timeout
    database.exec(
      "PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;"
    );
    result = database.prepare("PRAGMA integrity_check").get() as { integrity_check?: string };
  } catch (err) {
    if (isTransientLockError(err)) {
      throw new Error(`Database is busy or locked: ${(err as Error).message}. Please ensure no other process is holding an exclusive lock and retry.`);
    }
    result = { integrity_check: "error: " + (err as Error).message };
  }
  
  if (result?.integrity_check !== "ok") {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    try { if (database!) database.close(); } catch (e) {}

    // SYSTEMS ARCHITECT FIX: quarantine (copy, don't discard) the corrupted
    // files before any destructive action, so a human can attempt recovery.
    const backedUpFiles: string[] = [];
    for (const suffix of ["", "-wal", "-shm", "-journal"]) {
      const src = DB_PATH + suffix;
      if (existsSync(src)) {
        const backupPath = `${src}.corrupt-${timestamp}`;
        copyFileSync(src, backupPath);
        backedUpFiles.push(backupPath);
      }
    }

    console.error(
      `mindscore.db failed integrity_check (${result?.integrity_check ?? "unknown"}). ` +
      `Corrupted files backed up to: ${backedUpFiles.join(", ") || "(none found)"}. ` +
      `Refusing to auto-reseed — set ALLOW_DB_RESEED=true or ALLOW_DB_RESEED=3000 to permit starting from an empty database.`
    );

    if (process.env.ALLOW_DB_RESEED !== "true" && process.env.ALLOW_DB_RESEED !== "3000") {
      // SYSTEMS ARCHITECT FIX: fail loudly instead of silently serving an
      // empty database. A crashed boot is recoverable and visible; a quietly
      // wiped production dataset is neither.
      throw new Error(
        `mindscore.db is corrupted (integrity_check: ${result?.integrity_check}). ` +
        `Backups written to: ${backedUpFiles.join(", ") || "(none)"}. ` +
        `Set ALLOW_DB_RESEED=true or ALLOW_DB_RESEED=3000 to explicitly allow starting from a fresh database.`
      );
    }

    for (const suffix of ["", "-wal", "-shm", "-journal"]) {
      const p = DB_PATH + suffix;
      if (existsSync(p)) unlinkSync(p);
    }
    const fresh = new DatabaseSync(DB_PATH);
    fresh.exec(
      "PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;"
    );
    return fresh;
  }
  return database;
}

// Create a lazy-initialized proxy for SQLite database to prevent booting it up in Postgres production mode
let _db: InstanceType<typeof DatabaseSync> | null = null;

export const db = new Proxy({} as any, {
  get(target, prop, receiver) {
    if (prop === "close") {
      return () => {
        if (_db) {
          try {
            _db.close();
            console.log("SQLite database closed successfully.");
          } catch (e: any) {
            console.error("Error closing SQLite db:", e.message);
          }
        }
      };
    }
    if (!_db) {
      _db = openWithIntegrityCheck();
    }
    const val = (_db as any)[prop];
    if (typeof val === "function") {
      return val.bind(_db);
    }
    return val;
  }
});

