const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('mindscore.db');
const user = db.prepare("SELECT * FROM users WHERE id = 'u-demo-researcher'").get();
console.log('Demo user:', user);
