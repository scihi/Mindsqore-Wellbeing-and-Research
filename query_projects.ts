import { DatabaseAdapter } from "./src/server/db/adapter.ts";
console.log(DatabaseAdapter.all("SELECT count(*) FROM research_projects;"));
