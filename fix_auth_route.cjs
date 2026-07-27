const fs = require('fs');
let content = fs.readFileSync('src/server/routes/auth.ts', 'utf-8');

const target = /authRouter\.post\("\/upgrade-researcher"[\s\S]*\}\);\n\}\);/;
const replacement = `authRouter.post("/become-researcher", authorizeUser, async (req: any, res) => {
  const { organization, intendedUse } = req.body;
  const userId = req.user.id;

  if (!organization || !intendedUse) {
    return res.status(400).json({ error: "Organization name and intended use are required." });
  }

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  const now = new Date().toISOString();

  // Parse portals and ensure 'research' is added
  let portals: string[] = ["client"];
  try { portals = JSON.parse(user.portals || "[\\"client\\"]"); } catch (e) {}
  if (!portals.includes("research")) {
    portals.push("research");
  }

  const researcherProfile = {
    displayName: user.name || user.username,
    organization,
    intendedUse,
    acceptedTermsAt: now
  };

  // Update user in SQLite
  db.prepare(\`
    UPDATE users
    SET role = 'researcher',
        portals = ?,
        researcher_profile = ?
    WHERE id = ?
  \`).run(JSON.stringify(portals), JSON.stringify(researcherProfile), userId);

  // Auto-provision default workspace if owner doesn't have one
  const existingWs = db.prepare("SELECT id FROM workspaces WHERE owner_id = ?").get(userId);
  let workspaceId = (existingWs as any)?.id;

  if (!workspaceId) {
    workspaceId = "w-" + crypto.randomUUID().substring(0, 8);
    db.prepare(\`
      INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    \`).run(
      workspaceId,
      \`\${organization} Lab\`,
      \`Research workspace for \${intendedUse}\`,
      userId,
      "active",
      now
    );

    db.prepare(\`
      INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
    \`).run("wm-" + crypto.randomUUID().substring(0, 8), workspaceId, userId, "owner", now);
  }

  const updatedUser = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;

  return res.json({
    success: true,
    user: {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      portals,
      researcherProfile,
      verified: Boolean(updatedUser.verified)
    },
    workspaceId
  });
});`;

content = content.replace(target, replacement);
fs.writeFileSync('src/server/routes/auth.ts', content);
console.log('Successfully updated auth.ts');
