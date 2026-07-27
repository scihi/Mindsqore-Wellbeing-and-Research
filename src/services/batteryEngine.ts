import { mscib40Battery } from "./mscib40";
import { msvib30Battery } from "./msvib30";
import { mssib30Battery } from "./mssib30";
import { msefb30Battery } from "./msefb30";
import { convertRawToNormative } from '../features/admin/norms/normCalculator';
import { normsDb } from '../features/admin/norms/normsDatabase';
import { 
  TestBattery, 
  BatteryComponent, 
  BatteryDomain, 
  BatteryCompositeCalculation, 
  NormTable, 
  CreativityRubric, 
  HumanRating, 
  AdjudicationRecord, 
  BatterySession, 
  BatteryResults, 
  TimingEvent, 
  BatteryComponentResult, 
  NormReferencedResult, 
  SavedBatteryTestCase, 
  BatteryApprovalRecord, 
  BatteryVersion,
  AuditLog,
  Question,
  Option
} from '../types';
import { getLocalStorage, saveLocalStorage } from './database';
import { evaluateSafeFormula } from './compositeEngine';

// ==========================================
// SEED DATA: DEMO NORM TABLES
// ==========================================
export const INITIAL_BATTERY_NORMS: NormTable[] = [
  {
    id: 'norm-gcrb-youth',
    name: 'General Cognitive Reasoning Battery (GCRB) Norms - Youth/Young Adults',
    version: 1,
    groupingVariables: { ageBand: '18-29' },
    sourceReference: 'MindSqore Cognitive Standardization Trial (2026)',
    published: true,
    rows: [
      { rawScore: 0, standardScore: 50, percentile: 1, zScore: -3.3, tScore: 17, stanine: 1, scaledScore: 1 },
      { rawScore: 10, standardScore: 60, percentile: 1, zScore: -2.7, tScore: 23, stanine: 1, scaledScore: 2 },
      { rawScore: 20, standardScore: 70, percentile: 2, zScore: -2.0, tScore: 30, stanine: 1, scaledScore: 4 },
      { rawScore: 30, standardScore: 80, percentile: 9, zScore: -1.3, tScore: 37, stanine: 2, scaledScore: 6 },
      { rawScore: 40, standardScore: 85, percentile: 16, zScore: -1.0, tScore: 40, stanine: 3, scaledScore: 7 },
      { rawScore: 50, standardScore: 90, percentile: 25, zScore: -0.7, tScore: 43, stanine: 4, scaledScore: 8 },
      { rawScore: 60, standardScore: 100, percentile: 50, zScore: 0.0, tScore: 50, stanine: 5, scaledScore: 10 },
      { rawScore: 70, standardScore: 110, percentile: 75, zScore: 0.7, tScore: 57, stanine: 6, scaledScore: 12 },
      { rawScore: 80, standardScore: 115, percentile: 84, zScore: 1.0, tScore: 60, stanine: 7, scaledScore: 13 },
      { rawScore: 90, standardScore: 125, percentile: 95, zScore: 1.7, tScore: 67, stanine: 8, scaledScore: 15 },
      { rawScore: 100, standardScore: 135, percentile: 99, zScore: 2.3, tScore: 73, stanine: 9, scaledScore: 17 }
    ]
  },
  {
    id: 'norm-gcrb-adult',
    name: 'General Cognitive Reasoning Battery (GCRB) Norms - Mid Adults',
    version: 1,
    groupingVariables: { ageBand: '30-49' },
    sourceReference: 'MindSqore Cognitive Standardization Trial (2026)',
    published: true,
    rows: [
      { rawScore: 0, standardScore: 52, percentile: 1, zScore: -3.2, tScore: 18, stanine: 1, scaledScore: 1 },
      { rawScore: 10, standardScore: 62, percentile: 1, zScore: -2.5, tScore: 25, stanine: 1, scaledScore: 2 },
      { rawScore: 20, standardScore: 72, percentile: 3, zScore: -1.9, tScore: 31, stanine: 1, scaledScore: 4 },
      { rawScore: 30, standardScore: 82, percentile: 12, zScore: -1.2, tScore: 38, stanine: 2, scaledScore: 6 },
      { rawScore: 40, standardScore: 88, percentile: 21, zScore: -0.8, tScore: 42, stanine: 3, scaledScore: 8 },
      { rawScore: 50, standardScore: 95, percentile: 37, zScore: -0.3, tScore: 47, stanine: 4, scaledScore: 9 },
      { rawScore: 60, standardScore: 102, percentile: 55, zScore: 0.1, tScore: 51, stanine: 5, scaledScore: 10 },
      { rawScore: 70, standardScore: 112, percentile: 79, zScore: 0.8, tScore: 58, stanine: 6, scaledScore: 12 },
      { rawScore: 80, standardScore: 118, percentile: 88, zScore: 1.2, tScore: 62, stanine: 7, scaledScore: 14 },
      { rawScore: 90, standardScore: 128, percentile: 97, zScore: 1.9, tScore: 69, stanine: 8, scaledScore: 16 },
      { rawScore: 100, standardScore: 138, percentile: 99, zScore: 2.5, tScore: 75, stanine: 9, scaledScore: 18 }
    ]
  },
  {
    id: 'norm-awmp-adult',
    name: 'Attention & Working Memory Profile (AWMP) Norms - Standard',
    version: 1,
    groupingVariables: { ageBand: '30-49' },
    sourceReference: 'Executive Function Standardization Registry (2026)',
    published: true,
    rows: [
      { rawScore: 0, standardScore: 45, percentile: 1, zScore: -3.6, tScore: 13, stanine: 1, scaledScore: 1 },
      { rawScore: 20, standardScore: 65, percentile: 1, zScore: -2.3, tScore: 27, stanine: 1, scaledScore: 3 },
      { rawScore: 40, standardScore: 80, percentile: 9, zScore: -1.3, tScore: 37, stanine: 2, scaledScore: 6 },
      { rawScore: 60, standardScore: 95, percentile: 37, zScore: -0.3, tScore: 47, stanine: 4, scaledScore: 9 },
      { rawScore: 80, standardScore: 110, percentile: 75, zScore: 0.7, tScore: 57, stanine: 6, scaledScore: 12 },
      { rawScore: 100, standardScore: 125, percentile: 95, zScore: 1.7, tScore: 67, stanine: 8, scaledScore: 15 }
    ]
  }
];

// ==========================================
// SEED DATA: DEMO CREATIVITY RUBRICS
// ==========================================
export const INITIAL_CREATIVITY_RUBRICS: CreativityRubric[] = [
  {
    id: 'rub-orig-aut',
    dimension: 'originality',
    criteria: 'Evaluates statistical infrequency and creative leap of proposed alternative uses. High scores represent unique, non-obvious uses that bypass core physical functions.',
    minRating: 1,
    maxRating: 5,
    anchorDescriptions: {
      1: 'Somatic/Obvious: Use directly relies on basic item function (e.g., using a paperclip to clip paper).',
      2: 'Slight Variation: Minor modification of standard use (e.g., scraping dirt with the tip).',
      3: 'Moderate Divergence: Repurposing the material properties (e.g., using the metal wire to build a lockpick).',
      4: 'High Originality: Repurposing in a highly creative, abstract context (e.g., using it as an electrical conductor/short-circuit tool).',
      5: 'Exceptional: Rare, highly original conceptual shift (e.g., using a box of paperclips to represent standard weights for a micro-balance scale).'
    },
    requiredRatersCount: 2,
    disagreementThreshold: 1.5,
    instructions: 'Rate the responses blindly. Do not penalize grammar. Focus solely on original divergent leaps.'
  },
  {
    id: 'rub-flex-aut',
    dimension: 'flexibility',
    criteria: 'Evaluates the variety of semantic domains used in responses. Swapping categories (e.g., from tools to art to medicine) indicates high flexibility.',
    minRating: 1,
    maxRating: 5,
    anchorDescriptions: {
      1: 'Single category only (all tools, or all decorative).',
      2: 'Two distinct categories represented.',
      3: 'Three distinct categories represented.',
      4: 'Four distinct semantic categories represented.',
      5: 'Five or more highly distinct categories (e.g. food, weapon, art, science, electronics).'
    },
    requiredRatersCount: 1,
    disagreementThreshold: 2.0,
    instructions: 'Count the number of semantic categories from which the client has drawn their alternative uses.'
  }
];

