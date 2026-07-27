const Database = require('better-sqlite3');
const db = new Database('mindscore.db');
const user = db.prepare('SELECT id, email, name, role FROM users WHERE email = ?').get('elena.marchetti@research.org');
console.log('User:', JSON.stringify(user, null, 2));

// Also check projects
const projects = db.prepare('SELECT id, title FROM research_projects LIMIT 5').all();
console.log('Projects:', JSON.stringify(projects, null, 2));

db.close();
