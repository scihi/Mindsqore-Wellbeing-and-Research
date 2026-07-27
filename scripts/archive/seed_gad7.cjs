const DatabaseSync = require('node:sqlite').DatabaseSync;
console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);

const projectId = db.prepare("SELECT id FROM research_projects WHERE name LIKE '%Anxiety%'").get()?.id;
const versionId = "iv-demo-gad7-v1";
const userId = "u-demo-researcher";
const now = new Date().toISOString();

if (projectId) {
  const scoringDraftId = "scd-demo-gad7-draft";
  const scoringVersionId = "scv-demo-gad7-v1";
  
  const gad7ScoringOutputs = [
    { id: "gad7_total", name: "GAD-7 Total Score", label: "Total", description: "Standard 7-item sum" }
  ];
  const gad7ItemMemberships = {
    "gad7_total": ["gad-q1", "gad-q2", "gad-q3", "gad-q4", "gad-q5", "gad-q6", "gad-q7"]
  };
  const gad7Formulas = {
    "gad7_total": { type: "sum" }
  };
  const gad7ResponseCoding = {
    "gad-q1": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q2": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q3": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q4": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q5": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q6": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q7": { "0": 0, "1": 1, "2": 2, "3": 3 }
  };
  const gad7MissingItemPolicies = {
    "gad7_total": { type: "min_count", threshold: 6, prorate: true }
  };

  const scDraftCheck = db.prepare("SELECT id FROM scoring_configuration_drafts WHERE id = ?").get(scoringDraftId);
  if (!scDraftCheck) {
    db.prepare(`
      INSERT INTO scoring_configuration_drafts (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      scoringDraftId, projectId, versionId, "Standard GAD-7 Scoring", "Standard explicit 7-item sum for GAD-7 development scoring.", userId, now, now,
      JSON.stringify(gad7ScoringOutputs), JSON.stringify(gad7ItemMemberships), JSON.stringify(gad7ResponseCoding), "{}", JSON.stringify(gad7Formulas), JSON.stringify(gad7MissingItemPolicies)
    );
  }

  const scVerCheck = db.prepare("SELECT id FROM scoring_configuration_versions WHERE id = ?").get(scoringVersionId);
  if (!scVerCheck) {
    db.prepare(`
      INSERT INTO scoring_configuration_versions (id, draft_id, version_number, project_id, instrument_version_id, name, description, creator_id, created_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies, fingerprint, provenance_manifest)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      scoringVersionId, scoringDraftId, 1, projectId, versionId, "Standard GAD-7 Scoring", "Standard explicit 7-item sum for GAD-7 development scoring.", userId, now,
      JSON.stringify(gad7ScoringOutputs), JSON.stringify(gad7ItemMemberships), JSON.stringify(gad7ResponseCoding), "{}", JSON.stringify(gad7Formulas), JSON.stringify(gad7MissingItemPolicies),
      "std-gad7-fp", JSON.stringify({ source: "Standard GAD-7 Scoring Rules" })
    );
  }
  console.log("Seeded Standard GAD-7 Scoring Configuration for project:", projectId);
} else {
  console.log("Anxiety Project not found");
}

