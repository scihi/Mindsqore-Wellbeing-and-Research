const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /amendmentsSnapshotCount: db\.prepare\(.*?\)\.get\(project_id\)\.cnt,/g,
  `amendmentsSnapshotCount: db.prepare("SELECT COUNT(*) as cnt FROM response_amendments WHERE submission_id IN (SELECT id FROM raw_submissions WHERE project_id = ?)").get(project_id).cnt,
    appliedRules: caseExclusionRules,`
);

fs.writeFileSync('server.ts', code);
console.log('Fixed provenance in dataset routes');
