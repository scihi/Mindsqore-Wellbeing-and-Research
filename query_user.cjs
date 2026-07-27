const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('mindscore.db');
const users = db.prepare('SELECT * FROM users WHERE email = ?').all('discussionsolutionspakka@gmail.com');
console.log("Users:", users);
if (users.length > 0) {
    const memberships = db.prepare('SELECT * FROM workspace_memberships WHERE user_id = ?').all(users[0].id);
    console.log("Memberships:", memberships);
    const workspaces = db.prepare('SELECT * FROM workspaces WHERE id IN (SELECT workspace_id FROM workspace_memberships WHERE user_id = ?)').all(users[0].id);
    console.log("Workspaces:", workspaces);
}