// ==========================================
// SEED DATA: DEMO TEST BATTERIES
// ==========================================
export const INITIAL_BATTERIES: TestBattery[] = [
  mscib40Battery,
  msvib30Battery,
  mssib30Battery,
  msefb30Battery,
  {
    id: 'bat-gcrb',
    title: 'General Cognitive Reasoning Battery',
    abbreviation: 'GCRB',
    category: 'Cognitive Abilities',
    description: 'A structured collection of non-clinical screening subtests designed to gauge general verbal, quantitative, and spatial reasoning skills.',
    purpose: 'To provide a balanced measure of core cognitive reasoning dimensions using secure non-proprietary item matrices.',
    intendedPopulation: 'General adult population seeking cognitive self-awareness profiles.',
    ageRange: '18-80',
    instructions: 'This battery consists of three sequential subtests: Verbal Reasoning, Quantitative Reasoning, and Spatial Reasoning. Work through the items at a steady pace. Some sections may have overall time limits.',
    estTime: '10-15 min',
    sourceReference: 'MindSqore Cognitive Assessment Framework (2026)',
    administrationRequirements: 'Quiet room, uninterrupted focus, stable connection.',
    disclaimer: 'This screener is for educational and self-awareness purposes only. It is NOT an IQ test, does not provide clinical diagnoses, and scores should not be presented as standardized intelligence quotient metrics.',
    active: true,
    version: 1,
    components: [
      {
        id: 'gcrb-verbal',
        type: 'verbal_reasoning',
        title: 'Subtest A: Verbal Analogy & Logic',
        description: 'Complete verbal analogies and identify logical word matches.',
        randomizeItems: false,
        randomizeOptions: true,
        timeLimitSeconds: 240,
        instructions: 'Select the option that best completes the verbal logical analogy presented in each item.',
        questions: [
          {
            id: 'gcrb-v1',
            text: 'FEATHER is to BIRD as SCALE is to:',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Weight', value: 'weight', score: 0 },
              { label: 'Fish', value: 'fish', score: 1 },
              { label: 'Map', value: 'map', score: 0 },
              { label: 'Climb', value: 'climb', score: 0 }
            ]
          },
          {
            id: 'gcrb-v2',
            text: 'Identify the word that logically does NOT belong with the others:',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Apple', value: 'apple', score: 0 },
              { label: 'Banana', value: 'banana', score: 0 },
              { label: 'Carrot', value: 'carrot', score: 1 },
              { label: 'Grape', value: 'grape', score: 0 }
            ]
          },
          {
            id: 'gcrb-v3',
            text: 'LUMINOUS is to DARK as MELODIOUS is to:',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Silent', value: 'silent', score: 0 },
              { label: 'Bright', value: 'bright', score: 0 },
              { label: 'Harsh/Cacophonous', value: 'cacophonous', score: 1 },
              { label: 'Musical', value: 'musical', score: 0 }
            ]
          },
          {
            id: 'gcrb-v4',
            text: 'If ALL roses are flowers, and SOME flowers fade quickly, then SOME roses must fade quickly:',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'True / Necessarily follows', value: 'true', score: 0 },
              { label: 'False / Does not necessarily follow', value: 'false', score: 1 },
              { label: 'Inconclusive', value: 'inconclusive', score: 0 }
            ]
          }
        ]
      },
      {
        id: 'gcrb-quant',
        type: 'quantitative_reasoning',
        title: 'Subtest B: Quantitative Sequences',
        description: 'Analyze sequences of numbers and identify mathematical patterns.',
        randomizeItems: false,
        randomizeOptions: false,
        timeLimitSeconds: 240,
        instructions: 'Determine the pattern in the number series and provide the next correct integer.',
        questions: [
          {
            id: 'gcrb-q1',
            text: 'Complete the sequence: 2, 4, 8, 16, 32, [?]',
            type: 'numeric_input',
            required: true,
            options: [
              { label: '64', value: '64', score: 1 }
            ]
          },
          {
            id: 'gcrb-q2',
            text: 'Complete the sequence: 1, 4, 9, 16, 25, [?]',
            type: 'numeric_input',
            required: true,
            options: [
              { label: '36', value: '36', score: 1 }
            ]
          },
          {
            id: 'gcrb-q3',
            text: 'Complete the sequence: 3, 5, 9, 17, 33, [?]',
            type: 'numeric_input',
            required: true,
            options: [
              { label: '65', value: '65', score: 1 }
            ]
          },
          {
            id: 'gcrb-q4',
            text: 'Complete the sequence: 2, 3, 5, 8, 12, 17, [?]',
            type: 'numeric_input',
            required: true,
            options: [
              { label: '23', value: '23', score: 1 }
            ]
          }
        ]
      },
      {
        id: 'gcrb-spatial',
        type: 'spatial_reasoning',
        title: 'Subtest C: Spatial Grid Matrices',
        description: 'Complete spatial grid patterns and figure configurations.',
        randomizeItems: false,
        randomizeOptions: true,
        timeLimitSeconds: 240,
        instructions: 'Visualize the 2D matrix blocks and select the correct completing pattern block.',
        questions: [
          {
            id: 'gcrb-s1',
            text: 'Imagine a grid: Row 1 is [●, ○], Row 2 is [○, ●], Row 3 is [●, ●]. If we rotate it 90 degrees clockwise, what is the top row?',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: '[●, ○, ●]', value: 'option-a', score: 1 },
              { label: '[○, ●, ○]', value: 'option-b', score: 0 },
              { label: '[●, ●, ●]', value: 'option-c', score: 0 }
            ]
          },
          {
            id: 'gcrb-s2',
            text: 'Which shape results from folding a 2D net of 6 squares into a 3D cube if opposite faces must be differently colored?',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Standard solid cube with unified opposite faces', value: 'standard', score: 0 },
              { label: 'Alternating checkered 3D cube', value: 'checkered', score: 1 },
              { label: 'Asymmetrical pyramid', value: 'pyramid', score: 0 }
            ]
          }
        ]
      }
    ],
    domains: [
      {
        id: 'dom-verbal',
        name: 'Verbal Reasoning',
        description: 'Measures verbal analogical thinking, linguistic logic, and reading inference abilities.',
        componentWeights: { 'gcrb-verbal': 100 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'exclude'
      },
      {
        id: 'dom-quant',
        name: 'Quantitative Reasoning',
        description: 'Measures abstract numerical sequence identification and mathematical deduction capacity.',
        componentWeights: { 'gcrb-quant': 100 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'exclude'
      },
      {
        id: 'dom-spatial',
        name: 'Spatial Reasoning',
        description: 'Measures mental rotation, 2D-to-3D projection, and spatial orientation skills.',
        componentWeights: { 'gcrb-spatial': 100 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'exclude'
      }
    ],
    compositeCalculations: [
      {
        id: 'comp-gcrb-overall',
        name: 'Overall Cognitive Reasoning Index',
        formula: '(dom-verbal + dom-quant + dom-spatial) / 3',
        domainWeights: { 'dom-verbal': 1, 'dom-quant': 1, 'dom-spatial': 1 }
      }
    ],
    interpretationRules: [
      {
        id: 'int-gcrb-low',
        minScore: 0,
        maxScore: 40,
        title: 'Cognitive Strategy Builder',
        summary: 'Identifies opportunities to strengthen cognitive pacing, mathematical series analysis, or verbal logic structures.',
        message: 'Your overall reasoning score suggests that certain pattern sequences or verbal analogies were challenging under active time constraints.',
        strengths: 'Persistent effort and attention to subtest completion rules.',
        limitations: 'Susceptible to processing speed pressure or novel grid rotation friction.',
        nextSteps: 'Engage in untimed analytical exercises, pattern-recognition puzzles, and active reading retention.',
        disclaimer: 'This index is a self-assessment screening result and is not a substitute for formal diagnostic evaluations.',
        visibilityRules: { showComponentScores: true, showDomainScores: true, showCompositeScores: true, showDetailedInterpretation: true }
      },
      {
        id: 'int-gcrb-mid',
        minScore: 41,
        maxScore: 75,
        title: 'Balanced Analytical Reasoning',
        summary: 'Suggests standard competency across verbal analogies, basic sequence mapping, and spatial grid operations.',
        message: 'Your analytical profile shows balanced performance. You completed most reasoning problems accurately within the standard warning thresholds.',
        strengths: 'Balanced verbal and quantitative reasoning skills; good pacing across components.',
        limitations: 'May experience minor fatigue on higher-difficulty spatial projection questions.',
        nextSteps: 'Maintain processing efficiency by doing structured problem-solving tasks and practicing fast mental arithmetic.',
        disclaimer: 'Scores should not be interpreted as validated intelligence quotient coefficients.',
        visibilityRules: { showComponentScores: true, showDomainScores: true, showCompositeScores: true, showDetailedInterpretation: true }
      },
      {
        id: 'int-gcrb-high',
        minScore: 76,
        maxScore: 100,
        title: 'Advanced Fluid Reasoning',
        summary: 'Reflects high speed and precision across verbal logic, complex quantitative series, and multi-dimensional grid rotations.',
        message: 'Your screening profile demonstrates exceptional logical flow and reasoning adaptability. You resolved challenging items efficiently with low timing penalties.',
        strengths: 'Strong rapid problem solving, abstract sequence deduction, and robust verbal analogies.',
        limitations: 'High precision can sometimes lead to excessive double-checking behavior, costing speed credits on simpler items.',
        nextSteps: 'Engage with advanced systems engineering, complex strategy scenarios, or multi-disciplinary analytical frameworks.',
        disclaimer: 'Standardized cognitive scores are only officially valid when verified by a licensed psychometric administrator.',
        visibilityRules: { showComponentScores: true, showDomainScores: true, showCompositeScores: true, showDetailedInterpretation: true }
      }
    ],
    normTableIds: ['norm-gcrb-youth', 'norm-gcrb-adult'],
    visibilitySettings: {
      showComponentNames: true,
      showSectionBoundaries: true,
      showProgressByItem: true,
      showProgressBySection: true,
      showRemainingTime: true,
      showBreaks: true,
      showIntermediateResults: true
    }
  },
  {
    id: 'bat-awmp',
    title: 'Attention & Working Memory Profile',
    abbreviation: 'AWMP',
    category: 'Intelligence-Related Skills',
    description: 'An executive function screener combining reverse digit holding capacity with high-speed focus targets.',
    purpose: 'To map immediate focus efficiency and short-term working memory capacity.',
    intendedPopulation: 'General populations interested in tracking executive processing speed and working memory benchmarks.',
    ageRange: '18-65',
    instructions: 'This battery includes two timed subtests. First is Reverse Digit Span (holding numbers in mind and reversing them), followed by a high-speed attention detection task.',
    estTime: '5-8 min',
    sourceReference: 'Standard Working Memory Registries (2026)',
    disclaimer: 'Not diagnostic of ADHD, cognitive impairment, or learning differences.',
    active: true,
    version: 1,
    components: [
      {
        id: 'awmp-memory',
        type: 'memory',
        title: 'Subtest A: Reverse Digit Span',
        description: 'Input the reverse sequence of the numbers shown.',
        randomizeItems: false,
        randomizeOptions: false,
        timeLimitSeconds: 180,
        instructions: 'Read the sequence of digits, then type them in reverse order (e.g., if you see "4 8 2", type "284").',
        questions: [
          {
            id: 'mem-1',
            text: 'Reverse the sequence: 5 - 1 - 9',
            type: 'numeric_input',
            required: true,
            options: [{ label: '915', value: '915', score: 1 }]
          },
          {
            id: 'mem-2',
            text: 'Reverse the sequence: 4 - 8 - 3 - 7',
            type: 'numeric_input',
            required: true,
            options: [{ label: '7384', value: '7384', score: 1 }]
          },
          {
            id: 'mem-3',
            text: 'Reverse the sequence: 2 - 9 - 6 - 1 - 5',
            type: 'numeric_input',
            required: true,
            options: [{ label: '51692', value: '51692', score: 1 }]
          }
        ]
      },
      {
        id: 'awmp-attention',
        type: 'attention',
        title: 'Subtest B: Rapid Visual Attention Target',
        description: 'Speed and accuracy visual target detection.',
        randomizeItems: true,
        randomizeOptions: false,
        timeLimitSeconds: 120,
        instructions: 'Read the prompt and select the specified odd symbol or letter quickly.',
        questions: [
          {
            id: 'att-1',
            text: 'Which row has the unique letter "F" among "E"s?',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Row 1: E E E E E', value: 'row1', score: 0 },
              { label: 'Row 2: E E F E E', value: 'row2', score: 1 },
              { label: 'Row 3: E E E E E', value: 'row3', score: 0 }
            ]
          },
          {
            id: 'att-2',
            text: 'Which cluster contains the unique digit "3" among "8"s?',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Cluster A: 8888', value: 'a', score: 0 },
              { label: 'Cluster B: 8888', value: 'b', score: 0 },
              { label: 'Cluster C: 8388', value: 'c', score: 1 }
            ]
          }
        ]
      }
    ],
    domains: [
      {
        id: 'dom-mem',
        name: 'Working Memory',
        description: 'Information holding and sequence reversing index.',
        componentWeights: { 'awmp-memory': 100 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'exclude'
      },
      {
        id: 'dom-att',
        name: 'Processing Attention',
        description: 'Rapid target identification speed/accuracy index.',
        componentWeights: { 'awmp-attention': 100 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'exclude'
      }
    ],
    compositeCalculations: [
      {
        id: 'comp-awmp-overall',
        name: 'Fluid Attention Index',
        formula: '(dom-mem + dom-att) / 2',
        domainWeights: { 'dom-mem': 1, 'dom-att': 1 }
      }
    ],
    interpretationRules: [
      {
        id: 'int-awmp-std',
        minScore: 0,
        maxScore: 100,
        title: 'Fluid Attention Performance Profile',
        summary: 'Measures standard speed and holding metrics.',
        message: 'Your attention holding speed is well balanced. Pacing remained consistent under active countdown alerts.',
        strengths: 'Cohesive attention spans and stable reverse holding memory.',
        limitations: 'May exhibit minor latency when visual density increases.',
        nextSteps: 'Practice dual-n-back exercises, speed matching, or rhythmic focus cycles.',
        disclaimer: 'This screening profile is informational only.',
        visibilityRules: { showComponentScores: true, showDomainScores: true, showCompositeScores: true, showDetailedInterpretation: true }
      }
    ],
    normTableIds: ['norm-awmp-adult'],
    visibilitySettings: {
      showComponentNames: true,
      showSectionBoundaries: true,
      showProgressByItem: true,
      showProgressBySection: true,
      showRemainingTime: true,
      showBreaks: true,
      showIntermediateResults: true
    }
  },
  {
    id: 'bat-cdtb',
    title: 'Creativity & Divergent Thinking Battery',
    abbreviation: 'CDTB',
    category: 'Creativity',
    description: 'An open-ended generative assessment designed to trigger fluid creative ideation and divergent thinking prompts.',
    purpose: 'To explore alternative uses and idea fluency, utilizing blind multi-rater rubrics for originality and flexibility.',
    intendedPopulation: 'Individuals seeking deep insight into their divergent thinking profiles.',
    ageRange: '16-70',
    instructions: 'You will receive open-ended prompts. Type as many unique, creative ideas as you can before submitting. Note that these are evaluated by humans/administrators using strict rater rubrics.',
    estTime: '10 min',
    sourceReference: 'Torrance Style Divergent Thinking Benchmarks (2026)',
    disclaimer: 'Does not represent objective or absolute creative ability, but rather a snapshot of ideation fluency.',
    active: true,
    version: 1,
    components: [
      {
        id: 'cdtb-uses',
        type: 'creativity_prompt',
        title: 'Subtest A: Alternative Uses Task',
        description: 'Propose creative alternative uses for a standard brick.',
        randomizeItems: false,
        randomizeOptions: false,
        timeLimitSeconds: 180,
        instructions: 'List as many original, non-obvious alternative uses for a standard red building brick as you can. Avoid basic construction uses.',
        questions: [
          {
            id: 'aut-brick',
            text: 'Type your alternative uses here, separating each with a comma:',
            type: 'open_text',
            required: true,
            options: []
          }
        ]
      },
      {
        id: 'cdtb-fluency',
        type: 'divergent_thinking',
        title: 'Subtest B: Abstract Shape Interpretation',
        description: 'State what an abstract shape could represent.',
        randomizeItems: false,
        randomizeOptions: false,
        timeLimitSeconds: 180,
        instructions: 'Imagine an abstract shape: a wavy circle with small triangles sticking out of the top. List what this could represent.',
        questions: [
          {
            id: 'aut-shape',
            text: 'Type your creative interpretations here, separating each with a comma:',
            type: 'open_text',
            required: true,
            options: []
          }
        ]
      }
    ],
    domains: [
      {
        id: 'dom-cre-fluency',
        name: 'Ideational Fluency',
        description: 'Measures total quantity of valid creative responses generated.',
        componentWeights: { 'cdtb-uses': 50, 'cdtb-fluency': 50 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'average'
      },
      {
        id: 'dom-cre-originality',
        name: 'Ideational Originality',
        description: 'Measures statistical uniqueness and creativity based on human rater scores.',
        componentWeights: { 'cdtb-uses': 50, 'cdtb-fluency': 50 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'average'
      }
    ],
    compositeCalculations: [
      {
        id: 'comp-cdtb-overall',
        name: 'Composite Creativity Index',
        formula: '(dom-cre-fluency + dom-cre-originality) / 2',
        domainWeights: { 'dom-cre-fluency': 1, 'dom-cre-originality': 1 }
      }
    ],
    interpretationRules: [
      {
        id: 'int-cdtb-high',
        minScore: 0,
        maxScore: 100,
        title: 'Divergent Thinker Profile',
        summary: 'Measures fluency, flexibility of categories, and peer-rated originality levels.',
        message: 'Your creative ideation index shows a balanced combination of fluid idea counts and original semantic leaps.',
        strengths: 'Avoids cognitive fixation; quick to shift categories.',
        limitations: 'High divergence can sometimes bypass structural feasibility parameters.',
        nextSteps: 'Engage with brainstorming exercises, creative conceptual arts, or design thinking workshops.',
        disclaimer: 'This is an informative self-assessment screening only.',
        visibilityRules: { showComponentScores: true, showDomainScores: true, showCompositeScores: true, showDetailedInterpretation: true }
      }
    ],
    visibilitySettings: {
      showComponentNames: true,
      showSectionBoundaries: true,
      showProgressByItem: true,
      showProgressBySection: true,
      showRemainingTime: true,
      showBreaks: true,
      showIntermediateResults: false // hide until rater scoring completes
    }
  },
  {
    id: 'bat-scptb',
    title: 'Social Context & Perspective Taking Battery',
    abbreviation: 'SCPTB',
    category: 'Social Understanding',
    description: 'An interactive screener evaluating situational judgment, perspective taking, and conflict resolution scenarios.',
    purpose: 'To explore social understanding strategies and interpersonal decision styles.',
    intendedPopulation: 'General populations looking to self-assess situational communication frameworks.',
    ageRange: '18-70',
    instructions: 'You will be presented with workplace or social conflict scenarios. Read each carefully, then choose or rank the responses based on effectiveness.',
    estTime: '8 min',
    sourceReference: 'Situational Social Reasoning Standard (2026)',
    disclaimer: 'Does NOT measure character, ethics, empathy, trustworthiness, or suitability for employment. This screener is strictly for personal self-awareness.',
    active: true,
    version: 1,
    components: [
      {
        id: 'scptb-scenario1',
        type: 'social_scenario_judgment',
        title: 'Scenario A: Team Friction & Boundary Dispute',
        description: 'Evaluate responses to a collaborative deadline conflict.',
        randomizeItems: false,
        randomizeOptions: true,
        instructions: 'Read the scenario and select the most constructive approach for team cohesion.',
        questions: [
          {
            id: 'soc-s1',
            text: 'Your colleague, Alex, misses a key deadline due to family emergencies, delaying your parts. How do you approach the morning scrum?',
            type: 'multiple_choice',
            required: true,
            options: [
              { label: 'Publicly outline Alex’s delay so the manager knows why you are behind.', value: 'scold', score: 0 },
              { label: 'Speak privately with Alex to align on a realistic catch-up speed and offer basic support.', value: 'private', score: 1 },
              { label: 'Silently absorb Alex’s tasks, working overtime while harboring internal resentment.', value: 'absorb', score: 0 }
            ]
          }
        ]
      }
    ],
    domains: [
      {
        id: 'dom-soc-reasoning',
        name: 'Perspective-Taking Ability',
        description: 'Evaluates the capacity to map and adapt to colleague needs under operational friction.',
        componentWeights: { 'scptb-scenario1': 100 },
        minComponentsRequired: 1,
        missingComponentPolicy: 'exclude'
      }
    ],
    compositeCalculations: [
      {
        id: 'comp-scptb-overall',
        name: 'Social Judgment Index',
        formula: 'dom-soc-reasoning',
        domainWeights: { 'dom-soc-reasoning': 1 }
      }
    ],
    interpretationRules: [
      {
        id: 'int-scptb-std',
        minScore: 0,
        maxScore: 100,
        title: 'Collaborative Perspective Model',
        summary: 'Suggests high value placed on constructive and high-empathy professional boundary communication.',
        message: 'Your situational selections represent a balanced approach that pairs team support with operational boundary alignment.',
        strengths: 'Active perspective taking and private supportive dialogue.',
        limitations: 'May occasionally over-commit personal bandwidth to shield coworkers.',
        nextSteps: 'Explore active listening exercises and clear situational boundary negotiation.',
        disclaimer: 'Social understanding scores are highly contextual and do not reflect protected traits or employability indices.',
        visibilityRules: { showComponentScores: true, showDomainScores: true, showCompositeScores: true, showDetailedInterpretation: true }
      }
    ],
    visibilitySettings: {
      showComponentNames: true,
      showSectionBoundaries: true,
      showProgressByItem: true,
      showProgressBySection: true,
      showRemainingTime: true,
      showBreaks: true,
      showIntermediateResults: true
    }
  }
];

// ==========================================
// DB LOAD & SAVE LOGIC FOR BATTERY OBJECTS
// ==========================================

export function getBatteries(): TestBattery[] {
  return getLocalStorage<TestBattery[]>('mindscore_batteries', INITIAL_BATTERIES);
}

export async function fetchBatteriesFromApi(): Promise<TestBattery[]> {
  try {
    const token = localStorage.getItem("token") || localStorage.getItem("auth_token") || "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch("/api/admin/batteries", { headers });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        saveBatteries(data);
        return data;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch batteries from API, using local store:", err);
  }
  return getBatteries();
}

export async function saveBatteryToApi(battery: TestBattery): Promise<TestBattery> {
  try {
    const token = localStorage.getItem("token") || localStorage.getItem("auth_token") || "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch("/api/admin/batteries", {
      method: "POST",
      headers,
      body: JSON.stringify(battery)
    });
    if (res.ok) {
      const saved = await res.json();
      const current = getBatteries();
      const idx = current.findIndex(b => b.id === saved.id);
      if (idx >= 0) {
        current[idx] = saved;
      } else {
        current.unshift(saved);
      }
      saveBatteries(current);
      return saved;
    }
  } catch (err) {
    console.warn("Failed to save battery to API, persisting locally:", err);
  }

  const current = getBatteries();
  const idx = current.findIndex(b => b.id === battery.id);
  if (idx >= 0) {
    current[idx] = battery;
  } else {
    current.unshift(battery);
  }
  saveBatteries(current);
  return battery;
}

export function saveBatteries(batteries: TestBattery[]): void {
  saveLocalStorage('mindscore_batteries', batteries);
}

export function getBatterySessions(): BatterySession[] {
  return getLocalStorage<BatterySession[]>('mindscore_battery_sessions', []);
}

export function saveBatterySessions(sessions: BatterySession[]): void {
  // Primary Measure: Do not store sessions of unlogged profiles
  const activeUserId = typeof localStorage !== 'undefined' ? (localStorage.getItem('ms_user_id') || localStorage.getItem('ms_auth_user_id')) : null;
  if (!activeUserId) {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('mindscore_battery_sessions');
      localStorage.removeItem('ms_battery_sessions');
    }
    return;
  }
  const loggedSessions = sessions.filter(s => s.userId && s.userId === activeUserId);
  saveLocalStorage('mindscore_battery_sessions', loggedSessions);
  saveLocalStorage('ms_battery_sessions', loggedSessions);
}

