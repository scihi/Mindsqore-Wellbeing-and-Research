const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('mindscore.db');
const workspaces = db.prepare('SELECT * FROM workspaces').all();
console.log("Workspaces:");
console.log(workspaces);
const memberships = db.prepare('SELECT * FROM workspace_memberships').all();
console.log("Memberships:");
console.log(memberships);
