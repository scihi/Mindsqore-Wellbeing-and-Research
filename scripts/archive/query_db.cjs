console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);

console.log("\n=== COLUMNS FOR dataset_versions ===");
const cols = db.prepare("PRAGMA table_info(dataset_versions)").all();
console.log(cols);

console.log("\n=== ALL DATASET VERSIONS ===");
const ds = db.prepare("SELECT * FROM dataset_versions").all();
console.log(ds);