export function getNormTables(): NormTable[] {
  return getLocalStorage<NormTable[]>('mindscore_norms', INITIAL_BATTERY_NORMS);
}

export function saveNormTables(norms: NormTable[]): void {
  saveLocalStorage('mindscore_norms', norms);
}

export function getCreativityRubrics(): CreativityRubric[] {
  return getLocalStorage<CreativityRubric[]>('mindscore_creativity_rubrics', INITIAL_CREATIVITY_RUBRICS);
}

export function saveCreativityRubrics(rubrics: CreativityRubric[]): void {
  saveLocalStorage('mindscore_creativity_rubrics', rubrics);
}

export function getBatteryAuditLogs(): AuditLog[] {
  return getLocalStorage<AuditLog[]>('mindscore_battery_audit_logs', []);
}

export function saveBatteryAuditLogs(logs: AuditLog[]): void {
  saveLocalStorage('mindscore_battery_audit_logs', logs);
}

export function getBatteryTestCases(): SavedBatteryTestCase[] {
  return getLocalStorage<SavedBatteryTestCase[]>('mindscore_battery_test_cases', []);
}

export function saveBatteryTestCases(cases: SavedBatteryTestCase[]): void {
  saveLocalStorage('mindscore_battery_test_cases', cases);
}

export function getBatteryVersions(): BatteryVersion[] {
  return getLocalStorage<BatteryVersion[]>('mindscore_battery_versions', []);
}

