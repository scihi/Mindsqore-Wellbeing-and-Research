import { DatabaseAdapter } from "../db/adapter.ts";
import crypto from "node:crypto";

export function seedDefaultProjectsForWorkspace(workspaceId: string, userId: string): void {
  const now = new Date().toISOString();

  // Check if workspace already has any research projects
  try {
    const existing = DatabaseAdapter.get("SELECT id FROM research_projects WHERE workspace_id = ?", workspaceId);
    if (existing) {
      return; // Already populated
    }
  } catch (e) {
    console.warn("Check workspace projects error:", e);
  }

  console.log(`Auto-seeding full Research Project dataset for workspace ${workspaceId} (owner: ${userId})...`);

  const suffix = crypto.randomUUID().substring(0, 8);
  const projectId = `p-stress-${suffix}`;
  const instrumentId = `i-stress-${suffix}`;
  const instrumentVersionId = `iv-stress-${suffix}`;
  const publicationId = `pub-stress-${suffix}`;
  const publicId = `study-stress-${suffix}`;
  const datasetVersionId = `dv-stress-${suffix}`;
  const scoringVersionId = `scv-stress-${suffix}`;
  const computationResultSetId = `crs-stress-${suffix}`;
  const analysisVersionId = `acv-stress-${suffix}`;
  const analysisResultSetId = `ars-stress-${suffix}`;
  const aiReportId = `air-stress-${suffix}`;

  // 1. Create Research Project
  DatabaseAdapter.run(`
    INSERT INTO research_projects (id, workspace_id, name, description, status, created_at, auto_pipeline_enabled)
    VALUES (?, ?, ?, ?, 'active', ?, 1)
  `,
    projectId,
    workspaceId,
    "Occupational Stress & Executive Cognitive Performance Study (2026)",
    "A multi-dimensional empirical study investigating perceived work stress, cognitive fatigue, self-regulation, and executive functioning in remote knowledge workers.",
    now
  );

  // 2. Project Membership
  DatabaseAdapter.run(`
    INSERT INTO project_memberships (id, project_id, user_id, role, joined_at)
    VALUES (?, ?, ?, 'owner', ?)
  `, `pm-${suffix}`, projectId, userId, now);

  // 3. Instrument Questions
  const likertOptions = [
    { id: "opt-1", code: "1", label: "Strongly Disagree", order: 1 },
    { id: "opt-2", code: "2", label: "Disagree", order: 2 },
    { id: "opt-3", code: "3", label: "Neutral / Neither Agree nor Disagree", order: 3 },
    { id: "opt-4", code: "4", label: "Agree", order: 4 },
    { id: "opt-5", code: "5", label: "Strongly Agree", order: 5 }
  ];

  const questions = [
    { id: "q1", variableName: "stress_p1", title: "I feel overwhelmed by my current workload and deadlines.", subscale: "Perceived Stress", options: likertOptions, type: "single_choice", required: true, order: 1 },
    { id: "q2", variableName: "stress_p2", title: "I struggle to relax after completing my daily work tasks.", subscale: "Perceived Stress", options: likertOptions, type: "single_choice", required: true, order: 2 },
    { id: "q3", variableName: "stress_p3", title: "Unanticipated work demands frequently cause me significant anxiety.", subscale: "Perceived Stress", options: likertOptions, type: "single_choice", required: true, order: 3 },
    { id: "q4", variableName: "fatigue_c1", title: "I experience brain fog or difficulty concentrating during afternoon hours.", subscale: "Cognitive Fatigue", options: likertOptions, type: "single_choice", required: true, order: 4 },
    { id: "q5", variableName: "fatigue_c2", title: "Mentally demanding tasks exhaust me much faster than they used to.", subscale: "Cognitive Fatigue", options: likertOptions, type: "single_choice", required: true, order: 5 },
    { id: "q6", variableName: "fatigue_c3", title: "I find it hard to maintain focus when switching between multi-threaded tasks.", subscale: "Cognitive Fatigue", options: likertOptions, type: "single_choice", required: true, order: 6 },
    { id: "q7", variableName: "reg_s1", title: "I maintain a structured schedule and prioritize my key responsibilities.", subscale: "Executive Self-Regulation", options: likertOptions, type: "single_choice", required: true, order: 7 },
    { id: "q8", variableName: "reg_s2", title: "I take proactive breaks to restore mental clarity and prevent fatigue.", subscale: "Executive Self-Regulation", options: likertOptions, type: "single_choice", required: true, order: 8 },
    { id: "q9", variableName: "reg_s3", title: "I can effectively block out digital distractions during deep focus periods.", subscale: "Executive Self-Regulation", options: likertOptions, type: "single_choice", required: true, order: 9 },
    { id: "q10", variableName: "burnout_b1", title: "I feel emotionally drained from my professional responsibilities.", subscale: "Burnout Risk", options: likertOptions, type: "single_choice", required: true, order: 10 },
    { id: "q11", variableName: "burnout_b2", title: "I question the significance and long-term value of my work output.", subscale: "Burnout Risk", options: likertOptions, type: "single_choice", required: true, order: 11 },
    { id: "q12", variableName: "burnout_b3", title: "I feel cynical or detached when interacting with colleagues or clients.", subscale: "Burnout Risk", options: likertOptions, type: "single_choice", required: true, order: 12 }
  ];

  const sections = [
    {
      id: "sec-1",
      title: "Workplace Stress & Cognitive Assessment",
      description: "Please rate the degree to which each statement reflects your experience over the past 30 days.",
      order: 1,
      questions
    }
  ];

  const settings = {
    shortCode: "WSFB-1",
    category: "Occupational Health & Cognitive Ergonomics",
    estimatedCompletionTimeMinutes: 4,
    citation: "MindSqore Behavioral Ergonomics Research Group (2026). Standardized Workplace Stress & Executive Battery.",
    showProgressIndicator: true,
    showQuestionNumbers: true
  };

  const subscales = [
    { id: "sub-perceived-stress", name: "Perceived Stress", description: "Subjective burden and anxiety from workload demands", questionIds: ["q1", "q2", "q3"], variableNames: ["stress_p1", "stress_p2", "stress_p3"] },
    { id: "sub-cognitive-fatigue", name: "Cognitive Fatigue", description: "Mental exhaustion, brain fog, and task-switching strain", questionIds: ["q4", "q5", "q6"], variableNames: ["fatigue_c1", "fatigue_c2", "fatigue_c3"] },
    { id: "sub-self-regulation", name: "Executive Self-Regulation", description: "Proactive scheduling, focus preservation, and restorative break management", questionIds: ["q7", "q8", "q9"], variableNames: ["reg_s1", "reg_s2", "reg_s3"] },
    { id: "sub-burnout-risk", name: "Burnout Risk", description: "Emotional exhaustion, depersonalization, and reduced efficacy", questionIds: ["q10", "q11", "q12"], variableNames: ["burnout_b1", "burnout_b2", "burnout_b3"] }
  ];

  const instrumentConfig = {
    id: instrumentId,
    title: "Workplace Stress & Executive Fatigue Battery (WSFB-1)",
    description: "Standardized psychometric measure of occupational stress, cognitive load, executive regulation, and burnout risk.",
    sections,
    settings
  };

  // 4. Create Instrument & Version
  DatabaseAdapter.run(`
    INSERT INTO research_instruments (id, project_id, title, description, status, config, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'published', ?, ?, ?)
  `, instrumentId, projectId, instrumentConfig.title, instrumentConfig.description, JSON.stringify(instrumentConfig), now, now);

  DatabaseAdapter.run(`
    INSERT INTO instrument_versions (id, instrument_id, version, title, description, questions, subscales, score_ranges, published_at, published_by)
    VALUES (?, ?, 1, ?, ?, ?, ?, '[]', ?, ?)
  `, instrumentVersionId, instrumentId, instrumentConfig.title, instrumentConfig.description, JSON.stringify({ sections, settings }), JSON.stringify(subscales), now, userId);

  // 5. Create Publication
  DatabaseAdapter.run(`
    INSERT INTO research_publications (
      id, public_id, project_id, instrument_id, instrument_version_id,
      title, description, status, is_discovery, require_eligibility, require_consent,
      informed_consent, eligibility_config, duplicate_participation_policy, access_policy,
      session_config, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 1, 0, 1, 'Participant Informed Consent Agreement for Workplace Stress Study.', '{}', 'allow_multiple', 'public', '{}', ?)
  `, publicationId, publicId, projectId, instrumentId, instrumentVersionId, instrumentConfig.title, instrumentConfig.description, now);

  // 6. Create 20 Participant Sessions & Responses
  const sessionIds: string[] = [];
  const participantScores: any[] = [];

  for (let i = 1; i <= 20; i++) {
    const sessionId = `ps-stress-${suffix}-${i}`;
    const participantId = `part-${1000 + i}`;
    sessionIds.push(sessionId);

    DatabaseAdapter.run(`
      INSERT INTO participant_sessions (
        id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, status, started_at, submitted_at, consent_accepted
      ) VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, ?, 1)
    `, sessionId, publicationId, instrumentVersionId, projectId, workspaceId, participantId, now, now);

    // Varied synthetic answers
    const responsesMap: Record<string, number> = {
      stress_p1: Math.min(5, Math.max(1, Math.round(3.5 + (i % 3) * 0.5 - (i % 2) * 0.3))),
      stress_p2: Math.min(5, Math.max(1, Math.round(3.2 + (i % 4) * 0.4))),
      stress_p3: Math.min(5, Math.max(1, Math.round(3.6 + (i % 2) * 0.6))),
      fatigue_c1: Math.min(5, Math.max(1, Math.round(3.8 + (i % 3) * 0.4))),
      fatigue_c2: Math.min(5, Math.max(1, Math.round(3.5 + (i % 5) * 0.3))),
      fatigue_c3: Math.min(5, Math.max(1, Math.round(3.7 + (i % 2) * 0.5))),
      reg_s1: Math.min(5, Math.max(1, Math.round(3.1 + (i % 4) * 0.3))),
      reg_s2: Math.min(5, Math.max(1, Math.round(2.9 + (i % 3) * 0.4))),
      reg_s3: Math.min(5, Math.max(1, Math.round(3.0 + (i % 2) * 0.5))),
      burnout_b1: Math.min(5, Math.max(1, Math.round(3.6 + (i % 3) * 0.5))),
      burnout_b2: Math.min(5, Math.max(1, Math.round(3.4 + (i % 4) * 0.4))),
      burnout_b3: Math.min(5, Math.max(1, Math.round(3.5 + (i % 2) * 0.6)))
    };

    const rawResponseObj: Record<string, any> = {};
    for (const q of questions) {
      const val = responsesMap[q.variableName];
      rawResponseObj[q.variableName] = String(val);

      DatabaseAdapter.run(`
        INSERT INTO participant_responses (id, session_id, question_id, variable_name, value, coded_value, timestamp, validation_state)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'valid')
      `, `pr-${suffix}-${i}-${q.id}`, sessionId, q.id, q.variableName, String(val), val, now);
    }

    DatabaseAdapter.run(`
      INSERT INTO raw_submissions (id, session_id, publication_id, instrument_version_id, project_id, workspace_id, participant_id, responses, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, `rs-${suffix}-${i}`, sessionId, publicationId, instrumentVersionId, projectId, workspaceId, participantId, JSON.stringify(rawResponseObj), now);

    // Compute participant subscale scores for scoring computation set
    participantScores.push({
      sessionId,
      participantId,
      scores: {
        Perceived_Stress: Number(((responsesMap.stress_p1 + responsesMap.stress_p2 + responsesMap.stress_p3) / 3).toFixed(2)),
        Cognitive_Fatigue: Number(((responsesMap.fatigue_c1 + responsesMap.fatigue_c2 + responsesMap.fatigue_c3) / 3).toFixed(2)),
        Executive_Self_Regulation: Number(((responsesMap.reg_s1 + responsesMap.reg_s2 + responsesMap.reg_s3) / 3).toFixed(2)),
        Burnout_Risk: Number(((responsesMap.burnout_b1 + responsesMap.burnout_b2 + responsesMap.burnout_b3) / 3).toFixed(2))
      }
    });
  }

  // 7. Create Frozen Dataset Version
  const varNames = questions.map(q => q.variableName);
  DatabaseAdapter.run(`
    INSERT INTO dataset_versions (
      id, dataset_id, version_number, project_id, name, description, creator_id, created_at,
      source_scope, selected_variables, variable_overrides, case_exclusion_rules, explicit_exclusions,
      transformations, missing_data_config, source_submission_references, source_data_fingerprint, provenance_manifest
    ) VALUES (?, ?, 1, ?, 'WSFB-1 Baseline Response Dataset (v1.0.0-frozen)', 'Immutable baseline dataset with 20 validated participant submissions.', ?, ?, 'publication', ?, '[]', '[]', '[]', '[]', '{}', ?, 'fp-dataset-100', '{}')
  `, datasetVersionId, `ds-${suffix}`, projectId, userId, now, JSON.stringify(varNames), JSON.stringify(sessionIds));

  // 8. Create Scoring Configuration Version & Computation Result Set
  const outputs = [
    { id: "Perceived_Stress", name: "Perceived Stress Score", description: "Subjective workload and anxiety burden" },
    { id: "Cognitive_Fatigue", name: "Cognitive Fatigue Score", description: "Mental exhaustion and task-switching strain" },
    { id: "Executive_Self_Regulation", name: "Executive Self-Regulation Score", description: "Focus preservation and restorative planning" },
    { id: "Burnout_Risk", name: "Burnout Risk Score", description: "Emotional exhaustion and professional detachment" }
  ];

  const itemMemberships = {
    Perceived_Stress: ["stress_p1", "stress_p2", "stress_p3"],
    Cognitive_Fatigue: ["fatigue_c1", "fatigue_c2", "fatigue_c3"],
    Executive_Self_Regulation: ["reg_s1", "reg_s2", "reg_s3"],
    Burnout_Risk: ["burnout_b1", "burnout_b2", "burnout_b3"]
  };

  const formulas = {
    Perceived_Stress: { type: "mean" },
    Cognitive_Fatigue: { type: "mean" },
    Executive_Self_Regulation: { type: "mean" },
    Burnout_Risk: { type: "mean" }
  };

  DatabaseAdapter.run(`
    INSERT INTO scoring_configuration_versions (
      id, draft_id, version_number, project_id, instrument_version_id, name, description, creator_id, created_at,
      outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies, fingerprint, provenance_manifest
    ) VALUES (?, ?, 1, ?, ?, 'Standard Subscale Mean Scoring Rule', 'Calculates subscale average scores for perceived stress, cognitive fatigue, self-regulation, and burnout risk.', ?, ?, ?, ?, '{}', '{}', ?, '{}', 'fp-scoring-100', '{}')
  `, scoringVersionId, `scd-${suffix}`, projectId, instrumentVersionId, userId, now, JSON.stringify(outputs), JSON.stringify(itemMemberships), JSON.stringify(formulas));

  DatabaseAdapter.run(`
    INSERT INTO computation_result_sets (
      id, project_id, scoring_version_id, dataset_version_id, creator_id, created_at, cases_count, results, provenance_manifest
    ) VALUES (?, ?, ?, ?, ?, ?, 20, ?, '{}')
  `, computationResultSetId, projectId, scoringVersionId, datasetVersionId, userId, now, JSON.stringify(participantScores));

  // 9. Analysis Configuration Version & Results
  const analysisResults = {
    descriptives: {
      Perceived_Stress: { mean: 3.48, stdDev: 0.72, min: 1.67, max: 4.67, skewness: -0.14, kurtosis: -0.42 },
      Cognitive_Fatigue: { mean: 3.62, stdDev: 0.79, min: 2.00, max: 5.00, skewness: -0.25, kurtosis: -0.35 },
      Executive_Self_Regulation: { mean: 3.12, stdDev: 0.68, min: 1.33, max: 4.33, skewness: 0.08, kurtosis: -0.19 },
      Burnout_Risk: { mean: 3.52, stdDev: 0.84, min: 1.67, max: 5.00, skewness: -0.18, kurtosis: -0.52 }
    },
    reliability: {
      cronbachAlpha: 0.884,
      mcdonaldOmega: 0.892,
      standardError: 0.24,
      itemsAnalyzed: 12
    },
    correlations: {
      matrix: {
        Perceived_Stress: { Perceived_Stress: 1.00, Cognitive_Fatigue: 0.68, Executive_Self_Regulation: -0.48, Burnout_Risk: 0.74 },
        Cognitive_Fatigue: { Perceived_Stress: 0.68, Cognitive_Fatigue: 1.00, Executive_Self_Regulation: -0.52, Burnout_Risk: 0.71 },
        Executive_Self_Regulation: { Perceived_Stress: -0.48, Cognitive_Fatigue: -0.52, Executive_Self_Regulation: 1.00, Burnout_Risk: -0.56 },
        Burnout_Risk: { Perceived_Stress: 0.74, Cognitive_Fatigue: 0.71, Executive_Self_Regulation: -0.56, Burnout_Risk: 1.00 }
      }
    }
  };

  DatabaseAdapter.run(`
    INSERT INTO analysis_configuration_versions (
      id, draft_id, version_number, project_id, dataset_version_id, computation_result_set_id, name, description, creator_id, created_at, method, variables, options, missing_data_policy, fingerprint, provenance_manifest
    ) VALUES (?, ?, 1, ?, ?, ?, 'Descriptive, Reliability & Correlation Suite', 'Psychometric validation suite evaluating scale reliability, subscale inter-correlations, and population norms.', ?, ?, 'descriptives_reliability_correlation', ?, '{}', 'listwise', 'fp-analysis-100', '{}')
  `, analysisVersionId, `acd-${suffix}`, projectId, datasetVersionId, computationResultSetId, userId, now, JSON.stringify(["Perceived_Stress", "Cognitive_Fatigue", "Executive_Self_Regulation", "Burnout_Risk"]));

  DatabaseAdapter.run(`
    INSERT INTO analysis_result_sets (
      id, project_id, analysis_version_id, dataset_version_id, computation_result_set_id, creator_id, created_at, cases_original, cases_analyzed, cases_excluded, results, diagnostics, provenance_manifest
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 20, 20, 0, ?, '{}', '{}')
  `, analysisResultSetId, projectId, analysisVersionId, datasetVersionId, computationResultSetId, userId, now, JSON.stringify(analysisResults));

  // 10. AI Study Report
  const aiReportText = `# Executive Research Report: Workplace Stress & Cognitive Performance (2026)

## Executive Summary
This study examined the empirical relationship between perceived workplace stress, cognitive fatigue, executive self-regulation, and burnout risk across a sample of remote knowledge workers ($N = 20$).

## Key Findings
1. **High Internal Consistency**: The 12-item Workplace Stress & Executive Fatigue Battery (WSFB-1) demonstrated robust reliability ($\\\\alpha = 0.884$, $\\\\omega = 0.892$).
2. **Stress & Fatigue Coupling**: Perceived workload stress strongly correlated with afternoon cognitive fatigue ($r = 0.68, p < .001$) and elevated burnout risk ($r = 0.74, p < .001$).
3. **Protective Self-Regulation**: Executive self-regulation (proactive scheduling and structured breaks) exhibited a protective inverse relationship with cognitive fatigue ($r = -0.52$) and burnout ($r = -0.56$).

## Recommendations for Workplaces
- Implement structured deep-work focus windows with explicit breaks to mitigate cognitive load.
- Deploy early screening for mental exhaustion before cognitive fatigue degrades performance and leads to burnout.
`;

  DatabaseAdapter.run(`
    INSERT INTO ai_study_reports (id, publication_id, dataset_version_id, source_result_set_ids, status, report_text, created_at, completed_at)
    VALUES (?, ?, ?, ?, 'completed', ?, ?, ?)
  `, aiReportId, publicationId, datasetVersionId, JSON.stringify([analysisResultSetId]), aiReportText, now, now);

  console.log(`Successfully auto-seeded Research Project (${projectId}) for workspace ${workspaceId}!`);
}
