const fs = require('fs');
let content = fs.readFileSync('src/server/routes/auth.ts', 'utf-8');

const target = `authRouter.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "All profile fields are mandatory." });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const exists = UsersRepository.getQuery7(normalizedEmail);

  if (exists) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const userId = "u-" + crypto.randomUUID().substring(0, 8);
  const pHash = hashPassword(password);
  const now = new Date().toISOString();

  UsersRepository.runQuery6(userId, normalizedEmail, normalizedEmail, pHash, "client", name.trim(), 1, JSON.stringify(["client"]), null, now);
  const inserted = UsersRepository.getQuery6(userId) as any;

  return res.json({
    ...inserted,
    portals: JSON.parse(inserted.portals),
    researcherProfile: null
  });
});`;

const replacement = `authRouter.post("/register", async (req: any, res) => {
  const { email, password, name, username } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const existingUser = db.prepare("SELECT id FROM users WHERE email = ? OR username = ?").get(email, username || email);
  if (existingUser) {
    return res.status(409).json({ error: "An account with this email or username already exists." });
  }

  const now = new Date().toISOString();
  const userId = "u-" + crypto.randomUUID().substring(0, 8);
  const passwordHash = hashPassword(password); // Using platform hash utility

  // HARDCODED CLIENT DEFAULTS
  const defaultRole = "client";
  const defaultPortals = JSON.stringify(["client"]);
  const defaultResearcherProfile = null;

  db.prepare(\`
    INSERT INTO users (id, username, email, password_hash, role, name, verified, portals, researcher_profile, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  \`).run(
    userId,
    username || email,
    email,
    passwordHash,
    defaultRole,
    name || email.split("@")[0],
    1,
    defaultPortals,
    defaultResearcherProfile,
    now
  );

  const newRecord = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;

  return res.json({
    success: true,
    user: {
      id: newRecord.id,
      username: newRecord.username,
      email: newRecord.email,
      name: newRecord.name,
      role: newRecord.role,
      portals: JSON.parse(newRecord.portals || "[\\"client\\"]"),
      verified: Boolean(newRecord.verified)
    },
    token: \`token-\${newRecord.id}\`
  });
});`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/server/routes/auth.ts', content);
  console.log("Replaced successfully!");
} else {
  console.log("Target not found!");
}
