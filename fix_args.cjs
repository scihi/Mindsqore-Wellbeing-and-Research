const fs = require('fs');
let content = fs.readFileSync('src/server/repositories/general.repository.ts', 'utf8');

// The regex will look for `) inside runQuery... DatabaseAdapter.run(
content = content.replace(/DatabaseAdapter\.run\(`([^`]+)`\)/g, "DatabaseAdapter.run(`$1`, ...args)");

fs.writeFileSync('src/server/repositories/general.repository.ts', content);
console.log("Done");
