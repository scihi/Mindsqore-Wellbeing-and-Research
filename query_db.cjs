const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('mindscore.db');
const projects = db.prepare('SELECT * FROM research_projects').all();
console.log(projects);
