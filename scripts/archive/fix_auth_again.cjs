const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const authHelper = `
function checkProjectAccess(userId: string, projectId: string) {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;
  if (!user) return false;
  if (user.role === "administrator") return true;
  
  const project = db.prepare("SELECT * FROM research_projects WHERE id = ?").get(projectId) as any;
  if (!project) return false;
  
  const wm = db.prepare("SELECT * FROM workspace_members WHERE user_id = ? AND workspace_id = ?").get(userId, project.workspace_id);
  return !!wm;
}
`;

if (!code.includes('function checkProjectAccess')) {
  const insertPos = code.indexOf('// 1. Authentication');
  if (insertPos !== -1) {
    code = code.slice(0, insertPos) + authHelper + '\n' + code.slice(insertPos);
    fs.writeFileSync('server.ts', code);
    console.log("Added helper");
  } else {
    console.log("Could not find // 1. Authentication");
  }
}
