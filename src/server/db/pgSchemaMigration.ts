import { cloudSqlManager } from "./cloudsql.ts";
import { TOPOLOGICAL_TABLES } from "../services/dbMigration.ts";

export interface SchemaPreflightResult {
  passed: boolean;
  missingTables: string[];
  missingColumns: { table: string; column: string }[];
  appliedVersion: number;
}

const PG_TABLE_DDL: Record<string, string> = {
  users: `
    CREATE TABLE IF NOT EXISTS "users" (
      "id" TEXT PRIMARY KEY,
      "username" TEXT UNIQUE,
      "email" TEXT UNIQUE,
      "password_hash" TEXT,
      "role" TEXT,
      "name" TEXT,
      "verified" INTEGER DEFAULT 0,
      "portals" TEXT,
      "researcher_profile" TEXT,
      "created_at" TEXT
    );
  `,
  auth_sessions: `
    CREATE TABLE IF NOT EXISTS "auth_sessions" (
      "id" TEXT PRIMARY KEY,
      "token_hash" TEXT NOT NULL,
      "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "created_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL
    );
  `,
  workspaces: `
    CREATE TABLE IF NOT EXISTS "workspaces" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT,
      "description" TEXT,
      "owner_id" TEXT REFERENCES "users"("id") ON DELETE CASCADE,
      "status" TEXT,
      "created_at" TEXT
    );
  `,
  workspace_memberships: `
    CREATE TABLE IF NOT EXISTS "workspace_memberships" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT REFERENCES "workspaces"("id") ON DELETE CASCADE,
      "user_id" TEXT REFERENCES "users"("id") ON DELETE CASCADE,
      "role" TEXT,
      "joined_at" TEXT,
      UNIQUE("workspace_id", "user_id")
    );
  `,
  research_projects: `
    CREATE TABLE IF NOT EXISTS "research_projects" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT REFERENCES "workspaces"("id") ON DELETE CASCADE,
      "name" TEXT,
      "description" TEXT,
      "status" TEXT,
      "created_at" TEXT,
      "auto_pipeline_enabled" INTEGER DEFAULT 0
    );
  `,
  project_memberships: `
    CREATE TABLE IF NOT EXISTS "project_memberships" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "user_id" TEXT REFERENCES "users"("id") ON DELETE CASCADE,
      "role" TEXT,
      "joined_at" TEXT,
      UNIQUE("project_id", "user_id")
    );
  `,
  research_instruments: `
    CREATE TABLE IF NOT EXISTS "research_instruments" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "title" TEXT,
      "description" TEXT,
      "status" TEXT,
      "config" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT
    );
  `,
  instrument_versions: `
    CREATE TABLE IF NOT EXISTS "instrument_versions" (
      "id" TEXT PRIMARY KEY,
      "instrument_id" TEXT REFERENCES "research_instruments"("id") ON DELETE CASCADE,
      "version" INTEGER,
      "title" TEXT,
      "description" TEXT,
      "questions" TEXT,
      "subscales" TEXT,
      "score_ranges" TEXT,
      "published_at" TEXT,
      "published_by" TEXT,
      UNIQUE("instrument_id", "version")
    );
  `,
  research_publications: `
    CREATE TABLE IF NOT EXISTS "research_publications" (
      "id" TEXT PRIMARY KEY,
      "public_id" TEXT,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "instrument_id" TEXT REFERENCES "research_instruments"("id") ON DELETE CASCADE,
      "instrument_version_id" TEXT REFERENCES "instrument_versions"("id") ON DELETE CASCADE,
      "title" TEXT,
      "description" TEXT,
      "status" TEXT,
      "is_discovery" INTEGER,
      "require_eligibility" INTEGER,
      "require_consent" INTEGER,
      "informed_consent" TEXT,
      "eligibility_config" TEXT,
      "duplicate_participation_policy" TEXT,
      "access_policy" TEXT,
      "collection_window" TEXT,
      "session_config" TEXT,
      "discovery_tags" TEXT,
      "created_at" TEXT
    );
  `,
  published_research_papers: `
    CREATE TABLE IF NOT EXISTS "published_research_papers" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT,
      "dataset_version_id" TEXT,
      "title" TEXT,
      "authors" TEXT,
      "ai_diagnostic_report" TEXT,
      "published_at" TEXT,
      "slug" TEXT UNIQUE
    );
  `,
  participant_sessions: `
    CREATE TABLE IF NOT EXISTS "participant_sessions" (
      "id" TEXT PRIMARY KEY,
      "publication_id" TEXT REFERENCES "research_publications"("id") ON DELETE CASCADE,
      "instrument_version_id" TEXT REFERENCES "instrument_versions"("id") ON DELETE CASCADE,
      "project_id" TEXT,
      "workspace_id" TEXT,
      "participant_id" TEXT,
      "status" TEXT,
      "started_at" TEXT,
      "last_activity_at" TEXT,
      "expires_at" TEXT,
      "consent_accepted" INTEGER DEFAULT 0,
      "eligibility_result" TEXT,
      "resume_token_hash" TEXT,
      "submitted_at" TEXT
    );
  `,
  participant_responses: `
    CREATE TABLE IF NOT EXISTS "participant_responses" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT REFERENCES "participant_sessions"("id") ON DELETE CASCADE,
      "question_id" TEXT,
      "variable_name" TEXT,
      "value" TEXT,
      "coded_value" TEXT,
      "timestamp" TEXT,
      "validation_state" TEXT,
      UNIQUE("session_id", "question_id")
    );
  `,
  raw_submissions: `
    CREATE TABLE IF NOT EXISTS "raw_submissions" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT UNIQUE REFERENCES "participant_sessions"("id") ON DELETE CASCADE,
      "publication_id" TEXT REFERENCES "research_publications"("id") ON DELETE CASCADE,
      "instrument_version_id" TEXT REFERENCES "instrument_versions"("id") ON DELETE CASCADE,
      "project_id" TEXT,
      "workspace_id" TEXT,
      "participant_id" TEXT,
      "responses" TEXT,
      "submitted_at" TEXT
    );
  `,
  response_amendments: `
    CREATE TABLE IF NOT EXISTS "response_amendments" (
      "id" TEXT PRIMARY KEY,
      "submission_id" TEXT REFERENCES "raw_submissions"("id") ON DELETE CASCADE,
      "question_id" TEXT,
      "original_value" TEXT,
      "new_value" TEXT,
      "amended_by" TEXT,
      "amended_at" TEXT,
      "reason" TEXT
    );
  `,
  research_audit_events: `
    CREATE TABLE IF NOT EXISTS "research_audit_events" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT REFERENCES "workspaces"("id") ON DELETE CASCADE,
      "project_id" TEXT,
      "user_id" TEXT,
      "action" TEXT,
      "resource_type" TEXT,
      "resource_id" TEXT,
      "details" TEXT,
      "timestamp" TEXT
    );
  `,
  dataset_drafts: `
    CREATE TABLE IF NOT EXISTS "dataset_drafts" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT,
      "source_scope" TEXT,
      "selected_variables" TEXT,
      "variable_overrides" TEXT,
      "case_exclusion_rules" TEXT,
      "explicit_exclusions" TEXT,
      "transformations" TEXT,
      "missing_data_config" TEXT,
      "synthetic_data_marker" INTEGER DEFAULT 1
    );
  `,
  scoring_configuration_drafts: `
    CREATE TABLE IF NOT EXISTS "scoring_configuration_drafts" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "instrument_version_id" TEXT REFERENCES "instrument_versions"("id") ON DELETE CASCADE,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT,
      "outputs" TEXT,
      "item_memberships" TEXT,
      "response_coding" TEXT,
      "reverse_coding" TEXT,
      "formulas" TEXT,
      "missing_item_policies" TEXT
    );
  `,
  scoring_configuration_versions: `
    CREATE TABLE IF NOT EXISTS "scoring_configuration_versions" (
      "id" TEXT PRIMARY KEY,
      "draft_id" TEXT,
      "version_number" INTEGER,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "instrument_version_id" TEXT REFERENCES "instrument_versions"("id") ON DELETE CASCADE,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "outputs" TEXT,
      "item_memberships" TEXT,
      "response_coding" TEXT,
      "reverse_coding" TEXT,
      "formulas" TEXT,
      "missing_item_policies" TEXT,
      "fingerprint" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  dataset_versions: `
    CREATE TABLE IF NOT EXISTS "dataset_versions" (
      "id" TEXT PRIMARY KEY,
      "dataset_id" TEXT,
      "version_number" INTEGER,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "source_scope" TEXT,
      "selected_variables" TEXT,
      "variable_overrides" TEXT,
      "case_exclusion_rules" TEXT,
      "explicit_exclusions" TEXT,
      "transformations" TEXT,
      "missing_data_config" TEXT,
      "source_submission_references" TEXT,
      "source_data_fingerprint" TEXT,
      "provenance_manifest" TEXT,
      "synthetic_data_marker" INTEGER DEFAULT 1
    );
  `,
  computation_result_sets: `
    CREATE TABLE IF NOT EXISTS "computation_result_sets" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "scoring_version_id" TEXT REFERENCES "scoring_configuration_versions"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "creator_id" TEXT,
      "created_at" TEXT,
      "cases_count" INTEGER,
      "results" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  analysis_configuration_drafts: `
    CREATE TABLE IF NOT EXISTS "analysis_configuration_drafts" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT,
      "method" TEXT,
      "variables" TEXT,
      "options" TEXT,
      "missing_data_policy" TEXT
    );
  `,
  analysis_configuration_versions: `
    CREATE TABLE IF NOT EXISTS "analysis_configuration_versions" (
      "id" TEXT PRIMARY KEY,
      "draft_id" TEXT,
      "version_number" INTEGER,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "method" TEXT,
      "variables" TEXT,
      "options" TEXT,
      "missing_data_policy" TEXT,
      "fingerprint" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  analysis_result_sets: `
    CREATE TABLE IF NOT EXISTS "analysis_result_sets" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "analysis_version_id" TEXT REFERENCES "analysis_configuration_versions"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "cases_original" INTEGER,
      "cases_analyzed" INTEGER,
      "cases_excluded" INTEGER,
      "results" TEXT,
      "diagnostics" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  model_configuration_drafts: `
    CREATE TABLE IF NOT EXISTS "model_configuration_drafts" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT,
      "model_family" TEXT,
      "outcome_variable" TEXT,
      "predictor_variables" TEXT,
      "categorical_coding" TEXT,
      "logistic_event_coding" TEXT,
      "missing_data_policy" TEXT,
      "confidence_level REAL" DOUBLE PRECISION,
      "model_options" TEXT
    );
  `,
  model_configuration_versions: `
    CREATE TABLE IF NOT EXISTS "model_configuration_versions" (
      "id" TEXT PRIMARY KEY,
      "draft_id" TEXT,
      "version_number" INTEGER,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "model_family" TEXT,
      "outcome_variable" TEXT,
      "predictor_variables" TEXT,
      "categorical_coding" TEXT,
      "logistic_event_coding" TEXT,
      "missing_data_policy" TEXT,
      "confidence_level" DOUBLE PRECISION,
      "model_options" TEXT,
      "fingerprint" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  model_result_sets: `
    CREATE TABLE IF NOT EXISTS "model_result_sets" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "model_version_id" TEXT REFERENCES "model_configuration_versions"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "outcome_variable" TEXT,
      "predictor_variables" TEXT,
      "results" TEXT,
      "diagnostics" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  psychometric_configuration_drafts: `
    CREATE TABLE IF NOT EXISTS "psychometric_configuration_drafts" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT,
      "variables" TEXT,
      "analysis_options" TEXT
    );
  `,
  psychometric_configuration_versions: `
    CREATE TABLE IF NOT EXISTS "psychometric_configuration_versions" (
      "id" TEXT PRIMARY KEY,
      "draft_id" TEXT,
      "version_number" INTEGER,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "variables" TEXT,
      "analysis_options" TEXT,
      "fingerprint" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  psychometric_result_sets: `
    CREATE TABLE IF NOT EXISTS "psychometric_result_sets" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "psychometric_version_id" TEXT REFERENCES "psychometric_configuration_versions"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "results" TEXT,
      "diagnostics" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  efa_configuration_drafts: `
    CREATE TABLE IF NOT EXISTS "efa_configuration_drafts" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "updated_at" TEXT,
      "variables" TEXT,
      "analysis_options" TEXT
    );
  `,
  efa_configuration_versions: `
    CREATE TABLE IF NOT EXISTS "efa_configuration_versions" (
      "id" TEXT PRIMARY KEY,
      "draft_id" TEXT,
      "version_number" INTEGER,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "name" TEXT,
      "description" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "variables" TEXT,
      "analysis_options" TEXT,
      "fingerprint" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  efa_result_sets: `
    CREATE TABLE IF NOT EXISTS "efa_result_sets" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "efa_version_id" TEXT REFERENCES "efa_configuration_versions"("id") ON DELETE CASCADE,
      "dataset_version_id" TEXT REFERENCES "dataset_versions"("id") ON DELETE CASCADE,
      "computation_result_set_id" TEXT,
      "creator_id" TEXT,
      "created_at" TEXT,
      "results" TEXT,
      "diagnostics" TEXT,
      "provenance_manifest" TEXT
    );
  `,
  pipeline_logs: `
    CREATE TABLE IF NOT EXISTS "pipeline_logs" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT REFERENCES "research_projects"("id") ON DELETE CASCADE,
      "user_id" TEXT,
      "action" TEXT,
      "status" TEXT,
      "logs" TEXT,
      "timestamp" TEXT
    );
  `,
  ai_study_reports: `
    CREATE TABLE IF NOT EXISTS "ai_study_reports" (
      "id" TEXT PRIMARY KEY,
      "project_id" TEXT,
      "dataset_version_id" TEXT,
      "report_type" TEXT,
      "prompt_metadata" TEXT,
      "response_content" TEXT,
      "created_at" TEXT
    );
  `,
  test_exec_table: `
    CREATE TABLE IF NOT EXISTS "test_exec_table" (
      "id" TEXT PRIMARY KEY,
      "value" TEXT
    );
  `,
  research_profiles: `
    CREATE TABLE IF NOT EXISTS "research_profiles" (
      "participant_id" TEXT PRIMARY KEY,
      "basic_info" TEXT,
      "education" TEXT,
      "occupation" TEXT,
      "demographics" TEXT,
      "lifestyle" TEXT,
      "medical" TEXT,
      "research_preferences" TEXT,
      "verification" TEXT,
      "participation_stats" TEXT,
      "sharing_consent" TEXT DEFAULT 'Ask Every Study',
      "created_at" TEXT,
      "updated_at" TEXT
    );
  `,
  research_profile_history: `
    CREATE TABLE IF NOT EXISTS "research_profile_history" (
      "id" TEXT PRIMARY KEY,
      "participant_id" TEXT,
      "field_name" TEXT,
      "previous_value" TEXT,
      "new_value" TEXT,
      "updated_by" TEXT,
      "timestamp" TEXT
    );
  `,
  profile_assessment_configs: `
    CREATE TABLE IF NOT EXISTS "profile_assessment_configs" (
      "id" TEXT PRIMARY KEY,
      "title" TEXT,
      "abbreviation" TEXT,
      "description" TEXT,
      "status" TEXT DEFAULT 'published',
      "display_order" INTEGER DEFAULT 0,
      "reassessment_interval_days" INTEGER DEFAULT 30,
      "updated_at" TEXT
    );
  `,
  participant_profile_assessments: `
    CREATE TABLE IF NOT EXISTS "participant_profile_assessments" (
      "id" TEXT PRIMARY KEY,
      "participant_id" TEXT,
      "assessment_id" TEXT,
      "score" DOUBLE PRECISION,
      "result_band" TEXT,
      "details" TEXT,
      "completed_at" TEXT
    );
  `
};

export async function runPgMigrations(): Promise<void> {
  const pool = cloudSqlManager.getPool();

  console.log("🛠️ Initializing schema migration engine for PostgreSQL...");
  
  // Create schema version tracking table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "_schema_versions" (
      "version" INTEGER PRIMARY KEY,
      "applied_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      "name" VARCHAR(255) NOT NULL
    );
  `);

  // Check current applied migrations
  const res = await pool.query(`SELECT version FROM "_schema_versions" ORDER BY version ASC`);
  const applied = new Set<number>(res.rows.map(r => r.version));

  // Migration 1: Full Schema Setup
  if (!applied.has(1)) {
    console.log("🚀 Applying Migration 1: Full Canonical Schema Setup on PostgreSQL...");
    
    // We execute table creation in the recommended topological order to prevent FK issues during schema bootstrap
    for (const table of TOPOLOGICAL_TABLES) {
      const ddl = PG_TABLE_DDL[table];
      if (ddl) {
        try {
          await pool.query(ddl);
          console.log(`   - Created or validated table: "${table}"`);
        } catch (err: any) {
          console.error(`❌ Schema migration failed creating table "${table}": ${err.message}`);
          throw err;
        }
      } else {
        console.warn(`⚠️ Table "${table}" defined in topological order but has no DDL statement.`);
      }
    }

    // Mark migration 1 as applied
    await pool.query(
      `INSERT INTO "_schema_versions" (version, name) VALUES (1, 'Full Canonical Schema Setup')`
    );
    console.log("✅ Migration 1 successfully applied!");
  }

  if (!applied.has(2)) {
    console.log("🚀 Applying Migration 2: Add public_id to research_publications");
    try {
      await pool.query(`ALTER TABLE "research_publications" ADD COLUMN IF NOT EXISTS "public_id" TEXT`);
      await pool.query(`INSERT INTO "_schema_versions" (version, name) VALUES (2, 'Add public_id')`);
      console.log("✅ Migration 2 successfully applied!");
    } catch (err: any) {
      console.error(`❌ Migration 2 failed: ${err.message}`);
      throw err;
    }
  }

  console.log("✅ PostgreSQL schema is up to date.");
}

