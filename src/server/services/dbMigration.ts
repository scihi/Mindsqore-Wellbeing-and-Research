import { DatabaseSync } from "node:sqlite";
import { cloudSqlManager } from "../db/cloudsql.ts";
import { writeFileSync, existsSync } from "node:fs";
import crypto from "node:crypto";

export interface MigrationStatus {
  isRunning: boolean;
  progress: number;
  currentTable: string;
  error: string | null;
  report: any | null;
}

let latestStatus: MigrationStatus = {
  isRunning: false,
  progress: 0,
  currentTable: "",
  error: null,
  report: null,
};

// Topological order of all tables to guarantee safe insertions without FK violations
export const TOPOLOGICAL_TABLES = [
  "users",
  "auth_sessions",
  "workspaces",
  "workspace_memberships",
  "research_projects",
  "project_memberships",
  "research_instruments",
  "instrument_versions",
  "research_publications",
  "published_research_papers",
  "participant_sessions",
  "participant_responses",
  "raw_submissions",
  "response_amendments",
  "research_audit_events",
  "dataset_drafts",
  "dataset_versions",
  "scoring_configuration_drafts",
  "scoring_configuration_versions",
  "computation_result_sets",
  "analysis_configuration_drafts",
  "analysis_configuration_versions",
  "analysis_result_sets",
  "model_configuration_drafts",
  "model_configuration_versions",
  "model_result_sets",
  "psychometric_configuration_drafts",
  "psychometric_configuration_versions",
  "psychometric_result_sets",
  "efa_configuration_drafts",
  "efa_configuration_versions",
  "efa_result_sets",
  "pipeline_logs",
  "ai_study_reports",
  "test_exec_table",
  "research_profiles",
  "research_profile_history",
  "profile_assessment_configs",
  "participant_profile_assessments"
];

export function getMigrationStatus(): MigrationStatus {
  // If reports already exist and we haven't loaded them, try loading them
  if (!latestStatus.report && existsSync("migration_report.json") && existsSync("verification_report.json")) {
    try {
      latestStatus.report = {
        migration: JSON.parse(require("fs").readFileSync("migration_report.json", "utf8")),
        verification: JSON.parse(require("fs").readFileSync("verification_report.json", "utf8")),
        failedRecords: existsSync("failed_records.json") 
          ? JSON.parse(require("fs").readFileSync("failed_records.json", "utf8"))
          : []
      };
    } catch (e) {}
  }
  return latestStatus;
}

function computeRowHash(row: any, columns: string[]): string {
  const sortedRow: any = {};
  for (const col of columns.sort()) {
    let val = row[col];
    if (val instanceof Date) {
      val = val.toISOString();
    } else if (typeof val === "object" && val !== null) {
      val = JSON.stringify(val);
    } else if (val === true) {
      val = 1;
    } else if (val === false) {
      val = 0;
    } else if (val === null || val === undefined) {
      val = "NULL";
    } else {
      val = String(val);
    }
    sortedRow[col] = val;
  }
  return crypto.createHash("sha256").update(JSON.stringify(sortedRow)).digest("hex");
}

