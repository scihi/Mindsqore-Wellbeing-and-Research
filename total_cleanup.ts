import { db } from "./src/server/db.ts";

console.log("Starting database cleanup for 'High-Stakes Motivation Analysis'...");

// Find all projects with this name
const projects = db.prepare("SELECT id FROM research_projects WHERE name = 'High-Stakes Motivation Analysis'").all() as { id: string }[];
console.log(`Found ${projects.length} matching projects to completely delete.`);

for (const p of projects) {
  const pid = p.id;
  console.log(`Purging project ID: ${pid}`);

  // Delete raw submissions
  const subDel = db.prepare("DELETE FROM raw_submissions WHERE project_id = ?").run(pid);
  console.log(`Deleted raw submissions: ${subDel.changes}`);

  // Delete dataset versions & drafts
  const dsvDel = db.prepare("DELETE FROM dataset_versions WHERE project_id = ?").run(pid);
  const dsdDel = db.prepare("DELETE FROM dataset_drafts WHERE project_id = ?").run(pid);
  console.log(`Deleted dataset versions/drafts: ${dsvDel.changes} / ${dsdDel.changes}`);

  // Delete pipeline logs
  const logsDel = db.prepare("DELETE FROM pipeline_logs WHERE project_id = ?").run(pid);
  console.log(`Deleted pipeline logs: ${logsDel.changes}`);

  // Delete drafts & results
  const scdDel = db.prepare("DELETE FROM scoring_configuration_drafts WHERE project_id = ?").run(pid);
  const scvDel = db.prepare("DELETE FROM scoring_configuration_versions WHERE project_id = ?").run(pid);
  const crsDel = db.prepare("DELETE FROM computation_result_sets WHERE project_id = ?").run(pid);
  console.log(`Deleted scoring configs/results: ${scdDel.changes} / ${scvDel.changes} / ${crsDel.changes}`);

  const psydDel = db.prepare("DELETE FROM psychometric_configuration_drafts WHERE project_id = ?").run(pid);
  const psyvDel = db.prepare("DELETE FROM psychometric_configuration_versions WHERE project_id = ?").run(pid);
  const pmrDel = db.prepare("DELETE FROM psychometric_result_sets WHERE project_id = ?").run(pid);
  console.log(`Deleted psychometric configs/results: ${psydDel.changes} / ${psyvDel.changes} / ${pmrDel.changes}`);

  const efdDel = db.prepare("DELETE FROM efa_configuration_drafts WHERE project_id = ?").run(pid);
  const efvDel = db.prepare("DELETE FROM efa_configuration_versions WHERE project_id = ?").run(pid);
  const efrDel = db.prepare("DELETE FROM efa_result_sets WHERE project_id = ?").run(pid);
  console.log(`Deleted EFA configs/results: ${efdDel.changes} / ${efvDel.changes} / ${efrDel.changes}`);

  const modDel = db.prepare("DELETE FROM model_configuration_drafts WHERE project_id = ?").run(pid);
  const movDel = db.prepare("DELETE FROM model_configuration_versions WHERE project_id = ?").run(pid);
  const mrsDel = db.prepare("DELETE FROM model_result_sets WHERE project_id = ?").run(pid);
  console.log(`Deleted regression configs/results: ${modDel.changes} / ${movDel.changes} / ${mrsDel.changes}`);

  // Delete publications & active sessions
  const publications = db.prepare("SELECT id FROM research_publications WHERE project_id = ?").all(pid) as { id: string }[];
  for (const pub of publications) {
    const pubId = pub.id;
    const sessDel = db.prepare("DELETE FROM participant_sessions WHERE publication_id = ?").run(pubId);
    console.log(`Deleted participant sessions for publication ${pubId}: ${sessDel.changes}`);
  }
  const pubDel = db.prepare("DELETE FROM research_publications WHERE project_id = ?").run(pid);
  console.log(`Deleted publications: ${pubDel.changes}`);

  // Delete instruments & versions
  const instruments = db.prepare("SELECT id FROM research_instruments WHERE project_id = ?").all(pid) as { id: string }[];
  for (const inst of instruments) {
    const instId = inst.id;
    const ivDel = db.prepare("DELETE FROM instrument_versions WHERE instrument_id = ?").run(instId);
    console.log(`Deleted instrument versions for instrument ${instId}: ${ivDel.changes}`);
  }
  const instDel = db.prepare("DELETE FROM research_instruments WHERE project_id = ?").run(pid);
  console.log(`Deleted instruments: ${instDel.changes}`);

  // Delete project
  const projDel = db.prepare("DELETE FROM research_projects WHERE id = ?").run(pid);
  console.log(`Deleted research_projects: ${projDel.changes}`);
}

console.log("Cleanup complete!");
