const fs = require('fs');
let content = fs.readFileSync('src/server/routes/auth.ts', 'utf-8');
content = content.replace('JSON.parse(newRecord.portals || "["client"]")', 'JSON.parse(newRecord.portals || "[\\"client\\"]")');
fs.writeFileSync('src/server/routes/auth.ts', content);
