console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);

try {
  console.log("=== Dataset Drafts in database ===");
  const drafts = db.prepare("SELECT * FROM dataset_drafts LIMIT 1").all();
  if (drafts.length > 0) {
    console.log(JSON.stringify(drafts[0], null, 2));
  } else {
    console.log("No dataset drafts found anywhere.");
  }
} catch (e) {
  console.error(e);
}
