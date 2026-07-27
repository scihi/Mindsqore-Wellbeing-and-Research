const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const map = [
  {
    find: 'app.get("/api/research/projects/:projectId/analysis-drafts", authorizeUser, (req: any, res) => {',
    replace: 'app.get("/api/research/projects/:projectId/analysis-drafts", authorizeUser, (req: any, res) => {\n  if (!checkProjectAccess(req.user.id, req.params.projectId)) return res.status(403).json({ error: "Access denied." });'
  },
  {
    find: 'app.get("/api/research/projects/:projectId/analysis-versions", authorizeUser, (req: any, res) => {',
    replace: 'app.get("/api/research/projects/:projectId/analysis-versions", authorizeUser, (req: any, res) => {\n  if (!checkProjectAccess(req.user.id, req.params.projectId)) return res.status(403).json({ error: "Access denied." });'
  },
  {
    find: 'app.get("/api/research/projects/:projectId/analysis-results", authorizeUser, (req: any, res) => {',
    replace: 'app.get("/api/research/projects/:projectId/analysis-results", authorizeUser, (req: any, res) => {\n  if (!checkProjectAccess(req.user.id, req.params.projectId)) return res.status(403).json({ error: "Access denied." });'
  },
  {
    find: 'if (!draft) return res.status(404).json({ error: "Draft not found" });',
    replace: 'if (!draft) return res.status(404).json({ error: "Draft not found" });\n  if (!checkProjectAccess(req.user.id, (draft as any).project_id)) return res.status(403).json({ error: "Access denied." });'
  },
  {
    find: 'if (!version) return res.status(404).json({ error: "Not found" });',
    replace: 'if (!version) return res.status(404).json({ error: "Not found" });\n  if (!checkProjectAccess(req.user.id, (version as any).project_id)) return res.status(403).json({ error: "Access denied." });'
  },
  {
    find: 'if (!result) return res.status(404).json({ error: "Result not found" });',
    replace: 'if (!result) return res.status(404).json({ error: "Result not found" });\n  if (!checkProjectAccess(req.user.id, (result as any).project_id)) return res.status(403).json({ error: "Access denied." });'
  }
];

map.forEach(m => {
  code = code.replace(m.find, m.replace);
});

fs.writeFileSync('server.ts', code);
console.log("Auth applied");
