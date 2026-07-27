const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('mindscore.db');
const users = db.prepare('SELECT * FROM users').all();
console.log("Users:");
console.log(users);
