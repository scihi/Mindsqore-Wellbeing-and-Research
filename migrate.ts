import { runDatabaseMigration } from "./src/server/services/dbMigration.ts";

async function executeCliMigration() {
  console.log("🚀 Running Safe Migration CLI wrapper...");
  const status = await runDatabaseMigration();
  if (status.error) {
    console.error(`❌ Migration failed: ${status.error}`);
    process.exit(1);
  } else {
    console.log("✅ Migration succeeded!");
    process.exit(0);
  }
}

executeCliMigration().catch(e => {
  console.error("Fatal CLI Migration Error:", e);
  process.exit(1);
});
