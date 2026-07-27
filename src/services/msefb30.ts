import { TestBattery } from "../types";

export const msefb30Battery: TestBattery = {
  id: "battery-msefb30",
  title: "Mind Sqore Executive Functioning & Cognitive Flexibility Battery (MSEFB-30)",
  abbreviation: "MSEFB-30",
  version: 1,
  category: "Executive Functioning & Neuropsychological Batteries",
  description: "A 30-item performance battery measuring Executive Control (Gef). Evaluates Inhibitory Control & Impulse Regulation, Cognitive Flexibility & Set-Shifting, and Strategic Planning & Goal-Directed Execution. Standardized against general adult and professional populations (Executive Index Mean = 100, SD = 15).",
  purpose: "A 30-item performance battery measuring Executive Control (Gef).",
  intendedPopulation: "General Adult, Academic, Executive Leadership, & Clinical Populations (16+)",
  estTime: "12–15 minutes",
  instructions: "This battery measures cognitive control, mental adaptability, impulse suppression, and strategic execution. For each item, analyze the constraints and rules provided and select the single optimal option.",
  disclaimer: "This test measures executive functioning and cognitive control. It is intended for professional development and cognitive evaluation.",
  active: true,
  isArchived: false,
  normMean: 15.50,
  normSd: 4.70,
  iqMean: 100,
  iqSd: 15,
  visibilitySettings: {
    showComponentNames: true,
    showSectionBoundaries: true,
    showProgressByItem: true,
    showProgressBySection: true,
    showRemainingTime: true,
    showBreaks: false,
    showIntermediateResults: false
  },
  components: [
    {
      id: "comp-msefb-mcq",
      title: "Executive Functioning Performance Subtest",
      type: "spatial_reasoning",
      description: "Read each constraint and scenario carefully and select the optimal choice.",
      randomizeItems: false,
      randomizeOptions: false,
      instructions: "For each item, analyze the constraints and rules provided and select the single optimal option.",
      timeLimitSeconds: 900,
      questions: [
        // Subscale 1: Inhibitory Control & Interference Regulation (1-10)
        {
          id: "q1",
          variableName: "msefb_ic_1",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "In a Stroop-style conflict task, the word 'BLUE' is printed in RED ink. Rule: Name the INK COLOR while suppressing the impulse to read the word. Which mental action represents proper inhibitory control?",
          correctAnswerKey: "Selecting 'RED' by suppressing the preponent reading response",
          options: [
            { label: "Selecting 'RED' by suppressing the preponent reading response", value: "Selecting 'RED' by suppressing the preponent reading response", score: 1 },
            { label: "Selecting 'BLUE' based on word recognition", value: "Selecting 'BLUE' based on word recognition", score: 0 },
            { label: "Selecting 'PURPLE' by blending the word and ink", value: "Selecting 'PURPLE' by blending the word and ink", score: 0 },
            { label: "Waiting until the cue disappears without responding", value: "Waiting until the cue disappears without responding", score: 0 }
          ],
          required: true
        },
        {
          id: "q2",
          variableName: "msefb_ic_2",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "A high-yield investment offers $1,000 immediately, while an alternative option pays $2,500 in 12 months. Choosing the 12-month option demonstrates:",
          correctAnswerKey: "Delay of gratification via impulse suppression",
          options: [
            { label: "Delay of gratification via impulse suppression", value: "Delay of gratification via impulse suppression", score: 1 },
            { label: "Risk-averse loss prevention", value: "Risk-averse loss prevention", score: 0 },
            { label: "Cognitive perseveration", value: "Cognitive perseveration", score: 0 },
            { label: "Hyperbolic discounting", value: "Hyperbolic discounting", score: 0 }
          ],
          required: true
        },
        {
          id: "q3",
          variableName: "msefb_ic_3",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "In a Go/No-Go paradigm, Rule 1: Press button for CIRCLE ('Go'). Rule 2: DO NOT press for SQUARE ('No-Go'). If a user accidentally presses on SQUARE due to fast automated tapping, this error is called a:",
          correctAnswerKey: "Commission error (inhibitory failure)",
          options: [
            { label: "Commission error (inhibitory failure)", value: "Commission error (inhibitory failure)", score: 1 },
            { label: "Omission error", value: "Omission error", score: 0 },
            { label: "Working memory lapse", value: "Working memory lapse", score: 0 },
            { label: "Sensory deficit", value: "Sensory deficit", score: 0 }
          ],
          required: true
        },
        {
          id: "q4",
          variableName: "msefb_ic_4",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "While analyzing complex data, a loud notification chiming nearby draws your eyes away. Inhibiting the urge to look and maintaining gaze on the screen relies on:",
          correctAnswerKey: "Top-down selective attentional suppression",
          options: [
            { label: "Top-down selective attentional suppression", value: "Top-down selective attentional suppression", score: 1 },
            { label: "Bottom-up sensory capture", value: "Bottom-up sensory capture", score: 0 },
            { label: "Semantic encoding", value: "Semantic encoding", score: 0 },
            { label: "Episodic memory retrieval", value: "Episodic memory retrieval", score: 0 }
          ],
          required: true
        },
        {
          id: "q5",
          variableName: "msefb_ic_5",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "A negotiator is insulted by an opposing party. Instead of reacting emotionally, they pause, breathe, and deliver a neutral, calculated response. This demonstrates:",
          correctAnswerKey: "Prepotent response inhibition and emotional self-regulation",
          options: [
            { label: "Prepotent response inhibition and emotional self-regulation", value: "Prepotent response inhibition and emotional self-regulation", score: 1 },
            { label: "Cognitive rigidity", value: "Cognitive rigidity", score: 0 },
            { label: "Attentional blindness", value: "Attentional blindness", score: 0 },
            { label: "Reaction formation", value: "Reaction formation", score: 0 }
          ],
          required: true
        },
        {
          id: "q6",
          variableName: "msefb_ic_6",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "Rule set: Tap TWICE when the instructor taps ONCE. Tap ONCE when the instructor taps TWICE. Instructor taps ONCE. What is the correct response?",
          correctAnswerKey: "Tap TWICE (inhibiting the automatic mimicry of tapping once)",
          options: [
            { label: "Tap TWICE (inhibiting the automatic mimicry of tapping once)", value: "Tap TWICE (inhibiting the automatic mimicry of tapping once)", score: 1 },
            { label: "Tap ONCE", value: "Tap ONCE", score: 0 },
            { label: "Tap THREE times", value: "Tap THREE times", score: 0 },
            { label: "Do not tap", value: "Do not tap", score: 0 }
          ],
          required: true
        },
        {
          id: "q7",
          variableName: "msefb_ic_7",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "In a visual Flanker task, target arrow points LEFT but is flanked by RIGHT arrows: '> > < > >'. Suppressing the distraction of the outer arrows to identify the center arrow requires:",
          correctAnswerKey: "Interference control and spatial filtering",
          options: [
            { label: "Interference control and spatial filtering", value: "Interference control and spatial filtering", score: 1 },
            { label: "Mental rotation", value: "Mental rotation", score: 0 },
            { label: "Working memory expansion", value: "Working memory expansion", score: 0 },
            { label: "Word fluency", value: "Word fluency", score: 0 }
          ],
          required: true
        },
        {
          id: "q8",
          variableName: "msefb_ic_8",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "You have a deep habit of clicking the 'Save' button in the bottom-left corner. A software update moves 'Save' to top-right and puts 'Delete' in the bottom-left. Stopping your hand before clicking bottom-left requires:",
          correctAnswerKey: "Habitual motor response override",
          options: [
            { label: "Habitual motor response override", value: "Habitual motor response override", score: 1 },
            { label: "Perceptual grouping", value: "Perceptual grouping", score: 0 },
            { label: "Episodic memory decay", value: "Episodic memory decay", score: 0 },
            { label: "Divergent thinking", value: "Divergent thinking", score: 0 }
          ],
          required: true
        },
        {
          id: "q9",
          variableName: "msefb_ic_9",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "During an exam, a student suppresses the urge to check their smartphone every 5 minutes. This conscious suppression of automatic checking behavior is mediated by:",
          correctAnswerKey: "Prefrontal cortex executive control",
          options: [
            { label: "Prefrontal cortex executive control", value: "Prefrontal cortex executive control", score: 1 },
            { label: "Occipital visual cortex", value: "Occipital visual cortex", score: 0 },
            { label: "Cerebellar motor coordination", value: "Cerebellar motor coordination", score: 0 },
            { label: "Brainstem autonomic control", value: "Brainstem autonomic control", score: 0 }
          ],
          required: true
        },
        {
          id: "q10",
          variableName: "msefb_ic_10",
          sphereTag: "Inhibitory_Control",
          type: "multiple_choice",
          text: "A person refrains from interrupting a speaker even though they strongly disagree with the current sentence. This behavioral restraint is an example of:",
          correctAnswerKey: "Social impulse suppression",
          options: [
            { label: "Social impulse suppression", value: "Social impulse suppression", score: 1 },
            { label: "Verbal amnesia", value: "Verbal amnesia", score: 0 },
            { label: "Cognitive overload", value: "Cognitive overload", score: 0 },
            { label: "Sensory adaptation", value: "Sensory adaptation", score: 0 }
          ],
          required: true
        },

        // Subscale 2: Cognitive Flexibility & Set-Shifting (11-20)
        {
          id: "q11",
          variableName: "msefb_cf_1",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "In a card-sorting test, cards were previously sorted by COLOR. Suddenly, the unspoken rule shifts to SORT BY SHAPE. Continuing to sort by COLOR despite negative feedback is called:",
          correctAnswerKey: "Perseveration (cognitive inflexibility)",
          options: [
            { label: "Perseveration (cognitive inflexibility)", value: "Perseveration (cognitive inflexibility)", score: 1 },
            { label: "Retroactive interference", value: "Retroactive interference", score: 0 },
            { label: "Proactive facilitation", value: "Proactive facilitation", score: 0 },
            { label: "Selective attention", value: "Selective attention", score: 0 }
          ],
          required: true
        },
        {
          id: "q12",
          variableName: "msefb_cf_2",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "Task A requires matching NUMBERS. Task B requires matching LETTERS. When switching rapidly from Task A to Task B, the extra time required to reconfigure your mental set is known as:",
          correctAnswerKey: "Switch cost (reconfiguration latency)",
          options: [
            { label: "Switch cost (reconfiguration latency)", value: "Switch cost (reconfiguration latency)", score: 1 },
            { label: "Cognitive capacity limit", value: "Cognitive capacity limit", score: 0 },
            { label: "Memory consolidation delay", value: "Memory consolidation delay", score: 0 },
            { label: "Attentional blink", value: "Attentional blink", score: 0 }
          ],
          required: true
        },
        {
          id: "q13",
          variableName: "msefb_cf_3",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "A project manager's primary vendor goes bankrupt mid-project. Instead of insisting on the old timeline, the manager instantly restructures the workflow around two alternative suppliers. This exhibits:",
          correctAnswerKey: "Adaptive set-shifting and cognitive resilience",
          options: [
            { label: "Adaptive set-shifting and cognitive resilience", value: "Adaptive set-shifting and cognitive resilience", score: 1 },
            { label: "Perseverative habituation", value: "Perseverative habituation", score: 0 },
            { label: "Functional fixedness", value: "Functional fixedness", score: 0 },
            { label: "Confirmation bias", value: "Confirmation bias", score: 0 }
          ],
          required: true
        },
        {
          id: "q14",
          variableName: "msefb_cf_4",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "You are accustomed to using a hammer to drive a nail. Lacking a hammer, you realize a heavy flat rock can achieve the exact same mechanical purpose. Overcoming the traditional perception of the rock overcomes:",
          correctAnswerKey: "Functional fixedness",
          options: [
            { label: "Functional fixedness", value: "Functional fixedness", score: 1 },
            { label: "Cognitive dissonance", value: "Cognitive dissonance", score: 0 },
            { label: "Anchor bias", value: "Anchor bias", score: 0 },
            { label: "Representativeness heuristic", value: "Representativeness heuristic", score: 0 }
          ],
          required: true
        },
        {
          id: "q15",
          variableName: "msefb_cf_5",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "Rule 1: If background is WHITE, sort by SIZE. Rule 2: If background is BLACK, sort by SHAPE. Given a BLACK screen with a large triangle, how do you categorize it?",
          correctAnswerKey: "By SHAPE (Triangle)",
          options: [
            { label: "By SHAPE (Triangle)", value: "By SHAPE (Triangle)", score: 1 },
            { label: "By SIZE (Large)", value: "By SIZE (Large)", score: 0 },
            { label: "By COLOR (Black)", value: "By COLOR (Black)", score: 0 },
            { label: "Cannot be categorized", value: "Cannot be categorized", score: 0 }
          ],
          required: true
        },
        {
          id: "q16",
          variableName: "msefb_cf_6",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "A strategist realizes their marketing campaign has plateaued. Instead of increasing the budget on the failing campaign, they pivot to an entirely new channel. This shift avoids:",
          correctAnswerKey: "Sunk cost fallacy through cognitive realignment",
          options: [
            { label: "Sunk cost fallacy through cognitive realignment", value: "Sunk cost fallacy through cognitive realignment", score: 1 },
            { label: "Availability heuristic", value: "Availability heuristic", score: 0 },
            { label: "Fundamental attribution error", value: "Fundamental attribution error", score: 0 },
            { label: "Hindsight bias", value: "Hindsight bias", score: 0 }
          ],
          required: true
        },
        {
          id: "q17",
          variableName: "msefb_cf_7",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "List as many alternative uses for a standard paperclip as possible in 60 seconds (e.g., lockpick, reset button pin, bookmark). This task measures:",
          correctAnswerKey: "Divergent thinking and ideational flexibility",
          options: [
            { label: "Divergent thinking and ideational flexibility", value: "Divergent thinking and ideational flexibility", score: 1 },
            { label: "Convergent logic", value: "Convergent logic", score: 0 },
            { label: "Rote memorization", value: "Rote memorization", score: 0 },
            { label: "Spatial rotation", value: "Spatial rotation", score: 0 }
          ],
          required: true
        },
        {
          id: "q18",
          variableName: "msefb_cf_8",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "When switching from driving an automatic car to a manual transmission car, a driver must consciously update their mental model of stopping and starting. This update is called:",
          correctAnswerKey: "Schema updating / Task-set reconfiguration",
          options: [
            { label: "Schema updating / Task-set reconfiguration", value: "Schema updating / Task-set reconfiguration", score: 1 },
            { label: "Classical conditioning", value: "Classical conditioning", score: 0 },
            { label: "Automaticity formation", value: "Automaticity formation", score: 0 },
            { label: "Perceptual learning", value: "Perceptual learning", score: 0 }
          ],
          required: true
        },
        {
          id: "q19",
          variableName: "msefb_cf_9",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "A coder attempts to solve a bug using Method A five times without success. Switching to Method B after realizing Method A is ineffective demonstrates:",
          correctAnswerKey: "Strategy switching based on environmental feedback",
          options: [
            { label: "Strategy switching based on environmental feedback", value: "Strategy switching based on environmental feedback", score: 1 },
            { label: "Cognitive drift", value: "Cognitive drift", score: 0 },
            { label: "Random search", value: "Random search", score: 0 },
            { label: "Serial position effect", value: "Serial position effect", score: 0 }
          ],
          required: true
        },
        {
          id: "q20",
          variableName: "msefb_cf_10",
          sphereTag: "Cognitive_Flexibility",
          type: "multiple_choice",
          text: "In a bilingual speaker, mentally inhibiting Language X to speak Language Y, and then immediately switching back to Language X, relies heavily on:",
          correctAnswerKey: "Executive set-shifting and linguistic control",
          options: [
            { label: "Executive set-shifting and linguistic control", value: "Executive set-shifting and linguistic control", score: 1 },
            { label: "Broca's area isolation", value: "Broca's area isolation", score: 0 },
            { label: "Crystallized vocabulary decay", value: "Crystallized vocabulary decay", score: 0 },
            { label: "Phonological looping", value: "Phonological looping", score: 0 }
          ],
          required: true
        },

        // Subscale 3: Strategic Planning & Goal-Directed Execution (21-30)
        {
          id: "q21",
          variableName: "msefb_pe_1",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "In the Tower of Hanoi problem (moving disks across pegs without placing a larger disk on a smaller one), calculating 3 moves ahead before making the first move demonstrates:",
          correctAnswerKey: "Look-ahead spatial planning and sub-goal generation",
          options: [
            { label: "Look-ahead spatial planning and sub-goal generation", value: "Look-ahead spatial planning and sub-goal generation", score: 1 },
            { label: "Trial-and-error learning", value: "Trial-and-error learning", score: 0 },
            { label: "Stimulus-response association", value: "Stimulus-response association", score: 0 },
            { label: "Working memory decay", value: "Working memory decay", score: 0 }
          ],
          required: true
        },
        {
          id: "q22",
          variableName: "msefb_pe_2",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "To launch a product in 6 months, a lead works BACKWARD from the launch date to set milestone deadlines for Month 5, Month 4, and Month 2. This strategy is called:",
          correctAnswerKey: "Backward chaining / Reverse goal-decomposition",
          options: [
            { label: "Backward chaining / Reverse goal-decomposition", value: "Backward chaining / Reverse goal-decomposition", score: 1 },
            { label: "Forward chaining", value: "Forward chaining", score: 0 },
            { label: "Random prioritization", value: "Random prioritization", score: 0 },
            { label: "Premature convergence", value: "Premature convergence", score: 0 }
          ],
          required: true
        },
        {
          id: "q23",
          variableName: "msefb_pe_3",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "Task A depends on Task B. Task B depends on Task C. In what sequence must the tasks be executed to complete the project without bottleneck stall?",
          correctAnswerKey: "Task C -> Task B -> Task A",
          options: [
            { label: "Task C -> Task B -> Task A", value: "Task C -> Task B -> Task A", score: 1 },
            { label: "Task A -> Task B -> Task C", value: "Task A -> Task B -> Task C", score: 0 },
            { label: "Task B -> Task A -> Task C", value: "Task B -> Task A -> Task C", score: 0 },
            { label: "Simultaneously all at once", value: "Simultaneously all at once", score: 0 }
          ],
          required: true
        },
        {
          id: "q24",
          variableName: "msefb_pe_4",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "A team has 10 hours of available labor. Task 1 yields $500 (requires 2 hrs). Task 2 yields $1,200 (requires 5 hrs). Task 3 yields $300 (requires 4 hrs). Which combination maximizes total yield within 10 hrs?",
          correctAnswerKey: "Task 1 + Task 2 (Yield: $1,700 in 7 hrs)",
          options: [
            { label: "Task 1 + Task 2 (Yield: $1,700 in 7 hrs)", value: "Task 1 + Task 2 (Yield: $1,700 in 7 hrs)", score: 1 },
            { label: "Task 2 + Task 3 (Yield: $1,500 in 9 hrs)", value: "Task 2 + Task 3 (Yield: $1,500 in 9 hrs)", score: 0 },
            { label: "Task 1 + Task 3 (Yield: $800 in 6 hrs)", value: "Task 1 + Task 3 (Yield: $800 in 6 hrs)", score: 0 },
            { label: "All three tasks", value: "All three tasks", score: 0 }
          ],
          required: true
        },
        {
          id: "q25",
          variableName: "msefb_pe_5",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "Before launching a major software update, an engineer runs a pre-mortem analysis to identify potential single points of failure. This proactive technique represents:",
          correctAnswerKey: "Prospective risk mitigation and contingency planning",
          options: [
            { label: "Prospective risk mitigation and contingency planning", value: "Prospective risk mitigation and contingency planning", score: 1 },
            { label: "Hindsight evaluation", value: "Hindsight evaluation", score: 0 },
            { label: "Confirmation seeking", value: "Confirmation seeking", score: 0 },
            { label: "Post-hoc justification", value: "Post-hoc justification", score: 0 }
          ],
          required: true
        },
        {
          id: "q26",
          variableName: "msefb_pe_6",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "In a matrix of 5 competing urgent tasks, an executive categorizes them using the Eisenhower Matrix (Urgent vs. Important). The highest priority for immediate execution belongs to:",
          correctAnswerKey: "High Urgency / High Importance tasks",
          options: [
            { label: "High Urgency / High Importance tasks", value: "High Urgency / High Importance tasks", score: 1 },
            { label: "High Urgency / Low Importance tasks", value: "High Urgency / Low Importance tasks", score: 0 },
            { label: "Low Urgency / Low Importance tasks", value: "Low Urgency / Low Importance tasks", score: 0 },
            { label: "Low Urgency / High Importance tasks", value: "Low Urgency / High Importance tasks", score: 0 }
          ],
          required: true
        },
        {
          id: "q27",
          variableName: "msefb_pe_7",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "While building a bridge, an architect monitors real-time stress sensors. Upon noticing minor structural drift, they pause construction to recalibrate. This monitor-and-correct loop is known as:",
          correctAnswerKey: "Online error monitoring and feedback-driven execution",
          options: [
            { label: "Online error monitoring and feedback-driven execution", value: "Online error monitoring and feedback-driven execution", score: 1 },
            { label: "Open-loop feedforward control", value: "Open-loop feedforward control", score: 0 },
            { label: "Cognitive dissociation", value: "Cognitive dissociation", score: 0 },
            { label: "Passive observation", value: "Passive observation", score: 0 }
          ],
          required: true
        },
        {
          id: "q28",
          variableName: "msefb_pe_8",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "A multi-step operation requires 4 consecutive steps. If Step 3 has a 50% probability of failure while Steps 1, 2, and 4 have 99% success rates, where should quality control resources be concentrated?",
          correctAnswerKey: "Step 3 (The primary critical bottleneck)",
          options: [
            { label: "Step 3 (The primary critical bottleneck)", value: "Step 3 (The primary critical bottleneck)", score: 1 },
            { label: "Step 1", value: "Step 1", score: 0 },
            { label: "Step 4", value: "Step 4", score: 0 },
            { label: "Distributed equally across all steps", value: "Distributed equally across all steps", score: 0 }
          ],
          required: true
        },
        {
          id: "q29",
          variableName: "msefb_pe_9",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "Breaking a massive 500-page dissertation into 10 distinct 50-page chapters, each with daily 2-page quotas, is an example of:",
          correctAnswerKey: "Sub-goal decomposition (chunking complex goals)",
          options: [
            { label: "Sub-goal decomposition (chunking complex goals)", value: "Sub-goal decomposition (chunking complex goals)", score: 1 },
            { label: "Over-generalization", value: "Over-generalization", score: 0 },
            { label: "Procrastination mitigation", value: "Procrastination mitigation", score: 0 },
            { label: "Cognitive fragmentation", value: "Cognitive fragmentation", score: 0 }
          ],
          required: true
        },
        {
          id: "q30",
          variableName: "msefb_pe_10",
          sphereTag: "Strategic_Planning",
          type: "multiple_choice",
          text: "In a complex maze, you reach a dead end at Node D. A strategic maze solver will immediately:",
          correctAnswerKey: "Backtrack to the last decision junction (Node C) and explore the unchosen path",
          options: [
            { label: "Backtrack to the last decision junction (Node C) and explore the unchosen path", value: "Backtrack to the last decision junction (Node C) and explore the unchosen path", score: 1 },
            { label: "Restart the entire maze from Node A", value: "Restart the entire maze from Node A", score: 0 },
            { label: "Push forward through the wall", value: "Push forward through the wall", score: 0 },
            { label: "Stay at Node D indefinitely", value: "Stay at Node D indefinitely", score: 0 }
          ],
          required: true
        }
      ]
    }
  ],
  domains: [
    {
      id: "dom-msefb-ic",
      name: "Inhibitory Control & Interference Regulation",
      description: "Measures prepotent response suppression, impulse control, selective attentional filtering, and emotional regulation.",
      minComponentsRequired: 1,
      componentWeights: { "comp-msefb-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-msefb-cf",
      name: "Cognitive Flexibility & Set-Shifting",
      description: "Measures mental set-shifting, overcoming functional fixedness, schema updating, and strategy realignment.",
      minComponentsRequired: 1,
      componentWeights: { "comp-msefb-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-msefb-pe",
      name: "Strategic Planning & Goal-Directed Execution",
      description: "Measures look-ahead spatial planning, backward chaining, priority categorization, bottleneck optimization, and error monitoring.",
      minComponentsRequired: 1,
      componentWeights: { "comp-msefb-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    }
  ],
  compositeCalculations: [
    {
      id: "msefb_executive_iq",
      name: "Executive Function IQ Index",
      formula: "100 + 15 * ((mscib_cognitive_total_raw - 15.50) / 4.70)",
      domainWeights: { "dom-msefb-ic": 0.333, "dom-msefb-cf": 0.333, "dom-msefb-pe": 0.334 }
    }
  ],
  interpretationRules: [
    {
      id: "interp-msefb-superior",
      targetId: "msefb_executive_iq",
      scoreType: "standard_score",
      minScore: 130,
      maxScore: 160,
      title: "Superior Executive Control & Cognitive Flexibility",
      summary: "Exceptional mastery of impulse suppression, mental set-shifting, adaptive problem-solving, and look-ahead strategic planning.",
      message: "Your Executive Function IQ Index falls in the Superior range (>= 130). You possess top-tier cognitive control, demonstrating seamless task switching, resistance to interference, and optimal bottleneck management.",
      strengths: "Outstanding performance across Inhibitory Control, Cognitive Flexibility, and Strategic Planning.",
      limitations: "Standard automated evaluation.",
      nextSteps: "Highly suited for executive leadership, strategic operations, complex project governance, and crisis management roles.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-msefb-high",
      targetId: "msefb_executive_iq",
      scoreType: "standard_score",
      minScore: 116,
      maxScore: 129,
      title: "High Executive & Strategic Ability",
      summary: "Above-average cognitive control, set-shifting speed, and goal-directed project planning.",
      message: "Your Executive Function IQ Index falls in the High range (116 – 129). You show strong proficiency in suppressing distractions and updating strategies under shifting demands.",
      strengths: "Strong interference control, functional adaptability, and multi-step execution.",
      limitations: "Standard automated evaluation.",
      nextSteps: "Well-suited for team management, software engineering, strategic consulting, and academic research.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-msefb-average",
      targetId: "msefb_executive_iq",
      scoreType: "standard_score",
      minScore: 85,
      maxScore: 115,
      title: "Average / Standard Executive Functioning",
      summary: "Normal adult proficiency in cognitive control, impulse regulation, and strategic planning.",
      message: "Your Executive Function IQ Index falls in the Average range (85 – 115), aligned with general population norms (Mean = 100, SD = 15).",
      strengths: "Reliable day-to-day focus, routine planning, and goal management.",
      limitations: "May experience minor switch costs or cognitive fatigue during rapid high-frequency rule changes.",
      nextSteps: "Practice structured priority matrix mapping and mindfulness-based attention training to enhance mental flexibility.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-msefb-below",
      targetId: "msefb_executive_iq",
      scoreType: "standard_score",
      minScore: 40,
      maxScore: 84,
      title: "Below Average Executive Control",
      summary: "Executive control performance below standardized population norms.",
      message: "Your Executive Function IQ Index falls below the population average (< 85). Inhibiting automatic impulses, shifting mental sets, or multi-step look-ahead planning presented notable challenge.",
      strengths: "Engaged fully with performance scenarios.",
      limitations: "Susceptibility to interference, perseveration on outdated rules, and difficulties with reverse goal decomposition.",
      nextSteps: "Utilize visual checklists, calendar blocking, and cognitive remediation exercises to strengthen impulse control and strategic organization.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    }
  ]
};