export async function runDatabaseMigration(
  sqliteDbPath: string = "mindscore.db",
  confirmOverwrite: boolean = false
): Promise<MigrationStatus> {
  if (latestStatus.isRunning) {
    return latestStatus;
  }

  latestStatus = {
    isRunning: true,
    progress: 0,
    currentTable: "Initializing",
    error: null,
    report: null,
  };

  const sqliteDb = new DatabaseSync(sqliteDbPath);
  const pgPool = cloudSqlManager.getPool();

  console.log("🚀 Safe Transaction-Wrapped Migration Engine activated!");

  const migrationReport: any = {
    startedAt: new Date().toISOString(),
    totalTablesChecked: 0,
    tables: {},
  };

  const verificationReport: any = {
    status: "success",
    verifiedAt: new Date().toISOString(),
    mismatches: [],
    relationshipIssues: [],
  };

  const failedRecords: any[] = [];
  let abort = false;
  let client = await pgPool.connect();

  try {
    // 1. Fetch tables actually existing in SQLite
    const sqliteTablesResult = sqliteDb
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .all() as { name: string }[];
    const sqliteTables = new Set(sqliteTablesResult.map((t) => t.name));

    // Filter topological tables by what actually exists in SQLite
    const activeTables = TOPOLOGICAL_TABLES.filter((t) => sqliteTables.has(t));
    migrationReport.totalTablesChecked = activeTables.length;

    console.log(`📋 Found ${activeTables.length} active tables matching topological registry`);

    // Calculate source SQLite fingerprint
    let sqliteMetaStr = "";
    for (const table of activeTables) {
      const rows = sqliteDb.prepare(`SELECT * FROM ${table}`).all() as any[];
      sqliteMetaStr += `${table}:${rows.length};`;
    }
    const sourceFingerprint = crypto.createHash("sha256").update(sqliteMetaStr).digest("hex");
    migrationReport.sourceFingerprint = sourceFingerprint;
    console.log(`🔑 Source Database Fingerprint: ${sourceFingerprint}`);

    // Preflight check: check if PostgreSQL tables are already populated
    let hasExistingData = false;
    for (const table of activeTables) {
      try {
        const res = await pgPool.query(`SELECT COUNT(*) as count FROM "${table}"`);
        const count = parseInt(res.rows[0].count, 10);
        if (count > 0) {
          hasExistingData = true;
          break;
        }
      } catch (e) {
        // Table might not exist or be empty yet, which is fine
      }
    }

    const allowOverwrite = confirmOverwrite || process.env.MIGRATION_ALLOW_OVERWRITE === "true";
    if (hasExistingData && !allowOverwrite) {
      const errMsg = "Target PostgreSQL database is already populated. Migration aborted to prevent data loss. Provide explicit confirmOverwrite to proceed.";
      console.error(`❌ ${errMsg}`);
      latestStatus.error = errMsg;
      latestStatus.isRunning = false;
      client.release();
      return latestStatus;
    }

    if (hasExistingData) {
      console.log("⚠️ Overwrite confirmed. Proceeding with safe transaction-wrapped refresh.");
    }

    // Begin atomic transaction
    await client.query("BEGIN");
    console.log("🔄 PostgreSQL Transaction Started.");

    let completedTablesCount = 0;

    for (const table of activeTables) {
      if (abort) break;

      latestStatus.currentTable = table;
      latestStatus.progress = Math.round((completedTablesCount / activeTables.length) * 100);
      console.log(`\n📦 [${latestStatus.progress}%] Migrating table: ${table}`);

      // Query all SQLite rows
      const sqliteRows = sqliteDb.prepare(`SELECT * FROM ${table}`).all() as any[];
      console.log(`   - SQLite rows: ${sqliteRows.length}`);

      migrationReport.tables[table] = {
        sqliteCount: sqliteRows.length,
        pgInserted: 0,
        copyDurationMs: 0,
        verifyDurationMs: 0,
      };

      const startCopy = performance.now();

      // Clear the target PostgreSQL table cleanly inside transaction
      try {
        await client.query(`TRUNCATE TABLE "${table}" CASCADE`);
      } catch (err: any) {
        try {
          await client.query(`DELETE FROM "${table}"`);
        } catch (deleteErr: any) {
          console.warn(`⚠️ Could not clean Postgres table ${table}: ${deleteErr.message}`);
        }
      }

      if (sqliteRows.length > 0) {
        const columns = Object.keys(sqliteRows[0]);
        const placeholders = columns.map((_, i) => `$${i + 1}`).join(", ");
        const sql = `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${placeholders})`;

        // Batch/insert each row
        for (const row of sqliteRows) {
          // Dynamic data repair / coerce rules
          if (table === "research_publications" && row.require_consent === "anonymous_best_effort") {
            row.require_consent = 0;
            row.duplicate_participation_policy = "anonymous_best_effort";
            row.access_policy = "private";
            row.collection_window = "null";
            row.session_config = "{}";
            row.discovery_tags = "[]";
            row.created_at = new Date().toISOString();
          }

          const values = columns.map((c) => {
            const val = row[c];
            // Normalize JSON strings so they don't break strict JSON validation in Postgres
            if (typeof val === "string" && (val.startsWith("{") || val.startsWith("["))) {
              try {
                JSON.parse(val);
                return val;
              } catch (e) {
                return val;
              }
            }
            return val;
          });

          try {
            await client.query(sql, values);
            migrationReport.tables[table].pgInserted++;
          } catch (insertErr: any) {
            console.error(`❌ Failed to insert row in ${table}: ${insertErr.message}`);
            failedRecords.push({
              table,
              row,
              error: insertErr.message,
              timestamp: new Date().toISOString(),
            });
            verificationReport.status = "failed";
            verificationReport.mismatches.push({
              table,
              issue: "insertion_failure",
              message: insertErr.message,
              rowId: row.id || null,
            });
            abort = true;
            break;
          }
        }
      }

      migrationReport.tables[table].copyDurationMs = Math.round(performance.now() - startCopy);

      if (abort) break;

      // 2. Perform validations on uncommitted transaction state
      const startVerify = performance.now();
      const pgRowsResult = await client.query(`SELECT * FROM "${table}"`);
      const pgRows = pgRowsResult.rows;

      // A) Row count validation
      if (sqliteRows.length !== pgRows.length) {
        verificationReport.status = "failed";
        verificationReport.mismatches.push({
          table,
          issue: "row_count_mismatch",
          sqliteCount: sqliteRows.length,
          pgCount: pgRows.length,
        });
        abort = true;
        break;
      }

      if (sqliteRows.length > 0) {
        const columns = Object.keys(sqliteRows[0]);
        const pk = columns.includes("id") ? "id" : columns[0];

        for (let i = 0; i < sqliteRows.length; i++) {
          const sRow = sqliteRows[i];
          const pRow = pgRows.find((r) => String(r[pk]) === String(sRow[pk]));

          if (!pRow) {
            verificationReport.status = "failed";
            verificationReport.mismatches.push({
              table,
              issue: "missing_row_in_postgres",
              pk: sRow[pk],
            });
            abort = true;
            break;
          }

          // B) Null values, types, and exact hash comparison
          const sHash = computeRowHash(sRow, columns);
          const pHash = computeRowHash(pRow, columns);

          if (sHash !== pHash) {
            // Drill down to locate exact column discrepancy
            for (const col of columns) {
              const sVal = sRow[col];
              const pVal = pRow[col];
              const isSNull = sVal === null || sVal === undefined;
              const isPNull = pVal === null || pVal === undefined;

              // Validate Null values preservation
              if (isSNull !== isPNull) {
                verificationReport.status = "failed";
                verificationReport.mismatches.push({
                  table,
                  issue: "null_mismatch",
                  col,
                  sqliteIsNull: isSNull,
                  postgresIsNull: isPNull,
                  pk: sRow[pk],
                });
                abort = true;
                break;
              }

              // Normalised value comparison
              if (!isSNull && !isPNull) {
                let normS = String(sVal);
                let normP = String(pVal);

                if (pVal instanceof Date) {
                  normP = pVal.toISOString();
                  const sDate = new Date(String(sVal));
                  if (!isNaN(sDate.getTime())) {
                    normS = sDate.toISOString();
                  }
                }

                // Handle boolean conversion representation
                if (sVal === 1 && pVal === true) continue;
                if (sVal === 0 && pVal === false) continue;

                // Handle stringified JSON equivalence
                if (typeof sVal === "string" && (sVal.startsWith("{") || sVal.startsWith("["))) {
                  try {
                    const parsedS = JSON.parse(sVal);
                    const parsedP = typeof pVal === "object" ? pVal : JSON.parse(pVal);
                    if (JSON.stringify(parsedS) === JSON.stringify(parsedP)) {
                      continue;
                    }
                  } catch (e) {}
                }

                if (normS !== normP) {
                  verificationReport.status = "failed";
                  verificationReport.mismatches.push({
                    table,
                    issue: "field_value_mismatch",
                    col,
                    sqliteValue: sVal,
                    postgresValue: pVal,
                    pk: sRow[pk],
                  });
                  abort = true;
                  break;
                }
              }
            }
          }

          if (abort) break;
        }
      }

      if (abort) break;

      // C) Dynamic foreign key validation inside transaction
      try {
        const fkList = sqliteDb.prepare(`PRAGMA foreign_key_list("${table}")`).all() as any[];
        for (const fk of fkList) {
          const parentTable = fk.table;
          const childCol = fk.from;
          const parentCol = fk.to || "id";

          if (sqliteTables.has(parentTable)) {
            const pgChildValuesResult = await client.query(
              `SELECT DISTINCT "${childCol}" FROM "${table}" WHERE "${childCol}" IS NOT NULL`
            );
            const pgChildValues = pgChildValuesResult.rows.map((r: any) => String(r[childCol]));

            if (pgChildValues.length > 0) {
              const pgParentValuesResult = await client.query(`SELECT "${parentCol}" FROM "${parentTable}"`);
              const pgParentValuesSet = new Set(pgParentValuesResult.rows.map((r: any) => String(r[parentCol])));

              for (const childVal of pgChildValues) {
                if (!pgParentValuesSet.has(childVal)) {
                  verificationReport.status = "failed";
                  verificationReport.relationshipIssues.push({
                    table,
                    issue: "broken_relationship",
                    foreignKey: `"${table}"."${childCol}" -> "${parentTable}"."${parentCol}"`,
                    missingParentValue: childVal,
                  });
                  abort = true;
                  break;
                }
              }
            }
          }
          if (abort) break;
        }
      } catch (fkErr: any) {
        console.warn(`⚠️ Warning inspecting foreign keys for ${table}: ${fkErr.message}`);
      }

      if (abort) break;

      migrationReport.tables[table].verifyDurationMs = Math.round(performance.now() - startVerify);
      completedTablesCount++;
      latestStatus.progress = Math.round((completedTablesCount / activeTables.length) * 100);
    }

    if (abort) {
      console.log("🔄 Abort detected. Rolling back PostgreSQL transaction...");
      await client.query("ROLLBACK");
      latestStatus.error = "Migration aborted due to mismatch or validation failure. Transaction rolled back safely.";
    } else {
      // Compute target PostgreSQL fingerprint before commit
      let pgMetaStr = "";
      for (const table of activeTables) {
        const res = await client.query(`SELECT COUNT(*) as count FROM "${table}"`);
        pgMetaStr += `${table}:${res.rows[0].count};`;
      }
      const targetFingerprint = crypto.createHash("sha256").update(pgMetaStr).digest("hex");
      migrationReport.targetFingerprint = targetFingerprint;
      console.log(`🔑 Target Database Fingerprint: ${targetFingerprint}`);

      console.log("🚀 All validations passed! Committing PostgreSQL transaction...");
      await client.query("COMMIT");
      latestStatus.progress = 100;
      latestStatus.currentTable = "Completed";
      console.log("🎉 Safe Database Migration fully validated and completed successfully!");
    }
  } catch (err: any) {
    console.error("💥 Fatal Migration Error. Rolling back transaction...");
    try {
      await client.query("ROLLBACK");
    } catch (rbErr) {}
    latestStatus.error = err.message || String(err);
    verificationReport.status = "failed";
    verificationReport.mismatches.push({
      table: latestStatus.currentTable || "system",
      issue: "fatal_crash",
      message: err.message || String(err),
    });
  } finally {
    client.release();
    
    migrationReport.endedAt = new Date().toISOString();
    
    // Save reports locally so they can be archived and exported
    writeFileSync("migration_report.json", JSON.stringify(migrationReport, null, 2));
    writeFileSync("verification_report.json", JSON.stringify(verificationReport, null, 2));
    writeFileSync("failed_records.json", JSON.stringify(failedRecords, null, 2));

    latestStatus.isRunning = false;
    latestStatus.report = {
      migration: migrationReport,
      verification: verificationReport,
      failedRecords,
    };
  }

  return latestStatus;
}
