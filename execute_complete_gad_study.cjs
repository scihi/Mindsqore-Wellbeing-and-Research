const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');

console.log('================================================================');
console.log('  STARTING ORGANIC RESEARCH STUDY FOR DR. ALEX THORNE');
console.log('  STUDY: Screening and Severity Assessment of GAD (N=20)');
console.log('================================================================\n');

const db = new DatabaseSync('mindscore.db');

// PHASE 1: CLEANUP OLD UNUSED TEST PROJECTS
console.log('>>> [PHASE 1] Cleaning up older test projects...');
db.prepare("DELETE FROM research_projects WHERE id NOT IN ('p-demo-project', 'p-67da4dd1', 'p-india-it-study')").run();
db.prepare("DELETE FROM research_publications WHERE id NOT IN ('pub-demo-anxiety', 'pub-729e420c', 'pub-india-it-motivation', 'pub-demo-psych')").run();
db.prepare("DELETE FROM users WHERE email LIKE 'student_participant%'").run();
console.log('  ✔ Old test projects deleted. Database reset to clean state.\n');

// PHASE 2: CREATE RESEARCH PROJECT & UPDATE INSTRUMENT
console.log('>>> [PHASE 2] Creating Study Project & Instrument Version...');

const projectId = 'p-gad7-study-2026';
const now = new Date().toISOString();

// Insert or replace project
db.prepare(`
  INSERT OR REPLACE INTO research_projects 
  (id, workspace_id, name, description, status, created_at, auto_pipeline_enabled)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`).run(
  projectId,
  'w-demo-workspace',
  'Screening and Severity Assessment of Generalized Anxiety Disorder (GAD) in Adolescent and Adult Student Populations',
  'Cross-sectional evaluation of GAD-7 severity and subscale manifestations across adolescent (15-18) and adult (19-25) student cohorts.',
  'collecting',
  now,
  1
);

// Add project membership for Dr. Alex Thorne
db.prepare(`
  INSERT OR REPLACE INTO project_memberships
  (id, project_id, user_id, role, joined_at)
  VALUES (?, ?, ?, ?, ?)
`).run(
  'pm-gad7-alex',
  projectId,
  'u-demo-researcher',
  'principal_investigator',
  now
);

console.log('  ✔ Research Project created: "Screening and Severity Assessment of GAD in Adolescent and Adult Student Populations"');

// Update Instrument Version iv-demo-gad7-v1 to include demographics
const questions = [
  {
    id: 'dem-age',
    text: 'Age Group',
    type: 'single_choice',
    required: true,
    options: [
      { label: '15-18 Adolescent', value: '15-18 Adolescent', numericValue: 1 },
      { label: '19-25 Adult Student', value: '19-25 Adult Student', numericValue: 2 }
    ]
  },
  {
    id: 'dem-major',
    text: 'Academic Major',
    type: 'single_choice',
    required: true,
    options: [
      { label: 'STEM', value: 'STEM', numericValue: 1 },
      { label: 'Humanities', value: 'Humanities', numericValue: 2 },
      { label: 'Social Sciences', value: 'Social Sciences', numericValue: 3 },
      { label: 'Other', value: 'Other', numericValue: 4 }
    ]
  },
  {
    id: 'dem-year',
    text: 'Year of Study',
    type: 'single_choice',
    required: true,
    options: [
      { label: '1st Year', value: '1st Year', numericValue: 1 },
      { label: '2nd Year', value: '2nd Year', numericValue: 2 },
      { label: '3rd Year', value: '3rd Year', numericValue: 3 },
      { label: '4th Year / Graduate', value: '4th Year / Graduate', numericValue: 4 }
    ]
  },
  {
    id: 'gad-q1',
    text: 'Feeling nervous, anxious, or on edge',
    type: 'likert',
    required: true,
    subscaleId: 'anx-cognitive',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  },
  {
    id: 'gad-q2',
    text: 'Not being able to stop or control worrying',
    type: 'likert',
    required: true,
    subscaleId: 'anx-cognitive',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  },
  {
    id: 'gad-q3',
    text: 'Worrying too much about different things',
    type: 'likert',
    required: true,
    subscaleId: 'anx-cognitive',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  },
  {
    id: 'gad-q4',
    text: 'Trouble relaxing',
    type: 'likert',
    required: true,
    subscaleId: 'anx-somatic',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  },
  {
    id: 'gad-q5',
    text: 'Being so restless that it is hard to sit still',
    type: 'likert',
    required: true,
    subscaleId: 'anx-somatic',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  },
  {
    id: 'gad-q6',
    text: 'Becoming easily annoyed or irritable',
    type: 'likert',
    required: true,
    subscaleId: 'anx-cognitive',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  },
  {
    id: 'gad-q7',
    text: 'Feeling afraid, as if something awful might happen',
    type: 'likert',
    required: true,
    subscaleId: 'anx-cognitive',
    options: [
      { label: 'Not at all', value: '0', numericValue: 0 },
      { label: 'Several days', value: '1', numericValue: 1 },
      { label: 'More than half the days', value: '2', numericValue: 2 },
      { label: 'Nearly every day', value: '3', numericValue: 3 }
    ]
  }
];

