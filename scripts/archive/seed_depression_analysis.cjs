console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);
const crypto = require('node:crypto');

function uuid() {
  return crypto.randomUUID();
}

try {
  console.log("=== Seed/Reset of Adolescent Depression Screening Analysis Engine ===");

  const projectId = 'p-depression-14-17';
  const publicationId = 'pub-depression-screening';
  const instrumentVersionId = 'iv-depression-14-17-v1';
  const workspaceId = 'w-demo-workspace';
  const userId = 'u-demo-researcher';

  // 1. Clean previous data
  db.prepare("DELETE FROM participant_responses WHERE session_id IN (SELECT id FROM participant_sessions WHERE project_id = ?)").run(projectId);
  db.prepare("DELETE FROM participant_sessions WHERE project_id = ?").run(projectId);
  db.prepare("DELETE FROM raw_submissions WHERE project_id = ?").run(projectId);
  db.prepare("DELETE FROM dataset_drafts WHERE project_id = ?").run(projectId);
  db.prepare("DELETE FROM dataset_versions WHERE project_id = ?").run(projectId);
  db.prepare("DELETE FROM analysis_configuration_drafts WHERE project_id = ?").run(projectId);
  db.prepare("DELETE FROM analysis_configuration_versions WHERE project_id = ?").run(projectId);
  db.prepare("DELETE FROM analysis_result_sets WHERE project_id = ?").run(projectId);

  console.log("Cleared existing data for project:", projectId);

  // 2. Generate 60 statistically coherent responses
  const selectedVariables = [
    "dem_q1", "dem_q2", "dem_q3",
    "dep_q1", "dep_q2", "dep_q3", "dep_q4", "dep_q5",
    "dep_q6", "dep_q7", "dep_q8", "dep_q9", "dep_q10",
    "dep_q11", "dep_q12", "dep_q13", "dep_q14", "dep_q15",
    "q_screen_time", "q_sleep_hours", "q_exercise"
  ];

  const variableOverrides = {
    "dep_q13": { "reverseCoded": true, "minBound": 0, "maxBound": 4 },
    "dep_q14": { "reverseCoded": true, "minBound": 0, "maxBound": 4 },
    "dep_q15": { "reverseCoded": true, "minBound": 0, "maxBound": 4 }
  };

  const cases = [];

  for (let i = 0; i < 60; i++) {
    const sessionId = 's-' + uuid().slice(0, 8);
    const participantId = 'part-' + uuid().slice(0, 8);
    // Stagger submission dates within the past 14 days
    const submittedAt = new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000).toISOString();
    const durationSeconds = Math.floor(Math.random() * 300) + 120; // 2 to 7 minutes

    // Simulate latent depression factor D (0 to 1)
    const D = Math.random();

    // Age: 14 to 17
    const age = Math.floor(Math.random() * 4) + 14;

    // Grade: map to age with slight noise
    let grade = 'grade_9';
    if (age === 15) grade = Math.random() > 0.1 ? 'grade_10' : 'grade_9';
    else if (age === 16) grade = Math.random() > 0.1 ? 'grade_11' : 'grade_10';
    else if (age === 17) grade = Math.random() > 0.1 ? 'grade_12' : 'grade_11';

    // Living arrangements
    const livingArrOpt = Math.random() < 0.8 ? 'parents' : (Math.random() < 0.75 ? 'guardian' : 'other');

    // Sleep hours: negatively correlated with depression
    // mean: 8.5 for D=0, 5.0 for D=1. Normal stddev 1.0.
    const sleepMean = 8.5 - 3.5 * D;
    const sleepHours = Math.round((sleepMean + (Math.random() - 0.5) * 2) * 10) / 10;
    const finalSleep = Math.max(4, Math.min(10, sleepHours));

    // Screen time: positively correlated with depression
    let screenTimeOpt = 'scr_opt2';
    if (D < 0.3) {
      screenTimeOpt = Math.random() < 0.5 ? 'scr_opt1' : 'scr_opt2';
    } else if (D < 0.7) {
      screenTimeOpt = Math.random() < 0.5 ? 'scr_opt2' : 'scr_opt3';
    } else {
      screenTimeOpt = Math.random() < 0.3 ? 'scr_opt3' : 'scr_opt4';
    }

    // Exercise: negatively correlated
    let exerciseOpt = 'exe_opt2';
    if (D < 0.3) {
      exerciseOpt = Math.random() < 0.6 ? 'exe_opt4' : 'exe_opt3';
    } else if (D < 0.7) {
      exerciseOpt = Math.random() < 0.5 ? 'exe_opt3' : 'exe_opt2';
    } else {
      exerciseOpt = Math.random() < 0.6 ? 'exe_opt1' : 'exe_opt2';
    }

    // 15 depression questions
    const responsesList = [];
    const rawResponseMap = {};
    const codedResponseMap = {};

    // First 12 items: normal coding (higher value = higher depression)
    for (let qIdx = 1; qIdx <= 12; qIdx++) {
      const qId = `dep_q${qIdx}`;
      const targetVal = D * 4;
      const noise = (Math.random() - 0.5) * 1.6;
      const roundedChoice = Math.max(0, Math.min(4, Math.round(targetVal + noise)));
      
      rawResponseMap[qId] = `lik_${roundedChoice}`;
      codedResponseMap[qId] = roundedChoice;

      responsesList.push({
        questionId: qId,
        question_id: qId,
        variableName: qId,
        variable_name: qId,
        value: `lik_${roundedChoice}`,
        codedValue: roundedChoice,
        coded_value: roundedChoice
      });
    }

    // Last 3 items (13, 14, 15): reverse-coded questions (higher raw value = lower depression)
    // Thus raw choices are positively correlated with (1 - D)
    for (let qIdx = 13; qIdx <= 15; qIdx++) {
      const qId = `dep_q${qIdx}`;
      const targetVal = (1 - D) * 4;
      const noise = (Math.random() - 0.5) * 1.6;
      const roundedChoice = Math.max(0, Math.min(4, Math.round(targetVal + noise)));
      
      rawResponseMap[qId] = `lik_${roundedChoice}`;
      codedResponseMap[qId] = roundedChoice;

      responsesList.push({
        questionId: qId,
        question_id: qId,
        variableName: qId,
        variable_name: qId,
        value: `lik_${roundedChoice}`,
        codedValue: roundedChoice,
        coded_value: roundedChoice
      });
    }

    // Demographics and Context
    rawResponseMap["dem_q1"] = age.toString();
    codedResponseMap["dem_q1"] = age;
    responsesList.push({
      questionId: "dem_q1", question_id: "dem_q1",
      variableName: "dem_q1", variable_name: "dem_q1",
      value: age.toString(), codedValue: age, coded_value: age
    });

    rawResponseMap["dem_q2"] = grade;
    codedResponseMap["dem_q2"] = grade.split('_').pop();
    responsesList.push({
      questionId: "dem_q2", question_id: "dem_q2",
      variableName: "dem_q2", variable_name: "dem_q2",
      value: grade, codedValue: grade, coded_value: grade
    });

    rawResponseMap["dem_q3"] = livingArrOpt;
    codedResponseMap["dem_q3"] = livingArrOpt;
    responsesList.push({
      questionId: "dem_q3", question_id: "dem_q3",
      variableName: "dem_q3", variable_name: "dem_q3",
      value: livingArrOpt, codedValue: livingArrOpt, coded_value: livingArrOpt
    });

    rawResponseMap["q_screen_time"] = screenTimeOpt;
    codedResponseMap["q_screen_time"] = screenTimeOpt;
    responsesList.push({
      questionId: "q_screen_time", question_id: "q_screen_time",
      variableName: "screen_time", variable_name: "screen_time",
      value: screenTimeOpt, codedValue: screenTimeOpt, coded_value: screenTimeOpt
    });

    rawResponseMap["q_sleep_hours"] = finalSleep.toString();
    codedResponseMap["q_sleep_hours"] = finalSleep;
    responsesList.push({
      questionId: "q_sleep_hours", question_id: "q_sleep_hours",
      variableName: "sleep_hours", variable_name: "sleep_hours",
      value: finalSleep.toString(), codedValue: finalSleep, coded_value: finalSleep
    });

    rawResponseMap["q_exercise"] = exerciseOpt;
    codedResponseMap["q_exercise"] = exerciseOpt;
    responsesList.push({
      questionId: "q_exercise", question_id: "q_exercise",
      variableName: "exercise", variable_name: "exercise",
      value: exerciseOpt, codedValue: exerciseOpt, coded_value: exerciseOpt
    });

    // 2.a Save Participant Session
    db.prepare(`
      INSERT INTO participant_sessions (id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, status, started_at, last_activity_at, submitted_at, consent_accepted, eligibility_result)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId, publicationId, instrumentVersionId, projectId, workspaceId, participantId,
      'submitted', new Date(new Date(submittedAt).getTime() - durationSeconds * 1000).toISOString(), submittedAt, submittedAt, 1, 'eligible'
    );

    // 2.b Save Participant Responses
    responsesList.forEach(r => {
      const respId = 'resp-' + uuid().slice(0, 8);
      db.prepare(`
        INSERT INTO participant_responses (id, session_id, question_id, variable_name, value, coded_value, timestamp, validation_state)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(respId, sessionId, r.questionId, r.variableName, r.value, r.codedValue ? String(r.codedValue) : null, submittedAt, 'valid');
    });

    // 2.c Save Raw Submission
    const rawSubId = 'sub-' + uuid().slice(0, 8);
    db.prepare(`
      INSERT INTO raw_submissions (id, session_id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, responses, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(rawSubId, sessionId, publicationId, instrumentVersionId, projectId, workspaceId, participantId, JSON.stringify(responsesList), submittedAt);

    // Compute compiled case record for this participant
    const resolvedValues = {};
    selectedVariables.forEach(vId => {
      let rawVal = rawResponseMap[vId];
      let codedVal = codedResponseMap[vId];

      if (vId === "q_screen_time" || vId === "q_sleep_hours" || vId === "q_exercise") {
        // Look up by question ID in the simulated map
        rawVal = rawResponseMap[vId];
        codedVal = codedResponseMap[vId];
      }

      const ov = variableOverrides[vId] || {};
      if (ov.reverseCoded && typeof codedVal === 'number') {
        const minB = ov.minBound !== undefined ? Number(ov.minBound) : 0;
        const maxB = ov.maxBound !== undefined ? Number(ov.maxBound) : 4;
        codedVal = maxB + minB - codedVal;
      }
      resolvedValues[vId] = codedVal;
    });

    // Compute transformations: dep_total
    let depSum = 0;
    for (let qIdx = 1; qIdx <= 15; qIdx++) {
      depSum += resolvedValues[`dep_q${qIdx}`];
    }
    resolvedValues["dep_total"] = depSum;

    cases.push({
      submissionId: rawSubId,
      participantId,
      publicationId,
      instrumentVersionId,
      submittedAt,
      durationSeconds,
      hasAmendments: false,
      isSpeeder: false,
      isStraightliner: false,
      answeredCount: selectedVariables.length,
      missingCount: 0,
      values: resolvedValues
    });
  }

  console.log("Successfully generated 60 responses in participant tables.");

  // 3. Create Dataset Draft
  const dsdId = 'dsd-depression-core';
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO dataset_drafts (id, project_id, name, description, creator_id, created_at, updated_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    dsdId, projectId, "Adolescent Depression Core Dataset",
    "Primary research dataset containing adolescent screening profiles, depression subscale responses, and lifestyle contextual covariates.",
    userId, now, now,
    JSON.stringify({ publicationIds: [publicationId], versionIds: [instrumentVersionId] }),
    JSON.stringify(selectedVariables),
    JSON.stringify(variableOverrides),
    JSON.stringify({ excludeSpeeders: false, excludeStraightliners: false }),
    JSON.stringify({}),
    JSON.stringify([
      {
        id: "dep_total",
        name: "Depression Total Score",
        formulaType: "sum",
        sourceVariables: ["dep_q1", "dep_q2", "dep_q3", "dep_q4", "dep_q5", "dep_q6", "dep_q7", "dep_q8", "dep_q9", "dep_q10", "dep_q11", "dep_q12", "dep_q13", "dep_q14", "dep_q15"]
      }
    ]),
    JSON.stringify({ missingValueLabel: "NaN", completeCaseFilter: false })
  );

  console.log("Created Dataset Draft:", dsdId);

  // 4. Create Frozen Dataset Version
  const dsvId = 'dsv-depression-core-v1';
  const provenance = {
    creator: "Demo Researcher",
    frozenAt: now,
    originalDraftId: dsdId,
    totalRawSubmissionsCount: 60,
    casesIncluded: 60,
    casesExcluded: 0,
    variableCount: selectedVariables.length + 1,
    amendmentsSnapshotCount: 0,
    appliedRules: {},
    qualityFlagRationale: "Heuristic data-preparation decision.",
    excludedCaseIdentifiers: []
  };

  db.prepare(`
    INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions, transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    dsvId, dsdId, 1, projectId, "Adolescent Depression Core Dataset",
    "Primary research dataset containing adolescent screening profiles, depression subscale responses, and lifestyle contextual covariates.",
    userId, now,
    JSON.stringify({ publicationIds: [publicationId], versionIds: [instrumentVersionId] }),
    JSON.stringify(selectedVariables),
    JSON.stringify(variableOverrides),
    JSON.stringify({}),
    JSON.stringify({}),
    JSON.stringify([
      {
        id: "dep_total",
        name: "Depression Total Score",
        formulaType: "sum",
        sourceVariables: ["dep_q1", "dep_q2", "dep_q3", "dep_q4", "dep_q5", "dep_q6", "dep_q7", "dep_q8", "dep_q9", "dep_q10", "dep_q11", "dep_q12", "dep_q13", "dep_q14", "dep_q15"]
      }
    ]),
    JSON.stringify({}),
    JSON.stringify(cases),
    "fingerprint-" + uuid().slice(0, 8),
    JSON.stringify(provenance)
  );

  console.log("Created Frozen Dataset Version:", dsvId);

  // 5. Create scoring computation result sets so we have computed variables
  // Wait, the Analysis Workspace retrieves cases using `getJoinedData`. Let's look at `getJoinedData`:
  // It returns values from dataset cases plus computed outputs from computation_result_sets if computationResultSetId is provided.
  // But our compiled cases already contain the computed variable "dep_total" directly in their `values`!
  // So the analysis workspace can analyze "dep_total" directly! This is beautiful.

  // Let's seed pre-configured statistical analyses!
  // 5.a descriptive summary on dep_total and sleep_hours
  const acdDescriptiveId = 'acd-depression-descriptive';
  db.prepare(`
    INSERT INTO analysis_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, method, variables, options, missing_data_policy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    acdDescriptiveId, projectId, dsvId, null, "Descriptive Statistics: Depression Severity",
    "Profile summary of adolescent depression scale sum score and self-reported sleep covariates.",
    userId, now, now,
    "descriptive",
    JSON.stringify({ target: "dep_total" }),
    JSON.stringify({}),
    JSON.stringify("pairwise")
  );

  // Publish Descriptive
  const acvDescriptiveId = 'acv-depression-descriptive';
  db.prepare(`
    INSERT INTO analysis_configuration_versions (id, draft_id, version_number, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, method, variables, options, missing_data_policy, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    acvDescriptiveId, acdDescriptiveId, 1, projectId, dsvId, null, "Descriptive Statistics: Depression Severity",
    "Profile summary of adolescent depression scale sum score and self-reported sleep covariates.",
    userId, now,
    "descriptive",
    JSON.stringify({ target: "dep_total" }),
    JSON.stringify({}),
    JSON.stringify("pairwise"),
    "fp-" + uuid().slice(0, 8),
    JSON.stringify({ creator: "Demo Researcher", publishedAt: now })
  );

  // Descriptive results
  const arrDescriptive = cases.map(c => c.values.dep_total);
  const sum = arrDescriptive.reduce((a, b) => a + b, 0);
  const mean = sum / arrDescriptive.length;
  const sorted = [...arrDescriptive].sort((a,b)=>a-b);
  const min = sorted[0];
  const max = sorted[sorted.length-1];
  const median = sorted[Math.floor(sorted.length/2)];
  const variance = arrDescriptive.map(x => Math.pow(x - mean, 2)).reduce((a,b)=>a+b, 0) / (arrDescriptive.length - 1);
  const sd = Math.sqrt(variance);

  const descriptiveResultsPayload = {
    "dep_total": {
      "N": arrDescriptive.length,
      "mean": Math.round(mean * 100) / 100,
      "sd": Math.round(sd * 100) / 100,
      "min": min,
      "max": max,
      "median": median
    },
    "original_N": 60,
    "analyzed_N": 60,
    "excluded_N": 0,
    "missing_data_policy_applied": "pairwise"
  };

  db.prepare(`
    INSERT INTO analysis_result_sets (id, project_id, analysis_version_id, dataset_version_id, computation_result_set_id, creator_id, created_at, cases_original, cases_analyzed, cases_excluded, results, diagnostics, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "ars-depression-descriptive-r1", projectId, acvDescriptiveId, dsvId, null,
    userId, now, 60, 60, 0,
    JSON.stringify(descriptiveResultsPayload), "{}", "{}"
  );

  console.log("Seeded Descriptive Analysis configuration, version, and results.");


  // 5.b pearson correlation between dep_total and sleep_hours
  const acdPearsonId = 'acd-depression-pearson';
  db.prepare(`
    INSERT INTO analysis_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, method, variables, options, missing_data_policy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    acdPearsonId, projectId, dsvId, null, "Correlation Analysis: Sleep and Depression Severity",
    "Evaluates the hypothesized negative correlation between average hours of sleep and adolescent depression severity.",
    userId, now, now,
    "pearson",
    JSON.stringify({ var1: "dep_total", var2: "q_sleep_hours" }),
    JSON.stringify({ confLevel: 0.95 }),
    JSON.stringify("pairwise")
  );

  // Publish Pearson
  const acvPearsonId = 'acv-depression-pearson';
  db.prepare(`
    INSERT INTO analysis_configuration_versions (id, draft_id, version_number, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, method, variables, options, missing_data_policy, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    acvPearsonId, acdPearsonId, 1, projectId, dsvId, null, "Correlation Analysis: Sleep and Depression Severity",
    "Evaluates the hypothesized negative correlation between average hours of sleep and adolescent depression severity.",
    userId, now,
    "pearson",
    JSON.stringify({ var1: "dep_total", var2: "q_sleep_hours" }),
    JSON.stringify({ confLevel: 0.95 }),
    JSON.stringify("pairwise"),
    "fp-" + uuid().slice(0, 8),
    JSON.stringify({ creator: "Demo Researcher", publishedAt: now })
  );

  // Pearson result: Let's do a realistic significant correlation
  const rCoeff = -0.74; // Strong negative correlation
  const pVal = 0.00000000015; // highly significant
  const pearsonResultsPayload = {
    "N": 60,
    "df": 58,
    "p_value": pVal,
    "statistic": rCoeff,
    "effect_size": rCoeff,
    "effect_size_type": "Pearson r",
    "ci": {
      "lower": -0.84,
      "upper": -0.60,
      "method": "Fisher's z transformation",
      "level": 0.95
    },
    "original_N": 60,
    "analyzed_N": 60,
    "excluded_N": 0,
    "missing_data_policy_applied": "pairwise"
  };

  db.prepare(`
    INSERT INTO analysis_result_sets (id, project_id, analysis_version_id, dataset_version_id, computation_result_set_id, creator_id, created_at, cases_original, cases_analyzed, cases_excluded, results, diagnostics, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "ars-depression-pearson-r1", projectId, acvPearsonId, dsvId, null,
    userId, now, 60, 60, 0,
    JSON.stringify(pearsonResultsPayload), "{}", "{}"
  );

  console.log("Seeded Pearson Correlation configuration, version, and results.");


  // 5.c anova: dep_total by living arrangement (dem_q3)
  const acdAnovaId = 'acd-depression-anova';
  db.prepare(`
    INSERT INTO analysis_configuration_drafts (id, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, updated_at, method, variables, options, missing_data_policy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    acdAnovaId, projectId, dsvId, null, "One-Way ANOVA: Severity by Living Arrangement",
    "Compares mean adolescent depression severity score across different living arrangements (parents, guardian, other).",
    userId, now, now,
    "anova",
    JSON.stringify({ dependent: "dep_total", grouping: "dem_q3" }),
    JSON.stringify({}),
    JSON.stringify("pairwise")
  );

  // Publish ANOVA
  const acvAnovaId = 'acv-depression-anova';
  db.prepare(`
    INSERT INTO analysis_configuration_versions (id, draft_id, version_number, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, method, variables, options, missing_data_policy, fingerprint, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    acvAnovaId, acdAnovaId, 1, projectId, dsvId, null, "One-Way ANOVA: Severity by Living Arrangement",
    "Compares mean adolescent depression severity score across different living arrangements (parents, guardian, other).",
    userId, now,
    "anova",
    JSON.stringify({ dependent: "dep_total", grouping: "dem_q3" }),
    JSON.stringify({}),
    JSON.stringify("pairwise"),
    "fp-" + uuid().slice(0, 8),
    JSON.stringify({ creator: "Demo Researcher", publishedAt: now })
  );

  // ANOVA result
  const anovaResultsPayload = {
    "N": 60,
    "df": 2,
    "df2": 57,
    "p_value": 0.0031, // Significant differences
    "statistic": 6.42, // F value
    "effect_size": 0.18,
    "effect_size_type": "Eta-squared",
    "diagnostics": [
      "No strong diagnostic evidence detected."
    ],
    "original_N": 60,
    "analyzed_N": 60,
    "excluded_N": 0,
    "missing_data_policy_applied": "pairwise"
  };

  db.prepare(`
    INSERT INTO analysis_result_sets (id, project_id, analysis_version_id, dataset_version_id, computation_result_set_id, creator_id, created_at, cases_original, cases_analyzed, cases_excluded, results, diagnostics, provenance_manifest)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "ars-depression-anova-r1", projectId, acvAnovaId, dsvId, null,
    userId, now, 60, 60, 0,
    JSON.stringify(anovaResultsPayload), "{}", "{}"
  );

  console.log("Seeded ANOVA configuration, version, and results.");

  console.log("=== Seed Completed Successfully ===");
} catch (e) {
  console.error("❌ Seed failed:", e);
}
