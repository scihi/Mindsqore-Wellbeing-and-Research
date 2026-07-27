const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

code = code.replace(/if \(!checkProjectAccess\(req\.user\.id, req\.params\.projectId\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);\n\s+if \(!checkProjectAccess\(req\.user\.id, req\.params\.projectId\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);/g,
  'if (!checkProjectAccess(req.user.id, req.params.projectId)) return res.status(403).json({ error: "Access denied." });');
  
code = code.replace(/if \(!checkProjectAccess\(req\.user\.id, \(draft as any\)\.project_id\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);\n\s+if \(!checkProjectAccess\(req\.user\.id, \(draft as any\)\.project_id\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);/g,
  'if (!checkProjectAccess(req.user.id, (draft as any).project_id)) return res.status(403).json({ error: "Access denied." });');

code = code.replace(/if \(!checkProjectAccess\(req\.user\.id, \(version as any\)\.project_id\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);\n\s+if \(!checkProjectAccess\(req\.user\.id, \(version as any\)\.project_id\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);/g,
  'if (!checkProjectAccess(req.user.id, (version as any).project_id)) return res.status(403).json({ error: "Access denied." });');

code = code.replace(/if \(!checkProjectAccess\(req\.user\.id, \(result as any\)\.project_id\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);\n\s+if \(!checkProjectAccess\(req\.user\.id, \(result as any\)\.project_id\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);/g,
  'if (!checkProjectAccess(req.user.id, (result as any).project_id)) return res.status(403).json({ error: "Access denied." });');

fs.writeFileSync('server.ts', code);
