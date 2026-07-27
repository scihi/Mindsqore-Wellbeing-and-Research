import { TestBattery } from "../types";

export const mscib40Battery: TestBattery = {
  id: "bat-mscib-40",
  title: "Mind Sqore Comprehensive Intelligence Battery (MSCIB-40)",
  abbreviation: "MSCIB-40",
  description: "A 40-item multi-sphere intelligence assessment measuring Fluid Reasoning (Gf), Crystallized Verbal Intelligence (Gc), Executive Control/Working Memory (Gwm), and Trait Emotional Intelligence (Geq). Designed for automated scoring, standardization (IQ Mean = 100, SD = 15), and psychometric profiling.",
  category: "Cognitive & Emotional Intelligence Batteries",
  purpose: "To provide a comprehensive assessment of multiple intelligence spheres.",
  intendedPopulation: "General Adult & Academic Research Populations (16+)",
  ageRange: "16+",
  instructions: "This battery measures problem-solving speed, verbal reasoning, working memory logic, and emotional regulation. For items 1–30, select the single best option. For items 31–40, select the option that best reflects your typical behavior.",
  estTime: "12–15 minutes",
  sourceReference: "Open Psychometric Standardization Framework; International Cognitive Ability Resource (ICAR) compliant structure.",
  disclaimer: "This battery provides automated scoring for psychometric profiling.",
  active: true,
  version: 1,
  normMean: 18.50,
  normSd: 5.20,
  iqMean: 100,
  iqSd: 15,
  visibilitySettings: {
    showComponentNames: true,
    showSectionBoundaries: true,
    showProgressByItem: true,
    showProgressBySection: true,
    showRemainingTime: true,
    showBreaks: true,
    showIntermediateResults: false,
  },
  components: [
    {
      id: "comp-mscib-mcq",
      type: "questionnaire",
      title: "Cognitive Spheres (Gf, Gc, Gwm)",
      description: "Multiple Choice Cognitive Scale (30 Items)",
      randomizeItems: false,
      randomizeOptions: false,
      questions: [
        // Fluid Reasoning (Gf)
        { id: "q1", variableName: "mscib_gf_1", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Complete the numerical sequence: 3, 7, 15, 31, 63, [ ? ]", correctAnswerKey: "127", options: [{ label: "95", score: 0, value: "A" }, { label: "127", score: 1, value: "B" }, { label: "125", score: 0, value: "C" }, { label: "128", score: 0, value: "D" }], required: true },
        { id: "q2", variableName: "mscib_gf_2", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Which number replaces the question mark? Circle 1: (4, 8 -> 32) | Circle 2: (5, 9 -> 45) | Circle 3: (7, 6 -> ? )", correctAnswerKey: "42", options: [{ label: "42", score: 1, value: "A" }, { label: "13", score: 0, value: "B" }, { label: "48", score: 0, value: "C" }, { label: "36", score: 0, value: "D" }], required: true },
        { id: "q3", variableName: "mscib_gf_3", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "If all ZORGS are BLIPS, and no BLIPS are FLIPS, which conclusion must be true?", correctAnswerKey: "No ZORGS are FLIPS", options: [{ label: "Some ZORGS are FLIPS", score: 0, value: "A" }, { label: "All FLIPS are ZORGS", score: 0, value: "B" }, { label: "No ZORGS are FLIPS", score: 1, value: "C" }, { label: "All BLIPS are ZORGS", score: 0, value: "D" }], required: true },
        { id: "q4", variableName: "mscib_gf_4", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Water is to Ice as Milk is to [ ? ]", correctAnswerKey: "Cheese", options: [{ label: "Glass", score: 0, value: "A" }, { label: "Cheese", score: 1, value: "B" }, { label: "Cow", score: 0, value: "C" }, { label: "Liquid", score: 0, value: "D" }], required: true },
        { id: "q5", variableName: "mscib_gf_5", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Which grid shape completes the transformation? [Square turns to Circle] as [Cube turns to ? ]", correctAnswerKey: "Sphere", options: [{ label: "Pyramid", score: 0, value: "A" }, { label: "Cylinder", score: 0, value: "B" }, { label: "Sphere", score: 1, value: "C" }, { label: "Triangle", score: 0, value: "D" }], required: true },
        { id: "q6", variableName: "mscib_gf_6", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Complete the matrix logic: Row 1 (2, 4, 8) | Row 2 (3, 9, 27) | Row 3 (4, 16, ? )", correctAnswerKey: "64", options: [{ label: "32", score: 0, value: "A" }, { label: "64", score: 1, value: "B" }, { label: "48", score: 0, value: "C" }, { label: "20", score: 0, value: "D" }], required: true },
        { id: "q7", variableName: "mscib_gf_7", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "If a train travels at 90 km/h, how many meters does it cover in 10 seconds?", correctAnswerKey: "250 m", options: [{ label: "250 m", score: 1, value: "A" }, { label: "150 m", score: 0, value: "B" }, { label: "300 m", score: 0, value: "C" }, { label: "200 m", score: 0, value: "D" }], required: true },
        { id: "q8", variableName: "mscib_gf_8", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Select the odd one out:", correctAnswerKey: "Pyramid", options: [{ label: "Octagon", score: 0, value: "A" }, { label: "Pentagon", score: 0, value: "B" }, { label: "Hexagon", score: 0, value: "C" }, { label: "Pyramid", score: 1, value: "D" }], required: true },
        { id: "q9", variableName: "mscib_gf_9", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "Complete the letter series: B, D, G, K, P, [ ? ]", correctAnswerKey: "T", options: [{ label: "S", score: 0, value: "A" }, { label: "T", score: 1, value: "B" }, { label: "V", score: 0, value: "C" }, { label: "U", score: 0, value: "D" }], required: true },
        { id: "q10", variableName: "mscib_gf_10", sphereTag: "Fluid_Reasoning", type: "multiple-choice", text: "If 5 workers build 5 tables in 5 hours, how many hours does 1 worker take to build 1 table?", correctAnswerKey: "5 hours", options: [{ label: "1 hour", score: 0, value: "A" }, { label: "5 hours", score: 1, value: "B" }, { label: "25 hours", score: 0, value: "C" }, { label: "0.5 hours", score: 0, value: "D" }], required: true },
        
        // Crystallized Verbal Intelligence (Gc)
        { id: "q11", variableName: "mscib_gc_1", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "Choose the word most NEARLY OPPOSITE in meaning to EPHEMERAL:", correctAnswerKey: "Perpetual", options: [{ label: "Transitory", score: 0, value: "A" }, { label: "Perpetual", score: 1, value: "B" }, { label: "Fragile", score: 0, value: "C" }, { label: "Complex", score: 0, value: "D" }], required: true },
        { id: "q12", variableName: "mscib_gc_2", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "Choose the word most NEARLY SIMILAR in meaning to PRAGMATIC:", correctAnswerKey: "Practical", options: [{ label: "Idealistic", score: 0, value: "A" }, { label: "Practical", score: 1, value: "B" }, { label: "Theoretical", score: 0, value: "C" }, { label: "Arrogant", score: 0, value: "D" }], required: true },
        { id: "q13", variableName: "mscib_gc_3", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "PEDAGOGY is to TEACHING as ARCHITECTURE is to [ ? ]", correctAnswerKey: "Designing", options: [{ label: "Building", score: 0, value: "A" }, { label: "Designing", score: 1, value: "B" }, { label: "Painting", score: 0, value: "C" }, { label: "Drafting", score: 0, value: "D" }], required: true },
        { id: "q14", variableName: "mscib_gc_4", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "Identify the antonym of COGNIZANT:", correctAnswerKey: "Oblivious", options: [{ label: "Mindful", score: 0, value: "A" }, { label: "Aware", score: 0, value: "B" }, { label: "Oblivious", score: 1, value: "C" }, { label: "Competent", score: 0, value: "D" }], required: true },
        { id: "q15", variableName: "mscib_gc_5", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "SOPHISTICATED is the opposite of:", correctAnswerKey: "Unrefined", options: [{ label: "Complex", score: 0, value: "A" }, { label: "Unrefined", score: 1, value: "B" }, { label: "Elegant", score: 0, value: "C" }, { label: "Experienced", score: 0, value: "D" }], required: true },
        { id: "q16", variableName: "mscib_gc_6", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "HERMETIC means most nearly:", correctAnswerKey: "Sealed", options: [{ label: "Open", score: 0, value: "A" }, { label: "Sealed", score: 1, value: "B" }, { label: "Musical", score: 0, value: "C" }, { label: "Hazardous", score: 0, value: "D" }], required: true },
        { id: "q17", variableName: "mscib_gc_7", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "EQUANIMITY refers to:", correctAnswerKey: "Calmness under pressure", options: [{ label: "Fairness", score: 0, value: "A" }, { label: "Calmness under pressure", score: 1, value: "B" }, { label: "Equal weight", score: 0, value: "C" }, { label: "Hostility", score: 0, value: "D" }], required: true },
        { id: "q18", variableName: "mscib_gc_8", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "BENEVOLENT is to KIND as MALEVOLENT is to [ ? ]", correctAnswerKey: "Spiteful", options: [{ label: "Spiteful", score: 1, value: "A" }, { label: "Generous", score: 0, value: "B" }, { label: "Ambiguous", score: 0, value: "C" }, { label: "Passive", score: 0, value: "D" }], required: true },
        { id: "q19", variableName: "mscib_gc_9", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "Select the word that does NOT belong with the others:", correctAnswerKey: "Fact", options: [{ label: "Hypothesis", score: 0, value: "A" }, { label: "Theory", score: 0, value: "B" }, { label: "Conjecture", score: 0, value: "C" }, { label: "Fact", score: 1, value: "D" }], required: true },
        { id: "q20", variableName: "mscib_gc_10", sphereTag: "Crystallized_Intelligence", type: "multiple-choice", text: "METICULOUS means:", correctAnswerKey: "Extremely careful", options: [{ label: "Extremely careful", score: 1, value: "A" }, { label: "Lazy", score: 0, value: "B" }, { label: "Rapid", score: 0, value: "C" }, { label: "Hesitant", score: 0, value: "D" }], required: true },

        // Executive Control / Working Memory (Gwm)
        { id: "q21", variableName: "mscib_gwm_1", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Mentally reverse the sequence '7 - 2 - 9 - 4 - 1'. Which digit is third in the reversed order?", correctAnswerKey: "9", options: [{ label: "2", score: 0, value: "A" }, { label: "9", score: 1, value: "B" }, { label: "4", score: 0, value: "C" }, { label: "7", score: 0, value: "D" }], required: true },
        { id: "q22", variableName: "mscib_gwm_2", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "If Word A is higher than Word B, and Word C is lower than Word B, which word is lowest?", correctAnswerKey: "Word C", options: [{ label: "Word A", score: 0, value: "A" }, { label: "Word B", score: 0, value: "B" }, { label: "Word C", score: 1, value: "C" }, { label: "Cannot be determined", score: 0, value: "D" }], required: true },
        { id: "q23", variableName: "mscib_gwm_3", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Keep rule in mind: Add 3 to odd numbers, subtract 2 from even numbers. Apply to '4, 7, 2':", correctAnswerKey: "2, 10, 4", options: [{ label: "2, 10, 0", score: 0, value: "A" }, { label: "7, 5, 4", score: 0, value: "B" }, { label: "2, 10, 4", score: 1, value: "C" }, { label: "6, 9, 0", score: 0, value: "D" }], required: true },
        { id: "q24", variableName: "mscib_gwm_4", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Count the total number of vowels in the phrase: 'EXECUTIVE FUNCTION TASK'", correctAnswerKey: "8", options: [{ label: "7", score: 0, value: "A" }, { label: "8", score: 1, value: "B" }, { label: "9", score: 0, value: "C" }, { label: "6", score: 0, value: "D" }], required: true },
        { id: "q25", variableName: "mscib_gwm_5", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Re-order alphabetically: 'DELTA, BRAVO, ECHO, CHARLIE'. Which word comes second?", correctAnswerKey: "CHARLIE", options: [{ label: "BRAVO", score: 0, value: "A" }, { label: "CHARLIE", score: 1, value: "B" }, { label: "DELTA", score: 0, value: "C" }, { label: "ECHO", score: 0, value: "D" }], required: true },
        { id: "q26", variableName: "mscib_gwm_6", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "If X = 12 and Y = X / 3, what is the value of (X + Y) * 2?", correctAnswerKey: "32", options: [{ label: "32", score: 1, value: "A" }, { label: "28", score: 0, value: "B" }, { label: "36", score: 0, value: "C" }, { label: "24", score: 0, value: "D" }], required: true },
        { id: "q27", variableName: "mscib_gwm_7", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Which rule set is held active: 'If shape is Red, press A. If Blue, press B.' Given Blue circle:", correctAnswerKey: "Press B", options: [{ label: "Press A", score: 0, value: "A" }, { label: "Press B", score: 1, value: "B" }, { label: "Press C", score: 0, value: "C" }, { label: "Do nothing", score: 0, value: "D" }], required: true },
        { id: "q28", variableName: "mscib_gwm_8", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Track state: Box 1 has 3 balls. Box 2 has 5. Move 2 from Box 2 to Box 1. How many in Box 1?", correctAnswerKey: "5", options: [{ label: "3", score: 0, value: "A" }, { label: "4", score: 0, value: "B" }, { label: "5", score: 1, value: "C" }, { label: "6", score: 0, value: "D" }], required: true },
        { id: "q29", variableName: "mscib_gwm_9", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "Reverse the letters in 'MIND' and shift each forward by 1 letter in alphabet (e.g., A->B):", correctAnswerKey: "EJOE", options: [{ label: "EJOE", score: 1, value: "A" }, { label: "DNIM", score: 0, value: "B" }, { label: "EJNE", score: 0, value: "C" }, { label: "OJOE", score: 0, value: "D" }], required: true },
        { id: "q30", variableName: "mscib_gwm_10", sphereTag: "Executive_Control_Working_Memory", type: "multiple-choice", text: "If Statement 1 is FALSE, and Statement 2 is OPPOSITE of Statement 1, what is Statement 2?", correctAnswerKey: "True", options: [{ label: "False", score: 0, value: "A" }, { label: "True", score: 1, value: "B" }, { label: "Null", score: 0, value: "C" }, { label: "Unknown", score: 0, value: "D" }], required: true }
      ]
    },
    {
      id: "comp-mscib-likert",
      type: "questionnaire",
      title: "Trait Emotional Intelligence (Geq)",
      description: "5-Point Likert Trait Scale (10 Items)",
      randomizeItems: false,
      randomizeOptions: false,
      questions: [
        { id: "q31", variableName: "mscib_geq_1", sphereTag: "Emotional_Intelligence", isReverseCoded: false, reverseScored: false, type: "likert", text: "I stay calm and focused even when facing high-stress situations.", options: [{label: "Strongly Disagree", score: 1, value: "1"}, {label: "Disagree", score: 2, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 4, value: "4"}, {label: "Strongly Agree", score: 5, value: "5"}], required: true },
        { id: "q32", variableName: "mscib_geq_2", sphereTag: "Emotional_Intelligence", isReverseCoded: false, reverseScored: false, type: "likert", text: "I find it easy to recognize what other people are feeling without them telling me.", options: [{label: "Strongly Disagree", score: 1, value: "1"}, {label: "Disagree", score: 2, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 4, value: "4"}, {label: "Strongly Agree", score: 5, value: "5"}], required: true },
        { id: "q33", variableName: "mscib_geq_3_r", sphereTag: "Emotional_Intelligence", isReverseCoded: true, reverseScored: true, type: "likert", text: "I frequently lose control of my temper when I get frustrated.", options: [{label: "Strongly Disagree", score: 5, value: "1"}, {label: "Disagree", score: 4, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 2, value: "4"}, {label: "Strongly Agree", score: 1, value: "5"}], required: true },
        { id: "q34", variableName: "mscib_geq_4", sphereTag: "Emotional_Intelligence", isReverseCoded: false, reverseScored: false, type: "likert", text: "I am effective at managing conflict and settling disputes between others.", options: [{label: "Strongly Disagree", score: 1, value: "1"}, {label: "Disagree", score: 2, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 4, value: "4"}, {label: "Strongly Agree", score: 5, value: "5"}], required: true },
        { id: "q35", variableName: "mscib_geq_5_r", sphereTag: "Emotional_Intelligence", isReverseCoded: true, reverseScored: true, type: "likert", text: "I struggle to adapt when plans change unexpectedly.", options: [{label: "Strongly Disagree", score: 5, value: "1"}, {label: "Disagree", score: 4, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 2, value: "4"}, {label: "Strongly Agree", score: 1, value: "5"}], required: true },
        { id: "q36", variableName: "mscib_geq_6", sphereTag: "Emotional_Intelligence", isReverseCoded: false, reverseScored: false, type: "likert", text: "I am aware of how my non-verbal behavior affects people around me.", options: [{label: "Strongly Disagree", score: 1, value: "1"}, {label: "Disagree", score: 2, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 4, value: "4"}, {label: "Strongly Agree", score: 5, value: "5"}], required: true },
        { id: "q37", variableName: "mscib_geq_7_r", sphereTag: "Emotional_Intelligence", isReverseCoded: true, reverseScored: true, type: "likert", text: "I find it difficult to bounce back after experiencing a personal setback.", options: [{label: "Strongly Disagree", score: 5, value: "1"}, {label: "Disagree", score: 4, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 2, value: "4"}, {label: "Strongly Agree", score: 1, value: "5"}], required: true },
        { id: "q38", variableName: "mscib_geq_8", sphereTag: "Emotional_Intelligence", isReverseCoded: false, reverseScored: false, type: "likert", text: "I can accurately label my specific emotional states as they happen.", options: [{label: "Strongly Disagree", score: 1, value: "1"}, {label: "Disagree", score: 2, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 4, value: "4"}, {label: "Strongly Agree", score: 5, value: "5"}], required: true },
        { id: "q39", variableName: "mscib_geq_9", sphereTag: "Emotional_Intelligence", isReverseCoded: false, reverseScored: false, type: "likert", text: "I can motivate myself to finish important tasks even when I feel low energy.", options: [{label: "Strongly Disagree", score: 1, value: "1"}, {label: "Disagree", score: 2, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 4, value: "4"}, {label: "Strongly Agree", score: 5, value: "5"}], required: true },
        { id: "q40", variableName: "mscib_geq_10_r", sphereTag: "Emotional_Intelligence", isReverseCoded: true, reverseScored: true, type: "likert", text: "I often feel overwhelmed by negative thoughts during difficult projects.", options: [{label: "Strongly Disagree", score: 5, value: "1"}, {label: "Disagree", score: 4, value: "2"}, {label: "Neutral", score: 3, value: "3"}, {label: "Agree", score: 2, value: "4"}, {label: "Strongly Agree", score: 1, value: "5"}], required: true }
      ]
    }
  ],
  domains: [
    {
      id: "dom-gf",
      name: "Fluid Reasoning (Gf)",
      description: "Abstract & Pattern Logic (10 items)",
      componentWeights: { "comp-mscib-mcq": 1 },
      minComponentsRequired: 1,
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-gc",
      name: "Crystallized Intelligence (Gc)",
      description: "Verbal & Comprehension (10 items)",
      componentWeights: { "comp-mscib-mcq": 1 },
      minComponentsRequired: 1,
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-gwm",
      name: "Executive Control & Working Memory (Gwm)",
      description: "Working Memory & Logic (10 items)",
      componentWeights: { "comp-mscib-mcq": 1 },
      minComponentsRequired: 1,
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-geq",
      name: "Trait Emotional Intelligence (Geq)",
      description: "Emotional Regulation & Awareness (10 Likert items)",
      componentWeights: { "comp-mscib-likert": 1 },
      minComponentsRequired: 1,
      missingComponentPolicy: "exclude"
    }
  ],
  compositeCalculations: [
    {
      id: "mscib_composite_iq",
      name: "Composite Cognitive IQ Index",
      formula: "100 + 15 * ((mscib_cognitive_total_raw - 18.50) / 5.20)",
      domainWeights: {}
    },
    {
      id: "mscib_eq_index",
      name: "Trait Emotional Intelligence Index",
      formula: "mscib_geq_raw / 10",
      domainWeights: {}
    }
  ],
  interpretationRules: [
    {
      id: "mscib-interp-1",
      targetId: "mscib_composite_iq",
      scoreType: "standard_score",
      minScore: 0,
      maxScore: 200,
      title: "Mind Sqore Comprehensive Intelligence Battery Summary",
      summary: "Your Multi-Sphere Intelligence Profile results.",
      message: "This composite IQ reflects your overall cognitive and reasoning ability based on standardized population norms (Mean = 100, SD = 15).",
      strengths: "Evaluates Fluid Reasoning, Crystallized Verbal Intelligence, Working Memory, and Trait Emotional Intelligence.",
      limitations: "Self-administered automated evaluation.",
      nextSteps: "Review individual sphere scores for target strengths.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    }
  ]
};
