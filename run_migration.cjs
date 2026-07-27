const { DatabaseSync } = require('node:sqlite');
const dbPath = 'mindscore.db';

try {
  const db = new DatabaseSync(dbPath);
  console.log('Opening DB to add public_id column...');
  try {
    db.exec('ALTER TABLE research_publications ADD COLUMN public_id TEXT;');
    console.log('Successfully added public_id column to research_publications.');
  } catch (e) {
    console.log('Column already exists or migration status:', e.message);
  }
  try {
    db.exec('ALTER TABLE dataset_versions ADD COLUMN synthetic_data_marker INTEGER DEFAULT 1;');
  } catch (e) {}
  try {
    db.exec('ALTER TABLE dataset_drafts ADD COLUMN synthetic_data_marker INTEGER DEFAULT 1;');
  } catch (e) {}
  try {
    db.exec('ALTER TABLE research_projects ADD COLUMN auto_pipeline_enabled INTEGER DEFAULT 0;');
  } catch (e) {}
  db.close();
  console.log('Migration script complete.');
} catch (err) {
  console.error('Migration error:', err.message);
}
