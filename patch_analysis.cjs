const fs = require('fs');
const content = fs.readFileSync('src/server/routes/analysis.ts', 'utf8');

const tableCreation = `
db.exec(\`
  CREATE TABLE IF NOT EXISTS ai_study_reports (
    id TEXT PRIMARY KEY,
    publication_id TEXT,
    dataset_version_id TEXT,
    source_result_set_ids TEXT,
    status TEXT,
    report_text TEXT,
    error_message TEXT,
    created_at TEXT,
    completed_at TEXT
  );
\`);
`;

const imports = `import { runAutomatedPipeline } from "../researchEngines/pipeline.engine.ts";
import { generateStudyReport } from "../services/studyReportService.ts";
import crypto from "crypto";
`;

let newContent = content.replace('export const analysisRouter = express.Router();', imports + '\nexport const analysisRouter = express.Router();\n' + tableCreation);

fs.writeFileSync('src/server/routes/analysis.ts', newContent);
