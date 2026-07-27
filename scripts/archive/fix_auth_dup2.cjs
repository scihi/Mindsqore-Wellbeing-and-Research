const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');
code = code.replace(/if \(\!checkProjectAccess\(req\.user\.id, req\.params\.projectId\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);\s+if \(\!checkProjectAccess\(req\.user\.id, req\.params\.projectId\)\) return res\.status\(403\)\.json\(\{ error: "Access denied\." \}\);/g, 
  'if (!checkProjectAccess(req.user.id, req.params.projectId)) return res.status(403).json({ error: "Access denied." });');
fs.writeFileSync('server.ts', code);
