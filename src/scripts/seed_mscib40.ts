import { DatabaseAdapter } from "../server/db/adapter.ts";
import crypto from "crypto";

const workspaceName = "MindSqore Assessment Battery System";
const projectName = "Integrated Cognitive & Ability Batteries";
const instrumentTitle = "Mind Sqore Comprehensive Intelligence Battery (MSCIB-40)";

async function seed() {
  const userId = "u-demo-researcher";

  // Check or create Workspace
  let workspace = DatabaseAdapter.get("SELECT * FROM workspaces WHERE name = ?", workspaceName);
  if (!workspace) {
    const wsId = "ws-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    DatabaseAdapter.run(`
      INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, wsId, workspaceName, "Workspace for Assessment Battery System", userId, "active", now);
    
    DatabaseAdapter.run(`
      INSERT INTO workspace_memberships (id, workspace_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
    `, "wm-" + crypto.randomUUID().substring(0, 8), wsId, userId, "owner", now);
    
    workspace = DatabaseAdapter.get("SELECT * FROM workspaces WHERE id = ?", wsId);
  }

  // Check or create Project
  let project = DatabaseAdapter.get("SELECT * FROM research_projects WHERE workspace_id = ? AND name = ?", workspace.id, projectName);
  if (!project) {
    const projId = "p-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    DatabaseAdapter.run(`
      INSERT INTO research_projects (id, workspace_id, name, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, projId, workspace.id, projectName, "Integrated Cognitive & Ability Batteries Project", "active", now);
    
    DatabaseAdapter.run(`
      INSERT INTO project_memberships (id, project_id, user_id, role, joined_at)
      VALUES (?, ?, ?, ?, ?)
    `, "pm-" + crypto.randomUUID().substring(0, 8), projId, userId, "owner", now);
    
    project = DatabaseAdapter.get("SELECT * FROM research_projects WHERE id = ?", projId);
  }

  // Check or create Instrument
  let instrument = DatabaseAdapter.get("SELECT * FROM research_instruments WHERE project_id = ? AND title = ?", project.id, instrumentTitle);
  let instrumentId = instrument ? instrument.id : "i-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  const questions = [];

  // Gf
  questions.push({ id: "q1", variableName: "mscib_gf_1", type: "multiple-choice", text: "Complete the numerical sequence: 3, 7, 15, 31, 63, [ ? ]", options: [{ id: "A", text: "95", value: "A" }, { id: "B", text: "127", value: "B" }, { id: "C", text: "125", value: "C" }, { id: "D", text: "128", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q2", variableName: "mscib_gf_2", type: "multiple-choice", text: "Which number replaces the question mark? Circle 1: (4, 8 -> 32) | Circle 2: (5, 9 -> 45) | Circle 3: (7, 6 -> ? )", options: [{ id: "A", text: "42", value: "A" }, { id: "B", text: "13", value: "B" }, { id: "C", text: "48", value: "C" }, { id: "D", text: "36", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });
  questions.push({ id: "q3", variableName: "mscib_gf_3", type: "multiple-choice", text: "If all ZORGS are BLIPS, and no BLIPS are FLIPS, which conclusion must be true?", options: [{ id: "A", text: "Some ZORGS are FLIPS", value: "A" }, { id: "B", text: "All FLIPS are ZORGS", value: "B" }, { id: "C", text: "No ZORGS are FLIPS", value: "C" }, { id: "D", text: "All BLIPS are ZORGS", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "C" });
  questions.push({ id: "q4", variableName: "mscib_gf_4", type: "multiple-choice", text: "Water is to Ice as Milk is to [ ? ]", options: [{ id: "A", text: "Glass", value: "A" }, { id: "B", text: "Cheese", value: "B" }, { id: "C", text: "Cow", value: "C" }, { id: "D", text: "Liquid", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q5", variableName: "mscib_gf_5", type: "multiple-choice", text: "Which grid shape completes the transformation? [Square turns to Circle] as [Cube turns to ? ]", options: [{ id: "A", text: "Pyramid", value: "A" }, { id: "B", text: "Cylinder", value: "B" }, { id: "C", text: "Sphere", value: "C" }, { id: "D", text: "Triangle", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "C" });
  questions.push({ id: "q6", variableName: "mscib_gf_6", type: "multiple-choice", text: "Complete the matrix logic: Row 1 (2, 4, 8) | Row 2 (3, 9, 27) | Row 3 (4, 16, ? )", options: [{ id: "A", text: "32", value: "A" }, { id: "B", text: "64", value: "B" }, { id: "C", text: "48", value: "C" }, { id: "D", text: "20", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q7", variableName: "mscib_gf_7", type: "multiple-choice", text: "If a train travels at 90 km/h, how many meters does it cover in 10 seconds?", options: [{ id: "A", text: "250 m", value: "A" }, { id: "B", text: "150 m", value: "B" }, { id: "C", text: "300 m", value: "C" }, { id: "D", text: "200 m", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });
  questions.push({ id: "q8", variableName: "mscib_gf_8", type: "multiple-choice", text: "Select the odd one out:", options: [{ id: "A", text: "Octagon", value: "A" }, { id: "B", text: "Pentagon", value: "B" }, { id: "C", text: "Hexagon", value: "C" }, { id: "D", text: "Pyramid", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "D" });
  questions.push({ id: "q9", variableName: "mscib_gf_9", type: "multiple-choice", text: "Complete the letter series: B, D, G, K, P, [ ? ]", options: [{ id: "A", text: "S", value: "A" }, { id: "B", text: "T", value: "B" }, { id: "C", text: "V", value: "C" }, { id: "D", text: "U", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "C" });
  questions.push({ id: "q10", variableName: "mscib_gf_10", type: "multiple-choice", text: "If 5 workers build 5 tables in 5 hours, how many hours does 1 worker take to build 1 table?", options: [{ id: "A", text: "1 hour", value: "A" }, { id: "B", text: "5 hours", value: "B" }, { id: "C", text: "25 hours", value: "C" }, { id: "D", text: "0.5 hours", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });

  // Gc
  questions.push({ id: "q11", variableName: "mscib_gc_1", type: "multiple-choice", text: "Choose the word most NEARLY OPPOSITE in meaning to EPHEMERAL:", options: [{ id: "A", text: "Transitory", value: "A" }, { id: "B", text: "Perpetual", value: "B" }, { id: "C", text: "Fragile", value: "C" }, { id: "D", text: "Complex", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q12", variableName: "mscib_gc_2", type: "multiple-choice", text: "Choose the word most NEARLY SIMILAR in meaning to PRAGMATIC:", options: [{ id: "A", text: "Idealistic", value: "A" }, { id: "B", text: "Practical", value: "B" }, { id: "C", text: "Theoretical", value: "C" }, { id: "D", text: "Arrogant", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q13", variableName: "mscib_gc_3", type: "multiple-choice", text: "PEDAGOGY is to TEACHING as ARCHITECTURE is to [ ? ]", options: [{ id: "A", text: "Building", value: "A" }, { id: "B", text: "Designing", value: "B" }, { id: "C", text: "Painting", value: "C" }, { id: "D", text: "Drafting", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q14", variableName: "mscib_gc_4", type: "multiple-choice", text: "Identify the antonym of COGNIZANT:", options: [{ id: "A", text: "Mindful", value: "A" }, { id: "B", text: "Aware", value: "B" }, { id: "C", text: "Oblivious", value: "C" }, { id: "D", text: "Competent", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "C" });
  questions.push({ id: "q15", variableName: "mscib_gc_5", type: "multiple-choice", text: "SOPHISTICATED is the opposite of:", options: [{ id: "A", text: "Complex", value: "A" }, { id: "B", text: "Unrefined", value: "B" }, { id: "C", text: "Elegant", value: "C" }, { id: "D", text: "Experienced", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q16", variableName: "mscib_gc_6", type: "multiple-choice", text: "HERMETIC means most nearly:", options: [{ id: "A", text: "Open", value: "A" }, { id: "B", text: "Sealed", value: "B" }, { id: "C", text: "Musical", value: "C" }, { id: "D", text: "Hazardous", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q17", variableName: "mscib_gc_7", type: "multiple-choice", text: "EQUANIMITY refers to:", options: [{ id: "A", text: "Fairness", value: "A" }, { id: "B", text: "Calmness under pressure", value: "B" }, { id: "C", text: "Equal weight", value: "C" }, { id: "D", text: "Hostility", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q18", variableName: "mscib_gc_8", type: "multiple-choice", text: "BENEVOLENT is to KIND as MALEVOLENT is to [ ? ]", options: [{ id: "A", text: "Spiteful", value: "A" }, { id: "B", text: "Generous", value: "B" }, { id: "C", text: "Ambiguous", value: "C" }, { id: "D", text: "Passive", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });
  questions.push({ id: "q19", variableName: "mscib_gc_9", type: "multiple-choice", text: "Select the word that does NOT belong with the others:", options: [{ id: "A", text: "Hypothesis", value: "A" }, { id: "B", text: "Theory", value: "B" }, { id: "C", text: "Conjecture", value: "C" }, { id: "D", text: "Fact", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "D" });
  questions.push({ id: "q20", variableName: "mscib_gc_10", type: "multiple-choice", text: "METICULOUS means:", options: [{ id: "A", text: "Extremely careful", value: "A" }, { id: "B", text: "Lazy", value: "B" }, { id: "C", text: "Rapid", value: "C" }, { id: "D", text: "Hesitant", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });

  // Gwm
  questions.push({ id: "q21", variableName: "mscib_gwm_1", type: "multiple-choice", text: "Mentally reverse the sequence '7 - 2 - 9 - 4 - 1'. Which digit is third in the reversed order?", options: [{ id: "A", text: "2", value: "A" }, { id: "B", text: "9", value: "B" }, { id: "C", text: "4", value: "C" }, { id: "D", text: "7", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q22", variableName: "mscib_gwm_2", type: "multiple-choice", text: "If Word A is higher than Word B, and Word C is lower than Word B, which word is lowest?", options: [{ id: "A", text: "Word A", value: "A" }, { id: "B", text: "Word B", value: "B" }, { id: "C", text: "Word C", value: "C" }, { id: "D", text: "Cannot be determined", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "C" });
  questions.push({ id: "q23", variableName: "mscib_gwm_3", type: "multiple-choice", text: "Keep rule in mind: Add 3 to odd numbers, subtract 2 from even numbers. Apply to '4, 7, 2':", options: [{ id: "A", text: "2, 10, 0", value: "A" }, { id: "B", text: "7, 5, 4", value: "B" }, { id: "C", text: "2, 10, 4", value: "C" }, { id: "D", text: "6, 9, 0", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });
  questions.push({ id: "q24", variableName: "mscib_gwm_4", type: "multiple-choice", text: "Count the total number of vowels in the phrase: 'EXECUTIVE FUNCTION TASK'", options: [{ id: "A", text: "7", value: "A" }, { id: "B", text: "8", value: "B" }, { id: "C", text: "9", value: "C" }, { id: "D", text: "6", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q25", variableName: "mscib_gwm_5", type: "multiple-choice", text: "Re-order alphabetically: 'DELTA, BRAVO, ECHO, CHARLIE'. Which word comes second?", options: [{ id: "A", text: "BRAVO", value: "A" }, { id: "B", text: "CHARLIE", value: "B" }, { id: "C", text: "DELTA", value: "C" }, { id: "D", text: "ECHO", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q26", variableName: "mscib_gwm_6", type: "multiple-choice", text: "If X = 12 and Y = X / 3, what is the value of (X + Y) * 2?", options: [{ id: "A", text: "32", value: "A" }, { id: "B", text: "28", value: "B" }, { id: "C", text: "36", value: "C" }, { id: "D", text: "24", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });
  questions.push({ id: "q27", variableName: "mscib_gwm_7", type: "multiple-choice", text: "Which rule set is held active: 'If shape is Red, press A. If Blue, press B.' Given Blue circle:", options: [{ id: "A", text: "Press A", value: "A" }, { id: "B", text: "Press B", value: "B" }, { id: "C", text: "Press C", value: "C" }, { id: "D", text: "Do nothing", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });
  questions.push({ id: "q28", variableName: "mscib_gwm_8", type: "multiple-choice", text: "Track state: Box 1 has 3 balls. Box 2 has 5. Move 2 from Box 2 to Box 1. How many in Box 1?", options: [{ id: "A", text: "3", value: "A" }, { id: "B", text: "4", value: "B" }, { id: "C", text: "5", value: "C" }, { id: "D", text: "6", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "C" });
  questions.push({ id: "q29", variableName: "mscib_gwm_9", type: "multiple-choice", text: "Reverse the letters in 'MIND' and shift each forward by 1 letter in alphabet (e.g., A->B):", options: [{ id: "A", text: "EJOE", value: "A" }, { id: "B", text: "DNIM", value: "B" }, { id: "C", text: "EJNE", value: "C" }, { id: "D", text: "OJOE", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "A" });
  questions.push({ id: "q30", variableName: "mscib_gwm_10", type: "multiple-choice", text: "If Statement 1 is FALSE, and Statement 2 is OPPOSITE of Statement 1, what is Statement 2?", options: [{ id: "A", text: "False", value: "A" }, { id: "B", text: "True", value: "B" }, { id: "C", text: "Null", value: "C" }, { id: "D", text: "Unknown", value: "D" }], required: true, scoringWeight: 1, correctAnswer: "B" });

  // Geq
  const likertOptions = [
    { id: "1", text: "Strongly Disagree", value: "1" },
    { id: "2", text: "Disagree", value: "2" },
    { id: "3", text: "Neutral", value: "3" },
    { id: "4", text: "Agree", value: "4" },
    { id: "5", text: "Strongly Agree", value: "5" }
  ];
  questions.push({ id: "q31", variableName: "mscib_geq_1", type: "likert", text: "I stay calm and focused even when facing high-stress situations.", options: likertOptions, required: true });
  questions.push({ id: "q32", variableName: "mscib_geq_2", type: "likert", text: "I find it easy to recognize what other people are feeling without them telling me.", options: likertOptions, required: true });
  questions.push({ id: "q33", variableName: "mscib_geq_3_r", type: "likert", text: "I frequently lose control of my temper when I get frustrated.", options: likertOptions, required: true });
  questions.push({ id: "q34", variableName: "mscib_geq_4", type: "likert", text: "I am effective at managing conflict and settling disputes between others.", options: likertOptions, required: true });
  questions.push({ id: "q35", variableName: "mscib_geq_5_r", type: "likert", text: "I struggle to adapt when plans change unexpectedly.", options: likertOptions, required: true });
  questions.push({ id: "q36", variableName: "mscib_geq_6", type: "likert", text: "I am aware of how my non-verbal behavior affects people around me.", options: likertOptions, required: true });
  questions.push({ id: "q37", variableName: "mscib_geq_7_r", type: "likert", text: "I find it difficult to bounce back after experiencing a personal setback.", options: likertOptions, required: true });
  questions.push({ id: "q38", variableName: "mscib_geq_8", type: "likert", text: "I can accurately label my specific emotional states as they happen.", options: likertOptions, required: true });
  questions.push({ id: "q39", variableName: "mscib_geq_9", type: "likert", text: "I can motivate myself to finish important tasks even when I feel low energy.", options: likertOptions, required: true });
  questions.push({ id: "q40", variableName: "mscib_geq_10_r", type: "likert", text: "I often feel overwhelmed by negative thoughts during difficult projects.", options: likertOptions, required: true });

  const sections = [
    {
      id: "s1",
      title: "Section 1: Fluid Reasoning (Gf)",
      description: "Abstract & Pattern Logic",
      questions: questions.slice(0, 10)
    },
    {
      id: "s2",
      title: "Section 2: Crystallized Intelligence (Gc)",
      description: "Verbal & Comprehension",
      questions: questions.slice(10, 20)
    },
    {
      id: "s3",
      title: "Section 3: Executive Control & Working Memory (Gwm)",
      description: "Executive Control & Working Memory",
      questions: questions.slice(20, 30)
    },
    {
      id: "s4",
      title: "Section 4: Emotional Intelligence (Geq)",
      description: "Trait EQ & Regulation",
      questions: questions.slice(30, 40)
    }
  ];

  const configObj = {
    id: instrumentId,
    title: instrumentTitle,
    description: "A 40-item multi-sphere intelligence assessment measuring Fluid Reasoning (Gf), Crystallized Verbal Intelligence (Gc), Executive Control/Working Memory (Gwm), and Trait Emotional Intelligence (Geq). Designed for automated scoring, standardization (IQ Mean = 100, SD = 15), and psychometric profiling.",
    sections,
    settings: {
      instructions: "This battery measures problem-solving speed, verbal reasoning, working memory logic, and emotional regulation. For items 1–30, select the single best option. For items 31–40, select the option that best reflects your typical behavior.",
      estimatedTime: "12–15 minutes",
      citation: "Open Psychometric Standardization Framework; International Cognitive Ability Resource (ICAR) compliant structure."
    }
  };

  if (!instrument) {
    DatabaseAdapter.run(`
      INSERT INTO research_instruments (id, project_id, title, description, status, config, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, instrumentId, project.id, configObj.title, configObj.description, "published", JSON.stringify(configObj), now, now);
  } else {
    DatabaseAdapter.run(`
      UPDATE research_instruments SET config = ?, updated_at = ?, status = 'published' WHERE id = ?
    `, JSON.stringify(configObj), now, instrumentId);
  }

  // Check or create instrument version
  let maxVer = DatabaseAdapter.get("SELECT MAX(version) as max_v FROM instrument_versions WHERE instrument_id = ?", instrumentId);
  const nextVer = (maxVer?.max_v || 0) + 1;
  const versionId = `iv-${instrumentId}-v${nextVer}`;
  
  const schemaConfig = JSON.stringify({
    sections,
    settings: configObj.settings
  });

  DatabaseAdapter.run(`
    INSERT INTO instrument_versions (id, instrument_id, version, title, description, questions, subscales, score_ranges, published_at, published_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, versionId, instrumentId, nextVer, configObj.title, configObj.description, schemaConfig, "[]", "[]", now, userId);

  console.log("Instrument and Version created successfully:", versionId);

  // Now create scoring configuration
  const draftId = `scd-${instrumentId}-v${nextVer}`;
  const formulaId = `scv-${instrumentId}-v${nextVer}`;

  const outputs = [
    { id: "mscib_gf_raw", type: "number", name: "Fluid Reasoning Raw" },
    { id: "mscib_gc_raw", type: "number", name: "Crystallized Intelligence Raw" },
    { id: "mscib_gwm_raw", type: "number", name: "Working Memory Raw" },
    { id: "mscib_geq_raw", type: "number", name: "Emotional Intelligence Raw" },
    { id: "mscib_cognitive_total_raw", type: "number", name: "Composite Cognitive Raw" },
    { id: "mscib_composite_iq", type: "number", name: "Composite IQ" },
    { id: "mscib_eq_index", type: "number", name: "Trait EQ Index" },
    { id: "mscib_composite_iq_level", type: "string", name: "Cognitive Profile Classification" },
    { id: "mscib_eq_index_level", type: "string", name: "EQ Profile Classification" }
  ];

  const reverseCoding = {
    mscib_geq_3_r: { "1": "5", "2": "4", "3": "3", "4": "2", "5": "1" },
    mscib_geq_5_r: { "1": "5", "2": "4", "3": "3", "4": "2", "5": "1" },
    mscib_geq_7_r: { "1": "5", "2": "4", "3": "3", "4": "2", "5": "1" },
    mscib_geq_10_r: { "1": "5", "2": "4", "3": "3", "4": "2", "5": "1" }
  };

  const formulas = [
    { outputId: "mscib_gf_raw", expression: "SUM_IF_CORRECT(mscib_gf_1, mscib_gf_2, mscib_gf_3, mscib_gf_4, mscib_gf_5, mscib_gf_6, mscib_gf_7, mscib_gf_8, mscib_gf_9, mscib_gf_10)" },
    { outputId: "mscib_gc_raw", expression: "SUM_IF_CORRECT(mscib_gc_1, mscib_gc_2, mscib_gc_3, mscib_gc_4, mscib_gc_5, mscib_gc_6, mscib_gc_7, mscib_gc_8, mscib_gc_9, mscib_gc_10)" },
    { outputId: "mscib_gwm_raw", expression: "SUM_IF_CORRECT(mscib_gwm_1, mscib_gwm_2, mscib_gwm_3, mscib_gwm_4, mscib_gwm_5, mscib_gwm_6, mscib_gwm_7, mscib_gwm_8, mscib_gwm_9, mscib_gwm_10)" },
    { outputId: "mscib_geq_raw", expression: "SUM(mscib_geq_1, mscib_geq_2, mscib_geq_3_r, mscib_geq_4, mscib_geq_5_r, mscib_geq_6, mscib_geq_7_r, mscib_geq_8, mscib_geq_9, mscib_geq_10_r)" },
    { outputId: "mscib_cognitive_total_raw", expression: "mscib_gf_raw + mscib_gc_raw + mscib_gwm_raw" },
    { outputId: "mscib_composite_iq", expression: "ROUND(100 + 15 * ((mscib_cognitive_total_raw - 18.50) / 5.20))" },
    { outputId: "mscib_eq_index", expression: "ROUND(mscib_geq_raw / 10, 2)" },
    { outputId: "mscib_composite_iq_level", expression: "IF(mscib_composite_iq < 85, 'Below Average Cognitive Profile', IF(mscib_composite_iq <= 115, 'Average / Standard Cognitive Profile', IF(mscib_composite_iq <= 129, 'High Cognitive Performance Profile', 'Superior / Advanced Reasoning Profile')))" },
    { outputId: "mscib_eq_index_level", expression: "IF(mscib_eq_index < 3.00, 'Low Trait Emotional Regulation', IF(mscib_eq_index < 4.00, 'Moderate / Balanced Emotional Regulation', 'High Emotional Regulation & Resilience'))" }
  ];

  DatabaseAdapter.run(`
    INSERT INTO scoring_configuration_drafts (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, draftId, project.id, versionId, "MSCIB-40 Scoring", "MSCIB-40 scoring formula", userId, now, now, JSON.stringify(outputs), "{}", "{}", JSON.stringify(reverseCoding), JSON.stringify(formulas), "{}");

  DatabaseAdapter.run(`
    INSERT INTO scoring_configuration_versions (id, draft_id, version_number, project_id, instrument_version_id, name, description, creator_id, created_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, formulaId, draftId, 1, project.id, versionId, "MSCIB-40 Scoring", "MSCIB-40 scoring formula v1", userId, now, JSON.stringify(outputs), "{}", "{}", JSON.stringify(reverseCoding), JSON.stringify(formulas), "{}", "{}", "{}");

  console.log("Scoring Configuration Version created successfully:", formulaId);

  // We should also create a research publication so participants can take the assessment.
  const pubId = `pub-${crypto.randomUUID().substring(0, 8)}`;
  
  DatabaseAdapter.run(`
    INSERT INTO research_publications (
      id, project_id, instrument_id, instrument_version_id, title, description, status,
      is_discovery, require_eligibility, require_consent, informed_consent, eligibility_config,
      duplicate_participation_policy, access_policy, collection_window, session_config, discovery_tags, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, pubId, project.id, instrumentId, versionId, configObj.title, configObj.description, "active",
     1, 0, 0, "", "{}", "allow_multiple", "public", "{}", "{}", JSON.stringify(["intelligence", "cognitive"]), now);

  console.log("Publication created successfully:", pubId);
}

seed().catch(console.error);
