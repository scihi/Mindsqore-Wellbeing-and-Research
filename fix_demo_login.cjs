const fs = require('fs');
let content = fs.readFileSync('src/server/routes/auth.ts', 'utf-8');

const oldLogin = `authRouter.post("/demo-login", (req, res) => {
  const demoUser = UsersRepository.getQuery4() as any;
  if (!demoUser) {
    return res.status(404).json({ error: "Demo Researcher identity missing or not seeded." });
  }`;

const newLogin = `authRouter.post("/demo-login", (req, res) => {
  let demoUser = UsersRepository.getQuery4() as any;
  if (!demoUser) {
    // Auto-seed if not exists to ensure demo login always works
    const userId = "u-demo-researcher";
    const username = "demo.researcher@mindsquore.com";
    const pHash = "$2b$10$L1E1mN4D5M7E/JjB8e9MHe6K2I2G2f2/m/S/z/V/e/M/C/W/S/u/q/"; // dummy
    const now = new Date().toISOString();
    try {
      UsersRepository.runQuery6(userId, username, username, pHash, "researcher", "Dr. Alex Thorne", 1, JSON.stringify(["client", "research"]), JSON.stringify({
                      displayName: "Dr. Alex Thorne",
                      organization: "Mind Sqore Lab",
                      intendedUse: "Normative cognitive baseline research.",
                      acceptedTermsAt: now
                    }), now);
      demoUser = UsersRepository.getQuery4() as any;
    } catch (e) {
      console.error('Failed to auto-seed demo user:', e);
    }
  }
  if (!demoUser) {
    return res.status(404).json({ error: "Demo Researcher identity missing or not seeded." });
  }`;

if (content.includes('authRouter.post("/demo-login"')) {
  content = content.replace(oldLogin, newLogin);
  fs.writeFileSync('src/server/routes/auth.ts', content);
  console.log("Fixed demo login missing user");
} else {
  console.log("Could not find demo login");
}