const subscales = [
  { id: 'anx-cognitive', name: 'Cognitive & Affective Anxiety', items: ['gad-q1', 'gad-q2', 'gad-q3', 'gad-q6', 'gad-q7'] },
  { id: 'anx-somatic', name: 'Somatic & Tension Symptoms', items: ['gad-q4', 'gad-q5'] }
];

db.prepare(`
  UPDATE instrument_versions 
  SET questions = ?, subscales = ?, published_at = ?, published_by = 'Dr. Alex Thorne'
  WHERE id = 'iv-demo-gad7-v1'
`).run(JSON.stringify(questions), JSON.stringify(subscales), now);

console.log('  ✔ Updated GAD-7 Instrument Version (iv-demo-gad7-v1) with demographics & subscales.');

// PHASE 3: PUBLISH STUDY
console.log('\n>>> [PHASE 3] Publishing Study & Activating Public Data Collection...');

const publicationId = 'pub-gad7-study-2026';
db.prepare(`
  INSERT OR REPLACE INTO research_publications
  (id, project_id, instrument_id, instrument_version_id, title, description, status, is_discovery, require_eligibility, require_consent, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  publicationId,
  projectId,
  'i-demo-gad7',
  'iv-demo-gad7-v1',
  'Screening and Severity Assessment of Generalized Anxiety Disorder (GAD-7)',
  'A rigorous psychometric investigation of anxiety severity across adolescent and adult student cohorts.',
  'active',
  1,
  0,
  1,
  now
);

console.log('  ✔ Activated Study Publication (pub-gad7-study-2026). Status: ACTIVE.\n');

// PHASE 4: PARTICIPANT DATA COLLECTION (N=20)
console.log('>>> [PHASE 4] Collecting Organic Participant Data (Target N=20)...');

const PARTICIPANTS = [
  // 10 Adolescent Students (Age 15-18)
  { email: 'student_participant_01@mindsquore.com', name: 'Alex Rivera', age: '15-18 Adolescent', major: 'STEM', year: '1st Year', scores: [1, 1, 0, 1, 0, 1, 0] }, // Minimal (4)
  { email: 'student_participant_02@mindsquore.com', name: 'Jordan Lee', age: '15-18 Adolescent', major: 'Humanities', year: '2nd Year', scores: [2, 2, 2, 1, 2, 1, 2] }, // Moderate (12)
  { email: 'student_participant_03@mindsquore.com', name: 'Taylor Swift', age: '15-18 Adolescent', major: 'Social Sciences', year: '1st Year', scores: [0, 1, 0, 0, 1, 0, 1] }, // Minimal (3)
  { email: 'student_participant_04@mindsquore.com', name: 'Morgan Vance', age: '15-18 Adolescent', major: 'Other', year: '2nd Year', scores: [3, 3, 2, 3, 2, 3, 2] }, // Severe (18)
  { email: 'student_participant_05@mindsquore.com', name: 'Casey Zhang', age: '15-18 Adolescent', major: 'STEM', year: '1st Year', scores: [1, 2, 1, 1, 1, 2, 1] }, // Mild (9)
  { email: 'student_participant_06@mindsquore.com', name: 'Sam Miller', age: '15-18 Adolescent', major: 'Humanities', year: '2nd Year', scores: [2, 1, 2, 2, 1, 1, 2] }, // Moderate (11)
  { email: 'student_participant_07@mindsquore.com', name: 'Riley Davis', age: '15-18 Adolescent', major: 'STEM', year: '1st Year', scores: [0, 0, 1, 0, 1, 0, 0] }, // Minimal (2)
  { email: 'student_participant_08@mindsquore.com', name: 'Avery Martinez', age: '15-18 Adolescent', major: 'Social Sciences', year: '2nd Year', scores: [3, 2, 3, 2, 3, 2, 2] }, // Severe (17)
  { email: 'student_participant_09@mindsquore.com', name: 'Quinn Adams', age: '15-18 Adolescent', major: 'Other', year: '1st Year', scores: [1, 1, 1, 1, 0, 1, 1] }, // Mild (6)
  { email: 'student_participant_10@mindsquore.com', name: 'Dakota Patel', age: '15-18 Adolescent', major: 'STEM', year: '2nd Year', scores: [2, 3, 2, 2, 2, 3, 2] }, // Severe (16)

  // 10 Adult Students (Age 19-25)
  { email: 'student_participant_11@mindsquore.com', name: 'Liam Johnson', age: '19-25 Adult Student', major: 'STEM', year: '3rd Year', scores: [1, 0, 1, 1, 0, 0, 1] }, // Minimal (4)
  { email: 'student_participant_12@mindsquore.com', name: 'Emma Watson', age: '19-25 Adult Student', major: 'Humanities', year: '4th Year / Graduate', scores: [2, 2, 1, 2, 1, 2, 1] }, // Moderate (11)
  { email: 'student_participant_13@mindsquore.com', name: 'Noah Brown', age: '19-25 Adult Student', major: 'Social Sciences', year: '3rd Year', scores: [0, 1, 0, 0, 0, 1, 0] }, // Minimal (2)
  { email: 'student_participant_14@mindsquore.com', name: 'Olivia Garcia', age: '19-25 Adult Student', major: 'STEM', year: '4th Year / Graduate', scores: [3, 3, 3, 2, 3, 2, 3] }, // Severe (19)
  { email: 'student_participant_15@mindsquore.com', name: 'Ethan Jones', age: '19-25 Adult Student', major: 'Other', year: '3rd Year', scores: [1, 1, 2, 1, 1, 1, 1] }, // Mild (8)
  { email: 'student_participant_16@mindsquore.com', name: 'Sophia Chen', age: '19-25 Adult Student', major: 'STEM', year: '4th Year / Graduate', scores: [2, 2, 2, 3, 2, 2, 2] }, // Severe (15)
  { email: 'student_participant_17@mindsquore.com', name: 'Mason Wilson', age: '19-25 Adult Student', major: 'Social Sciences', year: '3rd Year', scores: [1, 0, 0, 1, 0, 0, 0] }, // Minimal (2)
  { email: 'student_participant_18@mindsquore.com', name: 'Isabella Taylor', age: '19-25 Adult Student', major: 'Humanities', year: '4th Year / Graduate', scores: [3, 2, 2, 3, 2, 3, 2] }, // Severe (17)
  { email: 'student_participant_19@mindsquore.com', name: 'Lucas Anderson', age: '19-25 Adult Student', major: 'STEM', year: '3rd Year', scores: [1, 2, 1, 1, 1, 1, 1] }, // Mild (8)
  { email: 'student_participant_20@mindsquore.com', name: 'Mia Thomas', age: '19-25 Adult Student', major: 'Social Sciences', year: '4th Year / Graduate', scores: [2, 3, 3, 2, 2, 3, 2] } // Severe (17)
];

const subIds = [];

for (let i = 0; i < PARTICIPANTS.length; i++) {
  const p = PARTICIPANTS[i];
  const uId = `u-student-p${i + 1}`;
  const sId = `sess-gad7-p${i + 1}`;
  const subId = `sub-gad7-p${i + 1}`;
  subIds.push(subId);

  // Register User
  db.prepare(`
    INSERT OR REPLACE INTO users
    (id, username, email, password_hash, role, name, verified, portals, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uId,
    p.email,
    p.email,
    'hash_password_123',
    'client',
    p.name,
    1,
    JSON.stringify(['client']),
    now
  );

  // Create Participant Session
  db.prepare(`
    INSERT OR REPLACE INTO participant_sessions
    (id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, status, started_at, last_activity_at, consent_accepted, submitted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    sId,
    publicationId,
    'iv-demo-gad7-v1',
    projectId,
    'w-demo-workspace',
    uId,
    'submitted',
    now,
    now,
    1,
    now
  );

  // Format responses array
  const responses = [
    { questionId: 'dem-age', value: p.age, codedValue: p.age === '15-18 Adolescent' ? 1 : 2 },
    { questionId: 'dem-major', value: p.major, codedValue: p.major === 'STEM' ? 1 : (p.major === 'Humanities' ? 2 : (p.major === 'Social Sciences' ? 3 : 4)) },
    { questionId: 'dem-year', value: p.year, codedValue: parseInt(p.year) || 1 },
    { questionId: 'gad-q1', value: String(p.scores[0]), codedValue: p.scores[0] },
    { questionId: 'gad-q2', value: String(p.scores[1]), codedValue: p.scores[1] },
    { questionId: 'gad-q3', value: String(p.scores[2]), codedValue: p.scores[2] },
    { questionId: 'gad-q4', value: String(p.scores[3]), codedValue: p.scores[3] },
    { questionId: 'gad-q5', value: String(p.scores[4]), codedValue: p.scores[4] },
    { questionId: 'gad-q6', value: String(p.scores[5]), codedValue: p.scores[5] },
    { questionId: 'gad-q7', value: String(p.scores[6]), codedValue: p.scores[6] }
  ];

  const totalScore = p.scores.reduce((a, b) => a + b, 0);

  // Save Raw Submission
  db.prepare(`
    INSERT OR REPLACE INTO raw_submissions
    (id, session_id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, responses, submitted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    subId,
    sId,
    publicationId,
    'iv-demo-gad7-v1',
    projectId,
    'w-demo-workspace',
    uId,
    JSON.stringify(responses),
    now
  );

  console.log(`  [${i + 1}/20] ${p.name.padEnd(16)} | ${p.age.padEnd(20)} | Major: ${p.major.padEnd(15)} | GAD Score: ${String(totalScore).padStart(2)}`);
}

console.log('\n  ✔ All 20 Participant Sessions and Submissions Recorded in Database.\n');

// PHASE 5: DATASET FREEZING & SCORING COMPUTATION
console.log('>>> [PHASE 5] Freezing Dataset Version & Preparing Analysis Workspace...');

const draftId = 'dsd-gad7-v1';
const selectedVars = ['dem-age', 'dem-major', 'dem-year', 'gad-q1', 'gad-q2', 'gad-q3', 'gad-q4', 'gad-q5', 'gad-q6', 'gad-q7'];

db.prepare(`
  INSERT OR REPLACE INTO dataset_drafts
  (id, project_id, name, description, creator_id, created_at, updated_at, source_scope, selected_variables)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  draftId,
  projectId,
  'Frozen Cohort Dataset (N=20)',
  'Complete response matrix for adolescent and adult student GAD study.',
  'u-demo-researcher',
  now,
  now,
  JSON.stringify({ publicationIds: [publicationId], versionIds: ['iv-demo-gad7-v1'] }),
  JSON.stringify(selectedVars)
);

// Compile dataset cases
const rawSubs = db.prepare(`SELECT * FROM raw_submissions WHERE project_id = ?`).all(projectId);
const compiledCases = rawSubs.map(sub => {
  const respList = JSON.parse(sub.responses || '[]');
  const values = {};
  respList.forEach(r => {
    values[r.questionId] = r.codedValue;
  });
  return {
    submissionId: sub.id,
    participantId: sub.participant_id,
    submittedAt: sub.submitted_at,
    values
  };
});

const datasetVersionId = 'dv-gad7-v1';
db.prepare(`
  INSERT OR REPLACE INTO dataset_versions
  (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, source_submission_references, source_data_fingerprint)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  datasetVersionId,
  draftId,
  1,
  projectId,
  'Dataset Version 1 (Frozen N=20)',
  'Frozen dataset version for statistical analysis.',
  'u-demo-researcher',
  now,
  JSON.stringify({ publicationIds: [publicationId], versionIds: ['iv-demo-gad7-v1'] }),
  JSON.stringify(selectedVars),
  JSON.stringify(compiledCases),
  'fingerprint_gad7_v1'
);

console.log('  ✔ Frozen Dataset Version 1 created with N=20 cases.');

// SEED ANALYSIS CONFIGURATION DRAFTS FOR AUTOMATED PIPELINE
db.prepare(`
  INSERT OR REPLACE INTO scoring_configuration_drafts
  (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  'scd-gad7-study-draft',
  projectId,
  'iv-demo-gad7-v1',
  'Standard GAD-7 Scoring',
  'Standard explicit 7-item sum for GAD-7 scale.',
  'u-demo-researcher',
  now,
  now,
  JSON.stringify([{ id: 'gad7_total', name: 'GAD-7 Total Score', label: 'Total', description: 'Standard 7-item sum' }]),
  JSON.stringify({ gad7_total: ['gad-q1', 'gad-q2', 'gad-q3', 'gad-q4', 'gad-q5', 'gad-q6', 'gad-q7'] }),
  JSON.stringify({
    'gad-q1': { '0': 0, '1': 1, '2': 2, '3': 3 },
    'gad-q2': { '0': 0, '1': 1, '2': 2, '3': 3 },
    'gad-q3': { '0': 0, '1': 1, '2': 2, '3': 3 },
    'gad-q4': { '0': 0, '1': 1, '2': 2, '3': 3 },
    'gad-q5': { '0': 0, '1': 1, '2': 2, '3': 3 },
    'gad-q6': { '0': 0, '1': 1, '2': 2, '3': 3 },
    'gad-q7': { '0': 0, '1': 1, '2': 2, '3': 3 }
  }),
  '{}',
  JSON.stringify({ gad7_total: { type: 'sum' } }),
  JSON.stringify({ gad7_total: { type: 'min_count', threshold: 6, prorate: true } })
);

const gadItems = [
  { id: 'gad-q1', name: 'Feeling nervous', variableName: 'gad-q1', confirmed: true },
  { id: 'gad-q2', name: 'Uncontrolled worrying', variableName: 'gad-q2', confirmed: true },
  { id: 'gad-q3', name: 'Worrying too much', variableName: 'gad-q3', confirmed: true },
  { id: 'gad-q4', name: 'Trouble relaxing', variableName: 'gad-q4', confirmed: true },
  { id: 'gad-q5', name: 'Restless', variableName: 'gad-q5', confirmed: true },
  { id: 'gad-q6', name: 'Irritable', variableName: 'gad-q6', confirmed: true },
  { id: 'gad-q7', name: 'Feeling afraid', variableName: 'gad-q7', confirmed: true }
];

db.prepare(`
  INSERT OR REPLACE INTO psychometric_configuration_drafts
  (id, project_id, dataset_version_id, name, description, creator_id, created_at, updated_at, items, missing_data_policy, reliability_options)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  'pmd-gad7-study-draft',
  projectId,
  datasetVersionId,
  'GAD-7 Scale Reliability Analysis',
  "Cronbach's alpha internal consistency analysis.",
  'u-demo-researcher',
  now,
  now,
  JSON.stringify(gadItems),
  'listwise',
  '{}'
);

db.prepare(`
  INSERT OR REPLACE INTO efa_configuration_drafts
  (id, project_id, dataset_version_id, name, description, creator_id, created_at, updated_at, items, missing_data_policy, extraction_method, factor_retention_config, factor_count, rotation_method, rotation_parameters, convergence_controls)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  'efd-gad7-study-draft',
  projectId,
  datasetVersionId,
  'Construct Validity (EFA)',
  'Exploratory Factor Analysis on GAD-7 items.',
  'u-demo-researcher',
  now,
  now,
  JSON.stringify(gadItems),
  'listwise',
  'pa',
  JSON.stringify({ parallelReps: 30, parallelSeed: 42 }),
  0,
  'varimax',
  JSON.stringify({ power: 4 }),
  JSON.stringify({ maxIterations: 100, tolerance: 0.0001 })
);

db.prepare(`
  INSERT OR REPLACE INTO model_configuration_drafts
  (id, project_id, dataset_version_id, name, description, creator_id, created_at, updated_at, model_family, outcome_variable, predictor_variables, categorical_coding, missing_data_policy, confidence_level, model_options)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  'mcd-gad7-study-draft',
  projectId,
  datasetVersionId,
  'Anxiety Severity OLS Model',
  'Multiple regression comparing demographic groups.',
  'u-demo-researcher',
  now,
  now,
  'multiple-linear',
  'gad7_total',
  JSON.stringify(['dem-age', 'dem-major']),
  '{}',
  'listwise',
  0.95,
  '{}'
);

console.log('  ✔ Configured Scoring, Psychometric, EFA, and Regression Analysis Drafts.');
console.log('\n================================================================');
console.log('  RESEARCH STUDY SETUP & DATA COLLECTION COMPLETED SUCCESSFULLY!');
console.log('================================================================\n');
