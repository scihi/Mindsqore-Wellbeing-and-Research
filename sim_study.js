import { db } from "./src/server/db.ts";

const crypto = require('crypto');

function generateId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

const projectId = generateId('p');
const instrumentId = generateId('inst');
const ivId = generateId('iv');
const pubId = generateId('pub');
const datasetId = generateId('dsv');
const scoringId = generateId('scv');

db.exec(`
  INSERT INTO research_projects (id, name, description, owner_id) 
  VALUES ('${projectId}', 'Adolescent Depression Screening (Age 14-17)', 'Study measuring depressive symptoms in adolescents', 'u-demo-researcher');
  
  INSERT INTO instrument_drafts (id, project_id, name, schema)
  VALUES ('${instrumentId}', '${projectId}', 'Depression Screener V1', '{}');
  
  INSERT INTO instrument_versions (id, instrument_id, version_number, schema, fingerprint)
  VALUES ('${ivId}', '${instrumentId}', 1, '{}', 'fingerprint123');
  
  INSERT INTO research_publications (id, project_id, instrument_version_id, title, status)
  VALUES ('${pubId}', '${projectId}', '${ivId}', 'Adolescent Depression Study', 'active');
  
  INSERT INTO dataset_versions (id, project_id, version_number, name)
  VALUES ('${datasetId}', '${projectId}', 1, 'Final Dataset N=11');
  
  INSERT INTO scoring_configuration_versions (id, project_id, instrument_version_id, version_number, name)
  VALUES ('${scoringId}', '${projectId}', '${ivId}', 1, 'Main Scoring');
`);

for (let i = 0; i < 11; i++) {
  const subId = generateId('sub');
  const sessionId = generateId('sess');
  db.exec(`
    INSERT INTO participant_sessions (id, project_id, publication_id, instrument_version_id, status)
    VALUES ('${sessionId}', '${projectId}', '${pubId}', '${ivId}', 'completed');
    
    INSERT INTO participant_submissions (id, session_id, project_id, instrument_version_id)
    VALUES ('${subId}', '${sessionId}', '${projectId}', '${ivId}');
  `);
}

console.log("Study data simulated.");
