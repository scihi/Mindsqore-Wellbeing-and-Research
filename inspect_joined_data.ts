import { db } from "./src/server/db.ts";
import { getJoinedData } from "./src/server/researchEngines/getJoinedData.ts";

function inspect() {
  const dataset = db.prepare("SELECT * FROM dataset_versions ORDER BY created_at DESC LIMIT 1").get() as any;
  if (!dataset) {
    console.log("No dataset versions found.");
    return;
  }
  console.log(`Latest Dataset Version ID: ${dataset.id}`);
  console.log(`source_submission_references length: ${JSON.parse(dataset.source_submission_references).length}`);
  
  const crs = db.prepare("SELECT * FROM computation_result_sets ORDER BY created_at DESC LIMIT 1").get() as any;
  if (!crs) {
    console.log("No computation result sets found.");
  } else {
    console.log(`Latest Computation Result Set ID: ${crs.id}`);
    console.log(`Results length: ${JSON.parse(crs.results).length}`);
    console.log("First Result element:", JSON.stringify(JSON.parse(crs.results)[0], null, 2));
  }

  const joinedData = getJoinedData(db, dataset.id, crs ? crs.id : null);
  console.log(`Joined Data length: ${joinedData.length}`);
  console.log("First Joined Data Row:", JSON.stringify(joinedData[0], null, 2));
}

inspect();
