export interface ProfileAssessmentQuestion {
  id: string;
  text: string;
  options: { label: string; score: number }[];
}

export interface ProfileAssessmentDefinition {
  id: string; // e.g. 'phq9'
  title: string;
  abbreviation: string;
  description: string;
  questions: ProfileAssessmentQuestion[];
  scoreRanges: { min: number; max: number; label: string; severity: string; color: string; advice: string }[];
  subscales?: { id: string; name: string; questionIds: string[] }[];
  calculateResult: (answers: Record<string, number>) => {
    score: number;
    maxPossible: number;
    matchedBand: { label: string; severity: string; color: string; advice: string };
    subscaleScores?: Record<string, number>;
  };
}

export const PROFILE_ASSESSMENT_CATALOG: ProfileAssessmentDefinition[] = [
  // 1. PHQ-9 (Patient Health Questionnaire 9)
  {
    id: 'phq9',
    title: 'Patient Health Questionnaire 9 (PHQ-9)',
    abbreviation: 'PHQ-9',
    description: 'Standard 9-item screening tool for depressive symptoms over the past 2 weeks.',
    questions: [
      { id: 'phq-q1', text: 'Little interest or pleasure in doing things', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q2', text: 'Feeling down, depressed, or hopeless', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q3', text: 'Trouble falling or staying asleep, or sleeping too much', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q4', text: 'Feeling tired or having little energy', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q5', text: 'Poor appetite or overeating', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q6', text: 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q7', text: 'Trouble concentrating on things, such as reading the newspaper or watching television', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q8', text: 'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'phq-q9', text: 'Thoughts that you would be better off dead or of hurting yourself in some way', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] }
    ],
    scoreRanges: [
      { min: 0, max: 4, label: 'Minimal / No Depression', severity: 'minimal', color: 'emerald', advice: 'No significant depressive symptoms reported.' },
      { min: 5, max: 9, label: 'Mild Depression', severity: 'mild', color: 'teal', advice: 'Sub-clinical mild depressive symptoms. Watchful waiting suggested.' },
      { min: 10, max: 14, label: 'Moderate Depression', severity: 'moderate', color: 'amber', advice: 'Moderate depressive symptoms. Clinical evaluation recommended.' },
      { min: 15, max: 19, label: 'Moderately Severe Depression', severity: 'elevated', color: 'orange', advice: 'Significant depressive elevation. Professional treatment advised.' },
      { min: 20, max: 27, label: 'Severe Depression', severity: 'severe', color: 'rose', advice: 'Severe depressive elevation. Immediate clinical care recommended.' }
    ],
    calculateResult: (answers) => {
      let score = 0;
      Object.values(answers).forEach(val => {
        score += (val || 0);
      });
      const matched = PHQ9_SCORE_RANGES.find(r => score >= r.min && score <= r.max) || PHQ9_SCORE_RANGES[0];
      return { score, maxPossible: 27, matchedBand: matched };
    }
  },

  // 2. GAD-7 (Generalized Anxiety Disorder 7)
  {
    id: 'gad7',
    title: 'Generalized Anxiety Disorder 7 (GAD-7)',
    abbreviation: 'GAD-7',
    description: 'Validated 7-item screening tool measuring severity of generalized anxiety symptoms over past 2 weeks.',
    questions: [
      { id: 'gad-q1', text: 'Feeling nervous, anxious, or on edge', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'gad-q2', text: 'Not being able to stop or control worrying', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'gad-q3', text: 'Worrying too much about different things', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'gad-q4', text: 'Trouble relaxing', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'gad-q5', text: 'Being so restless that it is hard to sit still', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'gad-q6', text: 'Becoming easily annoyed or irritable', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] },
      { id: 'gad-q7', text: 'Feeling afraid, as if something awful might happen', options: [{ label: 'Not at all', score: 0 }, { label: 'Several days', score: 1 }, { label: 'More than half the days', score: 2 }, { label: 'Nearly every day', score: 3 }] }
    ],
    scoreRanges: [
      { min: 0, max: 4, label: 'Minimal Anxiety', severity: 'minimal', color: 'emerald', advice: 'Minimal general anxiety symptoms.' },
      { min: 5, max: 9, label: 'Mild Anxiety', severity: 'mild', color: 'teal', advice: 'Mild anxiety symptoms. Stress management recommended.' },
      { min: 10, max: 14, label: 'Moderate Anxiety', severity: 'moderate', color: 'amber', advice: 'Moderate anxiety. Counseling/clinical review recommended.' },
      { min: 15, max: 21, label: 'Severe Anxiety', severity: 'severe', color: 'rose', advice: 'Severe anxiety elevation. Professional treatment advised.' }
    ],
    calculateResult: (answers) => {
      let score = 0;
      Object.values(answers).forEach(val => {
        score += (val || 0);
      });
      const matched = GAD7_SCORE_RANGES.find(r => score >= r.min && score <= r.max) || GAD7_SCORE_RANGES[0];
      return { score, maxPossible: 21, matchedBand: matched };
    }
  },

  // 3. WHO-5 (Well-Being Index)
  {
    id: 'who5',
    title: 'WHO-5 Well-Being Index',
    abbreviation: 'WHO-5',
    description: 'Brief 5-item scale assessing subjective psychological well-being over the past 2 weeks.',
    questions: [
      { id: 'who-q1', text: 'I have felt cheerful and in good spirits', options: [{ label: 'At no time', score: 0 }, { label: 'Some of the time', score: 1 }, { label: 'Less than half the time', score: 2 }, { label: 'More than half the time', score: 3 }, { label: 'Most of the time', score: 4 }, { label: 'All of the time', score: 5 }] },
      { id: 'who-q2', text: 'I have felt calm and relaxed', options: [{ label: 'At no time', score: 0 }, { label: 'Some of the time', score: 1 }, { label: 'Less than half the time', score: 2 }, { label: 'More than half the time', score: 3 }, { label: 'Most of the time', score: 4 }, { label: 'All of the time', score: 5 }] },
      { id: 'who-q3', text: 'I have felt active and vigorous', options: [{ label: 'At no time', score: 0 }, { label: 'Some of the time', score: 1 }, { label: 'Less than half the time', score: 2 }, { label: 'More than half the time', score: 3 }, { label: 'Most of the time', score: 4 }, { label: 'All of the time', score: 5 }] },
      { id: 'who-q4', text: 'I woke up feeling fresh and rested', options: [{ label: 'At no time', score: 0 }, { label: 'Some of the time', score: 1 }, { label: 'Less than half the time', score: 2 }, { label: 'More than half the time', score: 3 }, { label: 'Most of the time', score: 4 }, { label: 'All of the time', score: 5 }] },
      { id: 'who-q5', text: 'My daily life has been filled with things that interest me', options: [{ label: 'At no time', score: 0 }, { label: 'Some of the time', score: 1 }, { label: 'Less than half the time', score: 2 }, { label: 'More than half the time', score: 3 }, { label: 'Most of the time', score: 4 }, { label: 'All of the time', score: 5 }] }
    ],
    scoreRanges: [
      { min: 0, max: 50, label: 'Reduced Well-Being', severity: 'low', color: 'rose', advice: 'Indicates low well-being. Depression screening advised.' },
      { min: 51, max: 75, label: 'Moderate Well-Being', severity: 'moderate', color: 'amber', advice: 'Satisfactory well-being with potential for optimization.' },
      { min: 76, max: 100, label: 'High Well-Being', severity: 'high', color: 'emerald', advice: 'Excellent subjective psychological well-being.' }
    ],
    calculateResult: (answers) => {
      let rawScore = 0;
      Object.values(answers).forEach(val => { rawScore += (val || 0); });
      const scorePercentage = rawScore * 4; // Raw sum (0-25) x 4 = 0-100%
      const matched = WHO5_SCORE_RANGES.find(r => scorePercentage >= r.min && scorePercentage <= r.max) || WHO5_SCORE_RANGES[0];
      return { score: scorePercentage, maxPossible: 100, matchedBand: matched };
    }
  },

  // 4. PSS-10 (Perceived Stress Scale 10)
  {
    id: 'pss10',
    title: 'Perceived Stress Scale 10 (PSS-10)',
    abbreviation: 'PSS-10',
    description: 'Widely used classic instrument for measuring perception of stress over the last month.',
    questions: [
      { id: 'pss-q1', text: 'In the last month, how often have you been upset because of something that happened unexpectedly?', options: [{ label: 'Never', score: 0 }, { label: 'Almost never', score: 1 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 3 }, { label: 'Very often', score: 4 }] },
      { id: 'pss-q2', text: 'In the last month, how often have you felt that you were unable to control important things in your life?', options: [{ label: 'Never', score: 0 }, { label: 'Almost never', score: 1 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 3 }, { label: 'Very often', score: 4 }] },
      { id: 'pss-q3', text: 'In the last month, how often have you felt nervous and "stressed"?', options: [{ label: 'Never', score: 0 }, { label: 'Almost never', score: 1 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 3 }, { label: 'Very often', score: 4 }] },
      { id: 'pss-q4', text: 'In the last month, how often have you felt confident about your ability to handle your personal problems?', options: [{ label: 'Never', score: 4 }, { label: 'Almost never', score: 3 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 1 }, { label: 'Very often', score: 0 }] }, // Reverse coded
      { id: 'pss-q5', text: 'In the last month, how often have you felt that things were going your way?', options: [{ label: 'Never', score: 4 }, { label: 'Almost never', score: 3 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 1 }, { label: 'Very often', score: 0 }] }, // Reverse coded
      { id: 'pss-q6', text: 'In the last month, how often have you found that you could not cope with all the things that you had to do?', options: [{ label: 'Never', score: 0 }, { label: 'Almost never', score: 1 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 3 }, { label: 'Very often', score: 4 }] },
      { id: 'pss-q7', text: 'In the last month, how often have you been able to control irritations in your life?', options: [{ label: 'Never', score: 4 }, { label: 'Almost never', score: 3 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 1 }, { label: 'Very often', score: 0 }] }, // Reverse coded
      { id: 'pss-q8', text: 'In the last month, how often have you felt that you were on top of things?', options: [{ label: 'Never', score: 4 }, { label: 'Almost never', score: 3 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 1 }, { label: 'Very often', score: 0 }] }, // Reverse coded
      { id: 'pss-q9', text: 'In the last month, how often have you been angered because of things that were outside of your control?', options: [{ label: 'Never', score: 0 }, { label: 'Almost never', score: 1 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 3 }, { label: 'Very often', score: 4 }] },
      { id: 'pss-q10', text: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?', options: [{ label: 'Never', score: 0 }, { label: 'Almost never', score: 1 }, { label: 'Sometimes', score: 2 }, { label: 'Fairly often', score: 3 }, { label: 'Very often', score: 4 }] }
    ],
    scoreRanges: [
      { min: 0, max: 13, label: 'Low Perceived Stress', severity: 'low', color: 'emerald', advice: 'Perceived stress levels are well-managed.' },
      { min: 14, max: 26, label: 'Moderate Perceived Stress', severity: 'moderate', color: 'amber', advice: 'Moderate stress levels. Resilience techniques recommended.' },
      { min: 27, max: 40, label: 'High Perceived Stress', severity: 'high', color: 'rose', advice: 'High perceived stress. Targeted stress reduction strategies advised.' }
    ],
    calculateResult: (answers) => {
      let score = 0;
      Object.values(answers).forEach(val => { score += (val || 0); });
      const matched = PSS10_SCORE_RANGES.find(r => score >= r.min && score <= r.max) || PSS10_SCORE_RANGES[0];
      return { score, maxPossible: 40, matchedBand: matched };
    }
  },

  // 5. Big Five Personality Traits (Mini-IPIP 20)
  {
    id: 'bigfive',
    title: 'Big Five Personality Traits (Mini-IPIP 20)',
    abbreviation: 'Big Five',
    description: 'Validated 20-item scale assessing Extraversion, Agreeableness, Conscientiousness, Neuroticism, and Openness.',
    subscales: [
      { id: 'extraversion', name: 'Extraversion', questionIds: ['bf-q1', 'bf-q6', 'bf-q11', 'bf-q16'] },
      { id: 'agreeableness', name: 'Agreeableness', questionIds: ['bf-q2', 'bf-q7', 'bf-q12', 'bf-q17'] },
      { id: 'conscientiousness', name: 'Conscientiousness', questionIds: ['bf-q3', 'bf-q8', 'bf-q13', 'bf-q18'] },
      { id: 'neuroticism', name: 'Neuroticism / Emotional Stability', questionIds: ['bf-q4', 'bf-q9', 'bf-q14', 'bf-q19'] },
      { id: 'openness', name: 'Openness to Experience', questionIds: ['bf-q5', 'bf-q10', 'bf-q15', 'bf-q20'] }
    ],
    questions: [
      { id: 'bf-q1', text: 'Am the life of the party (Extraversion)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q2', text: 'Sympathize with others’ feelings (Agreeableness)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q3', text: 'Get chores done right away (Conscientiousness)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q4', text: 'Have frequent mood swings (Neuroticism)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q5', text: 'Have a vivid imagination (Openness)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q6', text: 'Don’t talk a lot (Extraversion - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q7', text: 'Am not interested in other people’s problems (Agreeableness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q8', text: 'Often forget to put things back in their proper place (Conscientiousness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q9', text: 'Am relaxed most of the time (Neuroticism - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q10', text: 'Am not interested in abstract ideas (Openness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q11', text: 'Talk to a lot of different people at parties (Extraversion)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q12', text: 'Feel others’ emotions (Agreeableness)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q13', text: 'Like order (Conscientiousness)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q14', text: 'Get upset easily (Neuroticism)', options: [{ label: 'Very Inaccurate', score: 1 }, { label: 'Moderately Inaccurate', score: 2 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 4 }, { label: 'Very Accurate', score: 5 }] },
      { id: 'bf-q15', text: 'Have difficulty understanding abstract ideas (Openness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q16', text: 'Keep in the background (Extraversion - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q17', text: 'Am not really interested in others (Agreeableness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q18', text: 'Make a mess of things (Conscientiousness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q19', text: 'Seldom feel blue (Neuroticism - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] },
      { id: 'bf-q20', text: 'Do not have a good imagination (Openness - Reverse)', options: [{ label: 'Very Inaccurate', score: 5 }, { label: 'Moderately Inaccurate', score: 4 }, { label: 'Neither', score: 3 }, { label: 'Moderately Accurate', score: 2 }, { label: 'Very Accurate', score: 1 }] }
    ],
    scoreRanges: [
      { min: 20, max: 100, label: 'Balanced Personality Profile', severity: 'normal', color: 'indigo', advice: 'Multi-factor profile established across 5 core personality dimensions.' }
    ],
    calculateResult: (answers) => {
      let totalScore = 0;
      const subscaleScores: Record<string, number> = {
        extraversion: 0,
        agreeableness: 0,
        conscientiousness: 0,
        neuroticism: 0,
        openness: 0
      };

      const map: Record<string, string> = {
        'bf-q1': 'extraversion', 'bf-q6': 'extraversion', 'bf-q11': 'extraversion', 'bf-q16': 'extraversion',
        'bf-q2': 'agreeableness', 'bf-q7': 'agreeableness', 'bf-q12': 'agreeableness', 'bf-q17': 'agreeableness',
        'bf-q3': 'conscientiousness', 'bf-q8': 'conscientiousness', 'bf-q13': 'conscientiousness', 'bf-q18': 'conscientiousness',
        'bf-q4': 'neuroticism', 'bf-q9': 'neuroticism', 'bf-q14': 'neuroticism', 'bf-q19': 'neuroticism',
        'bf-q5': 'openness', 'bf-q10': 'openness', 'bf-q15': 'openness', 'bf-q20': 'openness'
      };

      Object.entries(answers).forEach(([qId, scoreVal]) => {
        const val = scoreVal || 0;
        totalScore += val;
        const sub = map[qId];
        if (sub) {
          subscaleScores[sub] = (subscaleScores[sub] || 0) + val;
        }
      });

      return {
        score: totalScore,
        maxPossible: 100,
        matchedBand: BIGFIVE_SCORE_RANGES[0],
        subscaleScores
      };
    }
  }
];

const PHQ9_SCORE_RANGES = PROFILE_ASSESSMENT_CATALOG[0].scoreRanges;
const GAD7_SCORE_RANGES = PROFILE_ASSESSMENT_CATALOG[1].scoreRanges;
const WHO5_SCORE_RANGES = PROFILE_ASSESSMENT_CATALOG[2].scoreRanges;
const PSS10_SCORE_RANGES = PROFILE_ASSESSMENT_CATALOG[3].scoreRanges;
const BIGFIVE_SCORE_RANGES = PROFILE_ASSESSMENT_CATALOG[4].scoreRanges;