export async function preflightSchemaComparison(): Promise<SchemaPreflightResult> {
  const pool = cloudSqlManager.getPool();
  let appliedVersion = 0;
  
  try {
    const versionRes = await pool.query(`SELECT MAX(version) as max_v FROM "_schema_versions"`);
    appliedVersion = versionRes.rows[0]?.max_v || 0;
  } catch (e) {}

  const missingTables: string[] = [];
  const missingColumns: { table: string; column: string }[] = [];

  // Query actual tables from information_schema
  const tablesRes = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
  `);
  const actualTables = new Set<string>(tablesRes.rows.map(r => r.table_name));

  // Query actual columns from information_schema
  const columnsRes = await pool.query(`
    SELECT table_name, column_name 
    FROM information_schema.columns 
    WHERE table_schema = 'public'
  `);
  
  const actualColumnsMap = new Map<string, Set<string>>();
  for (const row of columnsRes.rows) {
    if (!actualColumnsMap.has(row.table_name)) {
      actualColumnsMap.set(row.table_name, new Set());
    }
    actualColumnsMap.get(row.table_name)!.add(row.column_name);
  }

  // Verification loop
  for (const table of TOPOLOGICAL_TABLES) {
    if (!actualTables.has(table)) {
      missingTables.push(table);
    } else {
      // Find columns defined in the PG_TABLE_DDL
      const ddl = PG_TABLE_DDL[table];
      if (ddl) {
        // Extract column names using a regex pattern matching double-quoted names
        const matches = ddl.matchAll(/"([^"]+)"/g);
        const expectedCols = new Set<string>();
        for (const match of matches) {
          const col = match[1];
          // Filter out table names or foreign keys
          if (col !== table && col !== "users" && col !== "auth_sessions" && col !== "workspaces" && col !== "research_projects" && col !== "research_instruments" && col !== "instrument_versions" && col !== "research_publications" && col !== "participant_sessions" && col !== "raw_submissions" && col !== "scoring_configuration_versions" && col !== "dataset_versions" && col !== "analysis_configuration_versions" && col !== "model_configuration_versions" && col !== "psychometric_configuration_versions" && col !== "efa_configuration_versions") {
            expectedCols.add(col);
          }
        }
        
        const actualCols = actualColumnsMap.get(table) || new Set<string>();
        for (const col of expectedCols) {
          if (!actualCols.has(col)) {
            missingColumns.push({ table, column: col });
          }
        }
      }
    }
  }

  const passed = missingTables.length === 0 && missingColumns.length === 0;

  return {
    passed,
    missingTables,
    missingColumns,
    appliedVersion
  };
}
