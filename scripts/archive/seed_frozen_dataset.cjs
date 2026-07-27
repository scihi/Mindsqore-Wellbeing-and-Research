const DatabaseSync = require('node:sqlite').DatabaseSync;
console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);

const projects = db.prepare("SELECT id FROM research_projects").all();
const now = new Date().toISOString();

const mockDatasetValues = [
  { submissionId: "sub-1", values: { v1_item: 1, v2_item: 2, v3_item: 1, v4_item: 5, v5_item: 2, v6_zerovar: 3, v7_weak: 5, v8_highcorr: 1, v9_floorceil: 5 } },
  { submissionId: "sub-2", values: { v1_item: 2, v2_item: 3, v3_item: 2, v4_item: 4, v5_item: 3, v6_zerovar: 3, v7_weak: 4, v8_highcorr: 2, v9_floorceil: 5 } },
  { submissionId: "sub-3", values: { v1_item: 3, v2_item: 4, v3_item: 3, v4_item: 3, v5_item: 4, v6_zerovar: 3, v7_weak: 1, v8_highcorr: 3, v9_floorceil: 5 } },
  { submissionId: "sub-4", values: { v1_item: 4, v2_item: 5, v3_item: 4, v4_item: 2, v5_item: 5, v6_zerovar: 3, v7_weak: 2, v8_highcorr: 4, v9_floorceil: 5 } },
  { submissionId: "sub-5", values: { v1_item: 5, v2_item: 1, v3_item: 5, v4_item: 1, v5_item: 1, v6_zerovar: 3, v7_weak: 3, v8_highcorr: 5, v9_floorceil: 1 } },
  { submissionId: "sub-6", values: { v1_item: 2, v2_item: 2, v3_item: 2, v4_item: 4, v5_item: 2, v6_zerovar: 3, v7_weak: 5, v8_highcorr: 2, v9_floorceil: 5 } },
  { submissionId: "sub-7", values: { v1_item: 3, v2_item: 3, v3_item: 3, v4_item: 3, v5_item: 3, v6_zerovar: 3, v7_weak: 4, v8_highcorr: 3, v9_floorceil: 5 } },
  { submissionId: "sub-8", values: { v1_item: 4, v2_item: 4, v3_item: 4, v4_item: 2, v5_item: 4, v6_zerovar: 3, v7_weak: 1, v8_highcorr: 4, v9_floorceil: 5 } },
  { submissionId: "sub-9", values: { v1_item: null, v2_item: 3, v3_item: 3, v4_item: 3, v5_item: 3, v6_zerovar: 3, v7_weak: 3, v8_highcorr: null, v9_floorceil: 5 } },
  { submissionId: "sub-10", values: { v1_item: 2, v2_item: null, v3_item: 2, v4_item: 4, v5_item: 2, v6_zerovar: 3, v7_weak: 5, v8_highcorr: 2, v9_floorceil: null } }
];

console.log(`Seeding frozen dataset for ${projects.length} projects...`);

for (const project of projects) {
  const dsvId = `dsv-frozen-${project.id}`;
  const exist = db.prepare("SELECT id FROM dataset_versions WHERE id = ?").get(dsvId);
  if (!exist) {
    db.prepare(`
      INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_submission_references)
      VALUES (?, 'ds-frozen', 1, ?, 'Synthetic Development Data — Not Real Participant Data (Frozen V1)', 'Frozen Dataset Version containing enough deterministic item data to test all psychometric behaviors.', 'u-demo-researcher', ?, ?)
    `).run(dsvId, project.id, now, JSON.stringify(mockDatasetValues));
    console.log(`Seeded frozen dataset dsv-frozen-${project.id} for project ${project.id}`);
  } else {
    console.log(`Dataset dsv-frozen-${project.id} already exists.`);
  }
}

console.log("Database seeding completed.");
