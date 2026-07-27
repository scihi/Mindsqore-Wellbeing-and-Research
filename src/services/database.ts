import { Category, Questionnaire, AuditLog, SessionResult, User, ProfileDomain, ProfileMetricOutput, InterpretationRule } from '../types';

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-mood', name: 'Mood & Affect', description: 'Evaluations focused on emotional patterns, energy levels, and general affect.' },
  { id: 'cat-stress', name: 'Stress & Resilience', description: 'Measures of stress levels, coping mechanisms, and recovery rates.' },
  { id: 'cat-burnout', name: 'Work & Burnout', description: 'Screeners tailored to occupational fatigue, engagement, and work-life balance.' },
  { id: 'cat-personality', name: 'Personality & Individual Differences', description: 'Standardized measures of trait personality, dark triad, and core self-evaluations.' },
  { id: 'cat-addiction', name: 'Substance Use & Behavioral Addiction', description: 'Screeners for alcohol consumption, digital device usage, gaming, social media, and compulsive buying.' },
  { id: 'cat-aggression', name: 'Aggression & Behavioral Traits', description: 'Evaluations focused on reactive/proactive aggression, anger traits, relational aggression, and state irritability.' },
  { id: 'cat-positive', name: 'Positive Psychology & Human Flourishing', description: 'Assessments measuring grit, life satisfaction, flourishing, meaning, and subjective happiness.' },
  { id: 'cat-eastern', name: 'Indian & Eastern Psychology Constructs', description: 'Assessments measuring non-attachment, mindful awareness, self-compassion, equanimity, and steady wisdom.' },
  { id: 'cat-health', name: 'Health & Behavioral Interfaces', description: 'Screeners for insomnia severity, somatic symptom burden, health anxiety, physical fatigue, and pain catastrophizing.' },
  { id: 'cat-trauma', name: 'Trauma & Posttraumatic Stress', description: 'Gold-standard assessments for posttraumatic stress, trauma exposure, and intrusion/avoidance symptoms.' },
  { id: 'cat-anxiety', name: 'Clinical Anxiety & Personality Traits', description: 'Evaluations measuring state/trait anxiety, chronic worry, panic, and dispositional fearfulness.' },
  { id: 'cat-clinical', name: 'Clinical Screening & Psychological Distress', description: 'Gold-standard symptom checklists, multi-dimension clinical screeners, and psychological distress measures.' }
];

