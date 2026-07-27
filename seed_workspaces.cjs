const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');

const db = new DatabaseSync('mindscore.db');

const users = db.prepare(`SELECT id, email FROM users WHERE email IN ('marcus.vance@research.org', 'elena.marchetti@research.org')`).all();

for (const user of users) {
    console.log('User found:', user.email, user.id);
    const existingMembership = db.prepare(`SELECT * FROM workspace_memberships WHERE user_id = ?`).get(user.id);
    if (!existingMembership) {
        const wsId = 'ws-' + Math.random().toString(36).substring(2, 9);
        db.prepare(`
            INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(wsId, 'Default Workspace', 'A default workspace', user.id, 'active', new Date().toISOString());
        
        db.prepare(`
            INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at)
            VALUES (?, ?, ?, ?, ?)
        `).run('wm-' + Math.random().toString(36).substring(2, 9), wsId, user.id, 'owner', new Date().toISOString());
        console.log('Created workspace for', user.email);
    } else {
        console.log('User already has a workspace:', user.email);
    }
}
