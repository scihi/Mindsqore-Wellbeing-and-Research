const { DatabaseSync } = require('node:sqlite');

function cleanup() {
  const db = new DatabaseSync('mindscore.db');
  console.log('--- Cleaning up older test projects and participant data ---');

  // Find target projects
  const projRows = db.prepare(`SELECT id, name FROM research_projects WHERE name LIKE '%GAD Check-up%' OR name LIKE '%New Research Project%'`).all();
  console.log('Projects to delete:', projRows);

  const projIds = projRows.map(p => p.id);

  if (projIds.length > 0) {
    for (const pid of projIds) {
      db.prepare(`DELETE FROM research_publications WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM research_instruments WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM dataset_drafts WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM dataset_versions WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM scoring_configuration_drafts WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM scoring_configuration_versions WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM computation_result_sets WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM analysis_configuration_drafts WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM analysis_configuration_versions WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM analysis_result_sets WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM psychometric_configuration_drafts WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM psychometric_result_sets WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM project_memberships WHERE project_id = ?`).run(pid);
      db.prepare(`DELETE FROM research_projects WHERE id = ?`).run(pid);
    }
  }

  // Delete participant users and responses
  const users = db.prepare(`SELECT id, email FROM users WHERE email LIKE 'student_participant%'`).all();
  console.log('Participant users to delete:', users.length);

  for (const u of users) {
    db.prepare(`DELETE FROM participant_responses WHERE session_id IN (SELECT id FROM participant_sessions WHERE participant_id = ?)`).run(u.id);
    db.prepare(`DELETE FROM participant_sessions WHERE participant_id = ?`).run(u.id);
    db.prepare(`DELETE FROM raw_submissions WHERE participant_id = ?`).run(u.id);
    db.prepare(`DELETE FROM users WHERE id = ?`).run(u.id);
  }

  console.log('✔ Cleanup complete.');
}

cleanup();
