const db = require('better-sqlite3')('mindscore.db');
const projects = db.prepare('SELECT * FROM research_projects').all();
console.log(projects);
