import { DatabaseAdapter } from "../db/adapter.ts";

export function seedPersonalityAssessments(projectId: string = "p-demo-project", userId: string = "u-admin"): void {
  const now = new Date().toISOString();

  // Ensure default user, workspace, and project exist
  try {
    const userCheck = DatabaseAdapter.get("SELECT * FROM users WHERE id = ?", userId);
    if (!userCheck) {
      DatabaseAdapter.run(
        `INSERT INTO users (id, username, email, role, name, verified, portals, created_at)
         VALUES (?, 'admin', 'admin@mindsquore.com', 'administrator', 'System Administrator', 1, '["client","control","research"]', ?)`,
        userId, now
      );
    }

    const wsCheck = DatabaseAdapter.get("SELECT * FROM workspaces WHERE id = 'w-demo-workspace'");
    if (!wsCheck) {
      DatabaseAdapter.run(
        `INSERT INTO workspaces (id, name, description, owner_id, status, created_at)
         VALUES ('w-demo-workspace', 'Cognitive Baseline Lab', 'Standard normative data collection for mental wellness.', ?, 'draft', ?)`,
        userId, now
      );
    }

    const projCheck = DatabaseAdapter.get("SELECT * FROM research_projects WHERE id = ?", projectId);
    if (!projCheck) {
      DatabaseAdapter.run(
        `INSERT INTO research_projects (id, workspace_id, name, description, status, created_at)
         VALUES (?, 'w-demo-workspace', 'Assessment Library Project', 'Master assessment library project context.', 'draft', ?)`,
        projectId, now
      );
    }
  } catch (e) {
    console.warn("Prerequisite setup warning:", e);
  }

  // Common options
  const likert5Options = [
    { id: "opt-1", code: "1", label: "Very Inaccurate", order: 1 },
    { id: "opt-2", code: "2", label: "Moderately Inaccurate", order: 2 },
    { id: "opt-3", code: "3", label: "Neither Accurate nor Inaccurate", order: 3 },
    { id: "opt-4", code: "4", label: "Moderately Accurate", order: 4 },
    { id: "opt-5", code: "5", label: "Very Accurate", order: 5 }
  ];

  const dirtyDozenOptions = [
    { id: "opt-1", code: "1", label: "Strongly Disagree", order: 1 },
    { id: "opt-2", code: "2", label: "Disagree", order: 2 },
    { id: "opt-3", code: "3", label: "Slightly Disagree", order: 3 },
    { id: "opt-4", code: "4", label: "Neutral / Neither Agree nor Disagree", order: 4 },
    { id: "opt-5", code: "5", label: "Slightly Agree", order: 5 },
    { id: "opt-6", code: "6", label: "Agree", order: 6 },
    { id: "opt-7", code: "7", label: "Strongly Agree", order: 7 }
  ];

  const csesOptions = [
    { id: "opt-1", code: "1", label: "Strongly Disagree", order: 1 },
    { id: "opt-2", code: "2", label: "Disagree", order: 2 },
    { id: "opt-3", code: "3", label: "Neutral / Neutral", order: 3 },
    { id: "opt-4", code: "4", label: "Agree", order: 4 },
    { id: "opt-5", code: "5", label: "Strongly Agree", order: 5 }
  ];

  // 1. MINI-IPIP 20
  const miniIpipId = "i-mini-ipip-20";
  const miniIpipVersionId = "iv-i-mini-ipip-20-v1";
  const miniIpipQuestionsRaw = [
    { qId: "q1", varName: "ipip_e1", text: "Am the life of the party.", subscale: "Extraversion", reverse: false },
    { qId: "q2", varName: "ipip_a1", text: "Sympathize with others' feelings.", subscale: "Agreeableness", reverse: false },
    { qId: "q3", varName: "ipip_c1", text: "Get chores done right away.", subscale: "Conscientiousness", reverse: false },
    { qId: "q4", varName: "ipip_n1", text: "Have frequent mood swings.", subscale: "Neuroticism", reverse: false },
    { qId: "q5", varName: "ipip_o1", text: "Have a vivid imagination.", subscale: "Openness / Intellect", reverse: false },
    { qId: "q6", varName: "ipip_e2_r", text: "Don't talk a lot.", subscale: "Extraversion", reverse: true },
    { qId: "q7", varName: "ipip_a2_r", text: "Am not interested in other people's problems.", subscale: "Agreeableness", reverse: true },
    { qId: "q8", varName: "ipip_c2_r", text: "Often forget to put things back in their proper place.", subscale: "Conscientiousness", reverse: true },
    { qId: "q9", varName: "ipip_n2_r", text: "Am relaxed most of the time.", subscale: "Neuroticism", reverse: true },
    { qId: "q10", varName: "ipip_o2_r", text: "Am not interested in abstract ideas.", subscale: "Openness / Intellect", reverse: true },
    { qId: "q11", varName: "ipip_e3", text: "Talk to a lot of different people at parties.", subscale: "Extraversion", reverse: false },
    { qId: "q12", varName: "ipip_a3", text: "Feel others' emotions.", subscale: "Agreeableness", reverse: false },
    { qId: "q13", varName: "ipip_c3", text: "Like order.", subscale: "Conscientiousness", reverse: false },
    { qId: "q14", varName: "ipip_n3", text: "Get upset easily.", subscale: "Neuroticism", reverse: false },
    { qId: "q15", varName: "ipip_o3_r", text: "Have difficulty understanding abstract ideas.", subscale: "Openness / Intellect", reverse: true },
    { qId: "q16", varName: "ipip_e4_r", text: "Keep in the background.", subscale: "Extraversion", reverse: true },
    { qId: "q17", varName: "ipip_a4_r", text: "Am not really interested in others.", subscale: "Agreeableness", reverse: true },
    { qId: "q18", varName: "ipip_c4_r", text: "Make a mess of things.", subscale: "Conscientiousness", reverse: true },
    { qId: "q19", varName: "ipip_n4_r", text: "Seldom feel blue.", subscale: "Neuroticism", reverse: true },
    { qId: "q20", varName: "ipip_o4_r", text: "Do not have a good imagination.", subscale: "Openness / Intellect", reverse: true }
  ];

  const miniIpipQuestions = miniIpipQuestionsRaw.map((q, idx) => ({
    id: q.qId,
    variableName: q.varName,
    title: q.text,
    type: "single_choice" as const,
    required: true,
    order: idx + 1,
    options: likert5Options,
    subscale: q.subscale,
    isReverseCoded: q.reverse,
    coding: {
      variableLabel: `${q.subscale} item (${q.varName})`
    }
  }));

  const miniIpipSections = [
    {
      id: "sec-mini-ipip-1",
      title: "Behavioral Baseline",
      description: "Describe yourself as you generally are now, not as you wish to be in the future. Describe yourself as you honestly see yourself, in relation to other people you know of the same sex and roughly your same age.",
      order: 1,
      questions: miniIpipQuestions
    }
  ];

  const miniIpipSettings = {
    shortCode: "MINI-IPIP-20",
    category: "Personality & Individual Differences",
    language: "English (en-US)",
    defaultLanguage: "en-US",
    targetPopulation: "General adult & student populations (16+)",
    estimatedCompletionTimeMinutes: 4,
    citation: "Donnellan, M. B., Oswald, F. L., Baird, B. M., & Lucas, R. E. (2006). The Mini-IPIP scales: Tiny-yet-effective measures of the Big Five factors of personality. Psychological Assessment, 18(2), 192–203.",
    license: "Public Domain (International Personality Item Pool - ipip.ori.org)",
    instructions: "Describe yourself as you generally are now, not as you wish to be in the future. Describe yourself as you honestly see yourself, in relation to other people you know of the same sex and roughly your same age.",
    showProgressIndicator: true,
    showQuestionNumbers: true,
    presentationMode: "one_at_a_time" as const,
    randomizeQuestionOrder: false,
    randomizeOptionOrder: false,
    allowResponseEditing: false,
    allowSaveAndResume: true,
    isAnonymous: false,
    requiresAuthentication: false
  };

  const miniIpipSubscales = [
    { id: "sub-extraversion", name: "Extraversion", description: "Sociability, assertiveness, and energetic engagement", questionIds: ["q1", "q6", "q11", "q16"], variableNames: ["ipip_e1", "ipip_e2_r", "ipip_e3", "ipip_e4_r"], reverseCodedVariables: ["ipip_e2_r", "ipip_e4_r"] },
    { id: "sub-agreeableness", name: "Agreeableness", description: "Empathy, cooperation, and concern for others", questionIds: ["q2", "q7", "q12", "q17"], variableNames: ["ipip_a1", "ipip_a2_r", "ipip_a3", "ipip_a4_r"], reverseCodedVariables: ["ipip_a2_r", "ipip_a4_r"] },
    { id: "sub-conscientiousness", name: "Conscientiousness", description: "Orderliness, task completion, and reliability", questionIds: ["q3", "q8", "q13", "q18"], variableNames: ["ipip_c1", "ipip_c2_r", "ipip_c3", "ipip_c4_r"], reverseCodedVariables: ["ipip_c2_r", "ipip_c4_r"] },
    { id: "sub-neuroticism", name: "Neuroticism", description: "Emotional instability and stress reactivity", questionIds: ["q4", "q9", "q14", "q19"], variableNames: ["ipip_n1", "ipip_n2_r", "ipip_n3", "ipip_n4_r"], reverseCodedVariables: ["ipip_n2_r", "ipip_n4_r"] },
    { id: "sub-openness", name: "Openness / Intellect", description: "Imagination, cognitive curiosity, and interest in abstract ideas", questionIds: ["q5", "q10", "q15", "q20"], variableNames: ["ipip_o1", "ipip_o2_r", "ipip_o3_r", "ipip_o4_r"], reverseCodedVariables: ["ipip_o2_r", "ipip_o3_r", "ipip_o4_r"] }
  ];

  const miniIpipConfig = {
    id: miniIpipId,
    title: "Mini-IPIP 20-Item Big Five Personality Scale",
    description: "A brief, psychometrically validated 20-item short form derived from Goldberg's International Personality Item Pool (IPIP) measuring the Big Five personality domains.",
    sections: miniIpipSections,
    settings: miniIpipSettings
  };

  saveOrUpdateInstrument(miniIpipId, projectId, miniIpipConfig.title, miniIpipConfig.description, JSON.stringify(miniIpipConfig), now);
  saveOrUpdateVersion(miniIpipVersionId, miniIpipId, 1, miniIpipConfig.title, miniIpipConfig.description, JSON.stringify({ sections: miniIpipSections, settings: miniIpipSettings }), JSON.stringify(miniIpipSubscales), "[]", now, userId);

  // 2. DIRTY DOZEN 12
  const dd12Id = "i-dirty-dozen-12";
  const dd12VersionId = "iv-i-dirty-dozen-12-v1";
  const dd12QuestionsRaw = [
    { qId: "q1", varName: "dt_mach_1", text: "I tend to manipulate people to get what I want.", subscale: "Machiavellianism", reverse: false },
    { qId: "q2", varName: "dt_mach_2", text: "I have used deceit or lying to get my way.", subscale: "Machiavellianism", reverse: false },
    { qId: "q3", varName: "dt_mach_3", text: "I have used flattery to get my way.", subscale: "Machiavellianism", reverse: false },
    { qId: "q4", varName: "dt_mach_4", text: "I tend to exploit others towards my own end.", subscale: "Machiavellianism", reverse: false },
    { qId: "q5", varName: "dt_psyc_1", text: "I tend to lack remorse.", subscale: "Psychopathy", reverse: false },
    { qId: "q6", varName: "dt_psyc_2", text: "I tend to not be too concerned with morality or the morality of my actions.", subscale: "Psychopathy", reverse: false },
    { qId: "q7", varName: "dt_psyc_3", text: "I tend to be callous or insensitive.", subscale: "Psychopathy", reverse: false },
    { qId: "q8", varName: "dt_psyc_4", text: "I tend to be cynical.", subscale: "Psychopathy", reverse: false },
    { qId: "q9", varName: "dt_narc_1", text: "I tend to want others to admire me.", subscale: "Narcissism", reverse: false },
    { qId: "q10", varName: "dt_narc_2", text: "I tend to want others to pay attention to me.", subscale: "Narcissism", reverse: false },
    { qId: "q11", varName: "dt_narc_3", text: "I tend to seek prestige or status.", subscale: "Narcissism", reverse: false },
    { qId: "q12", varName: "dt_narc_4", text: "I tend to expect special favors from others.", subscale: "Narcissism", reverse: false }
  ];

  const dd12Questions = dd12QuestionsRaw.map((q, idx) => ({
    id: q.qId,
    variableName: q.varName,
    title: q.text,
    type: "single_choice" as const,
    required: true,
    order: idx + 1,
    options: dirtyDozenOptions,
    subscale: q.subscale,
    isReverseCoded: q.reverse,
    coding: {
      variableLabel: `${q.subscale} item (${q.varName})`
    }
  }));

  const dd12Sections = [
    {
      id: "sec-dd12-1",
      title: "Interpersonal Orientations",
      description: "Please indicate the extent to which you agree or disagree with the following statements regarding your general behavior in social and personal interactions.",
      order: 1,
      questions: dd12Questions
    }
  ];

  const dd12Settings = {
    shortCode: "DIRTY-DOZEN-12",
    category: "Dark Personality & Social Behavior",
    language: "English (en-US)",
    defaultLanguage: "en-US",
    targetPopulation: "Adults (18+)",
    estimatedCompletionTimeMinutes: 3,
    citation: "Jonason, P. K., & Webster, G. D. (2010). The Dirty Dozen: A concise measure of the Dark Triad. Psychological Assessment, 22(2), 420–432.",
    license: "Open Access for Academic & Non-Commercial Research Use.",
    instructions: "Please indicate the extent to which you agree or disagree with the following statements regarding your general behavior in social and personal interactions.",
    showProgressIndicator: true,
    showQuestionNumbers: true,
    presentationMode: "one_at_a_time" as const,
    randomizeQuestionOrder: false,
    randomizeOptionOrder: false,
    allowResponseEditing: false,
    allowSaveAndResume: true,
    isAnonymous: false,
    requiresAuthentication: false
  };

  const dd12Subscales = [
    { id: "sub-machiavellianism", name: "Machiavellianism", description: "Strategic manipulation, deceitfulness, and instrumental self-interest", questionIds: ["q1", "q2", "q3", "q4"], variableNames: ["dt_mach_1", "dt_mach_2", "dt_mach_3", "dt_mach_4"], reverseCodedVariables: [] },
    { id: "sub-psychopathy", name: "Psychopathy", description: "Lack of remorse, callousness, and amoral cynicism", questionIds: ["q5", "q6", "q7", "q8"], variableNames: ["dt_psyc_1", "dt_psyc_2", "dt_psyc_3", "dt_psyc_4"], reverseCodedVariables: [] },
    { id: "sub-narcissism", name: "Narcissism", description: "Egoistic admiration seeking, entitlement, and prestige drive", questionIds: ["q9", "q10", "q11", "q12"], variableNames: ["dt_narc_1", "dt_narc_2", "dt_narc_3", "dt_narc_4"], reverseCodedVariables: [] }
  ];

  const dd12Config = {
    id: dd12Id,
    title: "The Dirty Dozen Dark Triad Scale",
    description: "A concise 12-item self-report instrument designed to efficiently measure the three sub-clinical dark personality traits: Machiavellianism, Psychopathy, and Narcissism.",
    sections: dd12Sections,
    settings: dd12Settings
  };

  saveOrUpdateInstrument(dd12Id, projectId, dd12Config.title, dd12Config.description, JSON.stringify(dd12Config), now);
  saveOrUpdateVersion(dd12VersionId, dd12Id, 1, dd12Config.title, dd12Config.description, JSON.stringify({ sections: dd12Sections, settings: dd12Settings }), JSON.stringify(dd12Subscales), "[]", now, userId);

  // 3. CORE SELF-EVALUATIONS SCALE (CSES)
  const csesId = "i-cses-12";
  const csesVersionId = "iv-i-cses-12-v1";
  const csesQuestionsRaw = [
    { qId: "q1", varName: "cses_1", text: "I am confident I get the success I deserve in life.", subscale: "Core Self-Evaluation", reverse: false },
    { qId: "q2", varName: "cses_2_r", text: "Sometimes I feel depressed.", subscale: "Core Self-Evaluation", reverse: true },
    { qId: "q3", varName: "cses_3", text: "When I try, I generally succeed.", subscale: "Core Self-Evaluation", reverse: false },
    { qId: "q4", varName: "cses_4_r", text: "Sometimes when I fail I feel worthless.", subscale: "Core Self-Evaluation", reverse: true },
    { qId: "q5", varName: "cses_5", text: "I complete tasks successfully.", subscale: "Core Self-Evaluation", reverse: false },
    { qId: "q6", varName: "cses_6_r", text: "Sometimes, I do not feel in control of my work.", subscale: "Core Self-Evaluation", reverse: true },
    { qId: "q7", varName: "cses_7", text: "Overall, I am satisfied with myself.", subscale: "Core Self-Evaluation", reverse: false },
    { qId: "q8", varName: "cses_8_r", text: "I am filled with doubts about my competence.", subscale: "Core Self-Evaluation", reverse: true },
    { qId: "q9", varName: "cses_9", text: "I determine what will happen in my life.", subscale: "Core Self-Evaluation", reverse: false },
    { qId: "q10", varName: "cses_10_r", text: "I do not feel in control of my success in my career.", subscale: "Core Self-Evaluation", reverse: true },
    { qId: "q11", varName: "cses_11", text: "I am capable of coping with most of my problems.", subscale: "Core Self-Evaluation", reverse: false },
    { qId: "q12", varName: "cses_12_r", text: "There are times when things look pretty bleak and hopeless to me.", subscale: "Core Self-Evaluation", reverse: true }
  ];

  const csesQuestions = csesQuestionsRaw.map((q, idx) => ({
    id: q.qId,
    variableName: q.varName,
    title: q.text,
    type: "single_choice" as const,
    required: true,
    order: idx + 1,
    options: csesOptions,
    subscale: q.subscale,
    isReverseCoded: q.reverse,
    coding: {
      variableLabel: `${q.subscale} item (${q.varName})`
    }
  }));

  const csesSections = [
    {
      id: "sec-cses-1",
      title: "General Self-Evaluation",
      description: "For each statement below, please indicate your level of agreement or disagreement regarding how you feel about yourself in general.",
      order: 1,
      questions: csesQuestions
    }
  ];

  const csesSettings = {
    shortCode: "CSES-12",
    category: "Self-Concept & Cognitive Personality",
    language: "English (en-US)",
    defaultLanguage: "en-US",
    targetPopulation: "University students, adults, and organizational samples",
    estimatedCompletionTimeMinutes: 3,
    citation: "Judge, T. A., Erez, A., Bono, J. E., & Thoresen, C. J. (2003). The Core Self-Evaluations Scale: Development of a measure. Personnel Psychology, 56(2), 303–331.",
    license: "Public Domain / Open Research Access",
    instructions: "For each statement below, please indicate your level of agreement or disagreement regarding how you feel about yourself in general.",
    showProgressIndicator: true,
    showQuestionNumbers: true,
    presentationMode: "one_at_a_time" as const,
    randomizeQuestionOrder: false,
    randomizeOptionOrder: false,
    allowResponseEditing: false,
    allowSaveAndResume: true,
    isAnonymous: false,
    requiresAuthentication: false
  };

  const csesSubscales = [
    { id: "sub-cses-main", name: "Core Self-Evaluation", description: "Integrative evaluative self-concept spanning self-esteem, self-efficacy, locus of control, and emotional stability", questionIds: ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12"], variableNames: ["cses_1", "cses_2_r", "cses_3", "cses_4_r", "cses_5", "cses_6_r", "cses_7", "cses_8_r", "cses_9", "cses_10_r", "cses_11", "cses_12_r"], reverseCodedVariables: ["cses_2_r", "cses_4_r", "cses_6_r", "cses_8_r", "cses_10_r", "cses_12_r"] }
  ];

  const csesConfig = {
    id: csesId,
    title: "Core Self-Evaluations Scale (CSES)",
    description: "A 12-item integrative scale assessing a person's fundamental, subconscious evaluations about themselves, integrating self-esteem, generalized self-efficacy, locus of control, and emotional stability.",
    sections: csesSections,
    settings: csesSettings
  };

  saveOrUpdateInstrument(csesId, projectId, csesConfig.title, csesConfig.description, JSON.stringify(csesConfig), now);
  saveOrUpdateVersion(csesVersionId, csesId, 1, csesConfig.title, csesConfig.description, JSON.stringify({ sections: csesSections, settings: csesSettings }), JSON.stringify(csesSubscales), "[]", now, userId);

  console.log("Successfully seeded/verified 3 personality questionnaires into Assessment Library database.");
}

function saveOrUpdateInstrument(id: string, projectId: string, title: string, description: string, configJson: string, now: string): void {
  const existing = DatabaseAdapter.get("SELECT * FROM research_instruments WHERE id = ?", id) as any;
  if (!existing) {
    DatabaseAdapter.run(
      `INSERT INTO research_instruments (id, project_id, title, description, status, config, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'published', ?, ?, ?)`,
      id, projectId, title, description, configJson, now, now
    );
  } else {
    DatabaseAdapter.run(
      `UPDATE research_instruments
       SET project_id = ?, title = ?, description = ?, status = 'published', config = ?, updated_at = ?
       WHERE id = ?`,
      projectId, title, description, configJson, now, id
    );
  }
}

function saveOrUpdateVersion(versionId: string, instrumentId: string, versionNum: number, title: string, description: string, questionsJson: string, subscalesJson: string, scoreRangesJson: string, now: string, userId: string): void {
  const existing = DatabaseAdapter.get("SELECT * FROM instrument_versions WHERE id = ?", versionId) as any;
  if (!existing) {
    DatabaseAdapter.run(
      `INSERT INTO instrument_versions (id, instrument_id, version, title, description, questions, subscales, score_ranges, published_at, published_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      versionId, instrumentId, versionNum, title, description, questionsJson, subscalesJson, scoreRangesJson, now, userId
    );
  } else {
    DatabaseAdapter.run(
      `UPDATE instrument_versions
       SET title = ?, description = ?, questions = ?, subscales = ?, score_ranges = ?
       WHERE id = ?`,
      title, description, questionsJson, subscalesJson, scoreRangesJson, versionId
    );
  }
}
