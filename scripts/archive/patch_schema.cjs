const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const newTables = `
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
`;

code = code.replace(
  "CREATE TABLE IF NOT EXISTS dataset_versions (",
  newTables + "\n  CREATE TABLE IF NOT EXISTS dataset_versions ("
);

// Add to schema safeguard
code = code.replace(
  '"raw_submissions", "response_amendments", "dataset_drafts", "dataset_versions"',
  '"raw_submissions", "response_amendments", "dataset_drafts", "dataset_versions", "scoring_configuration_drafts", "scoring_configuration_versions", "computation_result_sets"'
);

fs.writeFileSync('server.ts', code);
console.log("Schema updated.");