export function saveBatteryVersions(versions: BatteryVersion[]): void {
  saveLocalStorage('mindscore_battery_versions', versions);
}

export function logBatteryAudit(user: string, action: string, details: string): void {
  const activeUserId = typeof localStorage !== 'undefined' ? (localStorage.getItem('ms_user_id') || localStorage.getItem('ms_auth_user_id')) : null;
  if (!activeUserId || !user || user.toLowerCase().includes('guest') || user.toLowerCase().includes('anonymous')) {
    return;
  }
  const logs = getBatteryAuditLogs();
  const newLog: AuditLog = {
    id: `blog-${Date.now()}`,
    timestamp: new Date().toISOString(),
    user,
    action,
    details
  };
  saveBatteryAuditLogs([newLog, ...logs]);
}

// ==========================================
// TIMED ASSESSMENT & ACCURACY ENGINE
// ==========================================

export function calculateCognitiveResult(
  component: BatteryComponent,
  answers: Record<string, any>
): BatteryComponentResult {
  const trace: string[] = [];
  trace.push(`Scoring cognitive component: "${component.title}" (ID: ${component.id})`);

  let rawScore = 0;
  let maxScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let totalTimeMs = 0;

  const questions = component.questions || [];

  questions.forEach((q, idx) => {
    const qNum = idx + 1;
    const optScores = q.options.map(o => Number(o.score || 0));
    const itemMax = optScores.length > 0 ? Math.max(...optScores) : 1;
    maxScore += itemMax;

    const answerObj = answers[q.id];
    if (answerObj !== undefined) {
      const userValue = String(answerObj.value || answerObj).trim().toLowerCase();
      const elapsed = Number(answerObj.timeElapsedMs || 0);
      totalTimeMs += elapsed;

      // Find best match in options
      let earned = 0;
      let matchedOpt: Option | undefined;

      if (q.type === 'numeric_input' || q.type === 'numeric-input') {
        // match direct string value or option
        const target = q.options[0];
        if (target && target.value.trim().toLowerCase() === userValue) {
          earned = target.score;
          matchedOpt = target;
        } else if (q.correctAnswerKey && q.correctAnswerKey.trim().toLowerCase() === userValue) {
          earned = 1;
        }
      } else {
        matchedOpt = q.options.find(o => 
          o.value.trim().toLowerCase() === userValue || 
          o.label.trim().toLowerCase() === userValue
        );
        if (matchedOpt) {
          earned = Number(matchedOpt.score || 0);
        } else if (q.correctAnswerKey && q.correctAnswerKey.trim().toLowerCase() === userValue) {
          earned = 1;
        }
      }

      rawScore += earned;
      if (earned > 0) {
        correctCount++;
        trace.push(`Item #${qNum} ("${q.text.substring(0, 30)}..."): Correct! Answer "${userValue}" earned ${earned} pts. (Time elapsed: ${Math.round(elapsed / 1000)}s)`);
      } else {
        incorrectCount++;
        trace.push(`Item #${qNum} ("${q.text.substring(0, 30)}..."): Incorrect. Answer "${userValue}" earned 0 pts. (Time elapsed: ${Math.round(elapsed / 1000)}s)`);
      }
    } else {
      incorrectCount++;
      trace.push(`Item #${qNum} ("${q.text.substring(0, 30)}..."): Unanswered. Earned 0 pts.`);
    }
  });

  const normalizedScore = maxScore > 0 ? (rawScore / maxScore) * 100 : 0;
  const accuracyPercent = questions.length > 0 ? (correctCount / questions.length) * 100 : 0;
  
  // Processing efficiency: Correct answers per minute of active time
  const totalMinutes = totalTimeMs > 0 ? totalTimeMs / 60000 : 1 / 60; // fallback to 1s if 0
  const efficiencyMetric = correctCount / totalMinutes;

  trace.push(`Component Scoring Finished: Raw ${rawScore}/${maxScore}, Normalized ${Math.round(normalizedScore)}%, Accuracy ${Math.round(accuracyPercent)}%, Efficiency ${efficiencyMetric.toFixed(2)} correct/min.`);

  return {
    componentId: component.id,
    rawScore,
    maxScore,
    normalizedScore,
    correctCount,
    incorrectCount,
    speedMs: totalTimeMs,
    accuracyPercent,
    efficiencyMetric,
    isHumanScoredPending: false,
    trace
  };
}

