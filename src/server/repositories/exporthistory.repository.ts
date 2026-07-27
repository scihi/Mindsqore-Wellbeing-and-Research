import { DatabaseAdapter } from "../db/adapter.ts";

export const ExportHistoryRepository = {
  allQuery: (...args: any[]) => DatabaseAdapter.all(`
        SELECT id, participant_id, responses, submitted_at 
        FROM raw_submissions 
        WHERE publication_id = ?
      `, ...args),
  getQuery: (...args: any[]) => DatabaseAdapter.get(`
        SELECT source_submission_references 
        FROM dataset_versions 
        WHERE id = ?
      `, ...args),
};
