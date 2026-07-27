console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);

const DB = require('node:sqlite').DatabaseSync;
const db = new DB('mindscore.db');
const draft = db.prepare("SELECT formulas FROM scoring_configuration_drafts WHERE name = 'Final Stage 6 Verification'").get();
console.log(draft.formulas);