// ==========================================
// CREATIVITY SCORING ENGINE (Fluency + Rubric)
// ==========================================

export function calculateCreativityResult(
  component: BatteryComponent,
  answers: Record<string, any>,
  ratings: HumanRating[] = [],
  adjudications: AdjudicationRecord[] = []
): BatteryComponentResult {
  const trace: string[] = [];
  trace.push(`Scoring creativity component: "${component.title}" (ID: ${component.id})`);

  // Fluency calculation: count unique words separated by commas
  let rawFluencyScore = 0;
  const questions = component.questions || [];
  
  questions.forEach(q => {
    const ansObj = answers[q.id];
    if (ansObj) {
      const text = String(ansObj.value || ansObj || '');
      const parts = text.split(',').map(p => p.trim()).filter(p => p.length > 1);
      rawFluencyScore += parts.length;
    }
  });

  trace.push(`Ideational Fluency raw count: ${rawFluencyScore} ideas generated.`);

  // Human Originality Rubric scoring
  let originalityScore = 0;
  let isPending = false;

  const relevantRatings = ratings.filter(r => r.componentId === component.id && r.dimension === 'originality');
  const relevantAdj = adjudications.find(a => a.componentId === component.id);

  if (relevantAdj) {
    originalityScore = relevantAdj.finalScore;
    trace.push(`Adjudicated Originality Score loaded: ${originalityScore} (Reason: ${relevantAdj.reasoning})`);
  } else if (relevantRatings.length > 0) {
    // Check if ratings are too far apart
    const scores = relevantRatings.map(r => r.score);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    
    const maxDiff = scores.length > 1 ? Math.max(...scores) - Math.min(...scores) : 0;
    if (maxDiff >= 1.5 && scores.length > 1) {
      isPending = true;
      originalityScore = avg;
      trace.push(`Warning: Rater scores differ by ${maxDiff} (Threshold: 1.5). Adjudication is requested. Temporary avg: ${avg.toFixed(1)}`);
    } else {
      originalityScore = avg;
      trace.push(`Average Peer Originality Score calculated: ${avg.toFixed(1)} based on ${scores.length} rater(s).`);
    }
  } else {
    isPending = true;
    trace.push(`Awaiting rater reviews for dimension 'originality'.`);
  }

  // Combine Fluency raw (weighted 50%) and Originality (max 5, so scale by 20 to make it 0-100)
  // Let's normalize Fluency raw (cap at 15 for max score, giving 0-100)
  const normalizedFluency = Math.min((rawFluencyScore / 15) * 100, 100);
  const normalizedOriginality = originalityScore * 20; // 1-5 maps to 20-100

  const finalNormalized = isPending ? normalizedFluency * 0.5 : (normalizedFluency + normalizedOriginality) / 2;

  return {
    componentId: component.id,
    rawScore: rawFluencyScore, // Fluency as default raw score
    maxScore: 15,
    normalizedScore: finalNormalized,
    isHumanScoredPending: isPending,
    trace
  };
}

