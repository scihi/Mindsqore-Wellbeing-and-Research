import { DatabaseAdapter } from "../db/adapter.ts";

export const GeneralRepository = {
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM raw_submissions WHERE project_id = ?", ...args),
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_drafts WHERE id = ?", ...args),
  runQuery: (...args: any[]) => DatabaseAdapter.run(`
        INSERT INTO dataset_drafts (id, project_id, name, description, creator_id, created_at, updated_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, synthetic_data_marker)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM dataset_drafts WHERE project_id = ? LIMIT 1", ...args),
  execQuery: (...args: any[]) => DatabaseAdapter.exec("ROLLBACK;"),
  execQuery1: (...args: any[]) => DatabaseAdapter.exec("COMMIT;"),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO raw_submissions (id, session_id, publication_id, instrument_id, instrument_version_id, workspace_id, project_id, participant_id, submitted_at, payload, quality_flags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO participant_sessions (id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, status, started_at, last_activity_at, expires_at, consent_accepted)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  execQuery2: (...args: any[]) => DatabaseAdapter.exec("BEGIN TRANSACTION;"),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications LIMIT 1", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE project_id = ? LIMIT 1", ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_projects LIMIT 1", ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_projects WHERE id = ?", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO model_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, model_family, outcome_variable, predictor_variables, categorical_coding, logistic_event_coding, missing_data_policy, confidence_level, model_options)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery4: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO psychometric_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, items, missing_data_policy, reliability_options)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery5: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO efa_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, items, missing_data_policy, extraction_method, factor_retention_config, factor_count, rotation_method, rotation_parameters, convergence_controls, researcher_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery6: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO analysis_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, method, variables, options, missing_data_policy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery7: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery8: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO dataset_drafts (id, project_id, name, description, creator_id, created_at, updated_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  runQuery9: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO raw_submissions (id, session_id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, responses, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  runQuery10: (...args: any[]) => DatabaseAdapter.run(`
        INSERT INTO participant_responses (id, session_id, question_id, variable_name, value, coded_value, timestamp, validation_state)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, ...args),
  runQuery11: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO participant_sessions (id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, status, started_at, last_activity_at, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  runQuery12: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO instrument_versions (id, instrument_id, version, title, description, questions, subscales, score_ranges, published_at, published_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM instrument_versions WHERE id = ?", ...args),
  runQuery13: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_instruments (id, project_id, title, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery7: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_instruments WHERE id = ?", ...args),
  getQuery8: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM dataset_versions WHERE id = ?", ...args),
  runQuery14: (...args: any[]) => DatabaseAdapter.run(`
        INSERT INTO raw_submissions (id, session_id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, responses, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, ...args),
  runQuery15: (...args: any[]) => DatabaseAdapter.run(`
          INSERT INTO participant_responses (id, session_id, question_id, variable_name, value, coded_value, timestamp, validation_state)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, ...args),
  runQuery16: (...args: any[]) => DatabaseAdapter.run(`
        INSERT INTO participant_sessions (id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, status, started_at, last_activity_at, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, ...args),
  runQuery17: (...args: any[]) => DatabaseAdapter.run("DELETE FROM participant_sessions WHERE project_id = ?", ...args),
  runQuery18: (...args: any[]) => DatabaseAdapter.run("DELETE FROM participant_responses WHERE session_id IN (SELECT id FROM participant_sessions WHERE project_id = ?)", ...args),
  runQuery19: (...args: any[]) => DatabaseAdapter.run("DELETE FROM raw_submissions WHERE project_id = ?", ...args),
  countRawSubmissions: (...args: any[]) => DatabaseAdapter.get("SELECT COUNT(*) as cnt FROM raw_submissions WHERE project_id = ?", ...args),
  runQuery20: (...args: any[]) => DatabaseAdapter.run(`
        INSERT INTO raw_submissions (id, session_id, publication_id, instrument_version_id, participant_id, responses, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, ...args),
  runQuery21: (...args: any[]) => DatabaseAdapter.run(`
        INSERT INTO participant_sessions (id, publication_id, participant_id, status, started_at, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `, ...args),
  runQuery22: (...args: any[]) => DatabaseAdapter.run("DELETE FROM participant_sessions WHERE publication_id = ?", ...args),
  runQuery23: (...args: any[]) => DatabaseAdapter.run("DELETE FROM participant_responses WHERE session_id IN (SELECT id FROM participant_sessions WHERE publication_id = ?)", ...args),
  runQuery24: (...args: any[]) => DatabaseAdapter.run("DELETE FROM raw_submissions WHERE publication_id = ?", ...args),
  countRawSubmissions1: (...args: any[]) => DatabaseAdapter.get("SELECT COUNT(*) as cnt FROM raw_submissions WHERE session_id IN (SELECT id FROM participant_sessions WHERE publication_id = ?)", ...args),
  runQuery25: (...args: any[]) => DatabaseAdapter.run(`
      UPDATE research_publications 
      SET project_id = ?, instrument_id = ?, instrument_version_id = ? 
      WHERE id = ?
    `, ...args),
  runQuery26: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_publications (
        id, project_id, instrument_id, instrument_version_id, title, description,
        access_code, status, test_mode, min_age, restrict_countries, max_responses,
        allow_save_progress, is_anonymous, branding_config, metadata_fields, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery9: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE id = ?", ...args),
  runQuery27: (...args: any[]) => DatabaseAdapter.run("UPDATE instrument_versions SET subscales = ? WHERE id = ?", ...args),
  runQuery28: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO scoring_configuration_versions (id, draft_id, version_number, project_id, instrument_version_id, name, description, creator_id, created_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies, fingerprint, provenance_manifest)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery10: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM scoring_configuration_versions WHERE id = ?", ...args),
  runQuery29: (...args: any[]) => DatabaseAdapter.run(`
      UPDATE scoring_configuration_drafts SET outputs=?, item_memberships=?, response_coding=?, reverse_coding=?, formulas=?, missing_item_policies=? WHERE id=?
    `, ...args),
  runQuery30: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO scoring_configuration_drafts (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery11: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM scoring_configuration_drafts WHERE id = ?", ...args),
  runQuery31: (...args: any[]) => DatabaseAdapter.run("UPDATE instrument_versions SET questions = ?, subscales = ?, score_ranges = ? WHERE id = ?", ...args),
  runQuery32: (...args: any[]) => DatabaseAdapter.run("UPDATE research_instruments SET project_id = ? WHERE id = ?", ...args),
  runQuery33: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO project_memberships (id, project_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
    `, ...args),
  getQuery12: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM project_memberships WHERE project_id = ? AND user_id = ?", ...args),
  runQuery34: (...args: any[]) => DatabaseAdapter.run("UPDATE research_projects SET workspace_id = ? WHERE id = ?", ...args),
  runQuery35: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_projects (id, workspace_id, name, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, ...args),
  runQuery36: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
    `, ...args),
  getQuery13: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM workspace_memberships WHERE workspace_id = ? AND user_id = ?", ...args),
  runQuery37: (...args: any[]) => DatabaseAdapter.run("UPDATE workspaces SET owner_id = ? WHERE id = ?", ...args),
  runQuery38: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery14: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM workspaces WHERE id = ?", ...args),
  runQuery39: (...args: any[]) => DatabaseAdapter.run(`
        UPDATE users 
        SET role = 'researcher', portals = ? 
        WHERE id = ?
      `, ...args),
  runQuery40: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO users (id, username, email, password_hash, role, name, verified, portals, researcher_profile, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery15: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM users WHERE id = ?", ...args),
  getQuery16: (...args: any[]) => {
    const provider = (process.env.DATABASE_PROVIDER || (process.env.NODE_ENV === "production" ? "postgres" : "sqlite")).toLowerCase();
    if (provider === "postgres") {
      return DatabaseAdapter.get("SELECT table_name AS name FROM information_schema.tables WHERE table_schema='public' AND table_name=?", ...args);
    } else {
      return DatabaseAdapter.get("SELECT name FROM sqlite_master WHERE type='table' AND name=?", ...args);
    }
  },
  countRawSubmissions2: (...args: any[]) => DatabaseAdapter.get("SELECT COUNT(*) as count FROM raw_submissions WHERE publication_id = ?", ...args),
  runQuery41: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_publications (
        id, project_id, instrument_id, instrument_version_id, title, description,
        status, is_discovery, require_eligibility, require_consent, informed_consent,
        eligibility_config, duplicate_participation_policy, access_policy,
        collection_window, session_config, discovery_tags, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `, ...args),
  runQuery42: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO instrument_versions (id, instrument_id, version, questions, subscales, score_ranges, published_at, published_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `, ...args),
  runQuery43: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_instruments (id, project_id, title, description, status, config, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `, ...args),
  runQuery44: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO project_memberships (id, project_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `, ...args),
  runQuery45: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_projects (id, workspace_id, name, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `, ...args),
  getQuery17: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM research_publications WHERE id = ?", ...args),
  runQuery46: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_publications (
        id, project_id, instrument_id, instrument_version_id, title, description, status,
        is_discovery, require_eligibility, require_consent, informed_consent, eligibility_config,
        duplicate_participation_policy, access_policy, collection_window, session_config, discovery_tags, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  runQuery47: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO research_instruments (id, project_id, title, description, status, config, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery18: (...args: any[]) => DatabaseAdapter.get("SELECT id FROM users WHERE username = ?", ...args),
  runQuery48: (...args: any[]) => DatabaseAdapter.run("ALTER TABLE dataset_versions ADD COLUMN synthetic_data_marker INTEGER DEFAULT 1", ...args),
  runQuery49: (...args: any[]) => DatabaseAdapter.run("ALTER TABLE dataset_drafts ADD COLUMN synthetic_data_marker INTEGER DEFAULT 1", ...args),
  runQuery50: (...args: any[]) => DatabaseAdapter.run("ALTER TABLE research_projects ADD COLUMN auto_pipeline_enabled INTEGER DEFAULT 0", ...args),
  runQuery51: (...args: any[]) => DatabaseAdapter.run("ALTER TABLE research_publications ADD COLUMN public_id TEXT", ...args),
  execQuery3: (...args: any[]) => DatabaseAdapter.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT,
    role TEXT,
    name TEXT,
    verified INTEGER DEFAULT 0,
    portals TEXT,
    researcher_profile TEXT,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT,
    description TEXT,
    owner_id TEXT,
    status TEXT,
    created_at TEXT,
    FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workspace_memberships (
    id TEXT PRIMARY KEY,
    workspace_id TEXT,
    user_id TEXT,
    role TEXT,
    joined_at TEXT,
    FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(workspace_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS research_projects (
    id TEXT PRIMARY KEY,
    workspace_id TEXT,
    name TEXT,
    description TEXT,
    status TEXT,
    created_at TEXT,
    auto_pipeline_enabled INTEGER DEFAULT 0,
    FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS project_memberships (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    user_id TEXT,
    role TEXT,
    joined_at TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(project_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS research_instruments (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    title TEXT,
    description TEXT,
    status TEXT,
    config TEXT,
    created_at TEXT,
    updated_at TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS instrument_versions (
    id TEXT PRIMARY KEY,
    instrument_id TEXT,
    version INTEGER,
    title TEXT,
    description TEXT,
    questions TEXT,
    subscales TEXT,
    score_ranges TEXT,
    published_at TEXT,
    published_by TEXT,
    FOREIGN KEY(instrument_id) REFERENCES research_instruments(id) ON DELETE CASCADE,
    UNIQUE(instrument_id, version)
  );

  CREATE TABLE IF NOT EXISTS research_publications (
    id TEXT PRIMARY KEY,
    public_id TEXT,
    project_id TEXT,
    instrument_id TEXT,
    instrument_version_id TEXT,
    title TEXT,
    description TEXT,
    status TEXT,
    is_discovery INTEGER,
    require_eligibility INTEGER,
    require_consent INTEGER,
    informed_consent TEXT,
    eligibility_config TEXT,
    duplicate_participation_policy TEXT,
    access_policy TEXT,
    collection_window TEXT,
    session_config TEXT,
    discovery_tags TEXT,
    created_at TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(instrument_id) REFERENCES research_instruments(id) ON DELETE CASCADE,
    FOREIGN KEY(instrument_version_id) REFERENCES instrument_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS published_research_papers (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    dataset_version_id TEXT,
    title TEXT,
    authors TEXT,
    ai_diagnostic_report TEXT,
    published_at TEXT,
    slug TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS participant_sessions (
    id TEXT PRIMARY KEY,
    publication_id TEXT,
    instrument_version_id TEXT,
    project_id TEXT,
    workspace_id TEXT,
    participant_id TEXT,
    status TEXT,
    started_at TEXT,
    last_activity_at TEXT,
    expires_at TEXT,
    consent_accepted INTEGER DEFAULT 0,
    eligibility_result TEXT,
    resume_token_hash TEXT,
    submitted_at TEXT,
    FOREIGN KEY(publication_id) REFERENCES research_publications(id) ON DELETE CASCADE,
    FOREIGN KEY(instrument_version_id) REFERENCES instrument_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS participant_responses (
    id TEXT PRIMARY KEY,
    session_id TEXT,
    question_id TEXT,
    variable_name TEXT,
    value TEXT,
    coded_value TEXT,
    timestamp TEXT,
    validation_state TEXT,
    FOREIGN KEY(session_id) REFERENCES participant_sessions(id) ON DELETE CASCADE,
    UNIQUE(session_id, question_id)
  );

  CREATE TABLE IF NOT EXISTS raw_submissions (
    id TEXT PRIMARY KEY,
    session_id TEXT UNIQUE,
    publication_id TEXT,
    instrument_version_id TEXT,
    project_id TEXT,
    workspace_id TEXT,
    participant_id TEXT,
    responses TEXT,
    submitted_at TEXT,
    FOREIGN KEY(session_id) REFERENCES participant_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY(publication_id) REFERENCES research_publications(id) ON DELETE CASCADE,
    FOREIGN KEY(instrument_version_id) REFERENCES instrument_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS response_amendments (
    id TEXT PRIMARY KEY,
    submission_id TEXT,
    question_id TEXT,
    original_value TEXT,
    new_value TEXT,
    amended_by TEXT,
    amended_at TEXT,
    reason TEXT,
    FOREIGN KEY(submission_id) REFERENCES raw_submissions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS research_audit_events (
    id TEXT PRIMARY KEY,
    workspace_id TEXT,
    project_id TEXT,
    user_id TEXT,
    action TEXT,
    resource_type TEXT,
    resource_id TEXT,
    details TEXT,
    timestamp TEXT,
    FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS dataset_drafts (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    updated_at TEXT,
    source_scope TEXT,
    selected_variables TEXT,
    variable_overrides TEXT,
    case_exclusion_rules TEXT,
    explicit_exclusions TEXT,
    transformations TEXT,
    missing_data_config TEXT,
    synthetic_data_marker INTEGER DEFAULT 1,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE
  );

  
  CREATE TABLE IF NOT EXISTS scoring_configuration_drafts (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    instrument_version_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    updated_at TEXT,
    outputs TEXT,
    item_memberships TEXT,
    response_coding TEXT,
    reverse_coding TEXT,
    formulas TEXT,
    missing_item_policies TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(instrument_version_id) REFERENCES instrument_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS scoring_configuration_versions (
    id TEXT PRIMARY KEY,
    draft_id TEXT,
    version_number INTEGER,
    project_id TEXT,
    instrument_version_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    outputs TEXT,
    item_memberships TEXT,
    response_coding TEXT,
    reverse_coding TEXT,
    formulas TEXT,
    missing_item_policies TEXT,
    fingerprint TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(instrument_version_id) REFERENCES instrument_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS dataset_versions (
    id TEXT PRIMARY KEY,
    dataset_id TEXT,
    version_number INTEGER,
    project_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    source_scope TEXT,
    selected_variables TEXT,
    variable_overrides TEXT,
    case_exclusion_rules TEXT,
    explicit_exclusions TEXT,
    transformations TEXT,
    missing_data_config TEXT,
    source_submission_references TEXT,
    source_data_fingerprint TEXT,
    provenance_manifest TEXT,
    synthetic_data_marker INTEGER DEFAULT 1,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS computation_result_sets (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    scoring_version_id TEXT,
    dataset_version_id TEXT,
    creator_id TEXT,
    created_at TEXT,
    cases_count INTEGER,
    results TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(scoring_version_id) REFERENCES scoring_configuration_versions(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS analysis_configuration_drafts (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    updated_at TEXT,
    method TEXT,
    variables TEXT,
    options TEXT,
    missing_data_policy TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS analysis_configuration_versions (
    id TEXT PRIMARY KEY,
    draft_id TEXT,
    version_number INTEGER,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    method TEXT,
    variables TEXT,
    options TEXT,
    missing_data_policy TEXT,
    fingerprint TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS analysis_result_sets (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    analysis_version_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    creator_id TEXT,
    created_at TEXT,
    cases_original INTEGER,
    cases_analyzed INTEGER,
    cases_excluded INTEGER,
    results TEXT,
    diagnostics TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(analysis_version_id) REFERENCES analysis_configuration_versions(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS model_configuration_drafts (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    updated_at TEXT,
    model_family TEXT,
    outcome_variable TEXT,
    predictor_variables TEXT,
    categorical_coding TEXT,
    logistic_event_coding TEXT,
    missing_data_policy TEXT,
    confidence_level REAL,
    model_options TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS model_configuration_versions (
    id TEXT PRIMARY KEY,
    draft_id TEXT,
    version_number INTEGER,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    model_family TEXT,
    outcome_variable TEXT,
    predictor_variables TEXT,
    categorical_coding TEXT,
    logistic_event_coding TEXT,
    missing_data_policy TEXT,
    confidence_level REAL,
    model_options TEXT,
    fingerprint TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS model_result_sets (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    model_version_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    creator_id TEXT,
    created_at TEXT,
    cases_original INTEGER,
    cases_analyzed INTEGER,
    cases_excluded INTEGER,
    results TEXT,
    diagnostics TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(model_version_id) REFERENCES model_configuration_versions(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS psychometric_configuration_drafts (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    updated_at TEXT,
    items TEXT,
    missing_data_policy TEXT,
    reliability_options TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS psychometric_configuration_versions (
    id TEXT PRIMARY KEY,
    draft_id TEXT,
    version_number INTEGER,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    items TEXT,
    missing_data_policy TEXT,
    reliability_options TEXT,
    fingerprint TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS psychometric_result_sets (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    psychometric_version_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    creator_id TEXT,
    created_at TEXT,
    cases_original INTEGER,
    cases_analyzed INTEGER,
    cases_excluded INTEGER,
    results TEXT,
    diagnostics TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(psychometric_version_id) REFERENCES psychometric_configuration_versions(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS efa_configuration_drafts (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    updated_at TEXT,
    items TEXT,
    missing_data_policy TEXT,
    extraction_method TEXT,
    factor_retention_config TEXT,
    factor_count INTEGER,
    rotation_method TEXT,
    rotation_parameters TEXT,
    convergence_controls TEXT,
    researcher_notes TEXT,
    synthetic_data_marker INTEGER DEFAULT 1,
    source_provenance TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS efa_configuration_versions (
    id TEXT PRIMARY KEY,
    draft_id TEXT,
    version_number INTEGER,
    project_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    name TEXT,
    description TEXT,
    creator_id TEXT,
    created_at TEXT,
    items TEXT,
    missing_data_policy TEXT,
    extraction_method TEXT,
    factor_retention_config TEXT,
    factor_count INTEGER,
    rotation_method TEXT,
    rotation_parameters TEXT,
    convergence_controls TEXT,
    researcher_notes TEXT,
    synthetic_data_marker INTEGER DEFAULT 1,
    source_provenance TEXT,
    fingerprint TEXT,
    provenance_manifest TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS efa_result_sets (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    efa_version_id TEXT,
    dataset_version_id TEXT,
    computation_result_set_id TEXT,
    creator_id TEXT,
    created_at TEXT,
    cases_original INTEGER,
    cases_analyzed INTEGER,
    cases_excluded INTEGER,
    results TEXT,
    diagnostics TEXT,
    provenance_manifest TEXT,
    synthetic_data_marker INTEGER DEFAULT 1,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(efa_version_id) REFERENCES efa_configuration_versions(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS pipeline_logs (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    dataset_version_id TEXT,
    stage TEXT,
    status TEXT,
    message TEXT,
    created_at TEXT,
    FOREIGN KEY(project_id) REFERENCES research_projects(id) ON DELETE CASCADE,
    FOREIGN KEY(dataset_version_id) REFERENCES dataset_versions(id) ON DELETE CASCADE
  );
`),
  getQuery19: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM model_result_sets WHERE dataset_version_id = ? ORDER BY created_at DESC LIMIT 1", ...args),
  getQuery20: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM efa_result_sets WHERE dataset_version_id = ? ORDER BY created_at DESC LIMIT 1", ...args),
  getQuery21: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM psychometric_result_sets WHERE dataset_version_id = ? ORDER BY created_at DESC LIMIT 1", ...args),
  getQuery22: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM assessment_instrument_versions WHERE id = ?", ...args),
  getQuery23: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM raw_submissions WHERE session_id = ?", ...args),
  countRawSubmissions3: (...args: any[]) => DatabaseAdapter.get("SELECT COUNT(*) as count FROM raw_submissions WHERE project_id = ?", ...args),
  allQuery1: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery2: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery3: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery4: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery5: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery6: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery7: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery8: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery9: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM workspace_memberships WHERE user_id = ?", ...args),
  allQuery10: (sql: string, ...args: any[]) => DatabaseAdapter.all(sql, ...args),
  allQuery11: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM workspaces", ...args),
};

// Execute idempotent column migrations on startup
try { DatabaseAdapter.exec("ALTER TABLE research_publications ADD COLUMN public_id TEXT;"); } catch (e) {}
try { DatabaseAdapter.exec("ALTER TABLE dataset_versions ADD COLUMN synthetic_data_marker INTEGER DEFAULT 1;"); } catch (e) {}
try { DatabaseAdapter.exec("ALTER TABLE dataset_drafts ADD COLUMN synthetic_data_marker INTEGER DEFAULT 1;"); } catch (e) {}
try { DatabaseAdapter.exec("ALTER TABLE research_projects ADD COLUMN auto_pipeline_enabled INTEGER DEFAULT 0;"); } catch (e) {}
