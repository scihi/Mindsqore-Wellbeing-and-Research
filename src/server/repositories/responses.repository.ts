import { DatabaseAdapter } from "../db/adapter.ts";

export const ResponsesRepository = {
  runQuery: (...args: any[]) => DatabaseAdapter.run(`
      UPDATE participant_sessions
      SET status = 'submitted', submitted_at = ?, last_activity_at = ?
      WHERE id = ?
    `, ...args),
  runQuery1: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO raw_submissions (id, session_id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, responses, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ...args),
  getQuery: (...args: any[]) => DatabaseAdapter.get("SELECT questions FROM instrument_versions WHERE id = ?", ...args),
  getQuery1: (...args: any[]) => DatabaseAdapter.get("SELECT instrument_version_id FROM research_publications WHERE id = ?", ...args),
  allQuery: (...args: any[]) => DatabaseAdapter.all("SELECT * FROM participant_responses WHERE session_id = ?", ...args),
  getQuery2: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM raw_submissions WHERE session_id = ?", ...args),
  getQuery3: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM participant_sessions WHERE id = ?", ...args),
  runQuery2: (...args: any[]) => DatabaseAdapter.run("UPDATE participant_sessions SET last_activity_at = ? WHERE id = ?", ...args),
  runQuery3: (...args: any[]) => DatabaseAdapter.run(`
      INSERT INTO participant_responses (id, session_id, question_id, variable_name, value, coded_value, timestamp, validation_state)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id, question_id) DO UPDATE SET
        value = excluded.value,
        coded_value = excluded.coded_value,
        timestamp = excluded.timestamp,
        validation_state = excluded.validation_state
    `, ...args),
  getQuery4: (...args: any[]) => DatabaseAdapter.get("SELECT id, status FROM participant_sessions WHERE id = ?", ...args),
  runQuery4: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE participant_sessions
    SET eligibility_result = ?, status = ?, last_activity_at = ?
    WHERE id = ?
  `, ...args),
  getQuery5: (...args: any[]) => DatabaseAdapter.get("SELECT eligibility_config FROM research_publications WHERE id = ?", ...args),
  runQuery5: (...args: any[]) => DatabaseAdapter.run(`
    UPDATE participant_sessions
    SET consent_accepted = ?, status = ?, last_activity_at = ?
    WHERE id = ?
  `, ...args),
  getQuery6: (...args: any[]) => DatabaseAdapter.get("SELECT require_eligibility FROM research_publications WHERE id = ?", ...args),
  getQuery7: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM participant_sessions WHERE resume_token_hash = ?", ...args),
  runQuery6: (...args: any[]) => DatabaseAdapter.run(`
    INSERT INTO participant_sessions (
      id, publication_id, instrument_version_id, project_id, workspace_id, participant_id,
      status, started_at, last_activity_at, expires_at, consent_accepted, eligibility_result, resume_token_hash, submitted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ...args),
  getQuery8: (...args: any[]) => DatabaseAdapter.get("SELECT workspace_id FROM research_projects WHERE id = ?", ...args),
  getQuery9: (...args: any[]) => DatabaseAdapter.get("SELECT * FROM research_publications WHERE id = ?", ...args),
};