// ==========================================
// SOCIAL CONTEXT SCORING ENGINE
// ==========================================

export function calculateSocialResult(
  component: BatteryComponent,
  answers: Record<string, any>
): BatteryComponentResult {
  const trace: string[] = [];
  trace.push(`Scoring social scenario component: "${component.title}" (ID: ${component.id})`);

  let rawScore = 0;
  let maxScore = 0;
  const questions = component.questions || [];

  questions.forEach((q, idx) => {
    const qNum = idx + 1;
    const optScores = q.options.map(o => Number(o.score || 0));
    const itemMax = optScores.length > 0 ? Math.max(...optScores) : 1;
    maxScore += itemMax;

    const answerObj = answers[q.id];
    if (answerObj !== undefined) {
      const userVal = String(answerObj.value || answerObj).trim();
      const matched = q.options.find(o => o.value === userVal);
      if (matched) {
        const score = Number(matched.score || 0);
        rawScore += score;
        trace.push(`Item #${qNum} selection: "${matched.label}" earned ${score}/${itemMax} points.`);
      } else {
        trace.push(`Item #${qNum} selection "${userVal}" did not match options. 0 points contributed.`);
      }
    } else {
      trace.push(`Item #${qNum} was unanswered. 0 points contributed.`);
    }
  });

  const normalizedScore = maxScore > 0 ? (rawScore / maxScore) * 100 : 0;

  return {
    componentId: component.id,
    rawScore,
    maxScore,
    normalizedScore,
    isHumanScoredPending: false,
    trace
  };
}

// ==========================================
// CORE RESULTS CALCULATION ENGINE
// ==========================================