export const INITIAL_QUESTIONNAIRES: Questionnaire[] = [
{
    id: 'q-nphobia',
    title: 'Medical Injection Phobia Scale (MIPS)',
    description: 'A brief, highly validated screening tool for measuring severity levels of fear surrounding medical injections and needles.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'How fearful are you of having a blood test drawn from your arm?',
        type: 'likert',
        required: true,
        options: [
          { label: 'Not at all fearful', value: 'not_fearful', score: 0 },
          { label: 'Slightly fearful', value: 'slightly_fearful', score: 1 },
          { label: 'Moderately fearful', value: 'moderately_fearful', score: 2 },
          { label: 'Very fearful', value: 'very_fearful', score: 3 },
          { label: 'Extremely fearful', value: 'extremely_fearful', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'How fearful are you of receiving an injection (e.g., a vaccine) in your arm?',
        type: 'likert',
        required: true,
        options: [
          { label: 'Not at all fearful', value: 'not_fearful', score: 0 },
          { label: 'Slightly fearful', value: 'slightly_fearful', score: 1 },
          { label: 'Moderately fearful', value: 'moderately_fearful', score: 2 },
          { label: 'Very fearful', value: 'very_fearful', score: 3 },
          { label: 'Extremely fearful', value: 'extremely_fearful', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'How fearful are you of seeing someone else receive an injection?',
        type: 'likert',
        required: true,
        options: [
          { label: 'Not at all fearful', value: 'not_fearful', score: 0 },
          { label: 'Slightly fearful', value: 'slightly_fearful', score: 1 },
          { label: 'Moderately fearful', value: 'moderately_fearful', score: 2 },
          { label: 'Very fearful', value: 'very_fearful', score: 3 },
          { label: 'Extremely fearful', value: 'extremely_fearful', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'When you are anticipating an injection, how often do you experience physical symptoms like a racing heart, sweating, or dizziness?',
        type: 'likert',
        required: true,
        options: [
          { label: 'Never', value: 'never', score: 0 },
          { label: 'Rarely', value: 'rarely', score: 1 },
          { label: 'Sometimes', value: 'sometimes', score: 2 },
          { label: 'Often', value: 'often', score: 3 },
          { label: 'Almost Always', value: 'almost_always', score: 4 }
        ]
      }
    ],
    subscales: [],
    scoreRanges: [
      {
        min: 0,
        max: 4,
        label: 'Minimal Fear',
        message: 'You exhibit minimal to no significant fear of medical injections.',
        color: 'emerald',
        severity: 'low'
      },
      {
        min: 5,
        max: 9,
        label: 'Mild Fear',
        message: 'You exhibit mild fear, which is common and typically manageable during medical procedures.',
        color: 'yellow',
        severity: 'mild'
      },
      {
        min: 10,
        max: 13,
        label: 'Moderate Fear',
        message: 'You exhibit moderate fear. This may cause significant discomfort during medical procedures and could warrant some coping strategies.',
        color: 'amber',
        severity: 'moderate'
      },
      {
        min: 14,
        max: 16,
        label: 'Severe Fear',
        message: 'You exhibit severe fear of medical injections (needle phobia). This might interfere with receiving necessary medical care. Consulting a healthcare professional about strategies to manage this fear is recommended.',
        color: 'rose',
        severity: 'severe'
      }
    ]
  },
  {
    id: 'q-gad7',
    title: 'Generalized Anxiety Disorder 7-Item Scale (GAD-7)',
    description: 'A brief, highly validated screening tool for measuring severity levels of generalized anxiety symptoms over the past two weeks.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '3-5 min',
    questions: [
      {
        id: 'gad-q1',
        text: 'Feeling nervous, anxious, or on edge',
        type: 'likert',
        required: true,
        subscaleId: 'anx-cognitive',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      },
      {
        id: 'gad-q2',
        text: 'Not being able to stop or control worrying',
        type: 'likert',
        required: true,
        subscaleId: 'anx-cognitive',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      },
      {
        id: 'gad-q3',
        text: 'Worrying too much about different things',
        type: 'likert',
        required: true,
        subscaleId: 'anx-cognitive',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      },
      {
        id: 'gad-q4',
        text: 'Trouble relaxing',
        type: 'likert',
        required: true,
        subscaleId: 'anx-somatic',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      },
      {
        id: 'gad-q5',
        text: 'Being so restless that it is hard to sit still',
        type: 'likert',
        required: true,
        subscaleId: 'anx-somatic',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      },
      {
        id: 'gad-q6',
        text: 'Becoming easily annoyed or irritable',
        type: 'likert',
        required: true,
        subscaleId: 'anx-cognitive',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      },
      {
        id: 'gad-q7',
        text: 'Feeling afraid, as if something awful might happen',
        type: 'likert',
        required: true,
        subscaleId: 'anx-cognitive',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'Several days', value: '1', score: 1 },
          { label: 'More than half the days', value: '2', score: 2 },
          { label: 'Nearly every day', value: '3', score: 3 }
        ]
      }
    ],
    subscales: [
      { id: 'anx-cognitive', name: 'Cognitive/Emotional Anxiety', description: 'Assesses ruminative thoughts, persistent worry patterns, and irritability.' },
      { id: 'anx-somatic', name: 'Somatic/Physical Tension', description: 'Evaluates the physiological expressions of anxiety such as physical restlessness and standard motor tension.' }
    ],
    scoreRanges: [
      { min: 0, max: 4, label: 'Minimal Anxiety', color: 'emerald', severity: 'minimal', message: 'Your scores represent minimal levels of general anxiety. Continue maintaining your current well-being routines and check back if you experience changes.' },
      { min: 5, max: 9, label: 'Mild Anxiety', color: 'teal', severity: 'mild', message: 'You are experiencing mild anxiety symptoms. Practicing mindfulness, structured relaxation exercises, and physical activity may support stabilizing these levels.' },
      { min: 10, max: 14, label: 'Moderate Anxiety', color: 'amber', severity: 'moderate', message: 'Your score indicates moderate levels of anxiety. It is recommended to discuss these symptoms with a qualified professional or counselor to explore supportive strategies.' },
      { min: 15, max: 21, label: 'Severe Anxiety', color: 'rose', severity: 'severe', message: 'Your scores align with clinical thresholds for severe anxiety. We strongly encourage reaching out to a mental health professional, clinical therapist, or supportive primary physician for a comprehensive clinical assessment.' }
    ]
  },
  {
    id: 'q-brs',
    title: 'Brief Resilience Scale (BRS)',
    description: 'A reliable instrument for assessing the ability to bounce back or recover effectively from stress and challenging life situations.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '2-4 min',
    questions: [
      {
        id: 'brs-q1',
        text: 'I tend to bounce back quickly after hard times.',
        type: 'likert',
        required: true,
        reverseScored: false,
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'brs-q2',
        text: 'I have a hard time making it through stressful events.',
        type: 'likert',
        required: true,
        reverseScored: true, // Swaps scores: 1->5, 2->4, 3->3, 4->2, 5->1
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'brs-q3',
        text: 'It does not take me long to recover from a stressful event.',
        type: 'likert',
        required: true,
        reverseScored: false,
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'brs-q4',
        text: 'It is hard for me to snap back when something bad happens.',
        type: 'likert',
        required: true,
        reverseScored: true,
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'brs-q5',
        text: 'I usually come through difficult times with little trouble.',
        type: 'likert',
        required: true,
        reverseScored: false,
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'brs-q6',
        text: 'I tend to take a long time to get over set-backs in my life.',
        type: 'likert',
        required: true,
        reverseScored: true,
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [],
    scoreRanges: [
      { min: 6, max: 17, label: 'Low Resilience', color: 'rose', severity: 'low', message: 'You may find it difficult to bounce back after stressful episodes. Cultivating conscious coping frameworks, developing strong social supports, and finding self-compassion tools can assist you.' },
      { min: 18, max: 25, label: 'Normal Resilience', color: 'teal', severity: 'normal', message: 'Your resilience matches healthy baseline averages. You exhibit standard adaptability to life stress and demonstrate an active recovery mindset.' },
      { min: 26, max: 30, label: 'High Resilience', color: 'emerald', severity: 'high', message: 'Your scores indicate exceptionally high psychological resilience. You tend to rebound extremely fast and handle acute life hardships with outstanding inner resources.' }
    ]
  },
  {
    id: 'q-ext-demo',
    title: 'Extraversion-Introversion Index (Demo Scale)',
    description: 'A demo personality scale measuring social engagement levels and energy recharge styles. Designed for testing the composite assessment engine.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '2 min',
    questions: [
      {
        id: 'ext-q1',
        text: 'I feel energized when interacting with large groups of people.',
        type: 'likert',
        required: true,
        subscaleId: 'sub-social',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Frequently', value: '2', score: 2 },
          { label: 'Always', value: '3', score: 3 }
        ]
      },
      {
        id: 'ext-q2',
        text: 'I prefer spending quiet evenings alone over going to lively social events.',
        type: 'likert',
        required: true,
        reverseScored: true,
        subscaleId: 'sub-recharge',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Agree', value: '3', score: 3 },
          { label: 'Strongly Agree', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'sub-social', name: 'Social Engagement', description: 'Evaluates preference for outward-focused dynamic group experiences.' },
      { id: 'sub-recharge', name: 'Quiet Recharge', description: 'Measures preference for solitary restoration and reflective focus.' }
    ],
    scoreRanges: [
      { min: 1, max: 3, label: 'Introverted Profile (Demo)', color: 'teal', severity: 'introverted', message: 'You exhibit introverted preferences, finding depth in solitary deep tasks and small-group discussions.' },
      { min: 4, max: 5, label: 'Ambiverted Profile (Demo)', color: 'emerald', severity: 'ambiverted', message: 'You have a balanced ambiverted style, adjusting easily to collaborative meetings or solitary focus.' },
      { min: 6, max: 7, label: 'Extraverted Profile (Demo)', color: 'indigo', severity: 'extraverted', message: 'You exhibit strong outgoing extraverted tendencies, thriving in larger workshops and dynamic team settings.' }
    ]
  },
  {
    id: 'q-emores-demo',
    title: 'Emotional Resilience Indicator (Demo Scale)',
    description: 'A demo scale measuring stress vulnerability and coping agility. Configured as a part of the composite personality suite.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '2 min',
    questions: [
      {
        id: 'emo-q1',
        text: 'I am able to control my emotional reactions under pressure.',
        type: 'likert',
        required: true,
        subscaleId: 'sub-poise',
        options: [
          { label: 'Disagree', value: '0', score: 0 },
          { label: 'Neutral', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 }
        ]
      },
      {
        id: 'emo-q2',
        text: 'I easily get overwhelmed when plans change suddenly.',
        type: 'likert',
        required: true,
        reverseScored: true,
        subscaleId: 'sub-adaptability',
        options: [
          { label: 'Disagree', value: '0', score: 0 },
          { label: 'Neutral', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 }
        ]
      }
    ],
    subscales: [
      { id: 'sub-poise', name: 'Emotional Poise', description: 'Reflects structural calm and regulatory composure during crisis.' },
      { id: 'sub-adaptability', name: 'Situational Adaptability', description: 'Measures ease of mental pivots when environmental constraints alter.' }
    ],
    scoreRanges: [
      { min: 0, max: 1, label: 'Developing Resilience (Demo)', color: 'rose', severity: 'low', message: 'Your stress adaptability is in development. Stressors can overwhelm buffers rapidly.' },
      { min: 2, max: 3, label: 'Adaptive Resilience (Demo)', color: 'teal', severity: 'medium', message: 'You adapt well to standard situational shifts, holding healthy self-regulation.' },
      { min: 4, max: 4, label: 'Exceptional Resilience (Demo)', color: 'emerald', severity: 'high', message: 'You possess high-tier structural calm, absorbing volatile updates with immediate composure.' }
    ]
  },
  {
    id: 'q-bdi',
    title: "Beck's Depression Inventory (BDI-II)",
    description: "A 10-item clinically-modeled instrument for measuring the presence and severity of depressive symptomatology over the past two weeks.",
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '4-6 min',
    questions: [
      {
        id: 'bdi-q1',
        text: 'Sadness',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-cognitive',
        options: [
          { label: 'I do not feel sad.', value: '0', score: 0 },
          { label: 'I feel sad much of the time.', value: '1', score: 1 },
          { label: 'I am sad all the time.', value: '2', score: 2 },
          { label: 'I am so sad or unhappy that I can\'t stand it.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q2',
        text: 'Pessimism',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-cognitive',
        options: [
          { label: 'I am not discouraged about my future.', value: '0', score: 0 },
          { label: 'I feel discouraged about my future.', value: '1', score: 1 },
          { label: 'I feel I have nothing to look forward to.', value: '2', score: 2 },
          { label: 'I feel the future is hopeless and will only get worse.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q3',
        text: 'Past Failure',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-cognitive',
        options: [
          { label: 'I do not feel like a failure.', value: '0', score: 0 },
          { label: 'I feel I have failed more than the average person.', value: '1', score: 1 },
          { label: 'As I look back on my life, all I can see is a lot of failures.', value: '2', score: 2 },
          { label: 'I feel I am a total failure as a person.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q4',
        text: 'Loss of Pleasure',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-somatic',
        options: [
          { label: 'I get as much pleasure as I ever did from the things I enjoy.', value: '0', score: 0 },
          { label: 'I don\'t enjoy things as much as I used to.', value: '1', score: 1 },
          { label: 'I get very little pleasure from the things I used to enjoy.', value: '2', score: 2 },
          { label: 'I can\'t get any pleasure from the things I used to enjoy.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q5',
        text: 'Guilty Feelings',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-cognitive',
        options: [
          { label: 'I don\'t feel particularly guilty.', value: '0', score: 0 },
          { label: 'I feel guilty over a lot of things I have done or should have done.', value: '1', score: 1 },
          { label: 'I feel quite guilty most of the time.', value: '2', score: 2 },
          { label: 'I feel guilty all of the time.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q6',
        text: 'Self-Dislike',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-cognitive',
        options: [
          { label: 'I feel the same about myself as ever.', value: '0', score: 0 },
          { label: 'I have lost confidence in myself.', value: '1', score: 1 },
          { label: 'I am disappointed in myself.', value: '2', score: 2 },
          { label: 'I dislike myself.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q7',
        text: 'Self-Criticalness',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-cognitive',
        options: [
          { label: 'I don\'t criticize or blame myself more than usual.', value: '0', score: 0 },
          { label: 'I am more critical of myself than I used to be.', value: '1', score: 1 },
          { label: 'I criticize myself for all of my faults.', value: '2', score: 2 },
          { label: 'I blame myself for everything bad that happens.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q8',
        text: 'Crying',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-somatic',
        options: [
          { label: 'I don\'t cry any more than usual.', value: '0', score: 0 },
          { label: 'I cry more now than I used to.', value: '1', score: 1 },
          { label: 'I cry over every little thing.', value: '2', score: 2 },
          { label: 'I feel like crying, but I can\'t.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q9',
        text: 'Loss of Interest',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-somatic',
        options: [
          { label: 'I have not lost interest in other people or activities.', value: '0', score: 0 },
          { label: 'I am less interested in other people or things than used to be.', value: '1', score: 1 },
          { label: 'I have lost most of my interest in other people or things.', value: '2', score: 2 },
          { label: 'It\'s hard to get interested in anything.', value: '3', score: 3 }
        ]
      },
      {
        id: 'bdi-q10',
        text: 'Loss of Energy',
        type: 'likert',
        required: true,
        subscaleId: 'bdi-somatic',
        options: [
          { label: 'I have as much energy as ever.', value: '0', score: 0 },
          { label: 'I have less energy than I used to have.', value: '1', score: 1 },
          { label: 'I don\'t have enough energy to do very much.', value: '2', score: 2 },
          { label: 'I don\'t have enough energy to do anything.', value: '3', score: 3 }
        ]
      }
    ],
    subscales: [
      { id: 'bdi-cognitive', name: 'Cognitive Symptoms', description: 'Evaluates cognitive and emotional self-evaluation patterns.' },
      { id: 'bdi-somatic', name: 'Somatic Symptoms', description: 'Measures physical and biological manifestations of fatigue and mood.' }
    ],
    scoreRanges: [
      { min: 0, max: 6, label: 'Minimal Depression', color: 'emerald', severity: 'minimal', message: 'Your scores fall within the normal mood variations range. Continue monitoring your well-being periodically.' },
      { min: 7, max: 10, label: 'Mild Depression', color: 'teal', severity: 'mild', message: 'You are experiencing mild depressive symptoms. Lifestyle shifts, relaxation methods, or professional consultation may be useful.' },
      { min: 11, max: 16, label: 'Moderate Depression', color: 'amber', severity: 'moderate', message: 'Your score suggests moderate depressive symptoms. We recommend consulting with a therapist or mental health provider to discuss support.' },
      { min: 17, max: 30, label: 'Severe Depression', color: 'rose', severity: 'severe', message: 'Your scores indicate severe depressive symptoms. We strongly encourage you to seek a clinical evaluation from a qualified health professional.' }
    ]
  },
  {
    id: 'q-wms',
    title: 'Work Motivation Scale (WMS)',
    description: 'An advanced assessment measuring occupational drive, career alignment, and intrinsic vs. extrinsic professional motivators.',
    categoryId: 'cat-burnout',
    active: true,
    version: 1,
    estTime: '3-5 min',
    questions: [
      {
        id: 'wms-q1',
        text: 'I find my work tasks inherently interesting and engaging.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-intrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q2',
        text: 'I work hard primarily because I want to earn a high income.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-extrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q3',
        text: 'I feel a deep sense of personal accomplishment when I complete difficult projects.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-intrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q4',
        text: 'I put in extra effort mainly to receive recognition from management.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-extrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q5',
        text: 'The work I do aligns with my personal values and beliefs.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-intrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q6',
        text: 'I worry about what others would think of me if I didn\'t perform well.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-extrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q7',
        text: 'I feel energized and focused when tackling new challenges at work.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-intrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q8',
        text: 'I only do my job because it provides financial security.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-extrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q9',
        text: 'I take pride in refining my professional skills and mastery.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-intrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'wms-q10',
        text: 'I feel pressured by family or external expectations to succeed in my career.',
        type: 'likert',
        required: true,
        subscaleId: 'wms-extrinsic',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'wms-intrinsic', name: 'Intrinsic Motivation', description: 'Measures inner alignment, enjoyment, and curiosity-driven performance.' },
      { id: 'wms-extrinsic', name: 'Extrinsic Motivation', description: 'Evaluates status, compensation, external standards, and social approval drives.' }
    ],
    scoreRanges: [
      { min: 10, max: 24, label: 'Low Motivation', color: 'rose', severity: 'low', message: 'Your scores indicate standard apathy or potential disalignment with your current role. Consider re-evaluating core interests.' },
      { min: 25, max: 37, label: 'Moderate Motivation', color: 'teal', severity: 'moderate', message: 'You exhibit balanced work motivation, combining routine obligations with personal interest.' },
      { min: 38, max: 50, label: 'High Motivation', color: 'emerald', severity: 'high', message: 'You have very high motivation and deep alignment with your work. You are driven by both inner mastery and clear rewards.' }
    ]
  },
  {
    id: 'i-mini-ipip-20',
    title: 'Mini-IPIP 20-Item Big Five Personality Scale',
    description: 'A brief, psychometrically validated 20-item short form derived from Goldberg’s International Personality Item Pool (IPIP) measuring the Big Five personality domains.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '4 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 1, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'Am the life of the party.', type: 'likert', required: true, subscaleId: 'Extraversion', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q2', text: "Sympathize with others' feelings.", type: 'likert', required: true, subscaleId: 'Agreeableness', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q3', text: 'Get chores done right away.', type: 'likert', required: true, subscaleId: 'Conscientiousness', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q4', text: 'Have frequent mood swings.', type: 'likert', required: true, subscaleId: 'Neuroticism', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q5', text: 'Have a vivid imagination.', type: 'likert', required: true, subscaleId: 'Openness / Intellect', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q6', text: "Don't talk a lot.", type: 'likert', required: true, subscaleId: 'Extraversion', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q7', text: "Am not interested in other people's problems.", type: 'likert', required: true, subscaleId: 'Agreeableness', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q8', text: 'Often forget to put things back in their proper place.', type: 'likert', required: true, subscaleId: 'Conscientiousness', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q9', text: 'Am relaxed most of the time.', type: 'likert', required: true, subscaleId: 'Neuroticism', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q10', text: 'Am not interested in abstract ideas.', type: 'likert', required: true, subscaleId: 'Openness / Intellect', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q11', text: 'Talk to a lot of different people at parties.', type: 'likert', required: true, subscaleId: 'Extraversion', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q12', text: "Feel others' emotions.", type: 'likert', required: true, subscaleId: 'Agreeableness', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q13', text: 'Like order.', type: 'likert', required: true, subscaleId: 'Conscientiousness', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q14', text: 'Get upset easily.', type: 'likert', required: true, subscaleId: 'Neuroticism', options: [
        { label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }
      ]},
      { id: 'q15', text: 'Have difficulty understanding abstract ideas.', type: 'likert', required: true, subscaleId: 'Openness / Intellect', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q16', text: 'Keep in the background.', type: 'likert', required: true, subscaleId: 'Extraversion', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q17', text: 'Am not really interested in others.', type: 'likert', required: true, subscaleId: 'Agreeableness', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q18', text: 'Make a mess of things.', type: 'likert', required: true, subscaleId: 'Conscientiousness', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q19', text: 'Seldom feel blue.', type: 'likert', required: true, subscaleId: 'Neuroticism', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]},
      { id: 'q20', text: 'Do not have a good imagination.', type: 'likert', required: true, subscaleId: 'Openness / Intellect', options: [
        { label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }
      ]}
    ],
    subscales: [
      { id: 'Extraversion', name: 'Extraversion', description: 'Sociability, assertiveness, and energy', questionIds: ['q1', 'q6', 'q11', 'q16'] },
      { id: 'Agreeableness', name: 'Agreeableness', description: 'Empathy, warmth, and cooperation', questionIds: ['q2', 'q7', 'q12', 'q17'] },
      { id: 'Conscientiousness', name: 'Conscientiousness', description: 'Orderliness, reliability, and diligence', questionIds: ['q3', 'q8', 'q13', 'q18'] },
      { id: 'Neuroticism', name: 'Neuroticism', description: 'Emotional reactivity and mood variability', questionIds: ['q4', 'q9', 'q14', 'q19'] },
      { id: 'Openness / Intellect', name: 'Openness / Intellect', description: 'Imagination and interest in abstract ideas', questionIds: ['q5', 'q10', 'q15', 'q20'] }
    ],
    scoreRanges: [
      { min: 20, max: 40, label: 'Low Overall Trait Expression', message: 'Your total score reflects lower overall endorsement across Big Five trait domains. Individuals in this range tend to report quieter social energy, higher preference for routine, and cautious interpersonal styles.', color: 'yellow', severity: 'low' },
      { min: 41, max: 65, label: 'Moderate / Balanced Personality Profile', message: 'Your total score demonstrates a balanced dispositional profile across Extraversion, Agreeableness, Conscientiousness, Emotional Stability, and Openness.', color: 'teal', severity: 'moderate' },
      { min: 66, max: 85, label: 'High Trait Expression', message: 'Your total score indicates strong expression across primary Big Five factors, showing active engagement, prosocial tendencies, and high task motivation.', color: 'emerald', severity: 'normal' },
      { min: 86, max: 100, label: 'Very High Trait Expression', message: 'Your total score places you in the upper tier of trait endorsement across the Big Five domains, reflecting pronounced social assertiveness, empathy, and creative openness.', color: 'sky', severity: 'high' }
    ]
  },
  {
    id: 'i-dirty-dozen-12',
    title: 'The Dirty Dozen Dark Triad Scale',
    description: 'A concise 12-item self-report instrument measuring Machiavellianism, Psychopathy, and Narcissism.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 1, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'I tend to manipulate people to get what I want.', type: 'likert', required: true, subscaleId: 'Machiavellianism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q2', text: 'I have used deceit or lying to get my way.', type: 'likert', required: true, subscaleId: 'Machiavellianism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q3', text: 'I have used flattery to get my way.', type: 'likert', required: true, subscaleId: 'Machiavellianism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q4', text: 'I tend to exploit others towards my own end.', type: 'likert', required: true, subscaleId: 'Machiavellianism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q5', text: 'I tend to lack remorse.', type: 'likert', required: true, subscaleId: 'Psychopathy', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q6', text: 'I tend to not be too concerned with morality or the morality of my actions.', type: 'likert', required: true, subscaleId: 'Psychopathy', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q7', text: 'I tend to be callous or insensitive.', type: 'likert', required: true, subscaleId: 'Psychopathy', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q8', text: 'I tend to be cynical.', type: 'likert', required: true, subscaleId: 'Psychopathy', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q9', text: 'I tend to want others to admire me.', type: 'likert', required: true, subscaleId: 'Narcissism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q10', text: 'I tend to want others to pay attention to me.', type: 'likert', required: true, subscaleId: 'Narcissism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q11', text: 'I tend to seek prestige or status.', type: 'likert', required: true, subscaleId: 'Narcissism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]},
      { id: 'q12', text: 'I tend to expect special favors from others.', type: 'likert', required: true, subscaleId: 'Narcissism', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Slightly Disagree', value: '3', score: 3 }, { label: 'Neutral', value: '4', score: 4 }, { label: 'Slightly Agree', value: '5', score: 5 }, { label: 'Agree', value: '6', score: 6 }, { label: 'Strongly Agree', value: '7', score: 7 }
      ]}
    ],
    subscales: [
      { id: 'Machiavellianism', name: 'Machiavellianism', description: 'Strategic manipulation and deceitfulness', questionIds: ['q1', 'q2', 'q3', 'q4'] },
      { id: 'Psychopathy', name: 'Psychopathy', description: 'Lack of remorse and callousness', questionIds: ['q5', 'q6', 'q7', 'q8'] },
      { id: 'Narcissism', name: 'Narcissism', description: 'Admiration seeking and entitlement', questionIds: ['q9', 'q10', 'q11', 'q12'] }
    ],
    scoreRanges: [
      { min: 12, max: 32, label: 'Low Dark Triad Expression', message: 'Your responses indicate a low level of Machiavellianism, Psychopathy, and Narcissism. You demonstrate high interpersonal honesty, empathy, and prosocial orientation.', color: 'emerald', severity: 'low' },
      { min: 33, max: 56, label: 'Moderate Dark Triad Expression', message: 'Your score reflects an average or balanced expression of social assertiveness and self-interest, typical of general population normative samples.', color: 'amber', severity: 'moderate' },
      { min: 57, max: 84, label: 'Elevated Dark Triad Expression', message: 'Your responses reflect higher endorsement of manipulative tendencies, reduced empathy, or status-seeking behaviors across the Dark Triad dimensions.', color: 'rose', severity: 'high' }
    ]
  },
  {
    id: 'i-cses-12',
    title: 'Core Self-Evaluations Scale (CSES)',
    description: 'A 12-item integrative scale assessing fundamental evaluations about oneself.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 1, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'I am confident I get the success I deserve in life.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }
      ]},
      { id: 'q2', text: 'Sometimes I feel depressed.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 5 }, { label: 'Disagree', value: '2', score: 4 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 2 }, { label: 'Strongly Agree', value: '5', score: 1 }
      ]},
      { id: 'q3', text: 'When I try, I generally succeed.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }
      ]},
      { id: 'q4', text: 'Sometimes when I fail I feel worthless.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 5 }, { label: 'Disagree', value: '2', score: 4 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 2 }, { label: 'Strongly Agree', value: '5', score: 1 }
      ]},
      { id: 'q5', text: 'I complete tasks successfully.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }
      ]},
      { id: 'q6', text: 'Sometimes, I do not feel in control of my work.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 5 }, { label: 'Disagree', value: '2', score: 4 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 2 }, { label: 'Strongly Agree', value: '5', score: 1 }
      ]},
      { id: 'q7', text: 'Overall, I am satisfied with myself.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }
      ]},
      { id: 'q8', text: 'I am filled with doubts about my competence.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 5 }, { label: 'Disagree', value: '2', score: 4 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 2 }, { label: 'Strongly Agree', value: '5', score: 1 }
      ]},
      { id: 'q9', text: 'I determine what will happen in my life.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }
      ]},
      { id: 'q10', text: 'I do not feel in control of my success in my career.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 5 }, { label: 'Disagree', value: '2', score: 4 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 2 }, { label: 'Strongly Agree', value: '5', score: 1 }
      ]},
      { id: 'q11', text: 'I am capable of coping with most of my problems.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }
      ]},
      { id: 'q12', text: 'There are times when things look pretty bleak and hopeless to me.', type: 'likert', required: true, subscaleId: 'CSES', options: [
        { label: 'Strongly Disagree', value: '1', score: 5 }, { label: 'Disagree', value: '2', score: 4 }, { label: 'Neutral', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 2 }, { label: 'Strongly Agree', value: '5', score: 1 }
      ]}
    ],
    subscales: [
      { id: 'CSES', name: 'Core Self-Evaluation', description: 'Integrative evaluative self-concept', questionIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'] }
    ],
    scoreRanges: [
      { min: 12, max: 28, label: 'Low Core Self-Evaluation', message: 'Your score indicates lower overall self-regard, with tendencies toward self-doubt or perceived lack of personal control. Building locus of control and self-efficacy strategies can be beneficial.', color: 'amber', severity: 'moderate' },
      { min: 29, max: 44, label: 'Moderate Core Self-Evaluation', message: 'Your score represents a balanced core self-evaluation, reflecting typical levels of self-esteem, generalized self-efficacy, and emotional stability.', color: 'teal', severity: 'normal' },
      { min: 45, max: 60, label: 'High Core Self-Evaluation', message: 'Your score indicates strong positive core self-evaluations, characterized by high self-worth, confidence in task accomplishment, and adaptive stress coping.', color: 'emerald', severity: 'low' }
    ]
  },
  {
    id: 'q-vpos30',
    title: 'Triguna Personality & Behavioral Orientation Scale (VPOS-30)',
    description: 'A comprehensive 30-item self-report questionnaire measuring the three core psychological qualities (Gunas) defined in Indian psychology and Vedic literature: Sattva (Clarity & Harmony), Rajas (Drive & Ambition), and Tamas (Inertia & Resistance).',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '6-8 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'I make decisions calmly and logically, even when facing unexpected challenges.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q2', text: 'I feel a genuine satisfaction in helping others without expecting personal gain.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q3', text: 'I seek to understand complex topics deeply rather than accepting surface-level explanations.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q4', text: 'I maintain an even, balanced mood regardless of whether things go my way.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q5', text: 'I prioritize honesty and ethical principles in my daily personal interactions.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q6', text: 'I feel a steady sense of contentment with my life as it currently is.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q7', text: 'I prefer maintaining clean, organized, and peaceful living and working spaces.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q8', text: 'I am willing to reflect on my own mistakes and make thoughtful self-improvements.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q9', text: 'I treat people with equal courtesy regardless of their social standing or background.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q10', text: 'I find it easy to stay focused, alert, and mentally clear during tasks.', type: 'likert', required: true, subscaleId: 'vpos-sat', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q11', text: 'I am constantly driven to achieve higher status, recognition, or financial success.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q12', text: 'I feel restless or uneasy whenever I am not actively working on a goal.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q13', text: 'My mood fluctuates significantly based on whether I win or lose in competitive situations.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q14', text: 'I tend to take on more commitments than I can comfortably handle.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q15', text: 'I measure my progress primarily by comparing my achievements to those of others.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q16', text: 'I find it difficult to relax because my mind is always thinking about the next task.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q17', text: 'I experience high bursts of intense energy followed by sudden fatigue or frustration.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q18', text: 'I prefer fast-paced, high-stakes environments over steady, quiet routines.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q19', text: 'I push my views strongly when trying to persuade colleagues or friends.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q20', text: 'I am strongly motivated by immediate results and visible rewards.', type: 'likert', required: true, subscaleId: 'vpos-raj', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q21', text: 'I frequently postpone important tasks until the last possible deadline.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q22', text: 'I feel sluggish or unmotivated even when I have had sufficient sleep.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q23', text: 'I tend to ignore emerging problems hoping they will resolve on their own.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q24', text: 'I strongly resist adapting when new methods or routines are introduced.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q25', text: 'I easily lose focus or drift into daydreaming during activities that require sustained effort.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q26', text: 'I rely heavily on others to make major life choices or daily decisions for me.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q27', text: 'I feel quickly overwhelmed by minor setbacks and feel like giving up.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q28', text: 'I struggle to maintain consistent daily habits or sleep schedules.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q29', text: 'I stick to familiar habits even when I know they are unhelpful in the long run.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] },
      { id: 'q30', text: 'I feel indifferent or unengaged toward personal growth or self-improvement goals.', type: 'likert', required: true, subscaleId: 'vpos-tam', options: [{ label: 'Almost Never / Strongly Disagree', value: '1', score: 1 }, { label: 'Rarely / Disagree', value: '2', score: 2 }, { label: 'Sometimes / Neutral', value: '3', score: 3 }, { label: 'Frequently / Agree', value: '4', score: 4 }, { label: 'Almost Always / Strongly Agree', value: '5', score: 5 }] }
    ],
    subscales: [
      { id: 'vpos-sat', name: 'Sattva (Clarity & Harmony)', description: 'Measures composure, logical problem-solving, ethical clarity, and emotional resilience (Range 10–50).' },
      { id: 'vpos-raj', name: 'Rajas (Drive & Ambition)', description: 'Measures goal-directed energy, status orientation, competitiveness, and restlessness (Range 10–50).' },
      { id: 'vpos-tam', name: 'Tamas (Inertia & Resistance)', description: 'Measures task avoidance, sluggishness, preference for routine, and resistance to change (Range 10–50).' }
    ],
    scoreRanges: [
      { min: 30, max: 70, label: 'Balanced Psychological Baseline', color: 'emerald', severity: 'low', message: 'Your total score reflects a moderate, balanced baseline across the three Gunas. Review subscale scores to see your primary psychological orientation.' },
      { min: 71, max: 110, label: 'Active Psychological Expression', color: 'teal', severity: 'normal', message: 'Your score reflects active engagement and dynamic psychological traits. Examine your subscale profile to identify whether Sattva, Rajas, or Tamas is your primary driver.' },
      { min: 111, max: 150, label: 'High Guna Trait Expression', color: 'amber', severity: 'moderate', message: 'Your score indicates pronounced, high-intensity expression across your primary Guna subscale. Review subscale breakdowns for tailored growth insights.' }
    ]
  },
  {
    id: 'q-hemci16',
    title: 'Heroic Ethics & Moral Compass Index (HEMCI-16)',
    description: "A 16-item moral psychology assessment evaluating ethical decision-making across four core hero archetypes: Deontological Duty (Captain America), Utilitarian Pragmatism (Iron Man), Calculated Vigilantism (Batman), and Relational Responsibility (Spider-Man).",
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3-4 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'Certain moral rules must never be broken, no matter how good the outcome might be.', type: 'likert', required: true, subscaleId: 'hemci-cap', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q2', text: 'If breaking a rule or law saves the maximum number of lives, it is always the right thing to do.', type: 'likert', required: true, subscaleId: 'hemci-tony', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q3', text: 'When formal institutions and laws fail to protect people, individuals have a moral duty to step in and enforce justice themselves.', type: 'likert', required: true, subscaleId: 'hemci-bruce', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q4', text: "I feel personally accountable for fixing problems around me, even if I didn't cause them, simply because I have the ability to help.", type: 'likert', required: true, subscaleId: 'hemci-peter', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q5', text: "Compromising on core values for the 'greater good' eventually leads to tyranny.", type: 'likert', required: true, subscaleId: 'hemci-cap', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q6', text: 'I am willing to make unpopular, morally grey decisions if the long-term strategic results benefit society.', type: 'likert', required: true, subscaleId: 'hemci-tony', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q7', text: 'Preparing for worst-case scenarios requires studying the weaknesses of everyone around you—even your friends.', type: 'likert', required: true, subscaleId: 'hemci-bruce', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q8', text: "No matter how small or ordinary a person's struggle is, it deserves just as much attention as a global crisis.", type: 'likert', required: true, subscaleId: 'hemci-peter', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q9', text: 'Individual liberty and personal conscience must always take precedence over institutional authority or government directives.', type: 'likert', required: true, subscaleId: 'hemci-cap', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q10', text: 'Technology, innovation, and proactive pre-emption are more effective at solving human conflict than moral debate.', type: 'likert', required: true, subscaleId: 'hemci-tony', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q11', text: 'Fear and tactical discipline can be legitimate tools to keep bad actors from harming others.', type: 'likert', required: true, subscaleId: 'hemci-bruce', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q12', text: 'Personal sacrifice and guilt are inevitable parts of doing the right thing for your community.', type: 'likert', required: true, subscaleId: 'hemci-peter', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q13', text: 'Standing alone for what is right is better than standing with a crowd that is wrong.', type: 'likert', required: true, subscaleId: 'hemci-cap', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q14', text: 'The end result always justifies the means used to achieve it.', type: 'likert', required: true, subscaleId: 'hemci-tony', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q15', text: 'True justice requires complete emotional detachment and rigorous self-control.', type: 'likert', required: true, subscaleId: 'hemci-bruce', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q16', text: "You don't need a grand platform or power to make a difference; you just need to do what's right for your neighbor.", type: 'likert', required: true, subscaleId: 'hemci-peter', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] }
    ],
    subscales: [
      { id: 'hemci-cap', name: 'Duty & Principles (Captain America)', description: 'Deontological ethics prioritizing unshakeable principles, personal integrity, and individual rights.' },
      { id: 'hemci-tony', name: 'Utilitarian Pragmatism (Iron Man)', description: 'Consequentialist logic prioritizing outcome-based results, strategic innovation, and maximum harm reduction.' },
      { id: 'hemci-bruce', name: 'Calculated Vigilantism (Batman)', description: 'Strategic realism prioritizing risk mitigation, intense preparation, and strict personal boundaries.' },
      { id: 'hemci-peter', name: 'Relational Responsibility (Spider-Man)', description: 'Altruistic empathy prioritizing community accountability, personal sacrifice, and neighborly care.' }
    ],
    scoreRanges: [
      { min: 16, max: 35, label: 'Flexible Moral Orientation', color: 'emerald', severity: 'low', message: 'Your responses reflect an adaptable, balanced approach across ethical dilemmas. Examine subscale breakdowns to see which hero archetype guides your decisions.' },
      { min: 36, max: 55, label: 'Defined Heroic Alignment', color: 'teal', severity: 'normal', message: 'You possess distinct moral priorities when making tough ethical choices. Review subscale scores to explore your primary superhero archetype.' },
      { min: 56, max: 80, label: 'High Moral Conviction', color: 'amber', severity: 'moderate', message: 'Your score indicates strong conviction in your ethical principles. Check your subscales to discover whether Captain America, Iron Man, Batman, or Spider-Man is your primary compass.' }
    ]
  },
  {
    id: 'q-jrss12',
    title: 'The Justice & Retribution Spectrum Scale (JRSS-12)',
    description: 'A 12-item psychometric tool assessing attitudes toward criminal justice, redemption, punishment, and law enforcement through four prominent Marvel and DC anti-hero/hero archetypes.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'Everyone, no matter how dark their actions, possesses the capacity for redemption and reform.', type: 'likert', required: true, subscaleId: 'jrss-sup', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q2', text: 'Certain dangerous criminals cannot be rehabilitated; permanent, lethal removal is the only guaranteed protection for society.', type: 'likert', required: true, subscaleId: 'jrss-frank', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q3', text: 'The legal process may be flawed, but adhering to institutional due process is essential to prevent mob rule.', type: 'likert', required: true, subscaleId: 'jrss-matt', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q4', text: 'Society is fundamentally corrupt, and compromises with evil only breed further corruption.', type: 'likert', required: true, subscaleId: 'jrss-rorschach', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q5', text: 'Justice should be tempered with hope and mercy, inspiring people to become better.', type: 'likert', required: true, subscaleId: 'jrss-sup', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q6', text: 'When evil acts are repeated continuously through legal loopholes, half-measures are immoral.', type: 'likert', required: true, subscaleId: 'jrss-frank', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q7', text: 'Operating strictly within legal limits guarantees that we do not turn into the monsters we are trying to defeat.', type: 'likert', required: true, subscaleId: 'jrss-matt', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q8', text: 'Never surrender your moral truths, even in the face of armageddon or total societal collapse.', type: 'likert', required: true, subscaleId: 'jrss-rorschach', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q9', text: 'A true leader inspires hope rather than striking terror.', type: 'likert', required: true, subscaleId: 'jrss-sup', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q10', text: 'Retributive punishment is a more effective deterrent against harm than empathy or understanding.', type: 'likert', required: true, subscaleId: 'jrss-frank', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q11', text: 'A flawed justice system with trial rights is far superior to justice delivered at the hands of a single vigilant rater.', type: 'likert', required: true, subscaleId: 'jrss-matt', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] },
      { id: 'q12', text: 'Human nature is harsh, and the world is divided cleanly into good and evil with no grey areas.', type: 'likert', required: true, subscaleId: 'jrss-rorschach', options: [{ label: 'Strongly Disagree', value: '1', score: 1 }, { label: 'Disagree', value: '2', score: 2 }, { label: 'Neutral / Undecided', value: '3', score: 3 }, { label: 'Agree', value: '4', score: 4 }, { label: 'Strongly Agree', value: '5', score: 5 }] }
    ],
    subscales: [
      { id: 'jrss-sup', name: 'Idealistic Rehabilitation (Superman)', description: 'Restorative justice prioritizing optimism, hope, redemption, and human reform.' },
      { id: 'jrss-frank', name: 'Extreme Retribution (The Punisher)', description: 'Retributive deterrence prioritizing finality, elimination of danger, and strict punishment.' },
      { id: 'jrss-matt', name: 'Constitutional Legalism (Daredevil)', description: 'Procedural fairness prioritizing due process, institutional rules, and trial rights.' },
      { id: 'jrss-rorschach', name: 'Absolutist Realism (Rorschach)', description: 'Moral absolutism prioritizing black-and-white ethics, uncompromising standards, and skepticism.' }
    ],
    scoreRanges: [
      { min: 12, max: 25, label: 'Balanced Justice Outlook', color: 'emerald', severity: 'low', message: 'Your responses reflect a balanced, nuanced approach to legal and moral justice. View subscales for your dominant justice archetype.' },
      { min: 26, max: 42, label: 'Defined Justice Philosophy', color: 'teal', severity: 'normal', message: 'You express clear preferences regarding punishment, due process, and rehabilitation. Check your subscales for your dominant justice archetype.' },
      { min: 43, max: 60, label: 'High Philosophical Stance', color: 'amber', severity: 'moderate', message: 'Your profile demonstrates strong conviction in your justice philosophy. Review subscale scores for detailed archetype analysis.' }
    ]
  },
  {
    id: 'q-phq9',
    title: 'Patient Health Questionnaire-9 (PHQ-9)',
    description: 'A 9-item standardized self-report tool used for screening, diagnosing, monitoring, and measuring the severity of depression based on DSM criteria.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'Little interest or pleasure in doing things.', type: 'likert', required: true, subscaleId: 'phq9-affective', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q2', text: 'Feeling down, depressed, or hopeless.', type: 'likert', required: true, subscaleId: 'phq9-affective', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q3', text: 'Trouble falling or staying asleep, or sleeping too much.', type: 'likert', required: true, subscaleId: 'phq9-somatic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q4', text: 'Feeling tired or having little energy.', type: 'likert', required: true, subscaleId: 'phq9-somatic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q5', text: 'Poor appetite or overeating.', type: 'likert', required: true, subscaleId: 'phq9-somatic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q6', text: 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down.', type: 'likert', required: true, subscaleId: 'phq9-cognitive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q7', text: 'Trouble concentrating on things, such as reading the newspaper or watching television.', type: 'likert', required: true, subscaleId: 'phq9-cognitive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q8', text: 'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual.', type: 'likert', required: true, subscaleId: 'phq9-somatic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] },
      { id: 'q9', text: 'Thoughts that you would be better off dead or of hurting yourself in some way.', type: 'likert', required: true, subscaleId: 'phq9-cognitive', isSafetyItem: true, options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'Several days', value: '1', score: 1 }, { label: 'More than half the days', value: '2', score: 2 }, { label: 'Nearly every day', value: '3', score: 3 }] }
    ],
    subscales: [
      { id: 'phq9-affective', name: 'Affective Symptoms', description: 'Evaluates key emotional indicators of depressed mood and loss of pleasure.' },
      { id: 'phq9-somatic', name: 'Somatic Symptoms', description: 'Measures physical and physiological symptoms such as sleep, fatigue, appetite, and psychomotor changes.' },
      { id: 'phq9-cognitive', name: 'Cognitive Symptoms', description: 'Assesses cognitive patterns including feelings of worthlessness, concentration difficulties, and self-harm ideation.' }
    ],
    scoreRanges: [
      { min: 0, max: 4, label: 'Minimal / No Depression', color: 'emerald', severity: 'low', message: 'Your responses indicate minimal or no depressive symptoms over the past two weeks. Your energy, concentration, and emotional outlook appear balanced.' },
      { min: 5, max: 9, label: 'Mild Depression', color: 'teal', severity: 'normal', message: 'Your score suggests mild emotional fatigue, stress, or temporary low mood. While these symptoms are mild, maintaining healthy sleep, regular activity, and social connections will help support your mental well-being.' },
      { min: 10, max: 14, label: 'Moderate Depression', color: 'amber', severity: 'moderate', message: 'Your responses reveal noticeable depressive symptoms impacting your mood, motivation, or physiological well-being over the past two weeks. Consulting a healthcare professional or qualified counselor is recommended to explore helpful coping strategies.' },
      { min: 15, max: 19, label: 'Moderately Severe Depression', color: 'orange', severity: 'moderate', message: 'Points to significant depressive symptoms requiring formal clinical attention and structured treatment options.' },
      { min: 20, max: 27, label: 'Severe Depression', color: 'rose', severity: 'severe', message: 'Indicates severe depressive symptoms. Immediate clinical evaluation and professional healthcare support strongly advised.' }
    ]
  },
  {
    id: 'q-cesd10',
    title: 'Center for Epidemiologic Studies Depression Scale - 10 Item (CES-D-10)',
    description: 'A brief 10-item research instrument designed to screen for depressive symptoms in general population, community, and academic research cohorts.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: "I was bothered by things that usually don't bother me.", type: 'likert', required: true, subscaleId: 'cesd-affective', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q2', text: 'I had trouble keeping my mind on what I was doing.', type: 'likert', required: true, subscaleId: 'cesd-cognitive', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q3', text: 'I felt depressed.', type: 'likert', required: true, subscaleId: 'cesd-affective', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q4', text: 'I felt that everything I did was an effort.', type: 'likert', required: true, subscaleId: 'cesd-somatic', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q5', text: 'I felt hopeful about the future.', type: 'likert', required: true, subscaleId: 'cesd-positive', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 3 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 2 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 1 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 0 }] },
      { id: 'q6', text: 'I felt fearful.', type: 'likert', required: true, subscaleId: 'cesd-affective', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q7', text: 'My sleep was restless.', type: 'likert', required: true, subscaleId: 'cesd-somatic', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q8', text: 'I was happy.', type: 'likert', required: true, subscaleId: 'cesd-positive', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 3 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 2 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 1 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 0 }] },
      { id: 'q9', text: 'I felt lonely.', type: 'likert', required: true, subscaleId: 'cesd-affective', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] },
      { id: 'q10', text: "I could not get 'going'.", type: 'likert', required: true, subscaleId: 'cesd-somatic', options: [{ label: 'Rarely or none of the time (Less than 1 day)', value: '0', score: 0 }, { label: 'Some or a little of the time (1–2 days)', value: '1', score: 1 }, { label: 'A moderate amount of the time (3–4 days)', value: '2', score: 2 }, { label: 'All or most of the time (5–7 days)', value: '3', score: 3 }] }
    ],
    subscales: [
      { id: 'cesd-affective', name: 'Depressive Affect', description: 'Measures subjective feelings of sadness, fear, and loneliness over the past week.' },
      { id: 'cesd-cognitive', name: 'Cognitive Difficulties', description: 'Assesses difficulties with mental concentration and task focus.' },
      { id: 'cesd-somatic', name: 'Somatic Inertia', description: 'Measures physical fatigue, restless sleep, and low motivation.' },
      { id: 'cesd-positive', name: 'Positive Affect', description: 'Evaluates reverse-scored positive emotions such as optimism and happiness.' }
    ],
    scoreRanges: [
      { min: 0, max: 9, label: 'Low Depressive Symptom Risk', color: 'emerald', severity: 'low', message: 'Your responses fall below the epidemiological threshold for depressive distress over the past week. Your positive affect remains steady, and somatic disruptions are minimal.' },
      { min: 10, max: 30, label: 'Significant Depressive Symptom Risk', color: 'rose', severity: 'severe', message: 'Your total score meets or exceeds the benchmark cutoff of 10. This indicates significant feelings of fatigue, low mood, or diminished positive affect over the past week.' }
    ]
  },
  {
    id: 'q-kads11',
    title: 'Kutcher Adolescent Depression Scale (KADS-11)',
    description: 'An 11-item self-report tool calibrated specifically for monitoring adolescent and student populations for depressive symptoms and treatment response.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'Low mood, sadness, feeling down or crying.', type: 'likert', required: true, subscaleId: 'kads-affective', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q2', text: 'Feeling worthless, useless, or having low self-esteem.', type: 'likert', required: true, subscaleId: 'kads-cognitive', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q3', text: 'Feeling hopeless about the future.', type: 'likert', required: true, subscaleId: 'kads-cognitive', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q4', text: 'Feeling tired, fatigued, or lacking energy to do things.', type: 'likert', required: true, subscaleId: 'kads-somatic', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q5', text: "Feeling like you can't concentrate or pay attention in school or tasks.", type: 'likert', required: true, subscaleId: 'kads-cognitive', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q6', text: 'Trouble sleeping or staying awake.', type: 'likert', required: true, subscaleId: 'kads-somatic', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q7', text: 'Feeling anxious, worried, nervous, or stressed out.', type: 'likert', required: true, subscaleId: 'kads-affective', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q8', text: 'Feeling physical symptoms like stomach aches, headaches, or muscle pain.', type: 'likert', required: true, subscaleId: 'kads-somatic', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q9', text: 'Loss of interest or pleasure in hobbies, sports, or friends.', type: 'likert', required: true, subscaleId: 'kads-affective', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q10', text: 'Feeling irritable, angry, or getting into arguments easily.', type: 'likert', required: true, subscaleId: 'kads-affective', options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] },
      { id: 'q11', text: 'Thoughts, feelings, or actions regarding self-harm or suicide.', type: 'likert', required: true, subscaleId: 'kads-safety', isSafetyItem: true, options: [{ label: 'Hardly ever', value: '0', score: 0 }, { label: 'Much of the time', value: '1', score: 1 }, { label: 'Most of the time', value: '2', score: 2 }, { label: 'All of the time', value: '3', score: 3 }] }
    ],
    subscales: [
      { id: 'kads-affective', name: 'Affective & Emotional', description: 'Measures sadness, anxiety, loss of pleasure, and irritability in youth.' },
      { id: 'kads-cognitive', name: 'Cognitive & Self-Esteem', description: 'Evaluates worthlessness, hopelessness, and concentration difficulties.' },
      { id: 'kads-somatic', name: 'Somatic & Physical', description: 'Measures fatigue, sleep disruption, and physical stress symptoms.' },
      { id: 'kads-safety', name: 'Safety & Self-Harm', description: 'Monitors indicators of self-harm thoughts or suicidal ideation.' }
    ],
    scoreRanges: [
      { min: 0, max: 5, label: 'Low Depressive Symptom Risk', color: 'emerald', severity: 'low', message: 'Mood and stress levels appear within typical adolescent baseline.' },
      { min: 6, max: 10, label: 'Moderate Risk / Mild Symptoms', color: 'amber', severity: 'normal', message: 'Elevated sadness, fatigue, or academic frustration. Support and monitoring recommended.' },
      { min: 11, max: 33, label: 'High Depressive Risk', color: 'rose', severity: 'severe', message: 'Significant depression risk requiring formal screening with a school counselor or clinical specialist. This inventory evaluates common academic, cognitive, and physical indicators of youth depression over the past week.' }
    ]
  },
  {
    id: 'q-gmai12',
    title: 'General Mood & Anhedonia Inventory (GMAI-12)',
    description: 'A 12-item non-clinical personality-oriented inventory measuring dimensional mood variations and anhedonia (capacity for positive experience) derived from Goldberg’s IPIP item pool.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      { id: 'q1', text: 'Feel blue or downhearted.', type: 'likert', required: true, subscaleId: 'gmai-dep', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q2', text: 'Look on the bright side of life.', type: 'likert', required: true, subscaleId: 'gmai-vit', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q3', text: 'Feel that my life lacks direction.', type: 'likert', required: true, subscaleId: 'gmai-dep', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q4', text: 'Feel full of energy and eagerness.', type: 'likert', required: true, subscaleId: 'gmai-vit', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q5', text: 'Have frequent feelings of sadness.', type: 'likert', required: true, subscaleId: 'gmai-dep', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q6', text: 'Am able to find joy in simple daily tasks.', type: 'likert', required: true, subscaleId: 'gmai-vit', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q7', text: 'Dislike myself or feel dissatisfied with who I am.', type: 'likert', required: true, subscaleId: 'gmai-dep', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q8', text: 'Feel enthusiastic about upcoming plans.', type: 'likert', required: true, subscaleId: 'gmai-vit', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q9', text: 'Feel overwhelmed by daily responsibilities.', type: 'likert', required: true, subscaleId: 'gmai-dep', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q10', text: 'Feel optimistic about my personal goals.', type: 'likert', required: true, subscaleId: 'gmai-vit', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q11', text: 'Feel empty or emotionally numb inside.', type: 'likert', required: true, subscaleId: 'gmai-dep', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q12', text: 'Feel connected and engaged with the world around me.', type: 'likert', required: true, subscaleId: 'gmai-vit', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] }
    ],
    subscales: [
      { id: 'gmai-dep', name: 'Depressive Disposition', description: 'Measures subjective inclination toward low mood, dissatisfaction, and emotional fatigue.' },
      { id: 'gmai-vit', name: 'Vitality & Positive Mood (Inverted)', description: 'Measures reverse-scored capacity for joy, enthusiasm, and optimistic engagement.' }
    ],
    scoreRanges: [
      { min: 12, max: 27, label: 'High Vitality & Optimism', color: 'emerald', severity: 'low', message: 'Demonstrates strong positive affect, high vitality, and low depressive mood inclination. Your profile reflects your current disposition regarding daily vitality versus emotional fatigue.' },
      { min: 28, max: 43, label: 'Moderate / Mixed Disposition', color: 'amber', severity: 'normal', message: 'Reflects moderate daily mood fluctuation or minor periods of low energy and reduced interest.' },
      { min: 44, max: 60, label: 'High Anhedonia & Low Mood Disposition', color: 'purple', severity: 'moderate', message: 'Indicates high daily low-mood reporting, noticeable anhedonia (difficulty experiencing joy), and low vitality.' }
    ]
  },
  {
    id: 'q-audit10',
    title: 'Alcohol Use Disorders Identification Test (AUDIT-10)',
    description: 'A 10-item screening tool developed by the World Health Organization (WHO) to assess alcohol consumption, drinking behaviors, and alcohol-related consequences.',
    categoryId: 'cat-addiction',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'How often do you have a drink containing alcohol?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-hazardous',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Monthly or less', value: '1', score: 1 },
          { label: '2 to 4 times a month', value: '2', score: 2 },
          { label: '2 to 3 times a week', value: '3', score: 3 },
          { label: '4 or more times a week', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'How many drinks containing alcohol do you have on a typical day when you are drinking?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-hazardous',
        options: [
          { label: '1 or 2', value: '0', score: 0 },
          { label: '3 or 4', value: '1', score: 1 },
          { label: '5 or 6', value: '2', score: 2 },
          { label: '7 to 9', value: '3', score: 3 },
          { label: '10 or more', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'How often do you have six or more drinks on one occasion?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-hazardous',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Less than monthly', value: '1', score: 1 },
          { label: 'Monthly', value: '2', score: 2 },
          { label: 'Weekly', value: '3', score: 3 },
          { label: 'Daily or almost daily', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'How often during the last year have you found that you were not able to stop drinking once you had started?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-dependence',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Less than monthly', value: '1', score: 1 },
          { label: 'Monthly', value: '2', score: 2 },
          { label: 'Weekly', value: '3', score: 3 },
          { label: 'Daily or almost daily', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'How often during the last year have you failed to do what was normally expected of you because of drinking?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-dependence',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Less than monthly', value: '1', score: 1 },
          { label: 'Monthly', value: '2', score: 2 },
          { label: 'Weekly', value: '3', score: 3 },
          { label: 'Daily or almost daily', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'How often during the last year have you needed a first drink in the morning to get yourself going after a heavy drinking session?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-dependence',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Less than monthly', value: '1', score: 1 },
          { label: 'Monthly', value: '2', score: 2 },
          { label: 'Weekly', value: '3', score: 3 },
          { label: 'Daily or almost daily', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'How often during the last year have you had a feeling of guilt or remorse after drinking?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-harmful',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Less than monthly', value: '1', score: 1 },
          { label: 'Monthly', value: '2', score: 2 },
          { label: 'Weekly', value: '3', score: 3 },
          { label: 'Daily or almost daily', value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: 'How often during the last year have you been unable to remember what happened the night before because of your drinking?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-harmful',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Less than monthly', value: '1', score: 1 },
          { label: 'Monthly', value: '2', score: 2 },
          { label: 'Weekly', value: '3', score: 3 },
          { label: 'Daily or almost daily', value: '4', score: 4 }
        ]
      },
      {
        id: 'q9',
        text: 'Have you or someone else been injured because of your drinking?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-harmful',
        options: [
          { label: 'No', value: '0', score: 0 },
          { label: 'Yes, but not in the last year', value: '2', score: 2 },
          { label: 'Yes, during the last year', value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: 'Has a relative, friend, doctor, or other health worker been concerned about your drinking or suggested you cut down?',
        type: 'likert',
        required: true,
        subscaleId: 'audit-harmful',
        options: [
          { label: 'No', value: '0', score: 0 },
          { label: 'Yes, but not in the last year', value: '2', score: 2 },
          { label: 'Yes, during the last year', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'audit-hazardous', name: 'Hazardous Alcohol Use', description: 'Assesses frequency, quantity, and binge drinking patterns.' },
      { id: 'audit-dependence', name: 'Dependence Symptoms', description: 'Evaluates loss of control, role failure, and morning drinking.' },
      { id: 'audit-harmful', name: 'Harmful Alcohol Use', description: 'Measures alcohol-related guilt, blackouts, injuries, and external concern.' }
    ],
    scoreRanges: [
      { min: 0, max: 7, label: 'Zone I — Low Risk / Abstinence', color: 'emerald', severity: 'low', message: 'Represents low-risk drinking behavior or complete abstinence. Standard health education recommended.' },
      { min: 8, max: 15, label: 'Zone II — Hazardous Alcohol Use', color: 'amber', severity: 'normal', message: 'Indicates alcohol consumption above recommended low-risk guidelines. Simple advice or brief intervention suggested.' },
      { min: 16, max: 19, label: 'Zone III — Harmful Alcohol Use', color: 'orange', severity: 'moderate', message: 'Indicates pattern of drinking that is causing physical, mental, or social harm. Brief counseling and monitoring recommended.' },
      { min: 20, max: 40, label: 'Zone IV — High Risk / Possible Dependence', color: 'rose', severity: 'severe', message: 'Strongly suggests alcohol dependence or high risk of severe alcohol-related harm. Diagnostic evaluation recommended.' }
    ]
  },
  {
    id: 'q-sassv',
    title: 'Smartphone Addiction Scale - Short Version (SAS-SV)',
    description: 'A 10-item self-report scale designed to screen for smartphone addiction risk, daily life disturbance, tolerance, and withdrawal symptoms associated with excessive mobile device usage.',
    categoryId: 'cat-addiction',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Missing planned work due to smartphone use.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-dailylife',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q2',
        text: 'Having a hard time concentrating in class, while doing assignments, or while working due to smartphone use.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-dailylife',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q3',
        text: 'Feeling pain in the wrists or at the back of the neck while using a smartphone.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-social',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q4',
        text: "Won't be able to stand not having a smartphone.",
        type: 'likert',
        required: true,
        subscaleId: 'sas-withdrawal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q5',
        text: 'Feeling impatient and fretful when I am not holding my smartphone.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-withdrawal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q6',
        text: 'Having my smartphone on my mind even when I am not using it.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-withdrawal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q7',
        text: 'I will never give up using my smartphone even if my daily life is already greatly affected by it.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-control',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q8',
        text: 'Constantly checking my smartphone so as not to miss conversations between other people on social media.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-social',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q9',
        text: 'Using my smartphone longer than I intended.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-control',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q10',
        text: 'The people around me tell me that I use my smartphone too much.',
        type: 'likert',
        required: true,
        subscaleId: 'sas-social',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Weakly Disagree', value: '3', score: 3 },
          { label: 'Weakly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      }
    ],
    subscales: [
      { id: 'sas-dailylife', name: 'Daily Life Disturbance', description: 'Measures interference with work, study, and mental focus.' },
      { id: 'sas-withdrawal', name: 'Withdrawal & Preoccupation', description: 'Evaluates emotional restlessness, preoccupation, and intolerance without device.' },
      { id: 'sas-control', name: 'Loss of Control', description: 'Assesses overuse and persistence despite negative daily impact.' },
      { id: 'sas-social', name: 'Social & Physical Impact', description: 'Evaluates wrist/neck physical pain, checking behaviors, and social feedback.' }
    ],
    scoreRanges: [
      { min: 10, max: 30, label: 'Low / Normal Usage Risk', color: 'emerald', severity: 'low', message: 'Smartphone use is well-managed and does not significantly interfere with daily duties, social relationships, or physical comfort.' },
      { min: 31, max: 60, label: 'High Risk of Smartphone Addiction', color: 'rose', severity: 'severe', message: 'Score meets or exceeds established cutoff thresholds (>= 31 for males, >= 33 for females). Indicates noticeable overuse, compulsion, tolerance, or disruption to daily productivity.' }
    ]
  },
  {
    id: 'q-igds9sf',
    title: 'Internet Gaming Disorder Scale–Short-Form (IGDS9-SF)',
    description: 'A 9-item standardized tool evaluated against the DSM-5 criteria for Internet Gaming Disorder (IGD) to assess severity of gaming behavior and life impact.',
    categoryId: 'cat-addiction',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Do you feel preoccupied with gaming behavior? (e.g., Do you think about previous gaming activity or anticipate the next gaming session?)',
        type: 'likert',
        required: true,
        subscaleId: 'igds-preoccupation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'Do you feel more restless, irritable, anxious, or sad when gaming is taken away or when you are unable to play?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-control',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'Do you feel the need to spend increasing amounts of time engaged in gaming in order to satisfy the urge?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-control',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'Do you feel you should play less, but are unable to reduce the amount of time you spend gaming?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-control',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'Do you lose interest in previous hobbies and other entertainment activities as a result of your engagement with gaming?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-impairment',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'Do you continue to play games despite knowing it is causing problems between you and other people?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-impairment',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'Have you deceived family members, therapists, or others regarding the amount you play games?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-impairment',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'Do you use gaming to escape from or relieve a negative mood (e.g., feelings of helplessness, guilt, anxiety)?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-impairment',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: 'Have you jeopardized or lost an important relationship, job, or educational/career opportunity because of your gaming activity?',
        type: 'likert',
        required: true,
        subscaleId: 'igds-impairment',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'igds-preoccupation', name: 'Preoccupation & Craving', description: 'Measures cognitive salience and constant mental engagement with gaming.' },
      { id: 'igds-control', name: 'Control & Tolerance', description: 'Evaluates escalating time requirements, failed attempts to cut back, and withdrawal.' },
      { id: 'igds-impairment', name: 'Functional Impairment & Relational Harm', description: 'Assesses deception, mood escape, loss of interest in hobbies, and jeopardized opportunities.' }
    ],
    scoreRanges: [
      { min: 9, max: 24, label: 'Low / Casual Gamer', color: 'emerald', severity: 'low', message: 'Gaming is engaged in for recreational leisure without significant negative impacts on personal health, social life, or career duties.' },
      { min: 25, max: 35, label: 'Moderate / At-Risk Gamer', color: 'amber', severity: 'normal', message: 'Some signs of preoccupation, tolerance, or using gaming to escape negative moods. Monitoring gaming balance recommended.' },
      { min: 36, max: 45, label: 'High Risk / Internet Gaming Disorder', color: 'rose', severity: 'severe', message: 'Score indicates significant behavioral addiction characteristics (endorsing 5 or more DSM-5 criteria at Often or Very Often level).' }
    ]
  },
  {
    id: 'q-bsmas6',
    title: 'Bergen Social Media Addiction Scale (BSMAS-6)',
    description: 'A concise 6-item scale measuring core addiction components (salience, mood modification, tolerance, withdrawal, conflict, relapse) related to social networking sites.',
    categoryId: 'cat-addiction',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'You spend a lot of time thinking about social media or planning how to use it.',
        type: 'likert',
        required: true,
        subscaleId: 'bsmas-salience',
        options: [
          { label: 'Very Rarely', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'You feel an urge to use social media more and more.',
        type: 'likert',
        required: true,
        subscaleId: 'bsmas-salience',
        options: [
          { label: 'Very Rarely', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'You use social media in order to forget about personal problems.',
        type: 'likert',
        required: true,
        subscaleId: 'bsmas-mood',
        options: [
          { label: 'Very Rarely', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'You have tried to cut down on the use of social media without success.',
        type: 'likert',
        required: true,
        subscaleId: 'bsmas-mood',
        options: [
          { label: 'Very Rarely', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'You become restless or troubled if you are prohibited from using social media.',
        type: 'likert',
        required: true,
        subscaleId: 'bsmas-withdrawal',
        options: [
          { label: 'Very Rarely', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'You use social media so much that it has had a negative impact on your job or studies.',
        type: 'likert',
        required: true,
        subscaleId: 'bsmas-withdrawal',
        options: [
          { label: 'Very Rarely', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'bsmas-salience', name: 'Salience & Craving', description: 'Measures cognitive preoccupation and increasing urge to scroll.' },
      { id: 'bsmas-mood', name: 'Mood Regulation & Relapse', description: 'Assesses using feeds as emotional escape and failed reduction attempts.' },
      { id: 'bsmas-withdrawal', name: 'Withdrawal & Life Conflict', description: 'Evaluates distress during prohibition and negative impact on work/studies.' }
    ],
    scoreRanges: [
      { min: 6, max: 18, label: 'Low / Controlled Social Media Use', color: 'emerald', severity: 'low', message: 'Social media use is well-balanced and does not cause significant emotional distress, mood dependency, or academic/career conflicts.' },
      { min: 19, max: 30, label: 'At-Risk / Problematic Social Media Use', color: 'rose', severity: 'severe', message: 'Total score meets or exceeds the threshold (>= 19). Reflects strong psychological reliance, tolerance, withdrawal anxiety, or social impairment due to social media.' }
    ]
  },
  {
    id: 'q-bsas7',
    title: 'Bergen Shopping Addiction Scale (BSAS-7)',
    description: 'A 7-item diagnostic assessment measuring compulsive shopping and buying behavior based on core addiction criteria.',
    categoryId: 'cat-addiction',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'You think about shopping/buying things all the time.',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-preoccupation',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'You shop/buy things in order to change your mood.',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-preoccupation',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'You shop/buy so much that it negatively affects your daily obligations (e.g., school and work).',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-harm',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'You feel you have to shop/buy more and more to obtain the same satisfaction as before.',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-preoccupation',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'You have decided to shop/buy less, but have not been able to do so.',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-harm',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'You feel bad if you for some reason are prevented from shopping/buying things.',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-harm',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'You shop/buy so much that it has impaired your well-being or financial security.',
        type: 'likert',
        required: true,
        subscaleId: 'bsas-harm',
        options: [
          { label: 'Disagree strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neither agree nor disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Agree strongly', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'bsas-preoccupation', name: 'Preoccupation & Mood Fix', description: 'Measures constant thoughts of purchasing, tolerance, and buying for mood change.' },
      { id: 'bsas-harm', name: 'Control Loss & Financial Harm', description: 'Evaluates failed attempts to stop, withdrawal distress, and financial or obligation impairment.' }
    ],
    scoreRanges: [
      { min: 7, max: 20, label: 'Low / Unimpaired Purchasing Habit', color: 'emerald', severity: 'low', message: 'Purchasing habits are within normal budget limits and do not cause emotional distress or financial strain.' },
      { min: 21, max: 35, label: 'High Risk of Compulsive Shopping Addiction', color: 'rose', severity: 'severe', message: 'Reflects significant mood regulation through buying, loss of control, financial stress, or conflict regarding shopping behavior.' }
    ]
  },
  {
    id: 'q-bpaqsf',
    title: 'Buss-Perry Aggression Questionnaire - Short Form (BPAQ-SF)',
    description: 'A 12-item psychometric assessment measuring four primary dimensions of human aggression: Physical Aggression, Verbal Aggression, Anger, and Hostility.',
    categoryId: 'cat-aggression',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Given enough provocation, I may hit another person.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-physical',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'There are people who push me so far that we come to blows.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-physical',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'If I have to resort to violence to protect my rights, I will.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-physical',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'I tell my friends when I disagree with them.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-verbal',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: "I can't help getting into arguments when people disagree with me.",
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-verbal',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: "My friends say that I'm somewhat argumentative.",
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-verbal',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'I flare up quickly, but get over it quickly.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-anger',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'When I am frustrated, I show my annoyance.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-anger',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: 'Sometimes I feel like a powder keg ready to explode.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-anger',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'At times I feel I have gotten a raw deal out of life.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-hostility',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q11',
        text: 'Other people always seem to get the breaks.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-hostility',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q12',
        text: 'I wonder why sometimes I feel so bitter about things.',
        type: 'likert',
        required: true,
        subscaleId: 'bpaq-hostility',
        options: [
          { label: 'Extremely uncharacteristic of me', value: '1', score: 1 },
          { label: 'Somewhat uncharacteristic of me', value: '2', score: 2 },
          { label: 'Neither characteristic nor uncharacteristic', value: '3', score: 3 },
          { label: 'Somewhat characteristic of me', value: '4', score: 4 },
          { label: 'Extremely characteristic of me', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'bpaq-physical', name: 'Physical Aggression', description: 'Measures overt bodily aggressive behaviors and violent defense.' },
      { id: 'bpaq-verbal', name: 'Verbal Aggression', description: 'Measures argumentative nature and verbal disagreement tendencies.' },
      { id: 'bpaq-anger', name: 'Anger / Affective', description: 'Evaluates emotional arousal, quick temperament, and frustration expressions.' },
      { id: 'bpaq-hostility', name: 'Hostility / Cognitive', description: 'Assesses cognitive resentment, feelings of unfairness, and bitterness.' }
    ],
    scoreRanges: [
      { min: 12, max: 24, label: 'Low Aggressive Propensity', color: 'emerald', severity: 'low', message: 'Demonstrates high emotional regulation, constructive communication, and low hostility or aggressive reactivity.' },
      { min: 25, max: 40, label: 'Moderate Aggressive Propensity', color: 'amber', severity: 'normal', message: 'Represents an average level of verbal assertiveness or annoyance during frustration, without severe physical aggression or chronic bitterness.' },
      { min: 41, max: 60, label: 'High Aggressive Propensity', color: 'rose', severity: 'severe', message: 'Indicates elevated aggressive tendencies across physical, verbal, or emotional domains. Structured anger management or emotional regulation support recommended.' }
    ]
  },
  {
    id: 'q-rpq23',
    title: 'Reactive-Proactive Aggression Questionnaire (RPQ)',
    description: 'A 23-item self-report questionnaire distinguishing between Reactive Aggression (impulsive aggression triggered by perceived threat or frustration) and Proactive Aggression (premeditated, goal-directed, or instrumental aggression).',
    categoryId: 'cat-aggression',
    active: true,
    version: 1,
    estTime: '5 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Yelled at others when they made you angry.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q2',
        text: 'Threatened and bullied someone to get what you wanted.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q3',
        text: 'Had temper tantrums.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q4',
        text: 'Damaged things because you were mad.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q5',
        text: 'Used force or threatened to use force to get money or things from others.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q6',
        text: 'Got angry or hit someone when they teased you.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q7',
        text: 'Hit others to defend yourself.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q8',
        text: 'Hurt others to win a game.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q9',
        text: 'Threatened to hurt or hit someone.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q10',
        text: 'Hit or kicked someone when you were mad.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q11',
        text: 'Hurt others to get what you wanted.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q12',
        text: 'Got angry when you lost a game.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q13',
        text: 'Got angry when others threatened you.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q14',
        text: 'Used physical force to get others to do what you want.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q15',
        text: "Got angry when you didn't get your way.",
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q16',
        text: 'Vandalized something for fun.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q17',
        text: 'Had fights with others to show who was the boss.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q18',
        text: 'Hurt someone to make them obey you.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q19',
        text: 'Got angry when someone bumped into you.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q20',
        text: 'Encouraged others to fight.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q21',
        text: 'Yelled at someone who made you mad.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q22',
        text: 'Made obscene gestures or swore at someone when angry.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-reactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      },
      {
        id: 'q23',
        text: 'Used a weapon or sharp object to hurt someone.',
        type: 'likert',
        required: true,
        subscaleId: 'rpq-proactive',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Sometimes', value: '1', score: 1 },
          { label: 'Often', value: '2', score: 2 }
        ]
      }
    ],
    subscales: [
      { id: 'rpq-reactive', name: 'Reactive Aggression', description: 'Impulsive aggression triggered by perceived threat, provocation, or frustration.' },
      { id: 'rpq-proactive', name: 'Proactive Aggression', description: 'Premeditated, goal-directed, instrumental aggression to obtain dominance or resources.' }
    ],
    scoreRanges: [
      { min: 0, max: 8, label: 'Low / Normal Baseline', color: 'emerald', severity: 'low', message: 'Aggressive behaviors are absent or extremely infrequent. High emotional self-control.' },
      { min: 9, max: 20, label: 'Moderate Aggression Risk', color: 'amber', severity: 'normal', message: 'Occasional reactive emotional outbursts during conflict or teasing. Instrumental/proactive aggression remains low.' },
      { min: 21, max: 46, label: 'High / Severe Aggression Risk', color: 'rose', severity: 'severe', message: 'Elevated frequencies of reactive frustration and/or deliberate, instrumental aggressive tactics. Comprehensive behavioral intervention advised.' }
    ]
  },
  {
    id: 'q-tas10',
    title: 'Trait Anger Scale - Short Form (TAS-10)',
    description: 'A 10-item self-report inventory measuring dispositional trait anger, fiery temperament, and angry reaction propensity in daily life.',
    categoryId: 'cat-aggression',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I have a fiery temper.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-temperament',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'I am a hotheaded person.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-temperament',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: "I get angry when I am slowed down by others' mistakes.",
        type: 'likert',
        required: true,
        subscaleId: 'tas-reaction',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'I feel annoyed when I am not given recognition for doing good work.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-reaction',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'I fly off the handle easily.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-temperament',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'It makes my blood boil when I am pressured by others.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-reaction',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'I feel infuriated when I do a good job and get a poor evaluation.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-reaction',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: 'I get angry when I am blocked from finishing a task.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-reaction',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q9',
        text: 'I feel quick-tempered and impulsive.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-temperament',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: 'I get irritated when people do not do things the right way.',
        type: 'likert',
        required: true,
        subscaleId: 'tas-reaction',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'tas-temperament', name: 'Angry Temperament', description: 'Measures general fiery disposition, quick temper, and hotheadedness.' },
      { id: 'tas-reaction', name: 'Angry Reaction', description: 'Evaluates anger reactivity to frustration, criticism, and being blocked by others.' }
    ],
    scoreRanges: [
      { min: 10, max: 19, label: 'Low Trait Anger', color: 'emerald', severity: 'low', message: 'Calm disposition with low vulnerability to frustration or sudden angry outbursts.' },
      { min: 20, max: 29, label: 'Moderate Trait Anger', color: 'amber', severity: 'normal', message: 'Moderate anger reactivity when blocked or evaluated unfairly, but temperament remains generally contained.' },
      { min: 30, max: 40, label: 'High Trait Anger', color: 'rose', severity: 'severe', message: 'High dispositional anger, fiery temperament, and strong emotional reactivity to daily hassles or perceived criticism.' }
    ]
  },
  {
    id: 'q-rias12',
    title: 'Relational & Indirect Aggression Scale - Short Form (RIAS-12)',
    description: 'A 12-item self-report questionnaire assessing covert, relational, and social forms of aggression—such as social exclusion, rumor spreading, backstabbing, and emotional manipulation.',
    categoryId: 'cat-aggression',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Spread rumors or gossip about someone to damage their reputation.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-reputation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'Excluded someone from a social group on purpose to hurt their feelings.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-exclusion',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: "Ignored someone or gave them the 'silent treatment' when upset with them.",
        type: 'likert',
        required: true,
        subscaleId: 'rias-exclusion',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: "Shared someone's private secrets or embarrassing details with others without their permission.",
        type: 'likert',
        required: true,
        subscaleId: 'rias-reputation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: "Made negative comments about someone's appearance or social background behind their back.",
        type: 'likert',
        required: true,
        subscaleId: 'rias-reputation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'Encouraged others to stop talking to or being friends with a specific person.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-exclusion',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'Rolled my eyes, sneered, or used sarcastic body language to make someone feel inferior.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-manipulation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'Tried to turn mutual friends against a person after a disagreement.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-exclusion',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: 'Posted subtle or indirect negative comments about someone online or on social media.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-reputation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'Withheld help or information from someone to make them fail or look bad.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-manipulation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q11',
        text: 'Criticized someone in front of others to diminish their social standing.',
        type: 'likert',
        required: true,
        subscaleId: 'rias-manipulation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      },
      {
        id: 'q12',
        text: "Pretended to be friendly to someone's face while actively sabotaging them behind their back.",
        type: 'likert',
        required: true,
        subscaleId: 'rias-manipulation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Often', value: '4', score: 4 },
          { label: 'Very Often', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'rias-reputation', name: 'Reputation Damage', description: 'Measures spreading rumors, breaching confidence, backbiting, and indirect social media attacks.' },
      { id: 'rias-exclusion', name: 'Social Exclusion', description: 'Evaluates deliberate social ostracism, silent treatment, and turning alliances against peers.' },
      { id: 'rias-manipulation', name: 'Direct Relational Manipulation', description: 'Assesses sarcastic body language, subtle sabotage, public humiliation, and duplicitous behavior.' }
    ],
    scoreRanges: [
      { min: 12, max: 24, label: 'Low / Direct Communication Style', color: 'emerald', severity: 'low', message: 'Interpersonal disputes are handled directly without resorting to social exclusion, rumor-spreading, or backstabbing.' },
      { min: 25, max: 40, label: 'Moderate Relational Aggression', color: 'amber', severity: 'normal', message: 'Occasional use of indirect tactics (e.g., silent treatment or backbiting) during heightened conflict.' },
      { min: 41, max: 60, label: 'High Relational Aggression', color: 'rose', severity: 'severe', message: 'Frequent engagement in social exclusion, reputation destruction, or manipulative behaviors. Proactive conflict resolution training advised.' }
    ]
  },
  {
    id: 'q-sais10',
    title: 'State Aggression & Irritability Scale (SAIS-10)',
    description: 'A 10-item transient state assessment measuring acute, real-time levels of irritability, felt hostility, physical tension, and short-term aggressive urges.',
    categoryId: 'cat-aggression',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Right now, I feel extremely edgy and easily annoyed by those around me.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-irritability',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'I feel a strong urge to snap at people today.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-expressive',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'Minor inconveniences are making my blood boil right now.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-irritability',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'I feel like slamming doors or throwing things in frustration.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-expressive',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'I am finding it very hard to control my temper today.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-irritability',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'I feel resentful and angry toward people in my environment right now.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-hostility',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'I am feeling hostile and confrontational at this moment.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-hostility',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'I feel like raising my voice or shouting at someone right now.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-expressive',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: 'My patience is completely worn thin today.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-irritability',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'I feel an intense physical tension driven by frustration right now.',
        type: 'likert',
        required: true,
        subscaleId: 'sais-hostility',
        options: [
          { label: 'Completely Disagree / Not at all Right Now', value: '1', score: 1 },
          { label: 'Slightly Disagree', value: '2', score: 2 },
          { label: 'Neutral / Moderate', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Completely Agree / Extremely Right Now', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'sais-irritability', name: 'State Irritability', description: 'Measures current edginess, low patience, and heightened frustration.' },
      { id: 'sais-expressive', name: 'Expressive Urges', description: 'Evaluates impulses to snap, slam doors, or shout.' },
      { id: 'sais-hostility', name: 'Felt Hostility', description: 'Assesses felt resentment, confrontational posture, and somatic tension.' }
    ],
    scoreRanges: [
      { min: 10, max: 20, label: 'Calm / Relaxed State', color: 'emerald', severity: 'low', message: 'Current state reflects calm composure, low physical tension, and high patience.' },
      { min: 21, max: 35, label: 'Moderate State Irritability', color: 'amber', severity: 'normal', message: 'Elevated momentary frustration or impatience. Short decompression break recommended before engaging in high-stakes communication.' },
      { min: 36, max: 50, label: 'High Acute Aggressive State', color: 'rose', severity: 'severe', message: 'High real-time anger arousal, strong expressive impulses, and somatic tension. Immediate de-escalation/grounding exercises advised.' }
    ]
  },
  {
    id: 'q-erq10',
    title: 'Emotion Regulation Questionnaire (ERQ-10)',
    description: 'A 10-item psychometric instrument designed to measure two distinct habitual strategies used to alter emotional experience and expression: Cognitive Reappraisal and Expressive Suppression.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: "When I want to feel more positive emotion (such as joy or amusement), I change what I'm thinking about.",
        type: 'likert',
        required: true,
        subscaleId: 'erq-reappraisal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'I keep my emotions to myself.',
        type: 'likert',
        required: true,
        subscaleId: 'erq-suppression',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: "When I want to feel less negative emotion (such as sadness or anger), I change what I'm thinking about.",
        type: 'likert',
        required: true,
        subscaleId: 'erq-reappraisal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'When I am feeling positive emotions, I am careful not to express them.',
        type: 'likert',
        required: true,
        subscaleId: 'erq-suppression',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q5',
        text: "When I'm faced with a stressful situation, I make myself think about it in a way that helps me stay calm.",
        type: 'likert',
        required: true,
        subscaleId: 'erq-reappraisal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q6',
        text: 'I control my emotions by not expressing them.',
        type: 'likert',
        required: true,
        subscaleId: 'erq-suppression',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q7',
        text: "When I want to feel more positive emotion, I change the way I'm thinking about the situation.",
        type: 'likert',
        required: true,
        subscaleId: 'erq-reappraisal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q8',
        text: "I control my emotions by changing the way I think about the situation I'm in.",
        type: 'likert',
        required: true,
        subscaleId: 'erq-reappraisal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q9',
        text: 'When I am feeling negative emotions, I make sure not to express them.',
        type: 'likert',
        required: true,
        subscaleId: 'erq-suppression',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q10',
        text: "When I want to feel less negative emotion, I change the way I'm thinking about the situation.",
        type: 'likert',
        required: true,
        subscaleId: 'erq-reappraisal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      }
    ],
    subscales: [
      { id: 'erq-reappraisal', name: 'Cognitive Reappraisal', description: 'Involves reframing thoughts to alter emotional impact and manage affect constructively.' },
      { id: 'erq-suppression', name: 'Expressive Suppression', description: 'Involves inhibiting outward emotional expressions and bottling up internal feelings.' }
    ],
    scoreRanges: [
      { min: 10, max: 35, label: 'Low Overall Emotion Regulation Activity', color: 'amber', severity: 'low', message: 'Tends to utilize cognitive reframing or expressive inhibition less frequently in response to emotional situations.' },
      { min: 36, max: 70, label: 'Moderate to High Emotion Regulation Activity', color: 'emerald', severity: 'normal', message: 'Active reliance on cognitive reappraisal and/or expressive suppression strategies to alter emotional experience and expression.' }
    ]
  },
  {
    id: 'q-pss10',
    title: 'Perceived Stress Scale (PSS-10)',
    description: "A widely used 10-item self-report scale measuring the degree to which situations in one's life are appraised as unpredictable, uncontrollable, and overloading over the past month.",
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'In the last month, how often have you been upset because of something that happened unexpectedly?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-helplessness',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 3 },
          { label: 'Very Often', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'In the last month, how often have you felt that you were unable to control the important things in your life?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-helplessness',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 3 },
          { label: 'Very Often', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: "In the last month, how often have you felt nervous and 'stressed'?",
        type: 'likert',
        required: true,
        subscaleId: 'pss-helplessness',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 3 },
          { label: 'Very Often', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'In the last month, how often have you felt confident about your ability to handle your personal problems?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-efficacy',
        options: [
          { label: 'Never', value: '0', score: 4 },
          { label: 'Almost Never', value: '1', score: 3 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 1 },
          { label: 'Very Often', value: '4', score: 0 }
        ]
      },
      {
        id: 'q5',
        text: 'In the last month, how often have you felt that things were going your way?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-efficacy',
        options: [
          { label: 'Never', value: '0', score: 4 },
          { label: 'Almost Never', value: '1', score: 3 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 1 },
          { label: 'Very Often', value: '4', score: 0 }
        ]
      },
      {
        id: 'q6',
        text: 'In the last month, how often have you found that you could not cope with all the things that you had to do?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-helplessness',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 3 },
          { label: 'Very Often', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'In the last month, how often have you been able to control irritations in your life?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-efficacy',
        options: [
          { label: 'Never', value: '0', score: 4 },
          { label: 'Almost Never', value: '1', score: 3 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 1 },
          { label: 'Very Often', value: '4', score: 0 }
        ]
      },
      {
        id: 'q8',
        text: 'In the last month, how often have you felt that you were on top of things?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-efficacy',
        options: [
          { label: 'Never', value: '0', score: 4 },
          { label: 'Almost Never', value: '1', score: 3 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 1 },
          { label: 'Very Often', value: '4', score: 0 }
        ]
      },
      {
        id: 'q9',
        text: 'In the last month, how often have you been angered because of things that were outside of your control?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-helplessness',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 3 },
          { label: 'Very Often', value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?',
        type: 'likert',
        required: true,
        subscaleId: 'pss-helplessness',
        options: [
          { label: 'Never', value: '0', score: 0 },
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Fairly Often', value: '3', score: 3 },
          { label: 'Very Often', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'pss-helplessness', name: 'Perceived Helplessness', description: 'Assesses feelings of lack of control, nervousness, anger, and difficulties piling up.' },
      { id: 'pss-efficacy', name: 'Perceived Self-Efficacy', description: 'Evaluates perceived ability to handle personal problems, stay on top of things, and control irritations.' }
    ],
    scoreRanges: [
      { min: 0, max: 13, label: 'Low Perceived Stress', color: 'emerald', severity: 'low', message: 'Demonstrates high perceived control and effective personal problem-solving. Stress levels are well managed.' },
      { min: 14, max: 26, label: 'Moderate Perceived Stress', color: 'amber', severity: 'normal', message: 'Represents an average stress level. Life demands occasionally feel taxing or unpredictable, but overall coping mechanisms remain functional.' },
      { min: 27, max: 40, label: 'High Perceived Stress', color: 'rose', severity: 'severe', message: 'Indicates high subjective stress, feeling overwhelmed by responsibilities, or experiencing low perceived control over life circumstances.' }
    ]
  },
  {
    id: 'q-brs6',
    title: 'Brief Resilience Scale (BRS-6)',
    description: 'A 6-item scale explicitly measuring the ability to bounce back, recover, or resist stress in response to adversity and challenging life events.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '1-2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I tend to bounce back quickly after hard times.',
        type: 'likert',
        required: true,
        subscaleId: 'brs-resilience',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'I have a hard time making it through stressful events.',
        type: 'likert',
        required: true,
        subscaleId: 'brs-resilience',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      },
      {
        id: 'q3',
        text: 'It does not take me long to recover from a stressful event.',
        type: 'likert',
        required: true,
        subscaleId: 'brs-resilience',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'It is hard for me to snap back when something bad happens.',
        type: 'likert',
        required: true,
        subscaleId: 'brs-resilience',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      },
      {
        id: 'q5',
        text: 'I usually come through difficult times with little trouble.',
        type: 'likert',
        required: true,
        subscaleId: 'brs-resilience',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'I tend to take a long time to get over setbacks in my life.',
        type: 'likert',
        required: true,
        subscaleId: 'brs-resilience',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      }
    ],
    subscales: [
      { id: 'brs-resilience', name: 'Resilience & Recovery', description: 'Measures psychological bounce-back speed and capacity to recover after adversity.' }
    ],
    scoreRanges: [
      { min: 6, max: 17, label: 'Low Resilience', color: 'rose', severity: 'severe', message: 'Tends to take longer to recover from setbacks, illness, or stress. Vulnerable to lingering distress after difficult events.' },
      { min: 18, max: 25, label: 'Normal / Average Resilience', color: 'teal', severity: 'normal', message: 'Demonstrates an adequate capacity to cope with adversity and bounce back over time.' },
      { min: 26, max: 30, label: 'High Resilience', color: 'emerald', severity: 'low', message: 'Exceptional ability to adapt quickly, recover energy, and maintain functioning during or immediately following major stress.' }
    ]
  },
  {
    id: 'q-ders16',
    title: 'Difficulties in Emotion Regulation Scale - Short Form (DERS-16)',
    description: 'A 16-item self-report questionnaire assessing overall emotion dysregulation across five subscales: Clarity, Goals, Impulse, Nonacceptance, and Strategies.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '3-4 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I am clear about my feelings.',
        type: 'likert',
        required: true,
        subscaleId: 'ders-clarity',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 5 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 4 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 2 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 1 }
        ]
      },
      {
        id: 'q2',
        text: 'I have difficulty making sense out of my feelings.',
        type: 'likert',
        required: true,
        subscaleId: 'ders-clarity',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: "When I'm upset, I have difficulty getting my work done.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-goals',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: "When I'm upset, I become out of control.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-impulse',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: "When I'm upset, I believe that I will remain that way for a long time.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-strategies',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: "When I'm upset, I believe that I'll end up feeling really depressed.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-strategies',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: "When I'm upset, I start to feel very bad about myself.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-nonacceptance',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: "When I'm upset, I have difficulty thinking about anything else.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-goals',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: "When I'm upset, I feel ashamed with myself for feeling that way.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-nonacceptance',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: "When I'm upset, I have difficulty controlling my behaviors.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-impulse',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q11',
        text: "When I'm upset, I believe that there is nothing I can do to make myself feel better.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-strategies',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q12',
        text: "When I'm upset, I become angry with myself for feeling that way.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-nonacceptance',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q13',
        text: "When I'm upset, I become embarrassed for feeling that way.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-nonacceptance',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q14',
        text: "When I'm upset, I feel guilty for feeling that way.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-nonacceptance',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q15',
        text: "When I'm upset, it takes me a long time to feel better.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-strategies',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      },
      {
        id: 'q16',
        text: "When I'm upset, my emotions feel overwhelming.",
        type: 'likert',
        required: true,
        subscaleId: 'ders-strategies',
        options: [
          { label: 'Almost Never (0 – 10%)', value: '1', score: 1 },
          { label: 'Sometimes (11 – 35%)', value: '2', score: 2 },
          { label: 'About Half the Time (36 – 65%)', value: '3', score: 3 },
          { label: 'Most of the Time (66 – 90%)', value: '4', score: 4 },
          { label: 'Almost Always (91 – 100%)', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'ders-clarity', name: 'Lack of Emotional Clarity', description: 'Difficulty identifying, understanding, and making sense of emotional states.' },
      { id: 'ders-goals', name: 'Difficulties Engaging in Goal-Directed Behavior', description: 'Difficulty concentrating and completing tasks when experiencing negative emotions.' },
      { id: 'ders-impulse', name: 'Impulse Control Difficulties', description: 'Difficulty maintaining control over behavior when experiencing negative emotions.' },
      { id: 'ders-nonacceptance', name: 'Nonacceptance of Emotional Responses', description: 'Tendency to experience secondary negative reactions (shame, guilt, embarrassment) to distress.' },
      { id: 'ders-strategies', name: 'Limited Access to Emotion Regulation Strategies', description: 'Belief that little can be done to regulate emotions effectively once upset.' }
    ],
    scoreRanges: [
      { min: 16, max: 35, label: 'Low Emotion Dysregulation', color: 'emerald', severity: 'low', message: 'Demonstrates clear emotional awareness, effective distress tolerance, and flexible strategy access when upset.' },
      { min: 36, max: 55, label: 'Moderate Emotion Dysregulation', color: 'amber', severity: 'normal', message: 'Experiences occasional difficulty controlling impulses, goal focus, or accepting negative emotions during acute stress.' },
      { min: 56, max: 80, label: 'High Emotion Dysregulation', color: 'rose', severity: 'severe', message: 'Indicates pervasive emotion dysregulation across clarity, impulse control, and strategy access. Targeted skill-building recommended.' }
    ]
  },
  {
    id: 'q-briefcope12',
    title: 'Brief COPE Inventory - Core Coping Styles (Brief-COPE-12)',
    description: 'A 12-item self-report inventory measuring 6 distinct coping strategies used to respond to stress: Active Coping, Planning, Positive Reframing, Acceptance, Denial, and Behavioral Disengagement.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: "I've been concentrating my efforts on doing something about the situation I'm in.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-active',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: "I've been taking action to try to make the situation better.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-active',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: "I've been trying to come up with a strategy about what to do.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-planning',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: "I've been thinking hard about what steps to take.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-planning',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: "I've been looking for something good in what is happening.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-reframe',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: "I've been trying to see it in a different light, to make it seem more positive.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-reframe',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: "I've been accepting the reality of the fact that this has happened.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-acceptance',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: "I've been learning to live with it.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-acceptance',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q9',
        text: "I've been saying to myself 'this isn't real.'",
        type: 'likert',
        required: true,
        subscaleId: 'cope-denial',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: "I've been refusing to believe that this has happened.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-denial',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q11',
        text: "I've been giving up trying to deal with it.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-disengagement',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      },
      {
        id: 'q12',
        text: "I've been giving up the attempt to get what I want.",
        type: 'likert',
        required: true,
        subscaleId: 'cope-disengagement',
        options: [
          { label: "I haven't been doing this at all", value: '1', score: 1 },
          { label: "I've been doing this a little bit", value: '2', score: 2 },
          { label: "I've been doing this a medium amount", value: '3', score: 3 },
          { label: "I've been doing this a lot", value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'cope-active', name: 'Active Coping', description: 'Taking direct steps or concentrating efforts to alter or eliminate the stressor.' },
      { id: 'cope-planning', name: 'Planning', description: 'Formulating action strategies and thinking through steps to take.' },
      { id: 'cope-reframe', name: 'Positive Reframing', description: 'Construing a stressful situation in more positive terms or looking for good.' },
      { id: 'cope-acceptance', name: 'Acceptance', description: 'Accepting the reality of a stressful event and learning to live with it.' },
      { id: 'cope-denial', name: 'Denial', description: 'Attempting to clear the reality of the stressful situation or refusing to believe it.' },
      { id: 'cope-disengagement', name: 'Behavioral Disengagement', description: 'Giving up the attempt or reducing effort to deal with the stressor.' }
    ],
    scoreRanges: [
      { min: 12, max: 23, label: 'Low Overall Coping Intensity', color: 'amber', severity: 'low', message: 'Minimal overall reported use of active or avoidant coping strategies in recent stress response.' },
      { min: 24, max: 36, label: 'Moderate Coping Engagement', color: 'emerald', severity: 'normal', message: 'Balanced engagement across adaptive problem-solving and emotional adjustment strategies.' },
      { min: 37, max: 48, label: 'High Coping Engagement', color: 'teal', severity: 'high', message: 'High overall activation of coping mechanisms. Check subscale breakdown to verify balance between adaptive and avoidant styles.' }
    ]
  },
  {
    id: 'q-gse10',
    title: 'General Self-Efficacy Scale (GSE-10)',
    description: 'A 10-item psychometric scale assessing optimistic self-beliefs regarding one\'s ability to cope with a variety of difficult demands in life and succeed in challenging tasks.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I can always manage to solve difficult problems if I try hard enough.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-problemsolving',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'If someone opposes me, I can find the means and ways to get what I want.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-persistence',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'It is easy for me to stick to my aims and accomplish my goals.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-problemsolving',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'I am confident that I could deal efficiently with unexpected events.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-coping',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'Thanks to my resourcefulness, I know how to handle unforeseen situations.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-persistence',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'I can solve most problems if I invest the necessary effort.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-problemsolving',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'I can remain calm when facing difficulties because I can rely on my coping abilities.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-coping',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: 'When I am confronted with a problem, I can usually find several solutions.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-persistence',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q9',
        text: 'If I am in trouble, I can usually think of a solution.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-persistence',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: 'I can usually handle whatever comes my way.',
        type: 'likert',
        required: true,
        subscaleId: 'gse-coping',
        options: [
          { label: 'Not at all true', value: '1', score: 1 },
          { label: 'Hardly true', value: '2', score: 2 },
          { label: 'Moderately true', value: '3', score: 3 },
          { label: 'Exactly true', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'gse-problemsolving', name: 'Problem Solving & Effort', description: 'Belief in personal capacity to solve difficult problems and accomplish goals through sustained effort.' },
      { id: 'gse-persistence', name: 'Persistence & Resourcefulness', description: 'Resourcefulness and persistence when encountering opposition, trouble, or unexpected obstacles.' },
      { id: 'gse-coping', name: 'Adaptation & Stress Coping', description: 'Confidence in staying calm and adapting effectively to unforeseen events and general stress.' }
    ],
    scoreRanges: [
      { min: 10, max: 25, label: 'Low General Self-Efficacy', color: 'rose', severity: 'severe', message: 'Tends to doubt personal capability when facing obstacles or novel problems. May give up easily during setbacks or experience heightened threat appraisals.' },
      { min: 26, max: 34, label: 'Moderate General Self-Efficacy', color: 'amber', severity: 'normal', message: 'Possesses adequate confidence in personal resourcefulness and problem-solving, though severe or prolonged obstacles may temporarily test self-belief.' },
      { min: 35, max: 40, label: 'High General Self-Efficacy', color: 'emerald', severity: 'low', message: 'Strong belief in personal competence, goal attainment, and stress recovery. Approaches obstacles as challenges to be mastered rather than threats to avoid.' }
    ]
  },
  {
    id: 'q-cfs12',
    title: 'Cognitive Flexibility Scale (CFS-12)',
    description: 'A 12-item self-report questionnaire assessing an individual\'s awareness that there are options and alternatives available in any given situation, willingness to be flexible and adapt to situations, and self-efficacy in being flexible.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I can communicate an idea in many different ways.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q2',
        text: 'I avoid new and unusual situations.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-willingness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Slightly Disagree', value: '3', score: 4 },
          { label: 'Slightly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q3',
        text: "I feel exposed and unprotected when I'm in a new situation.",
        type: 'likert',
        required: true,
        subscaleId: 'cfs-willingness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Slightly Disagree', value: '3', score: 4 },
          { label: 'Slightly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q4',
        text: 'I can find workable solutions to seemingly unsolvable problems.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q5',
        text: 'I seldom have choices when deciding how to behave.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-awareness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Slightly Disagree', value: '3', score: 4 },
          { label: 'Slightly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q6',
        text: 'I am willing to work at overcoming difficulties that the universe throws at me.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-willingness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q7',
        text: 'I have the ability to adapt to one situation then another.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q8',
        text: 'I feel comfortable expressing my emotions to my friends.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q9',
        text: 'My behavior is a result of conscious decisions that I make.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-awareness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q10',
        text: 'I have difficulty using my knowledge on a new task.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-willingness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Slightly Disagree', value: '3', score: 4 },
          { label: 'Slightly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q11',
        text: 'I am willing to listen and consider alternative options.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-awareness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q12',
        text: 'I have many choices on how to behave in any given situation.',
        type: 'likert',
        required: true,
        subscaleId: 'cfs-awareness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      }
    ],
    subscales: [
      { id: 'cfs-behavioral', name: 'Behavioral Flexibility', description: 'Ability to communicate dynamically, solve unsolvable problems, and adapt behavior across contexts.' },
      { id: 'cfs-willingness', name: 'Willingness to Adapt', description: 'Openness to novel situations, lack of fear toward change, and effort invested in overcoming difficulties.' },
      { id: 'cfs-awareness', name: 'Awareness of Alternatives', description: 'Perception of choice availability, conscious decision making, and willingness to consider options.' }
    ],
    scoreRanges: [
      { min: 12, max: 43, label: 'Low Cognitive Flexibility (Cognitive Rigidity)', color: 'rose', severity: 'severe', message: 'Tends to view situations as having limited alternatives. May feel uncomfortable in novel environments or struggle to adapt when plans change suddenly.' },
      { min: 44, max: 57, label: 'Moderate Cognitive Flexibility', color: 'amber', severity: 'normal', message: 'Possesses reasonable adaptability and willingness to consider alternative perspectives, though familiar routines are preferred during high stress.' },
      { min: 58, max: 72, label: 'High Cognitive Flexibility', color: 'emerald', severity: 'low', message: 'High awareness of multiple behavioral options, strong willingness to adapt to novel tasks, and confidence in communicating and problem-solving dynamically.' }
    ]
  },
  {
    id: 'q-rses10',
    title: 'Rosenberg Self-Esteem Scale (RSES-10)',
    description: 'A 10-item benchmark instrument evaluating global self-worth by measuring both positive and negative feelings about the self.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'On the whole, I am satisfied with myself.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-competence',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 0 },
          { label: 'Disagree', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 },
          { label: 'Strongly Agree', value: '3', score: 3 }
        ]
      },
      {
        id: 'q2',
        text: 'At times I think I am no good at all.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-deprecation',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 3 },
          { label: 'Disagree', value: '1', score: 2 },
          { label: 'Agree', value: '2', score: 1 },
          { label: 'Strongly Agree', value: '3', score: 0 }
        ]
      },
      {
        id: 'q3',
        text: 'I feel that I have a number of good qualities.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-competence',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 0 },
          { label: 'Disagree', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 },
          { label: 'Strongly Agree', value: '3', score: 3 }
        ]
      },
      {
        id: 'q4',
        text: 'I am able to do things as well as most other people.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-competence',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 0 },
          { label: 'Disagree', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 },
          { label: 'Strongly Agree', value: '3', score: 3 }
        ]
      },
      {
        id: 'q5',
        text: 'I feel I do not have much to be proud of.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-deprecation',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 3 },
          { label: 'Disagree', value: '1', score: 2 },
          { label: 'Agree', value: '2', score: 1 },
          { label: 'Strongly Agree', value: '3', score: 0 }
        ]
      },
      {
        id: 'q6',
        text: 'I certainly feel useless at times.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-deprecation',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 3 },
          { label: 'Disagree', value: '1', score: 2 },
          { label: 'Agree', value: '2', score: 1 },
          { label: 'Strongly Agree', value: '3', score: 0 }
        ]
      },
      {
        id: 'q7',
        text: "I feel that I'm a person of worth, at least on an equal plane with others.",
        type: 'likert',
        required: true,
        subscaleId: 'rses-competence',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 0 },
          { label: 'Disagree', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 },
          { label: 'Strongly Agree', value: '3', score: 3 }
        ]
      },
      {
        id: 'q8',
        text: 'I wish I could have more respect for myself.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-deprecation',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 3 },
          { label: 'Disagree', value: '1', score: 2 },
          { label: 'Agree', value: '2', score: 1 },
          { label: 'Strongly Agree', value: '3', score: 0 }
        ]
      },
      {
        id: 'q9',
        text: 'All in all, I am inclined to feel that I am a failure.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-deprecation',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 3 },
          { label: 'Disagree', value: '1', score: 2 },
          { label: 'Agree', value: '2', score: 1 },
          { label: 'Strongly Agree', value: '3', score: 0 }
        ]
      },
      {
        id: 'q10',
        text: 'I take a positive attitude toward myself.',
        type: 'likert',
        required: true,
        subscaleId: 'rses-competence',
        options: [
          { label: 'Strongly Disagree', value: '0', score: 0 },
          { label: 'Disagree', value: '1', score: 1 },
          { label: 'Agree', value: '2', score: 2 },
          { label: 'Strongly Agree', value: '3', score: 3 }
        ]
      }
    ],
    subscales: [
      { id: 'rses-competence', name: 'Self-Competence / Positive Self-Regard', description: 'Feelings of satisfaction, personal worth, competence, and positive self-attitude.' },
      { id: 'rses-deprecation', name: 'Self-Deprecation', description: 'Tendency toward self-doubt, feeling useless or like a failure, and wishing for self-respect.' }
    ],
    scoreRanges: [
      { min: 0, max: 14, label: 'Low Self-Esteem', color: 'rose', severity: 'severe', message: 'Reflects significant self-doubt, feelings of inadequacy, or frequent self-deprecation. Target interventions focused on cognitive restructuring and self-compassion recommended.' },
      { min: 15, max: 25, label: 'Normal / Healthy Self-Esteem', color: 'emerald', severity: 'normal', message: 'Indicates a balanced, realistic, and positive baseline evaluation of personal self-worth and capabilities.' },
      { min: 26, max: 30, label: 'High Self-Esteem', color: 'teal', severity: 'low', message: 'Strong sense of global self-worth, high personal pride, and consistent positive self-regard.' }
    ]
  },
  {
    id: 'q-itis6',
    title: 'Implicit Theories of Intelligence Scale - Mindset (ITIS-6)',
    description: 'A 6-item scale measuring Carol Dweck\'s construct of Fixed Mindset (entity theory) versus Growth Mindset (incremental theory) regarding intelligence and cognitive capability.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '1-2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: "You have a certain amount of intelligence, and you really can't do much to change it.",
        type: 'likert',
        required: true,
        subscaleId: 'itis-fixed',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Mostly Disagree', value: '3', score: 4 },
          { label: 'Mostly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q2',
        text: "Your intelligence is something about you that you can't change very much.",
        type: 'likert',
        required: true,
        subscaleId: 'itis-fixed',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Mostly Disagree', value: '3', score: 4 },
          { label: 'Mostly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q3',
        text: "To be honest, you can't really change how intelligent you are.",
        type: 'likert',
        required: true,
        subscaleId: 'itis-fixed',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 6 },
          { label: 'Disagree', value: '2', score: 5 },
          { label: 'Mostly Disagree', value: '3', score: 4 },
          { label: 'Mostly Agree', value: '4', score: 3 },
          { label: 'Agree', value: '5', score: 2 },
          { label: 'Strongly Agree', value: '6', score: 1 }
        ]
      },
      {
        id: 'q4',
        text: 'You can always substantially change how intelligent you are.',
        type: 'likert',
        required: true,
        subscaleId: 'itis-growth',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Mostly Disagree', value: '3', score: 3 },
          { label: 'Mostly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q5',
        text: 'No matter how much intelligence you have, you can always change it quite a bit.',
        type: 'likert',
        required: true,
        subscaleId: 'itis-growth',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Mostly Disagree', value: '3', score: 3 },
          { label: 'Mostly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q6',
        text: 'You can change even your basic intelligence level considerably.',
        type: 'likert',
        required: true,
        subscaleId: 'itis-growth',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Mostly Disagree', value: '3', score: 3 },
          { label: 'Mostly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      }
    ],
    subscales: [
      { id: 'itis-fixed', name: 'Fixed Mindset (Entity Theory)', description: 'Belief that intelligence and basic ability are static, unchangeable traits.' },
      { id: 'itis-growth', name: 'Growth Mindset (Incremental Theory)', description: 'Belief that intelligence and capability can be expanded and developed through effort and practice.' }
    ],
    scoreRanges: [
      { min: 6, max: 18, label: 'Strong Fixed Mindset', color: 'rose', severity: 'severe', message: 'Believes intelligence and basic capability are static traits. May avoid challenges where failure might expose limitations or view effort as a sign of low natural ability.' },
      { min: 19, max: 23, label: 'Mixed / Growth with Fixed Ideas', color: 'amber', severity: 'normal', message: 'Holds a blend of fixed and growth beliefs. May accept growth in specific skills while viewing core cognitive talent as fixed.' },
      { min: 24, max: 36, label: 'Strong Growth Mindset', color: 'emerald', severity: 'low', message: 'Believes intelligence and talent are developed through effort, strategies, and learning. Views mistakes as informative feedback and embraces complex challenges.' }
    ]
  },
  {
    id: 'q-ipc12',
    title: 'Internality, Powerful Others, and Chance Locus of Control Scale - Short Form (IPC-12)',
    description: 'A 12-item multidimensional scale assessing whether an individual attributes life outcomes to personal control/effort (Internal), influential authority figures (Powerful Others), or random fate and luck (Chance).',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Whether or not I get to be a leader depends mostly on my ability.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-internal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q2',
        text: 'To a great extent my life is controlled by accidental happenings.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-chance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q3',
        text: 'I feel that what happens in my life is mostly determined by powerful people.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-powerful',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q4',
        text: 'When I make plans, I am almost certain that I can make them work.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-internal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q5',
        text: 'Often there is no chance of protecting my personal interests from bad luck.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-chance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q6',
        text: 'Getting what I want means I have to appease people above me.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-powerful',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q7',
        text: "When I get what I want, it's usually because I worked hard for it.",
        type: 'likert',
        required: true,
        subscaleId: 'ipc-internal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q8',
        text: "It's not always wise for me to plan too far ahead because many things turn out to be a matter of good or bad fortune.",
        type: 'likert',
        required: true,
        subscaleId: 'ipc-chance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q9',
        text: 'In order to have my plans work, I make sure that they fit in with the desires of people who have power over me.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-powerful',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q10',
        text: 'My life is determined by my own actions.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-internal',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q11',
        text: 'I have often found that what is going to happen will happen regardless of what I do.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-chance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      },
      {
        id: 'q12',
        text: 'People like myself have very little chance of protecting our personal interests when they conflict with those of strong pressure groups.',
        type: 'likert',
        required: true,
        subscaleId: 'ipc-powerful',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Slightly Agree', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Strongly Agree', value: '6', score: 6 }
        ]
      }
    ],
    subscales: [
      { id: 'ipc-internal', name: 'Internal Locus of Control', description: 'Belief that personal effort, ability, and actions directly determine life outcomes.' },
      { id: 'ipc-chance', name: 'Chance Locus of Control', description: 'Belief that life is governed by random chance, luck, and unpredictable circumstances.' },
      { id: 'ipc-powerful', name: 'Powerful Others Locus of Control', description: 'Belief that authority figures, powerful people, and external systems control life outcomes.' }
    ],
    scoreRanges: [
      { min: 12, max: 36, label: 'Low External/Overall Control Reliance', color: 'amber', severity: 'low', message: 'Lower total external control orientation across chance and authority attributions.' },
      { min: 37, max: 54, label: 'Moderate Locus Engagement', color: 'emerald', severity: 'normal', message: 'Balanced perception of personal agency alongside awareness of external environmental factors.' },
      { min: 55, max: 72, label: 'High Control Sensitivity', color: 'purple', severity: 'high', message: 'High sensitivity to systemic, authority, and external factors impacting outcomes.' }
    ]
  },
  {
    id: 'q-ecrs12',
    title: 'Experiences in Close Relationships - Short Form (ECR-S-12)',
    description: 'A 12-item self-report questionnaire measuring adult romantic attachment along two primary dimensional axes: Attachment Anxiety (fear of rejection/abandonment) and Attachment Avoidance (fear of intimacy/dependency).',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: "I'm afraid that I will lose my partner's love.",
        type: 'likert',
        required: true,
        subscaleId: 'ecr-anxiety',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'I prefer not to show a partner how I feel deep down.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-avoidance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: "I often worry that my partner doesn't really love me.",
        type: 'likert',
        required: true,
        subscaleId: 'ecr-anxiety',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'I feel comfortable sharing my private thoughts and feelings with my partner.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-avoidance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 7 },
          { label: 'Disagree', value: '2', score: 6 },
          { label: 'Slightly Disagree', value: '3', score: 5 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 3 },
          { label: 'Agree', value: '6', score: 2 },
          { label: 'Strongly Agree', value: '7', score: 1 }
        ]
      },
      {
        id: 'q5',
        text: 'I often want to merge completely with romantic partners, and this sometimes scares them away.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-anxiety',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q6',
        text: 'I find it difficult to allow myself to depend on romantic partners.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-avoidance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q7',
        text: 'I worry a lot about my relationships.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-anxiety',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q8',
        text: 'I am very comfortable being close to romantic partners.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-avoidance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 7 },
          { label: 'Disagree', value: '2', score: 6 },
          { label: 'Slightly Disagree', value: '3', score: 5 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 3 },
          { label: 'Agree', value: '6', score: 2 },
          { label: 'Strongly Agree', value: '7', score: 1 }
        ]
      },
      {
        id: 'q9',
        text: 'I do not often worry about being abandoned.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-anxiety',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 7 },
          { label: 'Disagree', value: '2', score: 6 },
          { label: 'Slightly Disagree', value: '3', score: 5 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 3 },
          { label: 'Agree', value: '6', score: 2 },
          { label: 'Strongly Agree', value: '7', score: 1 }
        ]
      },
      {
        id: 'q10',
        text: 'I usually discuss my problems and concerns with my partner.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-avoidance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 7 },
          { label: 'Disagree', value: '2', score: 6 },
          { label: 'Slightly Disagree', value: '3', score: 5 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 3 },
          { label: 'Agree', value: '6', score: 2 },
          { label: 'Strongly Agree', value: '7', score: 1 }
        ]
      },
      {
        id: 'q11',
        text: "When I show my feelings to romantic partners, I'm afraid they won't feel the same about me.",
        type: 'likert',
        required: true,
        subscaleId: 'ecr-anxiety',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q12',
        text: 'It helps to turn to my romantic partner in times of need.',
        type: 'likert',
        required: true,
        subscaleId: 'ecr-avoidance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 7 },
          { label: 'Disagree', value: '2', score: 6 },
          { label: 'Slightly Disagree', value: '3', score: 5 },
          { label: 'Neutral / Undecided', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 3 },
          { label: 'Agree', value: '6', score: 2 },
          { label: 'Strongly Agree', value: '7', score: 1 }
        ]
      }
    ],
    subscales: [
      { id: 'ecr-anxiety', name: 'Attachment Anxiety', description: 'Evaluates hyperactivating strategies, anxiety over partner availability, and fear of rejection or abandonment.' },
      { id: 'ecr-avoidance', name: 'Attachment Avoidance', description: 'Evaluates deactivating strategies, discomfort with closeness, emotional vulnerability, and reliance on partners.' }
    ],
    scoreRanges: [
      { min: 12, max: 42, label: 'Secure Attachment', color: 'emerald', severity: 'low', message: 'Comfortable with intimacy and independence. Low fear of abandonment and low hesitation to depend on partners.' },
      { min: 43, max: 60, label: 'Moderate Attachment Stress', color: 'amber', severity: 'normal', message: 'Moderate relational anxiety or emotional avoidance during relationship stress.' },
      { min: 61, max: 84, label: 'High Attachment Anxiety / Avoidance', color: 'rose', severity: 'severe', message: 'Elevated relational distress characterized by worries of abandonment, discomfort with intimacy, or emotional distancing.' }
    ]
  },
  {
    id: 'q-iri16',
    title: 'Interpersonal Reactivity Index - Short Form (IRI-16)',
    description: 'A 16-item multidimensional measure of empathy evaluating cognitive empathy (Perspective Taking), affective empathy (Empathic Concern), self-oriented distress (Personal Distress), and imaginative empathy (Fantasy Scale).',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3-4 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I often have tender, concerned feelings for people less fortunate than me.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-concern',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: "I sometimes find it difficult to see things from the 'other guy's' point of view.",
        type: 'likert',
        required: true,
        subscaleId: 'iri-perspective',
        options: [
          { label: 'Does not describe me well', value: '1', score: 5 },
          { label: 'Describes me slightly well', value: '2', score: 4 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 2 },
          { label: 'Describes me extremely well', value: '5', score: 1 }
        ]
      },
      {
        id: 'q3',
        text: 'In emergency situations, I feel apprehensive and ill-at-ease.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-distress',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: "I try to look at everybody's side of a disagreement before I make a decision.",
        type: 'likert',
        required: true,
        subscaleId: 'iri-perspective',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'When I see someone being taken advantage of, I feel kind of protective towards them.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-concern',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'I sometimes feel helpless when I am in the middle of a very emotional situation.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-distress',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: "When I'm upset at someone, I usually try to 'put myself in his shoes' for a while.",
        type: 'likert',
        required: true,
        subscaleId: 'iri-perspective',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: "Other people's misfortunes do not usually disturb me a great deal.",
        type: 'likert',
        required: true,
        subscaleId: 'iri-concern',
        options: [
          { label: 'Does not describe me well', value: '1', score: 5 },
          { label: 'Describes me slightly well', value: '2', score: 4 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 2 },
          { label: 'Describes me extremely well', value: '5', score: 1 }
        ]
      },
      {
        id: 'q9',
        text: 'Being in a tense emotional situation scares me.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-distress',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'Before criticizing somebody, I try to imagine how I would feel if I were in their place.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-perspective',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q11',
        text: 'I would describe myself as a pretty soft-hearted person.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-concern',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q12',
        text: 'I tend to lose control during emergencies.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-distress',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q13',
        text: 'I really enjoy daydreaming and imagining myself as a character in a story.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-fantasy',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q14',
        text: "I am usually objective when I watch a movie or play, and I don't often get completely caught up in it.",
        type: 'likert',
        required: true,
        subscaleId: 'iri-fantasy',
        options: [
          { label: 'Does not describe me well', value: '1', score: 5 },
          { label: 'Describes me slightly well', value: '2', score: 4 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 2 },
          { label: 'Describes me extremely well', value: '5', score: 1 }
        ]
      },
      {
        id: 'q15',
        text: 'Becoming extremely involved in a good book or movie is a frequent event for me.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-fantasy',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      },
      {
        id: 'q16',
        text: 'After seeing a play or movie, I have felt as though I were one of the characters.',
        type: 'likert',
        required: true,
        subscaleId: 'iri-fantasy',
        options: [
          { label: 'Does not describe me well', value: '1', score: 1 },
          { label: 'Describes me slightly well', value: '2', score: 2 },
          { label: 'Describes me moderately well', value: '3', score: 3 },
          { label: 'Describes me very well', value: '4', score: 4 },
          { label: 'Describes me extremely well', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'iri-perspective', name: 'Perspective Taking', description: 'Measures the cognitive capability to spontaneously adopt the psychological point of view of others.' },
      { id: 'iri-concern', name: 'Empathic Concern', description: 'Assesses affective feelings of warmth, compassion, and concern for others in distress.' },
      { id: 'iri-distress', name: 'Personal Distress', description: 'Evaluates self-oriented feelings of anxiety, unease, and discomfort in tense interpersonal settings.' },
      { id: 'iri-fantasy', name: 'Fantasy Scale', description: 'Measures the propensity to imaginatively transpose oneself into the feelings and actions of fictitious characters.' }
    ],
    scoreRanges: [
      { min: 16, max: 40, label: 'Low Empathic Engagement / Distress', color: 'amber', severity: 'low', message: 'Lower general empathy engagement or distress response across social and imaginative scenarios.' },
      { min: 41, max: 60, label: 'Moderate Multidimensional Empathy', color: 'emerald', severity: 'normal', message: 'Balanced capacity across perspective taking, empathic concern, personal distress, and fantasy involvement.' },
      { min: 61, max: 80, label: 'High Empathic Responsiveness', color: 'teal', severity: 'high', message: 'Strong capacity for emotional compassion and cognitive perspective-taking, with high sensitivity to emotional environments.' }
    ]
  },
  {
    id: 'q-uls8',
    title: 'UCLA Loneliness Scale - Short Form (ULS-8)',
    description: 'An 8-item self-report questionnaire assessing subjective feelings of loneliness, social isolation, and lack of meaningful companionship.',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I lack companionship.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-isolation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'There is no one I can turn to.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-emotional',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'I am an outgoing person.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-connectedness',
        options: [
          { label: 'Never', value: '1', score: 4 },
          { label: 'Rarely', value: '2', score: 3 },
          { label: 'Sometimes', value: '3', score: 2 },
          { label: 'Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q4',
        text: 'I feel left out.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-isolation',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'I feel isolated from others.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-emotional',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'I can find companionship when I want it.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-connectedness',
        options: [
          { label: 'Never', value: '1', score: 4 },
          { label: 'Rarely', value: '2', score: 3 },
          { label: 'Sometimes', value: '3', score: 2 },
          { label: 'Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q7',
        text: 'I feel shy and inhibited.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-inhibition',
        options: [
          { label: 'Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: 'People are in tune with me.',
        type: 'likert',
        required: true,
        subscaleId: 'uls-connectedness',
        options: [
          { label: 'Never', value: '1', score: 4 },
          { label: 'Rarely', value: '2', score: 3 },
          { label: 'Sometimes', value: '3', score: 2 },
          { label: 'Always', value: '4', score: 1 }
        ]
      }
    ],
    subscales: [
      { id: 'uls-isolation', name: 'Social Isolation', description: 'Evaluates missing social companionship and feeling left out from social networks.' },
      { id: 'uls-emotional', name: 'Emotional Isolation', description: 'Evaluates deep feelings of disconnection and lack of supportive figures to turn to.' },
      { id: 'uls-connectedness', name: 'Social Connectedness', description: 'Evaluates perceived social integration, outgoing disposition, and mutual understanding.' },
      { id: 'uls-inhibition', name: 'Social Inhibitions', description: 'Evaluates feelings of shyness and inhibition in social contexts.' }
    ],
    scoreRanges: [
      { min: 8, max: 15, label: 'Low Loneliness / High Connectedness', color: 'emerald', severity: 'low', message: 'Strong sense of social connection, supportive companionship, and feeling understood by others.' },
      { min: 16, max: 23, label: 'Moderate Loneliness', color: 'amber', severity: 'normal', message: 'Experiences occasional feelings of social detachment, missing companionship, or feeling left out.' },
      { min: 24, max: 32, label: 'High / Severe Loneliness', color: 'rose', severity: 'severe', message: 'High subjective feelings of isolation and disconnection. Targeted social support interventions recommended.' }
    ]
  },
  {
    id: 'q-sias6',
    title: 'Social Interaction Anxiety Scale - Short Form (SIAS-6)',
    description: 'A 6-item screening tool designed to assess anxiety experienced when initiating and maintaining social interactions with peers, strangers, and authority figures.',
    categoryId: 'cat-stress',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I feel nervous when I have to talk to people in authority.',
        type: 'likert',
        required: true,
        subscaleId: 'sias-authority',
        options: [
          { label: 'Not at all characteristic of me', value: '0', score: 0 },
          { label: 'Slightly characteristic of me', value: '1', score: 1 },
          { label: 'Moderately characteristic of me', value: '2', score: 2 },
          { label: 'Very characteristic of me', value: '3', score: 3 },
          { label: 'Extremely characteristic of me', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'I get nervous if I have to speak with someone in a position of authority.',
        type: 'likert',
        required: true,
        subscaleId: 'sias-authority',
        options: [
          { label: 'Not at all characteristic of me', value: '0', score: 0 },
          { label: 'Slightly characteristic of me', value: '1', score: 1 },
          { label: 'Moderately characteristic of me', value: '2', score: 2 },
          { label: 'Very characteristic of me', value: '3', score: 3 },
          { label: 'Extremely characteristic of me', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'I have difficulty making eye-contact with others.',
        type: 'likert',
        required: true,
        subscaleId: 'sias-inhibition',
        options: [
          { label: 'Not at all characteristic of me', value: '0', score: 0 },
          { label: 'Slightly characteristic of me', value: '1', score: 1 },
          { label: 'Moderately characteristic of me', value: '2', score: 2 },
          { label: 'Very characteristic of me', value: '3', score: 3 },
          { label: 'Extremely characteristic of me', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: "I feel uncomfortable mixing with people I don't know well.",
        type: 'likert',
        required: true,
        subscaleId: 'sias-distress',
        options: [
          { label: 'Not at all characteristic of me', value: '0', score: 0 },
          { label: 'Slightly characteristic of me', value: '1', score: 1 },
          { label: 'Moderately characteristic of me', value: '2', score: 2 },
          { label: 'Very characteristic of me', value: '3', score: 3 },
          { label: 'Extremely characteristic of me', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'I find it difficult to mix comfortably with people at work or school.',
        type: 'likert',
        required: true,
        subscaleId: 'sias-distress',
        options: [
          { label: 'Not at all characteristic of me', value: '0', score: 0 },
          { label: 'Slightly characteristic of me', value: '1', score: 1 },
          { label: 'Moderately characteristic of me', value: '2', score: 2 },
          { label: 'Very characteristic of me', value: '3', score: 3 },
          { label: 'Extremely characteristic of me', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'I tense up if I meet an acquaintance in the street.',
        type: 'likert',
        required: true,
        subscaleId: 'sias-inhibition',
        options: [
          { label: 'Not at all characteristic of me', value: '0', score: 0 },
          { label: 'Slightly characteristic of me', value: '1', score: 1 },
          { label: 'Moderately characteristic of me', value: '2', score: 2 },
          { label: 'Very characteristic of me', value: '3', score: 3 },
          { label: 'Extremely characteristic of me', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'sias-authority', name: 'Authority Anxiety', description: 'Anxiety and apprehension when communicating with figures in authority.' },
      { id: 'sias-distress', name: 'General Interaction Distress', description: 'Discomfort and hesitation when mixing with unfamiliar peers, colleagues, or strangers.' },
      { id: 'sias-inhibition', name: 'Interaction Inhibitions', description: 'Behavioral inhibitions such as eye-contact difficulty and somatic tension during unexpected social encounters.' }
    ],
    scoreRanges: [
      { min: 0, max: 6, label: 'Low / Normal Social Anxiety', color: 'emerald', severity: 'low', message: 'Minimal social interaction anxiety. Comfortable initiating conversations across diverse social settings.' },
      { min: 7, max: 11, label: 'Moderate Social Interaction Anxiety', color: 'amber', severity: 'normal', message: 'Mild to moderate hesitation or nervousness when speaking with authority figures or unfamiliar peers.' },
      { min: 12, max: 24, label: 'High Social Interaction Anxiety (Elevated Clinical Risk)', color: 'rose', severity: 'severe', message: 'Score meets or exceeds clinical screening cutoff (>= 12). Indicates significant distress, eye-contact avoidance, and apprehension during everyday social interactions.' }
    ]
  },
  {
    id: 'q-icq15',
    title: 'Interpersonal Competence Questionnaire - Short Form (ICQ-15)',
    description: 'A 15-item self-report questionnaire assessing 5 core domains of interpersonal skill: Initiating Relationships, Assertiveness/Rights Protection, Self-Disclosure, Emotional Support, and Conflict Management.',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Asking or suggesting to someone new that you get together and do something.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-initiation',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'Finding things to talk about when you meet someone new.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-initiation',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: "Carrying on conversations with someone you don't know very well.",
        type: 'likert',
        required: true,
        subscaleId: 'icq-initiation',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: "Telling a companion that you don't like a certain behavior or habit of theirs.",
        type: 'likert',
        required: true,
        subscaleId: 'icq-assertiveness',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'Standing up for your rights when someone takes advantage of you.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-assertiveness',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: "Telling a companion that you don't agree with their opinion or idea.",
        type: 'likert',
        required: true,
        subscaleId: 'icq-assertiveness',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'Letting a companion see your softer, more vulnerable side.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-disclosure',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'Disclosing personal things about yourself that you feel sensitive about.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-disclosure',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: 'Letting a companion know what you are really like inside.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-disclosure',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'Helping a companion figure out a problem they are having.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-support',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q11',
        text: 'Being able to show genuine empathy and care when a companion is upset.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-support',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q12',
        text: 'Knowing what to say to make a companion feel better when they are down.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-support',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q13',
        text: 'Being able to admit that you might be wrong when a conflict arises.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-conflict',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q14',
        text: 'Handling disagreements with a companion without getting into a heated argument.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-conflict',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      },
      {
        id: 'q15',
        text: 'Refraining from saying things that might hurt a companion during a fight.',
        type: 'likert',
        required: true,
        subscaleId: 'icq-conflict',
        options: [
          { label: "I am poor at this; I'd feel very uncomfortable", value: '1', score: 1 },
          { label: "I am fair at this; I'd feel somewhat uncomfortable", value: '2', score: 2 },
          { label: "I am OK at this; I'd feel neutral", value: '3', score: 3 },
          { label: "I am good at this; I'd feel comfortable", value: '4', score: 4 },
          { label: "I am extremely good at this; I'd feel very comfortable", value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'icq-initiation', name: 'Initiating Relationships', description: 'Skill in initiating interactions, social invitations, and conversations with new people.' },
      { id: 'icq-assertiveness', name: 'Assertiveness & Boundaries', description: 'Ability to stand up for personal rights, state disagreements, and express uncomfortable feedback.' },
      { id: 'icq-disclosure', name: 'Emotional Disclosure', description: 'Comfort disclosing personal sensitivities, vulnerability, and genuine inner feelings.' },
      { id: 'icq-support', name: 'Emotional Support', description: 'Competence in providing emotional comfort, empathy, and active listening to companions.' },
      { id: 'icq-conflict', name: 'Conflict Management', description: 'Skill in managing disagreements constructively, admitting mistakes, and de-escalating arguments.' }
    ],
    scoreRanges: [
      { min: 15, max: 40, label: 'Low Interpersonal Competence', color: 'rose', severity: 'severe', message: 'High discomfort or perceived difficulty across relationship initiation, conflict resolution, or vulnerability.' },
      { min: 41, max: 59, label: 'Moderate Interpersonal Competence', color: 'amber', severity: 'normal', message: 'Adequate relationship skills in daily interactions, though specific areas like assertiveness or self-disclosure may feel uncomfortable.' },
      { min: 60, max: 75, label: 'High Interpersonal Competence', color: 'emerald', severity: 'low', message: 'Strong interpersonal skill set across initiation, boundary setting, emotional support, disclosure, and de-escalating conflict.' }
    ]
  },
  {
    id: 'q-grits',
    title: 'Short Grit Scale (Grit-S)',
    description: 'An 8-item self-report scale assessing grit—defined as trait perseverance and passion for long-term goals over setbacks and distractions.',
    categoryId: 'cat-positive',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'New ideas and projects sometimes distract me from previous ones.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-consistency',
        options: [
          { label: 'Not at all like me', value: '1', score: 5 },
          { label: 'Not much like me', value: '2', score: 4 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 2 },
          { label: 'Very much like me', value: '5', score: 1 }
        ]
      },
      {
        id: 'q2',
        text: "Setbacks don't discourage me.",
        type: 'likert',
        required: true,
        subscaleId: 'grit-perseverance',
        options: [
          { label: 'Not at all like me', value: '1', score: 1 },
          { label: 'Not much like me', value: '2', score: 2 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 4 },
          { label: 'Very much like me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'I have been obsessed with a certain idea or project for a short time but later lost interest.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-consistency',
        options: [
          { label: 'Not at all like me', value: '1', score: 5 },
          { label: 'Not much like me', value: '2', score: 4 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 2 },
          { label: 'Very much like me', value: '5', score: 1 }
        ]
      },
      {
        id: 'q4',
        text: 'I am a hard worker.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-perseverance',
        options: [
          { label: 'Not at all like me', value: '1', score: 1 },
          { label: 'Not much like me', value: '2', score: 2 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 4 },
          { label: 'Very much like me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'I often set a goal but later choose to pursue a different one.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-consistency',
        options: [
          { label: 'Not at all like me', value: '1', score: 5 },
          { label: 'Not much like me', value: '2', score: 4 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 2 },
          { label: 'Very much like me', value: '5', score: 1 }
        ]
      },
      {
        id: 'q6',
        text: 'I have difficulty maintaining my focus on projects that take more than a few months to complete.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-consistency',
        options: [
          { label: 'Not at all like me', value: '1', score: 5 },
          { label: 'Not much like me', value: '2', score: 4 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 2 },
          { label: 'Very much like me', value: '5', score: 1 }
        ]
      },
      {
        id: 'q7',
        text: 'I finish whatever I begin.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-perseverance',
        options: [
          { label: 'Not at all like me', value: '1', score: 1 },
          { label: 'Not much like me', value: '2', score: 2 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 4 },
          { label: 'Very much like me', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'I am diligent.',
        type: 'likert',
        required: true,
        subscaleId: 'grit-perseverance',
        options: [
          { label: 'Not at all like me', value: '1', score: 1 },
          { label: 'Not much like me', value: '2', score: 2 },
          { label: 'Somewhat like me', value: '3', score: 3 },
          { label: 'Mostly like me', value: '4', score: 4 },
          { label: 'Very much like me', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'grit-consistency', name: 'Consistency of Interest', description: 'Measures tendency to maintain long-term goals and interests without getting distracted by new ideas.' },
      { id: 'grit-perseverance', name: 'Perseverance of Effort', description: 'Measures capacity to sustain hard work and diligence despite setbacks and obstacles.' }
    ],
    scoreRanges: [
      { min: 8, max: 20, label: 'Low Grit', color: 'rose', severity: 'severe', message: 'Tends to shift interests frequently or experience difficulty maintaining stamina during long-term goals or severe setbacks.' },
      { min: 21, max: 30, label: 'Moderate Grit', color: 'amber', severity: 'normal', message: 'Demonstrates moderate industriousness and sustained interest, though long-range endeavors may occasionally suffer from distraction.' },
      { min: 31, max: 40, label: 'High Grit', color: 'emerald', severity: 'low', message: 'High determination, hard work, and long-term passion. Sustains focus on major goals across months and years despite obstacles.' }
    ]
  },
  {
    id: 'q-swls5',
    title: 'Satisfaction with Life Scale (SWLS-5)',
    description: "A benchmark 5-item instrument measuring global cognitive judgments of one's life satisfaction and subjective well-being.",
    categoryId: 'cat-positive',
    active: true,
    version: 1,
    estTime: '1-2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'In most ways my life is close to my ideal.',
        type: 'likert',
        required: true,
        subscaleId: 'swls-satisfaction',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'The conditions of my life are excellent.',
        type: 'likert',
        required: true,
        subscaleId: 'swls-satisfaction',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: 'I am satisfied with my life.',
        type: 'likert',
        required: true,
        subscaleId: 'swls-satisfaction',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'So far I have gotten the important things I want in life.',
        type: 'likert',
        required: true,
        subscaleId: 'swls-satisfaction',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q5',
        text: 'If I could live my life over, I would change almost nothing.',
        type: 'likert',
        required: true,
        subscaleId: 'swls-satisfaction',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      }
    ],
    subscales: [
      { id: 'swls-satisfaction', name: 'Life Satisfaction', description: 'Global cognitive judgment of overall life satisfaction and life conditions.' }
    ],
    scoreRanges: [
      { min: 5, max: 9, label: 'Extremely Dissatisfied', color: 'rose', severity: 'severe', message: 'Indicates substantial, acute dissatisfaction with life conditions across multiple domains.' },
      { min: 10, max: 14, label: 'Dissatisfied', color: 'orange', severity: 'high', message: 'Reflects significant disappointment or feeling that current life conditions fall far short of ideals.' },
      { min: 15, max: 19, label: 'Slightly Below Average Satisfaction', color: 'amber', severity: 'normal', message: 'Small, temporary dissatisfaction or feeling that key areas of life require positive growth.' },
      { min: 20, max: 20, label: 'Neutral', color: 'slate', severity: 'normal', message: 'Neither satisfied nor dissatisfied; represents an even balance of life perceptions.' },
      { min: 21, max: 25, label: 'Slightly Satisfied', color: 'teal', severity: 'low', message: 'Mostly satisfied with life progress, though minor adjustments or goal pursuit are desired.' },
      { min: 26, max: 30, label: 'Satisfied', color: 'emerald', severity: 'low', message: 'Strong cognitive evaluation that life conditions are positive and aligned with personal goals.' },
      { min: 31, max: 35, label: 'Extremely Satisfied', color: 'emerald', severity: 'low', message: 'High contentment, feeling that life is close to ideal and major achievements have been met.' }
    ]
  },
  {
    id: 'q-fs8',
    title: 'Flourishing Scale (FS-8)',
    description: 'An 8-item summary measure of self-perceived success in important areas such as relationships, self-esteem, purpose, and optimism.',
    categoryId: 'cat-positive',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I lead a purposeful and meaningful life.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-purpose',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'My social relationships are supportive and rewarding.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-relationships',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: 'I am engaged and interested in my daily activities.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-engagement',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'I actively contribute to the happiness and well-being of others.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-contribution',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q5',
        text: 'I am competent and capable in the activities that are important to me.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-competence',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q6',
        text: 'I am a good person and live a good life.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-integrity',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q7',
        text: 'I am optimistic about my future.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-optimism',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q8',
        text: 'People respect me.',
        type: 'likert',
        required: true,
        subscaleId: 'fs-respect',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      }
    ],
    subscales: [
      { id: 'fs-purpose', name: 'Purpose & Meaning', description: 'Perceived direction and value in life.' },
      { id: 'fs-relationships', name: 'Supportive Relationships', description: 'Perceived quality and support of social connections.' },
      { id: 'fs-engagement', name: 'Engagement & Interest', description: 'Active engagement and interest in daily activities.' },
      { id: 'fs-contribution', name: 'Social Contribution', description: 'Active contribution to the well-being of others.' },
      { id: 'fs-competence', name: 'Competence & Mastery', description: 'Perceived competence in key activities.' },
      { id: 'fs-integrity', name: 'Self-Respect & Integrity', description: 'Self-perception as a good person living a good life.' },
      { id: 'fs-optimism', name: 'Optimism', description: 'Positive expectations regarding the future.' },
      { id: 'fs-respect', name: 'Social Respect', description: 'Perceived respect received from others.' }
    ],
    scoreRanges: [
      { min: 8, max: 24, label: 'Low Psychological Flourishing', color: 'rose', severity: 'severe', message: 'Reflects struggles across interpersonal support, self-perceived competence, daily engagement, or optimistic outlook.' },
      { min: 25, max: 40, label: 'Moderate Flourishing', color: 'amber', severity: 'normal', message: 'Indicates adequate functioning across core well-being domains, though specific areas like social contribution or optimism may benefit from cultivation.' },
      { min: 41, max: 56, label: 'High Psychological Flourishing', color: 'emerald', severity: 'low', message: 'Strong positive psychological functioning. High self-reported purpose, rich social relationships, competence, and optimism.' }
    ]
  },
  {
    id: 'q-mlq10',
    title: 'Meaning in Life Questionnaire (MLQ-10)',
    description: 'A 10-item inventory evaluating two distinct dimensions of existential well-being: Presence of Meaning (how much life feels meaningful) and Search for Meaning (how actively one is seeking purpose).',
    categoryId: 'cat-positive',
    active: true,
    version: 1,
    estTime: '2-3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: "I understand my life's meaning.",
        type: 'likert',
        required: true,
        subscaleId: 'mlq-presence',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'I am looking for something that makes my life feel meaningful.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-search',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: "I am always searching for my life's purpose.",
        type: 'likert',
        required: true,
        subscaleId: 'mlq-search',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'My life has a clear sense of purpose.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-presence',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q5',
        text: 'I have a good sense of what makes my life meaningful.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-presence',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q6',
        text: 'I have discovered a satisfying life purpose.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-presence',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q7',
        text: 'I am always seeking something that will make my life feel significant.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-search',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q8',
        text: 'I am seeking a purpose or mission for my life.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-search',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      },
      {
        id: 'q9',
        text: 'My life has no clear purpose.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-presence',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 7 },
          { label: 'Mostly Untrue', value: '2', score: 6 },
          { label: 'Somewhat Untrue', value: '3', score: 5 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 3 },
          { label: 'Mostly True', value: '6', score: 2 },
          { label: 'Absolutely True', value: '7', score: 1 }
        ]
      },
      {
        id: 'q10',
        text: 'I am searching for meaning in my life.',
        type: 'likert',
        required: true,
        subscaleId: 'mlq-search',
        options: [
          { label: 'Absolutely Untrue', value: '1', score: 1 },
          { label: 'Mostly Untrue', value: '2', score: 2 },
          { label: 'Somewhat Untrue', value: '3', score: 3 },
          { label: "Can't Say True or Untrue", value: '4', score: 4 },
          { label: 'Somewhat True', value: '5', score: 5 },
          { label: 'Mostly True', value: '6', score: 6 },
          { label: 'Absolutely True', value: '7', score: 7 }
        ]
      }
    ],
    subscales: [
      { id: 'mlq-presence', name: 'Presence of Meaning', description: 'Evaluates the extent to which individuals perceive their lives as significant, purposeful, and meaningful.' },
      { id: 'mlq-search', name: 'Search for Meaning', description: 'Evaluates the drive and motivation to search for, establish, or deepen life purpose and meaning.' }
    ],
    scoreRanges: [
      { min: 10, max: 35, label: 'Low Existential Meaning / Search', color: 'amber', severity: 'normal', message: 'Lower sense of current life purpose or lower active motivation to search for deeper meaning.' },
      { min: 36, max: 52, label: 'Moderate Existential Purpose', color: 'teal', severity: 'normal', message: 'Moderate sense of life purpose accompanied by ongoing exploration or integration of meaningful life activities.' },
      { min: 53, max: 70, label: 'High Existential Purpose & Engagement', color: 'emerald', severity: 'low', message: 'Strong, clear sense of life purpose and active engagement with personal values and significance.' }
    ]
  },
  {
    id: 'q-shs4',
    title: 'Subjective Happiness Scale (SHS-4)',
    description: 'A 4-item global assessment of subjective happiness evaluating whether an individual considers themselves a happy or unhappy person relative to peers.',
    categoryId: 'cat-positive',
    active: true,
    version: 1,
    estTime: '1 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'In general, I consider myself:',
        type: 'likert',
        required: true,
        subscaleId: 'shs-happiness',
        options: [
          { label: '1 - Not a very happy person', value: '1', score: 1 },
          { label: '2', value: '2', score: 2 },
          { label: '3', value: '3', score: 3 },
          { label: '4', value: '4', score: 4 },
          { label: '5', value: '5', score: 5 },
          { label: '6', value: '6', score: 6 },
          { label: '7 - A very happy person', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'Compared to most of my peers, I consider myself:',
        type: 'likert',
        required: true,
        subscaleId: 'shs-happiness',
        options: [
          { label: '1 - Less happy', value: '1', score: 1 },
          { label: '2', value: '2', score: 2 },
          { label: '3', value: '3', score: 3 },
          { label: '4', value: '4', score: 4 },
          { label: '5', value: '5', score: 5 },
          { label: '6', value: '6', score: 6 },
          { label: '7 - More happy', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: 'Some people are generally very happy. They enjoy life regardless of what is going on, getting the most out of everything. To what extent does this characterization describe you?',
        type: 'likert',
        required: true,
        subscaleId: 'shs-happiness',
        options: [
          { label: '1 - Not at all', value: '1', score: 1 },
          { label: '2', value: '2', score: 2 },
          { label: '3', value: '3', score: 3 },
          { label: '4', value: '4', score: 4 },
          { label: '5', value: '5', score: 5 },
          { label: '6', value: '6', score: 6 },
          { label: '7 - A great deal', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'Some people are generally not very happy. Although they are not depressed, they never seem as happy as they might be. To what extent does this characterization describe you?',
        type: 'likert',
        required: true,
        subscaleId: 'shs-happiness',
        options: [
          { label: '1 - Not at all', value: '1', score: 7 },
          { label: '2', value: '2', score: 6 },
          { label: '3', value: '3', score: 5 },
          { label: '4', value: '4', score: 4 },
          { label: '5', value: '5', score: 3 },
          { label: '6', value: '6', score: 2 },
          { label: '7 - A great deal', value: '7', score: 1 }
        ]
      }
    ],
    subscales: [
      { id: 'shs-happiness', name: 'Subjective Happiness', description: 'Global self-assessment of subjective happiness and trait positive affect relative to peers.' }
    ],
    scoreRanges: [
      { min: 4, max: 14, label: 'Low Subjective Happiness', color: 'rose', severity: 'severe', message: 'Evaluates self as noticeably less happy than peers. Low trait positive affect reporting.' },
      { min: 15, max: 22, label: 'Moderate / Average Happiness', color: 'amber', severity: 'normal', message: 'Aligns with typical adult baseline averages (~4.5 to 5.5). Balanced subjective well-being.' },
      { min: 23, max: 28, label: 'High Subjective Happiness', color: 'emerald', severity: 'low', message: 'Strong self-perceived happiness relative to peers and life circumstances. High trait positive affect.' }
    ]
  },
  {
    id: 'q-as10',
    title: 'Anasakti (Non-Attachment) Scale (AS-10)',
    description: 'A 10-item psychometric assessment rooted in Indian psychology (Bhagavad Gita, Chapter 2) measuring Anasakti—the psychological capacity for duty-oriented action without obsessive attachment to personal outcomes, praise, or egoistic gain.',
    categoryId: 'cat-eastern',
    active: true,
    version: 1,
    estTime: '2–3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I put my full effort into my tasks, regardless of whether I receive public praise or recognition.',
        type: 'likert',
        required: true,
        subscaleId: 'as-karma',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'When a project I worked hard on fails, I lose my mental composure and feel completely ruined.',
        type: 'likert',
        required: true,
        subscaleId: 'as-equanimity',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      },
      {
        id: 'q3',
        text: 'I focus on doing what is right and necessary rather than constantly worrying about the final results.',
        type: 'likert',
        required: true,
        subscaleId: 'as-karma',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'I find it hard to accept changes when things do not go according to my personal plans.',
        type: 'likert',
        required: true,
        subscaleId: 'as-acceptance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      },
      {
        id: 'q5',
        text: 'I can enjoy working on a goal without becoming obsessed with owning or controlling the outcome.',
        type: 'likert',
        required: true,
        subscaleId: 'as-nonpossessiveness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'My self-worth fluctuates dramatically based on whether I win or lose in competitive settings.',
        type: 'likert',
        required: true,
        subscaleId: 'as-equanimity',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      },
      {
        id: 'q7',
        text: 'I perform my responsibilities sincerely, but I am able to let go of the results once my job is done.',
        type: 'likert',
        required: true,
        subscaleId: 'as-karma',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'I feel intense anxiety whenever my work is evaluated or judged by others.',
        type: 'likert',
        required: true,
        subscaleId: 'as-equanimity',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      },
      {
        id: 'q9',
        text: 'I accept both pleasant and unpleasant life circumstances with a balanced mind.',
        type: 'likert',
        required: true,
        subscaleId: 'as-acceptance',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 4 },
          { label: 'Strongly Agree', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'I cling strongly to my material possessions and status symbols to feel secure.',
        type: 'likert',
        required: true,
        subscaleId: 'as-nonpossessiveness',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 5 },
          { label: 'Disagree', value: '2', score: 4 },
          { label: 'Neutral / Undecided', value: '3', score: 3 },
          { label: 'Agree', value: '4', score: 2 },
          { label: 'Strongly Agree', value: '5', score: 1 }
        ]
      }
    ],
    subscales: [
      { id: 'as-karma', name: 'Outcome Detachment (Karma-Yoga)', description: 'Measures capacity for duty-focused action independent of external praise or outcome anxiety.' },
      { id: 'as-equanimity', name: 'Emotional Equanimity', description: 'Measures emotional composure and stability of self-worth during success or failure.' },
      { id: 'as-acceptance', name: 'Flexible Acceptance', description: 'Measures adaptability and mental poise when faced with unexpected life changes or unpleasant outcomes.' },
      { id: 'as-nonpossessiveness', name: 'Non-Possessiveness', description: 'Measures capacity to engage in goals without possessive clinging to status, ownership, or control.' }
    ],
    scoreRanges: [
      { min: 10, max: 24, label: 'Low Anasakti (High Attachment / Outcome Anxiety)', color: 'rose', severity: 'severe', message: 'Tends to experience high emotional reactivity tied to external success or failure. Obsessive focus on rewards and public recognition can lead to frequent stress and exhaustion.' },
      { min: 25, max: 37, label: 'Moderate Anasakti (Balanced Commitment)', color: 'amber', severity: 'normal', message: 'Demonstrates a functional balance between dedicated effort and emotional recovery during setbacks, though unexpected failures may temporarily disturb composure.' },
      { min: 38, max: 50, label: 'High Anasakti (Oriented Non-Attachment)', color: 'emerald', severity: 'low', message: 'High capacity for selfless effort (Karma-Yoga), deep emotional equanimity in victory or defeat, and healthy mental detachment from external outcomes.' }
    ]
  },
  {
    id: 'q-maas15',
    title: 'Mindful Attention Awareness Scale (MAAS-15)',
    description: 'A 15-item single-factor scale measuring core trait mindfulness—specifically present-moment awareness and attention to daily events versus operating on automatic pilot.',
    categoryId: 'cat-eastern',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I could be experiencing some emotion and not be conscious of it until some time later.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q2',
        text: 'I break or spill things because of carelessness, not paying attention, or thinking of something else.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q3',
        text: "I find it difficult to stay focused on what's happening in the present.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q4',
        text: "I tend to walk quickly to get where I'm going without paying attention to what I experience along the way.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q5',
        text: 'I tend not to notice feelings of physical tension or discomfort until they really grab my attention.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q6',
        text: "I forget a person's name almost as soon as I've been told it for the first time.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q7',
        text: "It seems I am 'running on automatic' without much awareness of what I'm doing.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q8',
        text: 'I rush through activities without being really attentive to them.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q9',
        text: "I get so focused on the goal I want to achieve that I lose touch with what I'm doing right now to get there.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q10',
        text: "I do jobs or tasks automatically, without being aware of what I'm doing.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q11',
        text: 'I find myself listening to someone with one ear, doing something else at the same time.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q12',
        text: "I drive places on 'automatic pilot' and then wonder why I went there.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q13',
        text: 'I find myself preoccupied with the future or the past.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q14',
        text: 'I find myself doing things without paying attention.',
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      },
      {
        id: 'q15',
        text: "I snack without being aware that I'm eating.",
        type: 'likert',
        required: true,
        subscaleId: 'maas-trait',
        options: [
          { label: 'Almost Always', value: '1', score: 1 },
          { label: 'Very Frequently', value: '2', score: 2 },
          { label: 'Somewhat Frequently', value: '3', score: 3 },
          { label: 'Somewhat Infrequently', value: '4', score: 4 },
          { label: 'Very Infrequently', value: '5', score: 5 },
          { label: 'Almost Never', value: '6', score: 6 }
        ]
      }
    ],
    subscales: [
      { id: 'maas-trait', name: 'Trait Mindfulness', description: 'Measures dispositional open and receptive present-moment awareness in day-to-day life.' }
    ],
    scoreRanges: [
      { min: 15, max: 45, label: 'Low Trait Mindfulness (High Mindlessness)', color: 'rose', severity: 'severe', message: 'Frequently operates on "automatic pilot". Tends to experience mind-wandering, physical inattention, and cognitive distraction during daily routines.' },
      { min: 46, max: 67, label: 'Moderate Trait Mindfulness', color: 'amber', severity: 'normal', message: 'Possesses an average level of present-moment awareness, though stress or busy schedules increase distraction and automatic habits.' },
      { min: 68, max: 90, label: 'High Trait Mindfulness', color: 'emerald', severity: 'low', message: 'High sustained awareness of current sensations, thoughts, and environment. Low reliance on automatic pilot or mindless multi-tasking.' }
    ]
  },
  {
    id: 'q-scssf12',
    title: 'Self-Compassion Scale - Short Form (SCS-SF-12)',
    description: 'A 12-item inventory evaluating self-compassion across 6 subscales: Self-Kindness vs. Self-Judgment, Common Humanity vs. Isolation, and Mindfulness vs. Over-Identification.',
    categoryId: 'cat-eastern',
    active: true,
    version: 1,
    estTime: '3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'When I fail at something important to me I become consumed by feelings of inadequacy.',
        type: 'likert',
        required: true,
        subscaleId: 'scs-overidentification',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q2',
        text: "I try to be understanding and patient towards those aspects of my personality I don't like.",
        type: 'likert',
        required: true,
        subscaleId: 'scs-kindness',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'When something painful happens, I try to take a balanced view of the situation.',
        type: 'likert',
        required: true,
        subscaleId: 'scs-mindfulness',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: "When I'm feeling down, I tend to feel like most other people are probably happier than I am.",
        type: 'likert',
        required: true,
        subscaleId: 'scs-isolation',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q5',
        text: 'I try to see my failings as part of the human condition.',
        type: 'likert',
        required: true,
        subscaleId: 'scs-humanity',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: "When I'm going through a very hard time, I give myself the caring and tenderness I need.",
        type: 'likert',
        required: true,
        subscaleId: 'scs-kindness',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'When something upsets me I get carried away with my feelings.',
        type: 'likert',
        required: true,
        subscaleId: 'scs-overidentification',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q8',
        text: 'When I feel inadequate in some way, I try to remind myself that feelings of inadequacy are shared by most people.',
        type: 'likert',
        required: true,
        subscaleId: 'scs-humanity',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: "I'm disapproving and judgmental about my own flaws and inadequacies.",
        type: 'likert',
        required: true,
        subscaleId: 'scs-judgment',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q10',
        text: "When I'm feeling down I tend to obsess and fixate on everything that's wrong.",
        type: 'likert',
        required: true,
        subscaleId: 'scs-overidentification',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q11',
        text: "I'm intolerant and impatient towards those aspects of my personality I don't like.",
        type: 'likert',
        required: true,
        subscaleId: 'scs-judgment',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q12',
        text: 'When I feel cut off from the world, I remind myself that there are lots of other people who feel the same way.',
        type: 'likert',
        required: true,
        subscaleId: 'scs-humanity',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'scs-kindness', name: 'Self-Kindness', description: 'Being understanding and gentle with oneself in instances of pain or failure.' },
      { id: 'scs-judgment', name: 'Self-Judgment', description: 'Tending to be hostile, critical, and rejecting toward oneself.' },
      { id: 'scs-humanity', name: 'Common Humanity', description: 'Recognizing that one’s experience is part of the larger human experience.' },
      { id: 'scs-isolation', name: 'Isolation', description: 'Feeling cut off and separated from others during times of struggle.' },
      { id: 'scs-mindfulness', name: 'Mindfulness', description: 'Holding painful thoughts and feelings in balanced awareness.' },
      { id: 'scs-overidentification', name: 'Over-Identification', description: 'Getting carried away and consumed by negative emotions.' }
    ],
    scoreRanges: [
      { min: 12, max: 29, label: 'Low Self-Compassion (High Self-Criticism)', color: 'rose', severity: 'severe', message: 'Tends to harsh self-judgment, feeling isolated in distress, or getting carried away by feelings of inadequacy during failure.' },
      { min: 30, max: 42, label: 'Moderate Self-Compassion', color: 'amber', severity: 'normal', message: 'Possesses a moderate ability to show self-kindness, though severe mistakes or personal stress can still trigger harsh self-criticism.' },
      { min: 43, max: 60, label: 'High Self-Compassion', color: 'emerald', severity: 'low', message: 'Treats oneself with warmth, recognizes personal struggle as a shared human experience, and maintains mindful perspective during pain.' }
    ]
  },
  {
    id: 'q-nas7',
    title: 'Short Non-Attachment Scale (NAS-7)',
    description: 'A 7-item scale measuring psychological non-attachment—a state of letting go of grasping, possessiveness, and fixation on mental states or external objects (derived from Buddhist psychology).',
    categoryId: 'cat-eastern',
    active: true,
    version: 1,
    estTime: '1–2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I can let go of regrets and feelings of dissatisfaction about the past.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      },
      {
        id: 'q2',
        text: 'I can enjoy pleasant experiences without needing them to last forever.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      },
      {
        id: 'q3',
        text: 'I do not get emotionally frozen by intense emotional events.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      },
      {
        id: 'q4',
        text: 'I am comfortable letting things unfold without trying to force them.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      },
      {
        id: 'q5',
        text: 'I can experience love and connection without trying to possess or control the other person.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      },
      {
        id: 'q6',
        text: 'I recover quickly from painful experiences.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      },
      {
        id: 'q7',
        text: 'I am aware that bad moods will pass like clouds in the sky.',
        type: 'likert',
        required: true,
        subscaleId: 'nas-nonattachment',
        options: [
          { label: 'Disagree Strongly', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Disagree Slightly', value: '3', score: 3 },
          { label: 'Agree Slightly', value: '4', score: 4 },
          { label: 'Agree', value: '5', score: 5 },
          { label: 'Agree Strongly', value: '6', score: 6 }
        ]
      }
    ],
    subscales: [
      { id: 'nas-nonattachment', name: 'Non-Attachment', description: 'Measures psychological freedom from possessive clinging, fixation, and emotional rigidity.' }
    ],
    scoreRanges: [
      { min: 7, max: 22, label: 'Low Non-Attachment (High Mental Fixation)', color: 'rose', severity: 'severe', message: 'Tends to cling to pleasant experiences or get stuck in emotional regret, control impulses, or fear of loss.' },
      { min: 23, max: 31, label: 'Moderate Non-Attachment', color: 'amber', severity: 'normal', message: 'Demonstrates moderate ability to let go of past regrets and allow events to unfold, though high-stakes situations trigger possessiveness.' },
      { min: 32, max: 42, label: 'High Non-Attachment', color: 'emerald', severity: 'low', message: 'High psychological freedom. Able to experience intense joy or sadness without clinging, possessiveness, or emotional freezing.' }
    ]
  },
  {
    id: 'q-sss10',
    title: 'Sthitaprajna & Samatva Scale (SSS-10)',
    description: 'A 10-item inventory measuring Sthitaprajna (stable wisdom) and Samatva (equanimity in dualities like pleasure/pain, honor/dishonor) drawn from Indian psychological literature.',
    categoryId: 'cat-eastern',
    active: true,
    version: 1,
    estTime: '2–3 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I remain mentally stable and unagitated when facing unpleasant news or events.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-samatva',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'I get overly arrogant or excited when I receive high praise or sudden success.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-samatva',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q3',
        text: 'I can observe my own desires without being compulsively driven to act on every one of them.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-sthitaprajna',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'I harbour long-lasting resentment toward people who criticize or oppose me.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-innerfreedom',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q5',
        text: 'I treat success and failure as equal opportunities to learn and grow.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-samatva',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'My inner peace depends heavily on whether external circumstances are favorable.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-sthitaprajna',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q7',
        text: 'I am able to maintain clarity of mind even in the middle of chaotic or hostile environments.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-sthitaprajna',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'I feel driven by intense fear when thinking about future uncertainty.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-innerfreedom',
        options: [
          { label: 'Almost Never', value: '1', score: 5 },
          { label: 'Rarely', value: '2', score: 4 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 2 },
          { label: 'Almost Always', value: '5', score: 1 }
        ]
      },
      {
        id: 'q9',
        text: 'I remain kind and balanced toward others even when they disagree with my values.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-samatva',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'I am able to step back mentally and observe my emotions as a calm spectator.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-sthitaprajna',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Rarely', value: '2', score: 2 },
          { label: 'Sometimes', value: '3', score: 3 },
          { label: 'Frequently', value: '4', score: 4 },
          { label: 'Almost Always', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'sss-samatva', name: 'Samatva (Equanimity)', description: 'Evaluates mental composure and equal-mindedness across dualities like pleasure/pain, praise/blame, and success/failure.' },
      { id: 'sss-sthitaprajna', name: 'Sthitaprajna (Stable Wisdom)', description: 'Evaluates stability of intellect, desire mastery, and witness-consciousness.' },
      { id: 'sss-innerfreedom', name: 'Inner Freedom', description: 'Evaluates freedom from long-lasting resentment, fear of future uncertainty, and emotional reactivity.' }
    ],
    scoreRanges: [
      { min: 10, max: 24, label: 'Low Equanimity / High Mental Volatility', color: 'rose', severity: 'severe', message: 'High vulnerability to emotional ups and downs. Inner state is strongly dictated by external praise, blame, or changing fortunes.' },
      { min: 25, max: 37, label: 'Moderate Equanimity', color: 'amber', severity: 'normal', message: 'Possesses reasonable emotional balance during daily routine, but severe crises or sudden insults can disrupt mental stability.' },
      { min: 38, max: 50, label: 'High Equanimity & Stable Wisdom (Sthitaprajna)', color: 'emerald', severity: 'low', message: 'Demonstrates high mental poise, witness-awareness, and equanimity across pleasure/pain or praise/blame.' }
    ]
  },
  {
    id: 'q-isi7',
    title: 'Insomnia Severity Index (ISI-7)',
    description: 'A 7-item self-report questionnaire assessing the nature, severity, and impact of insomnia regarding sleep onset, sleep maintenance, early morning awakening, sleep satisfaction, and daytime impairment.',
    categoryId: 'cat-health',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Please rate the current severity of your sleep problems: Difficulty falling asleep.',
        type: 'likert',
        required: true,
        subscaleId: 'isi-onset-maintenance',
        options: [
          { label: 'None', value: '0', score: 0 },
          { label: 'Mild', value: '1', score: 1 },
          { label: 'Moderate', value: '2', score: 2 },
          { label: 'Severe', value: '3', score: 3 },
          { label: 'Very Severe', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'Please rate the current severity of your sleep problems: Difficulty staying asleep.',
        type: 'likert',
        required: true,
        subscaleId: 'isi-onset-maintenance',
        options: [
          { label: 'None', value: '0', score: 0 },
          { label: 'Mild', value: '1', score: 1 },
          { label: 'Moderate', value: '2', score: 2 },
          { label: 'Severe', value: '3', score: 3 },
          { label: 'Very Severe', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'Please rate the current severity of your sleep problems: Problems waking up too early.',
        type: 'likert',
        required: true,
        subscaleId: 'isi-onset-maintenance',
        options: [
          { label: 'None', value: '0', score: 0 },
          { label: 'Mild', value: '1', score: 1 },
          { label: 'Moderate', value: '2', score: 2 },
          { label: 'Severe', value: '3', score: 3 },
          { label: 'Very Severe', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'How SATISFIED or dissatisfied are you with your current sleep pattern?',
        type: 'likert',
        required: true,
        subscaleId: 'isi-satisfaction',
        options: [
          { label: 'Very Satisfied', value: '0', score: 0 },
          { label: 'Satisfied', value: '1', score: 1 },
          { label: 'Moderately Satisfied', value: '2', score: 2 },
          { label: 'Dissatisfied', value: '3', score: 3 },
          { label: 'Very Dissatisfied', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'How NOTICEABLE to others do you think your sleep problem is in terms of impairing the quality of your life?',
        type: 'likert',
        required: true,
        subscaleId: 'isi-impact-worry',
        options: [
          { label: 'Not at all Noticeable', value: '0', score: 0 },
          { label: 'A Little', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Much', value: '3', score: 3 },
          { label: 'Very Much Noticeable', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'How WORRIED or distressed are you about your current sleep problem?',
        type: 'likert',
        required: true,
        subscaleId: 'isi-impact-worry',
        options: [
          { label: 'Not at all Worried', value: '0', score: 0 },
          { label: 'A Little', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Much', value: '3', score: 3 },
          { label: 'Very Much Worried', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'To what extent do you consider your sleep problem to INTERFERE with your daily functioning (e.g., daytime fatigue, ability to function at work/daily chores, concentration, memory, mood)?',
        type: 'likert',
        required: true,
        subscaleId: 'isi-impact-worry',
        options: [
          { label: 'Not at all Interfering', value: '0', score: 0 },
          { label: 'A Little', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Much', value: '3', score: 3 },
          { label: 'Very Much Interfering', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'isi-onset-maintenance', name: 'Sleep Onset & Maintenance', description: 'Assesses difficulty falling asleep, staying asleep, and waking too early.' },
      { id: 'isi-satisfaction', name: 'Sleep Satisfaction', description: 'Assesses overall satisfaction or dissatisfaction with current sleep quality.' },
      { id: 'isi-impact-worry', name: 'Daytime Impact & Worry', description: 'Assesses daytime functioning interference, noticeability to others, and distress.' }
    ],
    scoreRanges: [
      { min: 0, max: 7, label: 'Absence of Clinically Significant Insomnia', color: 'emerald', severity: 'low', message: 'Sleep quality is healthy and functional. No noticeable daytime impairment or sleep distress reported.' },
      { min: 8, max: 14, label: 'Subthreshold Insomnia', color: 'teal', severity: 'normal', message: 'Mild sleep disruption or dissatisfaction. Does not meet full clinical criteria, but sleep hygiene improvements may be beneficial.' },
      { min: 15, max: 21, label: 'Moderate Clinical Insomnia', color: 'amber', severity: 'moderate', message: 'Noticeable sleep difficulty causing substantial daytime fatigue, dissatisfaction, and emotional distress. Formal sleep evaluation recommended.' },
      { min: 22, max: 28, label: 'Severe Clinical Insomnia', color: 'rose', severity: 'severe', message: 'Severe disruption in sleep onset, maintenance, or early awakening with profound impact on daily functioning and emotional well-being.' }
    ]
  },
  {
    id: 'q-sss8',
    title: 'Somatic Symptom Scale-8 (SSS-8)',
    description: 'An 8-item brief self-report instrument assessing somatic symptom burden—measuring physical symptoms such as gastrointestinal distress, pain, fatigue, and cardiopulmonary sensations over the past 7 days.',
    categoryId: 'cat-health',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Stomach or bowel problems.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-gastrointestinal',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'Back pain.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-musculoskeletal',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'Pain in your arms, legs, or joints.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-musculoskeletal',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'Headaches.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-pain',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'Chest pain or shortness of breath.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-cardiopulmonary',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'Dizziness.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-general',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'Feeling tired or having low energy.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-fatigue',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: 'Trouble sleeping.',
        type: 'likert',
        required: true,
        subscaleId: 'sss-fatigue',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Somewhat', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Very much', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'sss-gastrointestinal', name: 'Gastrointestinal Symptoms', description: 'Assesses stomach and bowel complaints.' },
      { id: 'sss-musculoskeletal', name: 'Musculoskeletal Pain', description: 'Assesses back, arm, leg, and joint pain.' },
      { id: 'sss-pain', name: 'Pain Symptoms', description: 'Assesses headache frequency and severity.' },
      { id: 'sss-cardiopulmonary', name: 'Cardiopulmonary Symptoms', description: 'Assesses chest pain and shortness of breath.' },
      { id: 'sss-general', name: 'General Somatic Symptoms', description: 'Assesses dizziness and vestibular symptoms.' },
      { id: 'sss-fatigue', name: 'Fatigue & Energy', description: 'Assesses tiredness, low energy, and sleep problems.' }
    ],
    scoreRanges: [
      { min: 0, max: 3, label: 'Minimal Somatic Symptom Burden', color: 'emerald', severity: 'low', message: 'Physical symptom reporting is minimal or absent. Low somatic distress.' },
      { min: 4, max: 7, label: 'Low Somatic Symptom Burden', color: 'teal', severity: 'low', message: 'Mild physical discomforts reported, typical of normal physiological strain.' },
      { min: 8, max: 11, label: 'Medium Somatic Symptom Burden', color: 'amber', severity: 'normal', message: 'Moderate somatic burden causing noticeable physical discomfort or fatigue. Medical or stress-reduction consultation recommended.' },
      { min: 12, max: 15, label: 'High Somatic Symptom Burden', color: 'orange', severity: 'moderate', message: 'Significant physical symptom burden impacting daily routines and well-being. Comprehensive health evaluation advised.' },
      { min: 16, max: 32, label: 'Very High Somatic Symptom Burden', color: 'rose', severity: 'severe', message: 'Severe somatic burden across multiple organ systems. Strong potential interaction between physical symptoms and psychological stress.' }
    ]
  },
  {
    id: 'q-wi7',
    title: 'Whiteley Index - Short Form (WI-7)',
    description: 'A 7-item screening tool assessing health anxiety, hypochondriacal worry, disease conviction, and bodily preoccupation.',
    categoryId: 'cat-health',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'Do you worry a lot about your health?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-phobia',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'Do you think there is something seriously wrong with your body?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-conviction',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'Is it hard for you to forget about yourself and think about all sorts of other things?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-preoccupation',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'If you feel a pain in your body, do you find it hard to think of anything else?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-preoccupation',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'Do you get the feeling that people are not taking your illnesses seriously enough?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-conviction',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'Are you bothered by many different physical symptoms?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-preoccupation',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'Do you often worry that you might be suffering from a serious illness?',
        type: 'likert',
        required: true,
        subscaleId: 'wi-phobia',
        options: [
          { label: 'Not at all', value: '1', score: 1 },
          { label: 'A little bit', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'A great deal', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'wi-phobia', name: 'Disease Phobia & Worry', description: 'Assesses fear of having or contracting a serious illness.' },
      { id: 'wi-conviction', name: 'Illness Conviction', description: 'Assesses belief in present physical disease and feeling misunderstood.' },
      { id: 'wi-preoccupation', name: 'Bodily Preoccupation', description: 'Assesses fixation on physical sensations and bodily awareness.' }
    ],
    scoreRanges: [
      { min: 7, max: 14, label: 'Low Health Anxiety', color: 'emerald', severity: 'low', message: 'Minimal health anxiety or illness preoccupation. Normal somatic awareness.' },
      { min: 15, max: 22, label: 'Moderate Health Anxiety', color: 'amber', severity: 'normal', message: 'Moderate worry about body sensations or disease risk. Occasional difficulty reassuring oneself regarding medical symptoms.' },
      { min: 23, max: 35, label: 'High Health Anxiety / Hypochondriacal Concern', color: 'rose', severity: 'severe', message: 'High health anxiety, persistent illness conviction, and bodily preoccupation. Elevated vulnerability to medical reassurance-seeking and health-related stress.' }
    ]
  },
  {
    id: 'q-fss9',
    title: 'Fatigue Severity Scale (FSS-9)',
    description: 'A 9-item self-report questionnaire assessing the severity of fatigue and its disabling impact on motivation, physical functioning, duties, and social life over the past week.',
    categoryId: 'cat-health',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'My motivation is lower when I am fatigued.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q2',
        text: 'Exercise brings on my fatigue.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-physical',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q3',
        text: 'I am easily fatigued.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-physical',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q4',
        text: 'Fatigue interferes with my physical functioning.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-physical',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q5',
        text: 'Fatigue causes frequent problems for me.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q6',
        text: 'My fatigue prevents sustained physical functioning.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-physical',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q7',
        text: 'Fatigue interferes with carrying out certain duties and responsibilities.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q8',
        text: 'Fatigue is among my three most disabling symptoms.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      },
      {
        id: 'q9',
        text: 'Fatigue interferes with my work, family, or social life.',
        type: 'likert',
        required: true,
        subscaleId: 'fss-behavioral',
        options: [
          { label: 'Strongly Disagree', value: '1', score: 1 },
          { label: 'Disagree', value: '2', score: 2 },
          { label: 'Slightly Disagree', value: '3', score: 3 },
          { label: 'Neutral / Neither Agree nor Disagree', value: '4', score: 4 },
          { label: 'Slightly Agree', value: '5', score: 5 },
          { label: 'Agree', value: '6', score: 6 },
          { label: 'Strongly Agree', value: '7', score: 7 }
        ]
      }
    ],
    subscales: [
      { id: 'fss-behavioral', name: 'Behavioral & Social Impact', description: 'Evaluates motivation loss and interference with work, family, and social responsibilities.' },
      { id: 'fss-physical', name: 'Physical Fatigue Impact', description: 'Evaluates exercise vulnerability and physical function restrictions caused by fatigue.' }
    ],
    scoreRanges: [
      { min: 9, max: 35, label: 'Normal / Non-Pathological Fatigue', color: 'emerald', severity: 'low', message: 'Fatigue levels are within normal limits and do not significantly impair physical, social, or occupational functioning.' },
      { min: 36, max: 63, label: 'Clinically Significant Fatigue', color: 'rose', severity: 'severe', message: 'Average score meets or exceeds the established cutoff (>= 4.00). Indicates disabling fatigue causing noticeable interference with physical tasks, duties, and social life.' }
    ]
  },
  {
    id: 'q-pcs6',
    title: 'Pain Catastrophizing Scale - Short Form (PCS-6)',
    description: 'A 6-item questionnaire evaluating negative cognitive-emotional responses to actual or anticipated physical pain/discomfort across three dimensions: Rumination, Magnification, and Helplessness.',
    categoryId: 'cat-health',
    active: true,
    version: 1,
    estTime: '2 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    questions: [
      {
        id: 'q1',
        text: 'I anxiously want the pain to go away.',
        type: 'likert',
        required: true,
        subscaleId: 'pcs-rumination',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'To a slight degree', value: '1', score: 1 },
          { label: 'To a moderate degree', value: '2', score: 2 },
          { label: 'To a great degree', value: '3', score: 3 },
          { label: 'All the time', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: "I feel I can't go on.",
        type: 'likert',
        required: true,
        subscaleId: 'pcs-helplessness',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'To a slight degree', value: '1', score: 1 },
          { label: 'To a moderate degree', value: '2', score: 2 },
          { label: 'To a great degree', value: '3', score: 3 },
          { label: 'All the time', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: "It's terrible and I think it's never going to get any better.",
        type: 'likert',
        required: true,
        subscaleId: 'pcs-magnification',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'To a slight degree', value: '1', score: 1 },
          { label: 'To a moderate degree', value: '2', score: 2 },
          { label: 'To a great degree', value: '3', score: 3 },
          { label: 'All the time', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: "It's awful and I feel that it overwhelms me.",
        type: 'likert',
        required: true,
        subscaleId: 'pcs-helplessness',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'To a slight degree', value: '1', score: 1 },
          { label: 'To a moderate degree', value: '2', score: 2 },
          { label: 'To a great degree', value: '3', score: 3 },
          { label: 'All the time', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'I keep thinking about how much it hurts.',
        type: 'likert',
        required: true,
        subscaleId: 'pcs-rumination',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'To a slight degree', value: '1', score: 1 },
          { label: 'To a moderate degree', value: '2', score: 2 },
          { label: 'To a great degree', value: '3', score: 3 },
          { label: 'All the time', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'I wonder whether something serious may happen.',
        type: 'likert',
        required: true,
        subscaleId: 'pcs-magnification',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'To a slight degree', value: '1', score: 1 },
          { label: 'To a moderate degree', value: '2', score: 2 },
          { label: 'To a great degree', value: '3', score: 3 },
          { label: 'All the time', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'pcs-rumination', name: 'Rumination', description: 'Assesses anxious focus and persistent thoughts about physical pain.' },
      { id: 'pcs-magnification', name: 'Magnification', description: 'Assesses tendency to exaggerate the threat value of physical pain.' },
      { id: 'pcs-helplessness', name: 'Helplessness', description: 'Assesses feelings of being overwhelmed and unable to cope with pain.' }
    ],
    scoreRanges: [
      { min: 0, max: 7, label: 'Low Pain Catastrophizing', color: 'emerald', severity: 'low', message: 'Adaptive cognitive response to pain. Low rumination or helplessness during physical discomfort.' },
      { min: 8, max: 14, label: 'Moderate Pain Catastrophizing', color: 'amber', severity: 'normal', message: 'Moderate pain-focused rumination or concern during discomfort, though functional coping is maintained.' },
      { min: 15, max: 24, label: 'High Pain Catastrophizing', color: 'rose', severity: 'severe', message: 'High pain catastrophizing characterized by intense rumination, magnification of pain threat, and helplessness. Heightened risk of pain-related disability and fear-avoidance behavior.' }
    ]
  },
  {
    id: 'q-pcl5',
    title: 'PTSD Checklist for DSM-5 (PCL-5)',
    description: 'A 20-item gold-standard self-report measure reflecting DSM-5 diagnostic criteria for Posttraumatic Stress Disorder across four symptom clusters: Intrusion, Avoidance, Negative Alterations in Cognition and Mood, and Alterations in Arousal and Reactivity.',
    categoryId: 'cat-trauma',
    active: true,
    version: 1,
    estTime: '5-7 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    instructions: 'Below is a list of problems that people sometimes have in response to a very stressful experience. Keeping a specific stressful experience in mind, please read each problem carefully and select the response that indicates how much you have been bothered by that problem in the PAST MONTH.',
    questions: [
      {
        id: 'q1',
        text: 'Repeated, disturbing, and unwanted memories of the stressful experience?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-b',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q2',
        text: 'Repeated, disturbing dreams of the stressful experience?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-b',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'Suddenly feeling or acting as if the stressful experience were actually happening again (as if you were actually back there reliving it)?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-b',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q4',
        text: 'Feeling very upset when something reminded you of the stressful experience?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-b',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'Having strong physical reactions (e.g., heart pounding, trouble breathing, sweating) when something reminded you of the stressful experience?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-b',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'Avoiding memories, thoughts, or feelings related to the stressful experience?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-c',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q7',
        text: 'Avoiding external reminders of the stressful experience (for example, people, places, conversations, activities, objects, or situations)?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-c',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q8',
        text: 'Trouble remembering important parts of the stressful experience?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q9',
        text: 'Having strong negative beliefs about yourself, other people, or the world (for example, having thoughts such as: I am bad, there is something seriously wrong with me, no one can be trusted, the world is completely dangerous)?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: 'Blaming yourself or someone else for the stressful experience or what happened after it?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q11',
        text: 'Having strong negative feelings such as fear, horror, anger, guilt, or shame?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q12',
        text: 'Loss of interest in activities that you used to enjoy?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q13',
        text: 'Feeling distant or cut off from other people?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q14',
        text: 'Trouble experiencing positive feelings (for example, being unable to feel happiness or loving feelings for people close to you)?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-d',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q15',
        text: 'Irritable behavior, angry outbursts, or acting aggressively?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-e',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q16',
        text: 'Taking too many risks or doing things that could cause you harm?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-e',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q17',
        text: "Being 'superalert' or watchful or on guard?",
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-e',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q18',
        text: 'Feeling jumpy or easily startled?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-e',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q19',
        text: 'Having difficulty concentrating?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-e',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      },
      {
        id: 'q20',
        text: 'Trouble falling or staying asleep?',
        type: 'likert',
        required: true,
        subscaleId: 'pcl5-cluster-e',
        options: [
          { label: 'Not at all', value: '0', score: 0 },
          { label: 'A little bit', value: '1', score: 1 },
          { label: 'Moderately', value: '2', score: 2 },
          { label: 'Quite a bit', value: '3', score: 3 },
          { label: 'Extremely', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'pcl5-cluster-b', name: 'Cluster B - Intrusions', description: 'Re-experiencing symptoms including intrusive memories, distressing dreams, flashbacks, and emotional/physiological reactivity.' },
      { id: 'pcl5-cluster-c', name: 'Cluster C - Avoidance', description: 'Avoidance of internal thoughts, memories, feelings, or external reminders related to the traumatic event.' },
      { id: 'pcl5-cluster-d', name: 'Cluster D - Cognition & Mood', description: 'Negative alterations in cognitions and mood, including trauma amnesia, negative self/world beliefs, distorted blame, and emotional numbness.' },
      { id: 'pcl5-cluster-e', name: 'Cluster E - Arousal & Reactivity', description: 'Alterations in arousal and reactivity, including irritability/aggression, reckless behavior, hypervigilance, exaggerated startle, concentration problems, and sleep disturbance.' }
    ],
    scoreRanges: [
      { min: 0, max: 15, label: 'Minimal Trauma Symptom Severity', color: 'emerald', severity: 'low', message: 'Report indicates low trauma-related intrusion, avoidance, or arousal over the past month.' },
      { min: 16, max: 30, label: 'Mild to Moderate Posttraumatic Distress', color: 'amber', severity: 'normal', message: 'Moderate reporting of intrusive thoughts or hyperarousal. Does not meet standard clinical cutoff, but supportive monitoring is advised.' },
      { min: 31, max: 80, label: 'High Severity (Meets Clinical Cutoff >= 31)', color: 'rose', severity: 'severe', message: 'Total score meets or exceeds the established clinical threshold (>= 31). Suggests significant posttraumatic distress across intrusion, avoidance, cognitive alteration, and hyperarousal clusters. Comprehensive clinical assessment recommended.' }
    ]
  },
  {
    id: 'q-stait',
    title: 'State-Trait Anxiety Inventory - Trait Form (STAI-T)',
    description: 'A 20-item gold-standard clinical and research instrument measuring dispositional trait anxiety—evaluating long-term, stable individual differences in anxiety proneness, emotional reactivity, and worry.',
    categoryId: 'cat-anxiety',
    active: true,
    version: 1,
    estTime: '4-5 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    instructions: 'A number of statements which people have used to describe themselves are given below. Read each statement and select the option that indicates how you GENERALLY feel.',
    questions: [
      {
        id: 'q1',
        text: 'I feel pleasant.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q2',
        text: 'I feel nervous and restless.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q3',
        text: 'I feel satisfied with myself.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q4',
        text: 'I wish I could be as happy as others seem to be.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q5',
        text: 'I feel like a failure.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q6',
        text: 'I feel rested.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q7',
        text: "I am 'calm, cool, and collected'.",
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q8',
        text: 'I feel that difficulties are piling up so that I cannot overcome them.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q9',
        text: "I worry too much over something that really doesn't matter.",
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q10',
        text: 'I am happy.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q11',
        text: 'I have disturbing thoughts.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q12',
        text: 'I lack self-confidence.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q13',
        text: 'I feel secure.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q14',
        text: 'I make decisions easily.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q15',
        text: 'I feel inadequate.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q16',
        text: 'I am content.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q17',
        text: 'Some unimportant thought runs through my mind and bothers me.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q18',
        text: "I take disappointments so keenly that I can't put them out of my mind.",
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      },
      {
        id: 'q19',
        text: 'I am a steady person.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-absent',
        options: [
          { label: 'Almost Never', value: '1', score: 4 },
          { label: 'Sometimes', value: '2', score: 3 },
          { label: 'Often', value: '3', score: 2 },
          { label: 'Almost Always', value: '4', score: 1 }
        ]
      },
      {
        id: 'q20',
        text: 'I get in a state of tension or turmoil as I think over my recent concerns and interests.',
        type: 'likert',
        required: true,
        subscaleId: 'stai-present',
        options: [
          { label: 'Almost Never', value: '1', score: 1 },
          { label: 'Sometimes', value: '2', score: 2 },
          { label: 'Often', value: '3', score: 3 },
          { label: 'Almost Always', value: '4', score: 4 }
        ]
      }
    ],
    subscales: [
      { id: 'stai-absent', name: 'Trait Anxiety Absent (Reverse Coded)', description: 'Evaluates positive affective states, emotional calm, self-satisfaction, and stability.' },
      { id: 'stai-present', name: 'Trait Anxiety Present', description: 'Evaluates feelings of tension, apprehension, persistent worry, inadequacy, and emotional turmoil.' }
    ],
    scoreRanges: [
      { min: 20, max: 37, label: 'Low Trait Anxiety', color: 'emerald', severity: 'low', message: 'High emotional stability, low vulnerability to stress, and calm disposition across general life circumstances.' },
      { min: 38, max: 44, label: 'Moderate / Average Trait Anxiety', color: 'amber', severity: 'normal', message: 'Aligns with typical adult baseline averages (~38-44). Moderate, manageable levels of daily worry and tension.' },
      { min: 45, max: 80, label: 'High Trait Anxiety (Elevated Clinical Vulnerability)', color: 'rose', severity: 'severe', message: 'High dispositional anxiety, chronic worry, and frequent feelings of tension, inadequacy, or turmoil. Clinically significant threshold often set at >= 38–40 depending on cohort norms.' }
    ]
  },
  {
    id: 'q-panas20',
    title: 'Positive and Negative Affect Schedule (PANAS — 20 Items)',
    description: 'A 20-item benchmark questionnaire comprising two 10-item mood scales measuring two dominant dimensions of affective experience: Positive Affect (PA) and Negative Affect (NA).',
    categoryId: 'cat-mood',
    active: true,
    version: 1,
    estTime: '3-4 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    instructions: 'This scale consists of a number of words that describe different feelings and emotions. Read each item and select the appropriate answer next to that word. Indicate to what extent you feel this way IN GENERAL or GENERALLY ON AVERAGE.',
    questions: [
      {
        id: 'q1',
        text: 'Interested',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q2',
        text: 'Distressed',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q3',
        text: 'Excited',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q4',
        text: 'Upset',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q5',
        text: 'Strong',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q6',
        text: 'Guilty',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q7',
        text: 'Scared',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q8',
        text: 'Hostile',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q9',
        text: 'Enthusiastic',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q10',
        text: 'Proud',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q11',
        text: 'Irritable',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q12',
        text: 'Alert',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q13',
        text: 'Ashamed',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q14',
        text: 'Inspired',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q15',
        text: 'Nervous',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q16',
        text: 'Determined',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q17',
        text: 'Attentive',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q18',
        text: 'Jittery',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q19',
        text: 'Active',
        type: 'likert',
        required: true,
        subscaleId: 'panas-pa',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      },
      {
        id: 'q20',
        text: 'Afraid',
        type: 'likert',
        required: true,
        subscaleId: 'panas-na',
        options: [
          { label: 'Very slightly or not at all', value: '1', score: 1 },
          { label: 'A little', value: '2', score: 2 },
          { label: 'Moderately', value: '3', score: 3 },
          { label: 'Quite a bit', value: '4', score: 4 },
          { label: 'Extremely', value: '5', score: 5 }
        ]
      }
    ],
    subscales: [
      { id: 'panas-pa', name: 'Positive Affect (PA)', description: 'Reflects the extent to which a person feels enthusiastic, active, alert, determined, and proudly engaged.' },
      { id: 'panas-na', name: 'Negative Affect (NA)', description: 'Reflects general dimension of subjective distress and unpleasurable engagement (e.g., guilt, fear, hostility, nervousness, irritability).' }
    ],
    scoreRanges: [
      { min: 20, max: 45, label: 'Low Affective Activation', color: 'teal', severity: 'low', message: 'Overall affect reporting shows low to moderate intensity. Examine subscales: PA (10-50) reflects positive motivation and energy, while NA (10-50) reflects subjective distress.' },
      { min: 46, max: 70, label: 'Balanced Affect Profile', color: 'amber', severity: 'normal', message: 'Moderate overall affective intensity. Compare Positive Affect (PA) against Negative Affect (NA) subscale scores for detailed mood balance.' },
      { min: 71, max: 100, label: 'High Affective Activation', color: 'rose', severity: 'moderate', message: 'High emotional reactivity. Check whether elevated scores stem from high Positive Affect (vitality/enthusiasm) or high Negative Affect (distress/anxiety).' }
    ]
  },
  {
    id: 'q-ipip60',
    title: 'IPIP-NEO-60 Big Five Personality Inventory',
    description: 'A comprehensive 60-item self-report inventory measuring the five major domains of personality: Neuroticism, Extraversion, Openness to Experience, Agreeableness, and Conscientiousness (12 items per domain).',
    categoryId: 'cat-personality',
    active: true,
    version: 1,
    estTime: '8-10 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    instructions: 'Please describe yourself as you generally are now, not as you wish to be in the future. Describe yourself as you honestly see yourself in relation to other people you know of your same sex and age.',
    questions: [
      { id: 'q1', text: 'Worry about things.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q2', text: 'Get stressed out easily.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q3', text: 'Get upset easily.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q4', text: 'Have frequent mood swings.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q5', text: 'Change my mood a lot.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q6', text: 'Get irritated easily.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q7', text: 'Am relaxed most of the time.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q8', text: 'Seldom feel blue.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q9', text: 'Remain calm under pressure.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q10', text: 'Rarely get irritated.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q11', text: 'Keep my cool in stressful situations.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q12', text: 'Rarely feel depressed.', type: 'likert', required: true, subscaleId: 'ipip60-neuroticism', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q13', text: 'Am the life of the party.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q14', text: 'Feel comfortable around people.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q15', text: 'Start conversations easily.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q16', text: 'Talk to a lot of different people at parties.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q17', text: 'Love large social gatherings.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q18', text: 'Make friends easily.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q19', text: "Don't talk a lot.", type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q20', text: 'Keep in the background.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q21', text: 'Have little to say.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q22', text: "Don't like to draw attention to myself.", type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q23', text: 'Am quiet around strangers.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q24', text: 'Prefer to stay in the background.', type: 'likert', required: true, subscaleId: 'ipip60-extraversion', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q25', text: 'Have a rich vocabulary.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q26', text: 'Have a vivid imagination.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q27', text: 'Have excellent ideas.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q28', text: 'Am quick to understand complex concepts.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q29', text: 'Spend time reflecting on deep topics.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q30', text: 'Am full of creative ideas.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q31', text: 'Have difficulty understanding abstract ideas.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q32', text: 'Am not interested in abstract ideas.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q33', text: 'Do not have a good imagination.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q34', text: 'Seldom look for deeper meaning in things.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q35', text: 'Avoid philosophical discussions.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q36', text: 'Do not enjoy unraveling complex problems.', type: 'likert', required: true, subscaleId: 'ipip60-openness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q37', text: "Sympathize with others' feelings.", type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q38', text: 'Have a soft heart.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q39', text: 'Take time out for others.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q40', text: "Feel others' emotions.", type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q41', text: 'Make people feel at ease.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q42', text: 'Am interested in people.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q43', text: 'Am not really interested in others.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q44', text: 'Insult people when angry.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q45', text: "Am not interested in other people's problems.", type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q46', text: 'Feel little concern for others.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q47', text: 'Am hard to get to know.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q48', text: 'Am indifferent to the feelings of others.', type: 'likert', required: true, subscaleId: 'ipip60-agreeableness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q49', text: 'Am always prepared.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q50', text: 'Pay attention to details.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q51', text: 'Get chores done right away.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q52', text: 'Like order and neatness.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q53', text: 'Follow a schedule.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q54', text: 'Am exacting in my work.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 1 }, { label: 'Moderately Inaccurate', value: '2', score: 2 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 4 }, { label: 'Very Accurate', value: '5', score: 5 }] },
      { id: 'q55', text: 'Leave my belongings around.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q56', text: 'Make a mess of things.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q57', text: 'Often forget to put things back in their proper place.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q58', text: 'Shirk my duties.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q59', text: 'Postpone decisions until the last moment.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] },
      { id: 'q60', text: 'Am careless in my work.', type: 'likert', required: true, subscaleId: 'ipip60-conscientiousness', options: [{ label: 'Very Inaccurate', value: '1', score: 5 }, { label: 'Moderately Inaccurate', value: '2', score: 4 }, { label: 'Neither Accurate nor Inaccurate', value: '3', score: 3 }, { label: 'Moderately Accurate', value: '4', score: 2 }, { label: 'Very Accurate', value: '5', score: 1 }] }
    ],
    subscales: [
      { id: 'ipip60-neuroticism', name: 'Neuroticism (Emotional Instability)', description: 'Evaluates emotional reactivity, tendency to experience negative affects, vulnerability to stress, and mood volatility.' },
      { id: 'ipip60-extraversion', name: 'Extraversion (Sociability & Energy)', description: 'Evaluates assertiveness, sociability, positive emotionality, energy level, and preference for social stimulation.' },
      { id: 'ipip60-openness', name: 'Openness to Experience (Intellect & Imagination)', description: 'Evaluates intellectual curiosity, imagination, aesthetic appreciation, preference for novelty, and complex reflection.' },
      { id: 'ipip60-agreeableness', name: 'Agreeableness (Compassion & Cooperation)', description: 'Evaluates empathy, altruism, trust, cooperativeness, prosocial concern, and interpersonal warmness.' },
      { id: 'ipip60-conscientiousness', name: 'Conscientiousness (Order & Discipline)', description: 'Evaluates organization, goal-directed behavior, thoroughness, self-discipline, duty, and systematic achievement striving.' }
    ],
    scoreRanges: [
      { min: 12, max: 27, label: 'Low Domain Level', color: 'slate', severity: 'low', message: 'Demonstrates low expression of this domain relative to the general population (Mean < 2.33).' },
      { min: 28, max: 44, label: 'Moderate Domain Level', color: 'teal', severity: 'normal', message: 'Demonstrates an average, balanced expression of this personality domain in daily life (Mean 2.33 – 3.67).' },
      { min: 45, max: 60, label: 'High Domain Level', color: 'emerald', severity: 'high', message: 'Demonstrates prominent, high expression of this personality domain (Mean > 3.67).' }
    ]
  },
  {
    id: 'q-bsi53',
    title: 'Brief Symptom Inventory (BSI-53)',
    description: 'A 53-item gold-standard clinical symptom checklist evaluating psychological distress across 9 primary symptom dimensions (Somatization, Obsessive-Compulsive, Interpersonal Sensitivity, Depression, Anxiety, Hostility, Phobic Anxiety, Paranoid Ideation, and Psychoticism) plus the Global Severity Index (GSI).',
    categoryId: 'cat-clinical',
    active: true,
    version: 1,
    estTime: '6-8 min',
    accessPolicy: 'guest_allowed',
    retakePolicy: { allowRetake: true, minIntervalDays: 7, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' },
    instructions: 'Below is a list of problems people sometimes have. Please read each one carefully and select the response that best describes HOW MUCH THAT PROBLEM HAS BOTHERED OR DISTRESSED YOU DURING THE PAST 7 DAYS, INCLUDING TODAY.',
    questions: [
      { id: 'q1', text: 'Faintness or dizziness.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q2', text: 'Pains in heart or chest.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q3', text: 'Nausea or upset stomach.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q4', text: 'Shortness of breath.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q5', text: 'Numbness or tingling in parts of your body.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q6', text: 'Feeling weak in parts of your body.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q7', text: 'Heavy feelings in your arms or legs.', type: 'likert', required: true, subscaleId: 'bsi-somatization', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q8', text: "Repeated unpleasant thoughts that won't leave your mind.", type: 'likert', required: true, subscaleId: 'bsi-obsessive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q9', text: 'Trouble remembering things.', type: 'likert', required: true, subscaleId: 'bsi-obsessive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q10', text: 'Feeling blocked in getting things done.', type: 'likert', required: true, subscaleId: 'bsi-obsessive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q11', text: 'Having to check and double-check what you do.', type: 'likert', required: true, subscaleId: 'bsi-obsessive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q12', text: 'Difficulty making decisions.', type: 'likert', required: true, subscaleId: 'bsi-obsessive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q13', text: 'Your mind going blank.', type: 'likert', required: true, subscaleId: 'bsi-obsessive', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q14', text: 'Feeling critical of others.', type: 'likert', required: true, subscaleId: 'bsi-interpersonal', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q15', text: 'Feeling shy or uneasy with the opposite sex.', type: 'likert', required: true, subscaleId: 'bsi-interpersonal', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q16', text: 'Your feelings being easily hurt.', type: 'likert', required: true, subscaleId: 'bsi-interpersonal', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q17', text: 'Feeling that people are unfriendly or dislike you.', type: 'likert', required: true, subscaleId: 'bsi-interpersonal', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q18', text: 'Feeling inferior to others.', type: 'likert', required: true, subscaleId: 'bsi-interpersonal', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q19', text: 'Feeling no interest in things.', type: 'likert', required: true, subscaleId: 'bsi-depression', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q20', text: 'Feeling lonely.', type: 'likert', required: true, subscaleId: 'bsi-depression', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q21', text: 'Feeling blue or sad.', type: 'likert', required: true, subscaleId: 'bsi-depression', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q22', text: 'Feeling hopeless about the future.', type: 'likert', required: true, subscaleId: 'bsi-depression', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q23', text: 'Feeling worthlessness.', type: 'likert', required: true, subscaleId: 'bsi-depression', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q24', text: 'Thoughts of ending your life.', type: 'likert', required: true, subscaleId: 'bsi-depression', isSafetyItem: true, options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q25', text: 'Nervousness or shakiness inside.', type: 'likert', required: true, subscaleId: 'bsi-anxiety', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q26', text: 'Feeling tense or keyed up.', type: 'likert', required: true, subscaleId: 'bsi-anxiety', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q27', text: 'Suddenly scared for no reason.', type: 'likert', required: true, subscaleId: 'bsi-anxiety', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q28', text: 'Feeling fearful.', type: 'likert', required: true, subscaleId: 'bsi-anxiety', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q29', text: 'Feeling easily annoyed or irritated.', type: 'likert', required: true, subscaleId: 'bsi-hostility', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q30', text: 'Temper outbursts that you could not control.', type: 'likert', required: true, subscaleId: 'bsi-hostility', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q31', text: 'Urges to beat, injure, or harm someone.', type: 'likert', required: true, subscaleId: 'bsi-hostility', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q32', text: 'Getting into frequent arguments.', type: 'likert', required: true, subscaleId: 'bsi-hostility', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q33', text: 'Shouting or throwing things.', type: 'likert', required: true, subscaleId: 'bsi-hostility', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q34', text: 'Spells of terror or panic.', type: 'likert', required: true, subscaleId: 'bsi-phobic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q35', text: 'Feeling afraid in open spaces or on the streets.', type: 'likert', required: true, subscaleId: 'bsi-phobic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q36', text: 'Feeling afraid to go out of your house alone.', type: 'likert', required: true, subscaleId: 'bsi-phobic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q37', text: 'Feeling afraid to travel on buses, subways, or trains.', type: 'likert', required: true, subscaleId: 'bsi-phobic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q38', text: 'Having to avoid certain places or activities because they frighten you.', type: 'likert', required: true, subscaleId: 'bsi-phobic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q39', text: 'Feeling uneasy in crowds, such as shopping or at a movie.', type: 'likert', required: true, subscaleId: 'bsi-phobic', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q40', text: 'Feeling others are to blame for most of your troubles.', type: 'likert', required: true, subscaleId: 'bsi-paranoid', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q41', text: 'Feeling that most people cannot be trusted.', type: 'likert', required: true, subscaleId: 'bsi-paranoid', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q42', text: 'Feeling that you are being watched or talked about by others.', type: 'likert', required: true, subscaleId: 'bsi-paranoid', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q43', text: 'Having ideas or beliefs that others do not share.', type: 'likert', required: true, subscaleId: 'bsi-paranoid', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q44', text: 'Feeling that people will take advantage of you if you let them.', type: 'likert', required: true, subscaleId: 'bsi-paranoid', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q45', text: 'Having thoughts that are not your own.', type: 'likert', required: true, subscaleId: 'bsi-psychoticism', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q46', text: 'Hearing voices that other people do not hear.', type: 'likert', required: true, subscaleId: 'bsi-psychoticism', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q47', text: 'Other people knowing your private thoughts.', type: 'likert', required: true, subscaleId: 'bsi-psychoticism', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q48', text: 'The idea that something is wrong with your mind.', type: 'likert', required: true, subscaleId: 'bsi-psychoticism', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q49', text: 'Never feeling close to another person.', type: 'likert', required: true, subscaleId: 'bsi-psychoticism', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q50', text: 'Poor appetite.', type: 'likert', required: true, subscaleId: 'bsi-additional', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q51', text: 'Trouble falling asleep.', type: 'likert', required: true, subscaleId: 'bsi-additional', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q52', text: 'Thoughts of death or dying.', type: 'likert', required: true, subscaleId: 'bsi-additional', isSafetyItem: true, options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] },
      { id: 'q53', text: 'Feelings of guilt.', type: 'likert', required: true, subscaleId: 'bsi-additional', options: [{ label: 'Not at all', value: '0', score: 0 }, { label: 'A little bit', value: '1', score: 1 }, { label: 'Moderately', value: '2', score: 2 }, { label: 'Quite a bit', value: '3', score: 3 }, { label: 'Extremely', value: '4', score: 4 }] }
    ],
    subscales: [
      { id: 'bsi-somatization', name: 'Somatization', description: 'Evaluates distress arising from perceptions of bodily dysfunction (cardiovascular, gastrointestinal, respiratory, somatic pain, and physical weakness).' },
      { id: 'bsi-obsessive', name: 'Obsessive-Compulsive', description: 'Evaluates unyielding intrusive thoughts, repetitive checking behaviors, executive blocking, memory difficulties, and cognitive inertia.' },
      { id: 'bsi-interpersonal', name: 'Interpersonal Sensitivity', description: 'Evaluates feelings of personal inadequacy, self-consciousness, interpersonal uneasiness, hypersensitivity to expectations, and social discomfort.' },
      { id: 'bsi-depression', name: 'Depression', description: 'Evaluates core symptoms of clinical depression including dysphoric mood, lack of motivation, suicidal ideation, hopelessness, and feelings of worthlessness.' },
      { id: 'bsi-anxiety', name: 'Anxiety', description: 'Evaluates signs of clinical anxiety such as internal shakiness, subjective tension, acute fright, and panic apprehension.' },
      { id: 'bsi-hostility', name: 'Hostility', description: 'Evaluates thoughts, feelings, or actions characteristic of anger, irritability, uncontrolled temper outbursts, and urges to harm.' },
      { id: 'bsi-phobic', name: 'Phobic Anxiety', description: 'Evaluates persistent, irrational fear responses related to open spaces, travel, crowds, or leaving home alone.' },
      { id: 'bsi-paranoid', name: 'Paranoid Ideation', description: 'Evaluates suspiciousness, grandiosity, mistrust, fear of loss of autonomy, and attributing troubles to external blame.' },
      { id: 'bsi-psychoticism', name: 'Psychoticism', description: 'Evaluates feelings of social alienation, cognitive disruption, thought broadcasting, auditory hallucinations, and schizoid indicators.' },
      { id: 'bsi-additional', name: 'Additional Global Items', description: 'Assesses appetite disturbance, sleep onset problems, thoughts of death, and guilt feelings.' }
    ],
    scoreRanges: [
      { min: 0, max: 26, label: 'Low Clinical Symptom Burden', color: 'emerald', severity: 'low', message: 'Overall distress is low (GSI 0.00–0.50). Symptoms reported are non-clinical or transient.' },
      { min: 27, max: 66, label: 'Moderate Clinical Symptom Burden', color: 'amber', severity: 'normal', message: 'Moderate reporting of psychological distress across multiple symptom dimensions (GSI 0.51–1.25). Supportive counseling or lifestyle monitoring advised.' },
      { min: 67, max: 212, label: 'High Clinical Symptom Burden (Elevated Clinical Risk)', color: 'rose', severity: 'severe', message: 'Total GSI score meets or exceeds standard clinical caseness thresholds (GSI >= 0.63–1.00 depending on normative group). Indicates significant distress across cognitive, affective, or somatic domains. Comprehensive clinical evaluation recommended.' }
    ]
  }
];

// ==========================================
// COMPOSITE ASSESSMENT INITIAL DATA
// ==========================================

import { CompositeAssessment, CompositeAssessmentSession, SavedCompositeTestCase, CompositeApprovalRecord, CompositeVersion } from '../types';

export const INITIAL_COMPOSITES: CompositeAssessment[] = [
  {
    id: 'c-leadership-demo',
    title: 'Executive Leadership & Adaptability Profile (Demo Composite)',
    description: 'A demo composite assessment combining social preferences and emotional resilience into a unified 15-item experience. Evaluates readiness for rapid-pivot leadership.',
    active: true,
    version: 1,
    estTime: '4 min',
    purpose: 'Strategic Talent Alignment & Agility Benchmarking',
    instructions: 'Welcome to the Executive Agility Evaluation. This single-session flow merges two distinct sub-instruments: Social Style and Stress Resilience. Please answer all prompts transparently.',
    consentText: 'I understand this is a demo composite simulation for technical validation. No diagnostic claims are made.',
    components: [
      {
        scaleId: 'q-gad7',
        scaleVersion: 1,
        weight: 1.5,
        normalization: {
          method: 'min_max',
          minScore: 0,
          maxScore: 21,
          direction: 'negative',
          sourceOutput: 'raw',
          version: 1
        }
      },
      {
        scaleId: 'q-brs',
        scaleVersion: 1,
        weight: 1.0,
        normalization: {
          method: 'min_max',
          minScore: 6,
          maxScore: 30,
          direction: 'positive',
          sourceOutput: 'raw',
          version: 1
        }
      }
    ],
    domains: [
      {
        id: 'dom-interpersonal',
        name: 'Interpersonal Alignment',
        description: 'Measures collaborative agility and extraverted group facilitation preferences.',
        componentScaleIds: ['q-gad7']
      },
      {
        id: 'dom-emotional',
        name: 'Regulatory Stamina',
        description: 'Assesses structural calm and response threshold during acute challenges.',
        componentScaleIds: ['q-brs']
      }
    ],
    scoreRanges: [
      {
        min: 0,
        max: 40,
        label: 'Reflective Independent Contributor (Demo Composite)',
        message: 'You score in the deliberate adaptive spectrum. You are highly comfortable conducting isolated technical depth, and may need deliberate structures to prevent cognitive fatigue in rapid-fire public environments.',
        strengths: 'Deep logical focus, calculated task pacing, minimal reliance on external noise.',
        challenges: 'Vulnerable to sudden social battery drain, slower response pivot times.',
        nextSteps: 'Schedule focused solitary work blocks in between collaborative sprints to maintain energetic balance.'
      },
      {
        min: 41,
        max: 75,
        label: 'Balanced Adaptable Facilitator (Demo Composite)',
        message: 'Your scores show a highly functional ambiverted poise. You transition smoothly between collaborative alignment and focused technical contribution, showing durable adaptive buffers under normal stressors.',
        strengths: 'High situational flexibility, stable regulatory composure, strong receptive listening.',
        challenges: 'May experience strain if forced too far into permanent isolation or permanent overstimulation.',
        nextSteps: 'Explicitly define group vs solo task allocations inside weekly agendas.'
      },
      {
        min: 76,
        max: 100,
        label: 'High-Agility Collaborative Catalyst (Demo Composite)',
        message: 'You operate in the energetic leadership spectrum. You absorb high-pressure social interaction as an energetic fuel, maintaining high emotional control and immediate strategic adaptation when frameworks shift.',
        strengths: 'Inspirational group dynamics, rapid structural pivots, immediate emotional recovery.',
        challenges: 'Can inadvertently overshadow quieter peer insights or exhaust team pacing.',
        nextSteps: 'Incorporate deliberate strategic pauses to let quieter team members share reflective suggestions.'
      }
    ],
    visibilitySettings: {
      showScaleNames: true,
      showScaleBoundaries: true,
      showDomains: true,
      showComponentScores: true
    },
    missingDataRule: {
      minComponentsRequired: 1,
      exclusionPolicy: 'allow_incomplete'
    }
  }
];

export const INITIAL_COMPOSITE_TEST_CASES: SavedCompositeTestCase[] = [
  {
    id: 'tc-max-score',
    compositeId: 'c-leadership-demo',
    name: 'Maximum Theoretical Outcome',
    answers: {
      'ext-q1': '3', // Score 3
      'ext-q2': '1', // Strongly Disagree (reversed score is 4) -> total 7/7
      'emo-q1': '2', // Agree (Score 2)
      'emo-q2': '0'  // Disagree (reversed score is 2) -> total 4/4
    },
    expectedScore: 100,
    expectedBand: 'High-Agility Collaborative Catalyst (Demo Composite)'
  },
  {
    id: 'tc-min-score',
    compositeId: 'c-leadership-demo',
    name: 'Minimum Theoretical Outcome',
    answers: {
      'ext-q1': '0', // Score 0
      'ext-q2': '4', // Strongly Agree (reversed score is 1) -> total 1/7
      'emo-q1': '0', // Disagree (Score 0)
      'emo-q2': '2'  // Agree (reversed score is 0) -> total 0/4
    },
    expectedScore: 0,
    expectedBand: 'Reflective Independent Contributor (Demo Composite)'
  }
];

export const INITIAL_COMPOSITE_APPROVALS: CompositeApprovalRecord[] = [
  {
    id: 'appr-leadership',
    compositeId: 'c-leadership-demo',
    version: 1,
    approvedBy: 'admin',
    approvedAt: new Date(Date.now() - 86400000).toISOString(),
    comments: 'Passed structural validation checks. Ready for public talent screening.'
  }
];

export const INITIAL_COMPOSITE_VERSIONS: CompositeVersion[] = [
  {
    id: 'c-leadership-demo-1',
    compositeId: 'c-leadership-demo',
    version: 1,
    snapshot: INITIAL_COMPOSITES[0],
    publishedAt: new Date(Date.now() - 86400000).toISOString(),
    publishedBy: 'admin'
  }
];

export const INITIAL_COMPOSITE_SESSIONS: CompositeAssessmentSession[] = [];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  { id: 'log-1', timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), user: 'System', action: 'INITIALIZE_DB', details: 'Database pre-populated with standard clinically validated templates.' },
  { id: 'log-2', timestamp: new Date(Date.now() - 86400000).toISOString(), user: 'admin', action: 'PUBLISH_SURVEY', details: 'Published GAD-7 Anxiety Scale version 1.' },
  { id: 'log-3', timestamp: new Date(Date.now() - 43200000).toISOString(), user: 'admin', action: 'PUBLISH_COMPOSITE', details: 'Published Executive Leadership & Adaptability Profile (Demo Composite) version 1.' }
];

export const INITIAL_SESSIONS: SessionResult[] = [
  { id: 'sess-1', questionnaireId: 'q-gad7', version: 1, startedAt: new Date(Date.now() - 3600000 * 4).toISOString(), completedAt: new Date(Date.now() - 3600000 * 3.9).toISOString(), answers: {}, results: { score: 4, matchedBand: { min: 0, max: 4, label: 'Minimal Anxiety', color: 'emerald', severity: 'minimal', message: 'Your scores represent minimal anxiety.' } } },
  { id: 'sess-2', questionnaireId: 'q-gad7', version: 1, startedAt: new Date(Date.now() - 3600000 * 2).toISOString(), completedAt: new Date(Date.now() - 3600000 * 1.9).toISOString(), answers: {}, results: { score: 12, matchedBand: { min: 10, max: 14, label: 'Moderate Anxiety', color: 'amber', severity: 'moderate', message: 'Your score indicates moderate levels of anxiety.' } } },
  { id: 'sess-3', questionnaireId: 'q-brs', version: 1, startedAt: new Date(Date.now() - 3600000).toISOString(), completedAt: new Date(Date.now() - 3600000 * 0.95).toISOString(), answers: {}, results: { score: 23, matchedBand: { min: 18, max: 25, label: 'Normal Resilience', color: 'teal', severity: 'normal', message: 'Your resilience matches healthy baseline averages.' } } }
];

export const INITIAL_PROFILE_DOMAINS: ProfileDomain[] = [
  { id: 'dom-mood', name: 'Mood & Emotional Well-Being', description: 'Evaluations focused on emotional patterns, energy levels, worry loops, and general affect.' },
  { id: 'dom-resilience', name: 'Resilience & Stress Adaptability', description: 'Measures of stress threshold, mental bounce-back rates, and situational agility.' }
];

export const INITIAL_PROFILE_METRIC_OUTPUTS: ProfileMetricOutput[] = [
  {
    id: 'm-gad7',
    name: 'GAD-7 Anxiety Scale',
    sourceScaleId: 'q-gad7',
    sourceType: 'raw',
    normalizationMethod: 'min_max',
    scoreDirection: 'negative', // lower is better (less anxiety = better mood)
    domainId: 'dom-mood',
    contributionWeight: 1.0,
    validityDays: 90,
    minimumCompletenessRequired: true,
    eligibleForOverall: true
  },
  {
    id: 'm-brs',
    name: 'Brief Resilience Scale',
    sourceScaleId: 'q-brs',
    sourceType: 'raw',
    normalizationMethod: 'min_max',
    scoreDirection: 'positive', // higher is better (more resilience)
    domainId: 'dom-resilience',
    contributionWeight: 1.0,
    validityDays: 90,
    minimumCompletenessRequired: true,
    eligibleForOverall: true
  }
];

export const INITIAL_INTERPRETATION_RULES: InterpretationRule[] = [
  {
    id: 'rule-thriving',
    name: 'Thriving Adaptive Profile',
    priority: 10,
    domainCriteria: {
      'dom-mood': { min: 70, max: 100 },
      'dom-resilience': { min: 70, max: 100 }
    },
    title: 'Thriving Adaptive Profile',
    summary: 'Outstanding psychological resilience paired with healthy, stable emotional margins.',
    message: 'Your profile demonstrates exceptional coping capacity. You navigate active stressors while retaining robust regulatory composure and positive affect. Your psychological resources are highly responsive.',
    strengths: 'Rapid stress recovery, strong mindfulness anchors, stable self-regulation.',
    challenges: 'Occasional risk of over-extension due to high confidence under heavy loading.',
    nextSteps: 'Engage in proactive peer mentorship or leadership initiatives to channel your psychological agility.'
  },
  {
    id: 'rule-vulnerable',
    name: 'Situational Vulnerability',
    priority: 5,
    domainCriteria: {
      'dom-resilience': { min: 0, max: 49 }
    },
    title: 'Situational Stress Vulnerability',
    summary: 'Adequate baseline emotional mood, but vulnerable rebound capacity under stress.',
    message: 'Your assessments indicate that while your day-to-day emotional state is relatively stable, your structural resilience reserves are lowered. You are prone to sudden stress overload or cognitive fatigue during acute transitions.',
    strengths: 'Maintains daily operational focus under standard, highly predictable circumstances.',
    challenges: 'Vulnerable to cognitive exhaustion, irritability, and ruminative anxiety when plans change.',
    nextSteps: 'Integrate systematic breaks, structured physiological breathing cycles, and check in with supportive counseling resources.'
  },
  {
    id: 'rule-strain',
    name: 'Elevated Emotional Strain',
    priority: 6,
    domainCriteria: {
      'dom-mood': { min: 0, max: 49 }
    },
    title: 'Elevated Emotional & Somatic Strain',
    summary: 'Elevated anxiety or emotional fatigue draining daily psychological energy.',
    message: 'Your scores align with elevated somatic tension and active worry patterns. This chronic friction is likely draining your daily mental energy and affecting your focus, physical rest, and self-perception.',
    strengths: 'Active self-awareness and willingness to participate in self-assessment.',
    challenges: 'High somatic restlessness, trouble unwinding, constant anticipating worry.',
    nextSteps: 'We highly suggest arranging an evidence-based consult with a qualified primary health provider or mental health counselor to unpack these trends.'
  },
  {
    id: 'rule-balanced',
    name: 'Standard Coping Balance',
    priority: 1,
    domainCriteria: {}, // Catch-all fallback
    title: 'Standard Coping Balance',
    summary: 'A standard psychological balance with functional baseline capacities.',
    message: 'Your scores represent stable baseline functioning. You possess standard self-regulatory assets and navigate life stressors with typical coping responses, showing occasional situational anxiety.',
    strengths: 'Healthy baseline functioning in low-to-moderate stress environments.',
    challenges: 'Occasional somatic strain or anxiety peaks during major life events.',
    nextSteps: 'Engage in regular sleep hygiene, physical activity, and social connection to further support emotional stability.'
  }
];

// Pre-populate with a demo client: client@mindsquore.com / mindsquore2026
// SHA-256 of "mindsquore2026mindsquoresalt2026" is computed at runtime or saved here.
// Let's store client accounts.
export const INITIAL_CLIENTS: User[] = [
  {
    id: 'u-admin-discussionsolutionspakka',
    portals: ['client', 'control', 'research', 'organization', 'reviewer'],
    username: 'discussionsolutionspakka@gmail.com',
    email: 'discussionsolutionspakka@gmail.com',
    role: 'administrator',
    name: 'Discussion Solutions Pakka (Admin)',
    verified: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'u-demo-client',
    portals: ['client'],
    username: 'client@mindsquore.com',
    email: 'client@mindsquore.com',
    passwordHash: '8ea41e06d9d060fbef1a89b3f36070a2a472c636a048a1352e854fa16bb44869', // SHA-256 hash
    role: 'client',
    name: 'Jane Doe',
    verified: true,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
  }
];

export const INITIAL_WORKSPACES: any[] = [
  {
    id: 'w-demo-workspace',
    name: 'Cognitive Baseline Lab',
    slug: 'cognitive-baseline-lab',
    ownerId: 'u-demo-researcher',
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  }
];

export const INITIAL_WORKSPACE_MEMBERSHIPS: any[] = [
  {
    id: 'mem-u-demo-researcher-demo',
    workspaceId: 'w-demo-workspace',
    userId: 'u-demo-researcher',
    role: 'owner',
    joinedAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'mem-demo-researcher-email-demo',
    workspaceId: 'w-demo-workspace',
    userId: 'demo.researcher@mindsquore.com',
    role: 'owner',
    joinedAt: '2026-01-01T00:00:00.000Z'
  }
];

// ==========================================
// INITIAL SOUND LIBRARIES & SOUNDS
// ==========================================

export const INITIAL_SOUND_LIBRARIES: any[] = [
  {
    id: 'lib-nature',
    name: 'Nature Soundscapes',
    description: 'Generative physical phenomena representing rain, ocean surges, and ambient forests.',
    coverImage: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=150&q=80',
    category: 'Nature',
    displayOrder: 1,
    isVisible: true,
    isPublished: true,
    isArchived: false,
    supportedModes: ['focus', 'zen', 'study', 'detox']
  },
  {
    id: 'lib-ambient',
    name: 'Restorative Ambient Bowls',
    description: 'Additive minor chord oscillators and traditional singing bell resonance.',
    coverImage: 'https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?w=150&q=80',
    category: 'Bells & Bowls',
    displayOrder: 2,
    isVisible: true,
    isPublished: true,
    isArchived: false,
    supportedModes: ['zen', 'detox']
  },
  {
    id: 'lib-cognitive',
    name: 'Cognitive Focus Aids',
    description: 'Binaural wave structures and frequency sweeps designed to promote brainwave entrainment.',
    coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=150&q=80',
    category: 'Binaural Focus',
    displayOrder: 3,
    isVisible: true,
    isPublished: true,
    isArchived: false,
    supportedModes: ['focus', 'study']
  }
];

export const INITIAL_SOUNDS: any[] = [
  {
    id: 's-rain',
    libraryId: 'lib-nature',
    title: 'Calming Rain Shower',
    description: 'Generative low-frequency forest raindrops hitting broad foliage layers.',
    audioUrl: 'rain_synth',
    durationSeconds: 600,
    category: 'Nature',
    tags: ['organic', 'rain', 'relax'],
    creator: 'MindSqore Synthesizer',
    licensing: 'Creative Commons CC-BY-4.0',
    attribution: 'Generative Web Audio Rain',
    loopSuitable: true,
    supportedModes: ['focus', 'zen', 'study'],
    isPublished: true,
    isArchived: false,
    displayOrder: 1
  },
  {
    id: 's-ocean',
    libraryId: 'lib-nature',
    title: 'Pacific Wave Swell',
    description: 'Slow-frequency ocean surf with LFO-modulated lowpass wave rolls.',
    audioUrl: 'ocean_synth',
    durationSeconds: 600,
    category: 'Nature',
    tags: ['water', 'ocean', 'ambient'],
    creator: 'MindSqore Synthesizer',
    licensing: 'Creative Commons CC-BY-4.0',
    attribution: 'Generative Web Audio Ocean',
    loopSuitable: true,
    supportedModes: ['zen', 'focus', 'detox'],
    isPublished: true,
    isArchived: false,
    displayOrder: 2
  },
  {
    id: 's-bowls',
    libraryId: 'lib-ambient',
    title: 'Tibetan Singing Bowls',
    description: 'Detuned additive bell oscillators at 220Hz with long rich ringing decay loops.',
    audioUrl: 'bowl_synth',
    durationSeconds: 600,
    category: 'Bells & Bowls',
    tags: ['bells', 'tibetan', 'harmonic'],
    creator: 'MindSqore Synthesizer',
    licensing: 'Creative Commons CC-BY-4.0',
    attribution: 'Generative Multi-Frequency Bowls',
    loopSuitable: true,
    supportedModes: ['zen', 'detox'],
    isPublished: true,
    isArchived: false,
    displayOrder: 3
  },
  {
    id: 's-birds',
    libraryId: 'lib-nature',
    title: 'Forest Birds Chirping',
    description: 'Warm wind rustle paired with physical modeling of random singing bird sweeps.',
    audioUrl: 'forest_synth',
    durationSeconds: 600,
    category: 'Nature',
    tags: ['birds', 'trees', 'morning'],
    creator: 'MindSqore Synthesizer',
    licensing: 'Creative Commons CC-BY-4.0',
    attribution: 'Generative Birdsong Oscillator',
    loopSuitable: true,
    supportedModes: ['focus', 'study'],
    isPublished: true,
    isArchived: false,
    displayOrder: 4
  },
  {
    id: 's-alpha',
    libraryId: 'lib-cognitive',
    title: 'Theta Binaural Focus',
    description: 'Detuned stereo binaural focus waves (120Hz/128Hz) inducing 8Hz theta-alpha calming focus.',
    audioUrl: 'binaural_synth',
    durationSeconds: 600,
    category: 'Binaural Focus',
    tags: ['alpha', 'binaural', 'deep-study'],
    creator: 'MindSqore Synthesizer',
    licensing: 'Creative Commons CC-BY-4.0',
    attribution: 'Binaural Entrainment Engine',
    loopSuitable: true,
    supportedModes: ['study', 'focus'],
    isPublished: true,
    isArchived: false,
    displayOrder: 5
  }
];

export const INITIAL_JOURNAL_ENTRIES: any[] = [
  {
    id: 'j-demo-1',
    userId: 'u-demo-client',
    title: 'Navigating Morning Resistance',
    body: 'Felt some friction sitting down to study today. My GAD-7 score was slightly elevated yesterday, indicating some underlying somatic tension. Taking deep belly breaths before starting my focus cycle helped ground my attention. Ready to embrace today with self-compassion.',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    lastEditedAt: new Date(Date.now() - 86400000).toISOString(),
    tags: ['morning', 'resistance', 'mindfulness'],
    moodCheckIn: 'neutral',
    isPinned: true,
    isArchived: false,
    durationMinutes: 4
  },
  {
    id: 'j-demo-2',
    userId: 'u-demo-client',
    title: 'Quiet Reflection on Resilience',
    body: 'Completed the Brief Resilience screener and noticed that my coping capacity matches healthy averages. It is reassuring to see evidence of my own adaptability. Even when things feel overwhelming, my nervous system has a natural ability to bounce back.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    lastEditedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    tags: ['insight', 'resilience'],
    moodCheckIn: 'good',
    isPinned: false,
    isArchived: false,
    durationMinutes: 5
  }
];

export function getLocalStorage<T>(key: string, defaultValue: T): T {
  try {
    const data = localStorage.getItem(key);
    if (!data) return defaultValue;
    try {
      return JSON.parse(data);
    } catch (e) {
      if (typeof defaultValue === 'string' || typeof data === 'string') {
        return data as unknown as T;
      }
      return defaultValue;
    }
  } catch (e) {
    return defaultValue;
  }
}

function validateAndSanitize<T>(key: string, value: T): T {
  if (!value) return value;

  try {
    // 1. Validate ms_sessions (Session Results)
    if (key === 'ms_sessions' && Array.isArray(value)) {
      const sanitized = value.filter(item => {
        if (!item || typeof item !== 'object') return false;
        // Require critical session identifier and question link fields
        if (typeof item.id !== 'string' || !item.id) return false;
        if (typeof item.questionnaireId !== 'string' || !item.questionnaireId) return false;
        return true;
      }).map(item => {
        return {
          ...item,
          version: typeof item.version === 'number' ? item.version : 1,
          startedAt: typeof item.startedAt === 'string' ? item.startedAt : new Date().toISOString(),
          completedAt: typeof item.completedAt === 'string' ? item.completedAt : new Date().toISOString(),
          answers: (item.answers && typeof item.answers === 'object') ? item.answers : {},
          results: (item.results && typeof item.results === 'object') ? item.results : { score: 0, matchedBand: {} }
        };
      });
      return sanitized as unknown as T;
    }

    // 2. Validate ms_participant_sessions (Participant research sessions)
    if ((key === 'ms_participant_sessions' || key === 'ms_participant_sessions_temp') && Array.isArray(value)) {
      const sanitized = value.filter(item => {
        if (!item || typeof item !== 'object') return false;
        if (typeof item.id !== 'string' || !item.id) return false;
        return true;
      }).map(item => {
        return {
          ...item,
          publication_id: typeof item.publication_id === 'string' ? item.publication_id : '',
          participant_id: typeof item.participant_id === 'string' ? item.participant_id : 'Pseudonymous',
          status: typeof item.status === 'string' ? item.status : 'completed',
          started_at: typeof item.started_at === 'string' ? item.started_at : new Date().toISOString()
        };
      });
      return sanitized as unknown as T;
    }

    // 3. Validate ms_battery_sessions / mindscore_battery_sessions (Battery sessions)
    if ((key === 'ms_battery_sessions' || key === 'mindscore_battery_sessions') && Array.isArray(value)) {
      const sanitized = value.filter(item => {
        if (!item || typeof item !== 'object') return false;
        if (typeof item.id !== 'string' || !item.id) return false;
        return true;
      }).map(item => {
        return {
          ...item,
          batteryId: typeof item.batteryId === 'string' ? item.batteryId : '',
          status: typeof item.status === 'string' ? item.status : 'completed',
          startedAt: typeof item.startedAt === 'string' ? item.startedAt : new Date().toISOString()
        };
      });
      return sanitized as unknown as T;
    }

    // 4. Validate ms_raw_submissions
    if (key === 'ms_raw_submissions' && Array.isArray(value)) {
      const sanitized = value.filter(item => {
        if (!item || typeof item !== 'object') return false;
        if (typeof item.id !== 'string' || !item.id) return false;
        return true;
      }).map(item => {
        return {
          ...item,
          session_id: typeof item.session_id === 'string' ? item.session_id : '',
          responses: typeof item.responses === 'string' ? item.responses : '[]',
          submitted_at: typeof item.submitted_at === 'string' ? item.submitted_at : new Date().toISOString()
        };
      });
      return sanitized as unknown as T;
    }
  } catch (err) {
    console.warn(`Validation layer bypassed for key "${key}" due to unexpected error:`, err);
  }

  return value;
}

export function saveLocalStorage<T>(key: string, value: T): void {
  try {
    const userSessionKeys = [
      'ms_sessions',
      'ms_battery_sessions',
      'ms_composite_sessions',
      'ms_journal_entries',
      'ms_participant_sessions',
      'ms_raw_submissions',
      'ms_research_activity',
      'ms_audit_logs',
      'mindscore_battery_sessions',
      'mindscore_battery_audit_logs',
      'ms_guest_session_id'
    ];

    const activeUserId = localStorage.getItem('ms_user_id') || localStorage.getItem('ms_auth_user_id');
    if (userSessionKeys.includes(key) && !activeUserId) {
      // Primary measure: No data or activity of unlogged profile to be stored on site
      localStorage.removeItem(key);
      return;
    }

    const validatedValue = validateAndSanitize(key, value);
    localStorage.setItem(key, JSON.stringify(validatedValue));
  } catch (e) {
    console.error('Error writing localStorage key', key, e);
  }
}

