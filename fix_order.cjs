const fs = require('fs');
let c = fs.readFileSync('src/server/repositories/general.repository.ts', 'utf8');

// The block for dataset_versions
const datasetVersions = `  CREATE TABLE IF NOT EXISTS dataset_versions (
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

`;

const compResults = `  CREATE TABLE IF NOT EXISTS computation_result_sets (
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

`;

c = c.replace(datasetVersions, '');
c = c.replace(compResults, datasetVersions + compResults);

fs.writeFileSync('src/server/repositories/general.repository.ts', c);
