import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

console.log("--- Starting Deterministic Handoff DB Preparation (SEED_ONLY) ---");

const defaultDbPath = path.resolve("mindscore.db");
const stagingDir = path.resolve("handoff-staging");
const deliverableDir = path.resolve("handoff-deliverable");
const stagingDbPath = path.join(stagingDir, "mindscore.db");
const deliverableDbPath = path.join(deliverableDir, "mindscore.db");

// Defense in depth: Never touch the live database path
const refuseIfLive = (targetPath: string) => {
  const resolved = path.resolve(targetPath);
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    if (resolved === defaultDbPath + suffix) {
      console.error(`[Handoff] ERROR: Attempted to touch live DB path: ${targetPath}. Refusing to proceed.`);
      process.exit(1);
    }
  }
};

refuseIfLive(stagingDbPath);
refuseIfLive(deliverableDbPath);

if (!fs.existsSync(stagingDir)) {
  fs.mkdirSync(stagingDir, { recursive: true });
}
if (!fs.existsSync(deliverableDir)) {
  fs.mkdirSync(deliverableDir, { recursive: true });
}

// Delete existing staging DB and sidecars first to start fresh
for (const suffix of ["", "-wal", "-shm", "-journal"]) {
  const targetPath = stagingDbPath + suffix;
  refuseIfLive(targetPath);
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
}

// Spawn the server process with SEED_ONLY=true
const serverProcess = spawn("npx", ["tsx", "server.ts"], {
  env: { ...process.env, SEED_ONLY: "true", DB_PATH: stagingDbPath },
  stdio: ["pipe", "pipe", "pipe"]
});

serverProcess.stdout.on("data", (data) => {
  process.stdout.write(data.toString());
});

serverProcess.stderr.on("data", (data) => {
  process.stderr.write(data.toString());
});

serverProcess.on("close", (code) => {
  console.log(`[Handoff] Server process exited cleanly with code ${code}.`);
  console.log("[Handoff] Verifying integrity...");

  // JUSTIFICATION: This script legitimately uses a direct DatabaseSync connection because it is 
  // verifying the structural integrity of the final file AFTER the server process has fully exited. 
  // We cannot use the shared src/server/db.ts connection here because that would trigger 
  // schema creation and seeding routines again, rather than just passively verifying the file.
  const db = new DatabaseSync(stagingDbPath);
  const result = db.prepare("PRAGMA integrity_check").get() as { integrity_check: string };
  
  // Also let's check some table counts
  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
  const projectCount = db.prepare("SELECT COUNT(*) as count FROM research_projects").get() as { count: number };
  db.close();
  
  if (result.integrity_check !== "ok") {
    console.error("[Handoff] ERROR: Integrity check failed:", result);
    process.exit(1);
  }
  
  if (userCount.count === 0 || projectCount.count === 0) {
    console.error(`[Handoff] ERROR: Database appears empty! Users: ${userCount.count}, Projects: ${projectCount.count}`);
    process.exit(1);
  }
  
  console.log(`[Handoff] Integrity check PASSED. Users: ${userCount.count}, Projects: ${projectCount.count}`);

  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    const src = stagingDbPath + suffix;
    const dest = deliverableDbPath + suffix;
    if (fs.existsSync(src)) {
      refuseIfLive(dest);
      fs.copyFileSync(src, dest);
    }
  }

  console.log("[Handoff] Database is pristine and ready for zipping.");
  console.log(`[Handoff] Deliverable is located at: ${deliverableDbPath}`);
});