export function calculateBatteryResults(
  battery: TestBattery,
  session: BatterySession
): BatteryResults {
  const trace: string[] = [];
  trace.push(`--- BEGIN CORE CALCULATION TRACE FOR BATTERY "${battery.title}" (v${battery.version}) ---`);
  trace.push(`Session ID: ${session.id}, Started: ${session.startedAt}, User: ${session.userId || 'Guest'}`);

  const componentResults: Record<string, BatteryComponentResult> = {};
  
  // 1. Calculate each component independently
  battery.components.forEach(comp => {
    const componentAnswers = session.answers[comp.id] || {};
    let result: BatteryComponentResult;

    if (comp.type === 'creativity_prompt' || comp.type === 'divergent_thinking') {
      result = calculateCreativityResult(comp, componentAnswers, session.humanRatings, session.adjudications);
    } else if (comp.type === 'social_scenario_judgment' || comp.type === 'interpersonal_style') {
      result = calculateSocialResult(comp, componentAnswers);
    } else {
      // standard cognitive or questionnaire
      result = calculateCognitiveResult(comp, componentAnswers);
    }

    componentResults[comp.id] = result;
    trace.push(`Component "${comp.title}" scored. Is human pending? ${result.isHumanScoredPending}`);
  });

  // 2. Calculate Domain Scores
  const domainResults: Record<string, number> = {};
  const domainRawScores: Record<string, number> = {};

  battery.domains.forEach(dom => {
    trace.push(`Calculating Domain: "${dom.name}" (ID: ${dom.id})`);

    // Check if component questions have sphereTags matching this domain
    const matchingSphereQuestions: { q: Question; compId: string }[] = [];
    battery.components.forEach(comp => {
      (comp.questions || []).forEach(q => {
        if (!q.sphereTag) return;
        const tag = q.sphereTag.toLowerCase();
        const domId = dom.id.toLowerCase();
        const domName = dom.name.toLowerCase();
        if (
          tag === domId ||
          domName.includes(tag.replace(/_/g, ' ')) ||
          (tag.includes('fluid') && domId.includes('gf')) ||
          (tag.includes('crystallized') && domId.includes('gc')) ||
          (tag.includes('executive') && (domId.includes('gwm') || domId.includes('wm'))) ||
          (tag.includes('working') && (domId.includes('gwm') || domId.includes('wm'))) ||
          (tag.includes('emotional') && (domId.includes('geq') || domId.includes('eq')))
        ) {
          matchingSphereQuestions.push({ q, compId: comp.id });
        }
      });
    });

    if (matchingSphereQuestions.length > 0) {
      let sphereRaw = 0;
      let sphereMax = 0;
      matchingSphereQuestions.forEach(({ q, compId }) => {
        const compAnswers = session.answers[compId] || {};
        const answerObj = compAnswers[q.id];
        const optScores = (q.options || []).map(o => Number(o.score || 0));
        const itemMax = optScores.length > 0 ? Math.max(...optScores) : 1;
        sphereMax += itemMax;

        if (answerObj !== undefined) {
          const userVal = String(answerObj.value || answerObj).trim().toLowerCase();
          const matched = (q.options || []).find(o => 
            o.value.trim().toLowerCase() === userVal || 
            o.label.trim().toLowerCase() === userVal
          );
          if (matched) {
            sphereRaw += Number(matched.score || 0);
          } else if (q.correctAnswerKey && q.correctAnswerKey.trim().toLowerCase() === userVal) {
            sphereRaw += 1;
          }
        }
      });
      const sphereNorm = sphereMax > 0 ? (sphereRaw / sphereMax) * 100 : 0;
      domainResults[dom.id] = sphereNorm;
      domainRawScores[dom.id] = sphereRaw;
      trace.push(`  Domain "${dom.name}" computed via ${matchingSphereQuestions.length} tagged items: Raw ${sphereRaw}/${sphereMax} (${sphereNorm.toFixed(2)}%)`);
    } else {
      let totalWeight = 0;
      let weightedSum = 0;
      let completedComponents = 0;

      Object.entries(dom.componentWeights).forEach(([compId, weight]) => {
        const res = componentResults[compId];
        if (res && !res.isHumanScoredPending) {
          weightedSum += res.normalizedScore * weight;
          totalWeight += weight;
          completedComponents++;
        } else {
          trace.push(`  Component "${compId}" contribution skipped (missing or pending).`);
        }
      });

      if (completedComponents < dom.minComponentsRequired) {
        domainResults[dom.id] = 0;
        trace.push(`  Domain skipped: requires minimum ${dom.minComponentsRequired} components, but only ${completedComponents} are available.`);
      } else {
        const finalDomainScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
        domainResults[dom.id] = finalDomainScore;
        trace.push(`  Domain "${dom.name}" computed: ${finalDomainScore.toFixed(2)} (Components contributing: ${completedComponents})`);
      }
    }
  });

  // 3. Calculate Composite Scores
  const compositeResults: Record<string, number> = {};

  // Construct variable scope for formulas
  const variables: Record<string, number> = {};
  Object.keys(domainResults).forEach(dId => {
    variables[dId] = domainResults[dId] || 0;
    if (domainRawScores[dId] !== undefined) {
      variables[dId + '_raw'] = domainRawScores[dId];
    }
  });

  let totalRawAll = 0;
  let cognitiveMcqRaw = 0;
  let geqLikertRaw = 0;

  Object.entries(componentResults).forEach(([cId, cRes]) => {
    totalRawAll += cRes.rawScore || 0;
    if (cId === 'comp-mscib-mcq' || cId.includes('mcq') || cId.includes('cognitive')) {
      cognitiveMcqRaw += cRes.rawScore || 0;
    }
    if (cId === 'comp-mscib-likert' || cId.includes('likert') || cId.includes('geq') || cId.includes('eq')) {
      geqLikertRaw += cRes.rawScore || 0;
    }
    variables[cId] = cRes.normalizedScore || 0;
    variables[cId + '_raw'] = cRes.rawScore || 0;
  });

  // If cognitive total raw wasn't set specifically, use cognitive domains raw sum
  if (!cognitiveMcqRaw) {
    cognitiveMcqRaw = (domainRawScores['dom-gf'] || 0) + (domainRawScores['dom-gc'] || 0) + (domainRawScores['dom-gwm'] || 0);
  }
  if (!geqLikertRaw) {
    geqLikertRaw = domainRawScores['dom-geq'] || 0;
  }

  variables['mscib_cognitive_total_raw'] = cognitiveMcqRaw;
  variables['mscib_geq_raw'] = geqLikertRaw;
  variables['total_raw'] = totalRawAll;
  variables['raw_total'] = totalRawAll;

  battery.compositeCalculations.forEach(calc => {
    trace.push(`Calculating Composite: "${calc.name}" (ID: ${calc.id})`);
    
    // Bind domainWeights if present
    Object.keys(calc.domainWeights || {}).forEach(domId => {
      if (variables[domId] === undefined) {
        variables[domId] = domainResults[domId] || 0;
      }
    });

    const compositeScore = evaluateSafeFormula(calc.formula, variables);
    compositeResults[calc.id] = compositeScore;
    trace.push(`  Composite "${calc.name}" computed: ${compositeScore.toFixed(2)} using formula "${calc.formula}"`);
  });

  // 4. Mapped Norm Table Mappings
  const normReferencedResults: Record<string, NormReferencedResult> = {};
  
  // Fetch from the canonical norms database
  const allDefs = normsDb.getDefinitions();
  const activeBatteryNorms = allDefs.filter(n => battery.normTableIds?.includes(n.id));

  if (activeBatteryNorms.length > 0) {
    trace.push(`Evaluating norm tables for standard score conversions...`);
    
    // Evaluate for composites
    battery.compositeCalculations.forEach(calc => {
      const scoreValue = compositeResults[calc.id];
      if (scoreValue === undefined) return;

      const matchedNorm = activeBatteryNorms.find(n => n.targetId === calc.id);
      if (matchedNorm) {
        const conversion = convertRawToNormative(scoreValue, matchedNorm);
        normReferencedResults[calc.id] = {
          sourceId: calc.id,
          rawScore: scoreValue,
          standardScore: conversion.standardScore,
          percentile: conversion.percentile,
          zScore: (conversion as any).zScore,
          tScore: (conversion as any).tScore,
          scaledScore: (conversion as any).scaledScore,
          stanine: (conversion as any).stanine,
          confidenceInterval: conversion.confidenceInterval
        };
        trace.push(`  Norm conversion applied to composite "${calc.id}": Raw: ${scoreValue} -> Mapped using "${matchedNorm.name}"`);
        if (conversion.interpretation) {
           trace.push(`  Interpretation: ${conversion.interpretation}`);
        }
      }
    });

    // Evaluate for domains
    battery.domains.forEach(dom => {
      const scoreValue = domainResults[dom.id];
      if (scoreValue === undefined) return;

      const matchedNorm = activeBatteryNorms.find(n => n.targetId === dom.id);
      if (matchedNorm) {
        const conversion = convertRawToNormative(scoreValue, matchedNorm);
        normReferencedResults[dom.id] = {
          sourceId: dom.id,
          rawScore: scoreValue,
          standardScore: conversion.standardScore,
          percentile: conversion.percentile,
          zScore: (conversion as any).zScore,
          tScore: (conversion as any).tScore,
          scaledScore: (conversion as any).scaledScore,
          stanine: (conversion as any).stanine,
          confidenceInterval: conversion.confidenceInterval
        };
        trace.push(`  Norm conversion applied to domain "${dom.id}": Raw: ${scoreValue} -> Mapped using "${matchedNorm.name}"`);
      }
    });

  } else {
    trace.push(`No normative tables matched this battery index. Metric outputs remain in normalized decimal forms.`);
  }

  // Fallback battery standardization if battery defines normMean and normSd
  if (battery.normMean && battery.normSd) {
    battery.compositeCalculations.forEach(calc => {
      if (!normReferencedResults[calc.id]) {
        const raw = cognitiveMcqRaw;
        const zScore = (raw - battery.normMean!) / battery.normSd!;
        const iqMean = battery.iqMean || 100;
        const iqSd = battery.iqSd || 15;
        const calcScore = compositeResults[calc.id];
        const standardScore = Math.round(calcScore && calcScore > 50 ? calcScore : iqMean + zScore * iqSd);
        
        // Approximate percentile from z-score
        const t = 1 / (1 + 0.2316419 * Math.abs(zScore));
        const d = 0.3989423 * Math.exp(-zScore * zScore / 2);
        const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
        const cdf = zScore > 0 ? 1 - p : p;
        const percentile = Math.min(99, Math.max(1, Math.round(cdf * 100)));

        normReferencedResults[calc.id] = {
          sourceId: calc.id,
          rawScore: raw,
          standardScore,
          percentile,
          zScore: parseFloat(zScore.toFixed(2)),
          confidenceInterval: [Math.max(40, standardScore - 5), Math.min(160, standardScore + 5)]
        };
        trace.push(`  Applied battery standardization constants: IQ = ${standardScore}, Percentile = ${percentile}th (Z = ${zScore.toFixed(2)})`);
      }
    });
  }

  // 5. Select Interpretation Rule
  let selectedInterpretation;
  const primaryCompositeId = battery.compositeCalculations[0]?.id;
  const overallScore = primaryCompositeId ? compositeResults[primaryCompositeId] : 50;

  selectedInterpretation = battery.interpretationRules.find(
    r => overallScore >= r.minScore && overallScore <= r.maxScore
  );

  if (selectedInterpretation) {
    trace.push(`Interpretation selected: "${selectedInterpretation.title}" (Range: ${selectedInterpretation.minScore}-${selectedInterpretation.maxScore})`);
  } else if (battery.interpretationRules.length > 0) {
    selectedInterpretation = battery.interpretationRules[0];
    trace.push(`Fallback primary interpretation selected.`);
  }

  trace.push(`--- END CORE CALCULATION TRACE ---`);

  return {
    componentResults,
    domainResults,
    compositeResults,
    normReferencedResults,
    calculationTrace: trace,
    selectedInterpretation
  };
}

