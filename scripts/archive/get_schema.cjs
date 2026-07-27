console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log("TABLES:", tables.map(t => t.name).join(", "));
for (let t of tables) {
  if (t.name.includes("dataset") || t.name.includes("raw") || t.name.includes("sub") || t.name.includes("amend")) {
    const schema = db.prepare(`SELECT sql FROM sqlite_master WHERE name='${t.name}'`).get();
    console.log(`\nSCHEMA FOR ${t.name}:`);
    console.log(schema.sql);
  }
}
