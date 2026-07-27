const fs = require('fs');
let c = fs.readFileSync('src/server/repositories/general.repository.ts', 'utf8');
c = c.replace('  );`, ...args),', '  );`),');
fs.writeFileSync('src/server/repositories/general.repository.ts', c);