// ==========================================
// SANDBOX & BOUNDARY CASE GENERATION
// ==========================================

export function generateBoundaryAnswers(battery: TestBattery, boundary: 'minimum' | 'maximum' | 'random'): Record<string, Record<string, any>> {
  const mockAnswers: Record<string, Record<string, any>> = {};

  battery.components.forEach(comp => {
    const componentAnswers: Record<string, any> = {};
    const questions = comp.questions || [];

    questions.forEach(q => {
      const optScores = q.options.map(o => Number(o.score || 0));
      
      if (boundary === 'minimum') {
        if (q.type === 'multiple_choice') {
          const minOpt = q.options.reduce((prev, curr) => (Number(curr.score || 0) < Number(prev.score || 0) ? curr : prev), q.options[0]);
          componentAnswers[q.id] = { value: minOpt?.value || '', timeElapsedMs: 800 };
        } else if (q.type === 'numeric_input') {
          componentAnswers[q.id] = { value: '0', timeElapsedMs: 800 };
        } else if (q.type === 'open_text') {
          componentAnswers[q.id] = { value: 'None, incomplete response.', timeElapsedMs: 2000 };
        }
      } else if (boundary === 'maximum') {
        if (q.type === 'multiple_choice') {
          const maxOpt = q.options.reduce((prev, curr) => (Number(curr.score || 0) > Number(prev.score || 0) ? curr : prev), q.options[0]);
          componentAnswers[q.id] = { value: maxOpt?.value || '', timeElapsedMs: 1200 };
        } else if (q.type === 'numeric_input') {
          const correctVal = q.options[0]?.value || '36';
          componentAnswers[q.id] = { value: correctVal, timeElapsedMs: 1200 };
        } else if (q.type === 'open_text') {
          // generate multiple responses for fluency
          componentAnswers[q.id] = { value: 'Brick weights, Paperweight, Sculpture base, Doorstop, Aquarium decoration, Garden border', timeElapsedMs: 5000 };
        }
      } else {
        // random
        if (q.type === 'multiple_choice') {
          const randOpt = q.options[Math.floor(Math.random() * q.options.length)];
          componentAnswers[q.id] = { value: randOpt?.value || '', timeElapsedMs: 1000 };
        } else if (q.type === 'numeric_input') {
          const randVal = Math.random() > 0.5 ? q.options[0]?.value : '999';
          componentAnswers[q.id] = { value: randVal || '0', timeElapsedMs: 1000 };
        } else if (q.type === 'open_text') {
          componentAnswers[q.id] = { value: 'Alternative use index, building blocks.', timeElapsedMs: 2500 };
        }
      }
    });

    mockAnswers[comp.id] = componentAnswers;
  });

  return mockAnswers;
}

export function runBatteryRegressionTest(testCase: SavedBatteryTestCase, battery: TestBattery): { passed: boolean; results: BatteryResults } {
  const mockSession: BatterySession = {
    id: `reg-run-${Date.now()}`,
    batteryId: battery.id,
    batteryVersion: battery.version,
    startedAt: new Date().toISOString(),
    status: 'completed',
    randomizationSeedUsed: 'regression_seed',
    randomizedComponentOrder: battery.components.map(c => c.id),
    randomizedItemOrderMap: {},
    randomizedOptionOrderMap: {},
    timingEvents: [],
    answers: testCase.answers,
    humanRatings: [
      { id: 'rate-1', sessionId: 'mock', componentId: 'cdtb-uses', questionId: 'aut-brick', raterId: 'admin', dimension: 'originality', score: 4.5, ratedAt: new Date().toISOString() },
      { id: 'rate-2', sessionId: 'mock', componentId: 'cdtb-fluency', questionId: 'aut-shape', raterId: 'admin', dimension: 'originality', score: 4.0, ratedAt: new Date().toISOString() }
    ]
  };

  const scoreResults = calculateBatteryResults(battery, mockSession);
  let passed = true;

  if (testCase.expectedDomainScores) {
    Object.entries(testCase.expectedDomainScores).forEach(([domId, expected]) => {
      const got = scoreResults.domainResults[domId] || 0;
      if (Math.abs(got - expected) > 5) {
        passed = false;
      }
    });
  }

  if (testCase.expectedCompositeScores) {
    Object.entries(testCase.expectedCompositeScores).forEach(([compId, expected]) => {
      const got = scoreResults.compositeResults[compId] || 0;
      if (Math.abs(got - expected) > 5) {
        passed = false;
      }
    });
  }

  return { passed, results: scoreResults };
}

export function getBatterySnapshot(batteryId: string, version: number | undefined): TestBattery | null {
  const versions = getBatteryVersions();
  if (version) {
    const snapshot = versions.find(v => v.batteryId === batteryId && v.version === version);
    if (snapshot) return snapshot.snapshot;
  }
  const batteries = getLocalStorage<TestBattery[]>('ms_batteries', []);
  return batteries.find(b => b.id === batteryId) || null;
}
