import { TestBattery } from "../types";

export const mssib30Battery: TestBattery = {
  id: "battery-mssib30",
  title: "Mind Sqore Social Intelligence & Behavioral Decoding Battery (MSSIB-30)",
  abbreviation: "MSSIB-30",
  version: 1,
  category: "Social & Behavioral Intelligence Batteries",
  description: "A 30-item performance battery measuring Social Cognition (Gkn) and Theory of Mind. Evaluates Affective & Micro-Expression Decoding, Social Pragmatics & Tactical Diplomacy, and Behavioral Intent & Deception Inference using scenario-based Situational Judgment Tasks.",
  purpose: "A 30-item performance battery measuring Social Cognition (Gkn) and Theory of Mind.",
  intendedPopulation: "General Adult, Leadership, HR, Clinical, & Negotiator Populations (16+)",
  estTime: "12–15 minutes",
  instructions: "This battery measures your ability to decode human behavior, infer unstated intentions, and navigate complex social dynamics. For each scenario, analyze the verbal and non-verbal cues and select the single most accurate option.",
  disclaimer: "This test measures social cognition and behavioral decoding. It is intended for leadership development and cognitive evaluation.",
  active: true,
  isArchived: false,
  normMean: 16.80,
  normSd: 4.60,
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
      id: "comp-mssib-mcq",
      title: "Social Intelligence & Behavioral Decoding Subtest",
      type: "spatial_reasoning",
      description: "Read each scenario carefully and select the single most accurate behavioral option.",
      randomizeItems: false,
      randomizeOptions: false,
      instructions: "For each scenario, analyze the verbal and non-verbal cues and select the single most accurate option.",
      timeLimitSeconds: 900,
      questions: [
        // Subscale 1: Affective & Micro-Expression Decoding (1-10)
        {
          id: "q1",
          variableName: "mssib_ad_1",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "During a negotiations meeting, a speaker asserts confidence, but their lips briefly press tightly together into a flat line for a fraction of a second before speaking. What emotion does this micro-expression typically signal?",
          correctAnswerKey: "Suppressed anger or disagreement",
          options: [
            { label: "Suppressed anger or disagreement", value: "Suppressed anger or disagreement", score: 1 },
            { label: "Genuine happiness", value: "Genuine happiness", score: 0 },
            { label: "Deep sadness", value: "Deep sadness", score: 0 },
            { label: "Fear or terror", value: "Fear or terror", score: 0 }
          ],
          required: true
        },
        {
          id: "q2",
          variableName: "mssib_ad_2",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "A colleague smiles at your news, but the muscles around the outer corners of their eyes (orbicularis oculi) do not contract or wrinkle. What type of smile is this?",
          correctAnswerKey: "A non-Duchenne (social/polite) smile",
          options: [
            { label: "A Duchenne (genuine) smile", value: "A Duchenne (genuine) smile", score: 0 },
            { label: "A non-Duchenne (social/polite) smile", value: "A non-Duchenne (social/polite) smile", score: 1 },
            { label: "A contemptuous smile", value: "A contemptuous smile", score: 0 },
            { label: "A sarcastic smirk", value: "A sarcastic smirk", score: 0 }
          ],
          required: true
        },
        {
          id: "q3",
          variableName: "mssib_ad_3",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "When asked a direct question about budget discrepancies, a presenter's vocal pitch rapidly spikes and they clear their throat. Psychophysiologically, what causes this shift?",
          correctAnswerKey: "Vocal cord tension triggered by autonomic nervous system arousal",
          options: [
            { label: "Sudden vocal cord relaxation", value: "Sudden vocal cord relaxation", score: 0 },
            { label: "Vocal cord tension triggered by autonomic nervous system arousal", value: "Vocal cord tension triggered by autonomic nervous system arousal", score: 1 },
            { label: "Cognitive boredom", value: "Cognitive boredom", score: 0 },
            { label: "Linguistic fluency", value: "Linguistic fluency", score: 0 }
          ],
          required: true
        },
        {
          id: "q4",
          variableName: "mssib_ad_4",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "In a team discussion, a colleague pulls their head back slightly, raises one eyebrow, and turns their upper torso away while maintaining eye contact. This combination indicates:",
          correctAnswerKey: "Skepticism and disengagement",
          options: [
            { label: "Complete agreement", value: "Complete agreement", score: 0 },
            { label: "Skepticism and disengagement", value: "Skepticism and disengagement", score: 1 },
            { label: "Intense affection", value: "Intense affection", score: 0 },
            { label: "Submissive compliance", value: "Submissive compliance", score: 0 }
          ],
          required: true
        },
        {
          id: "q5",
          variableName: "mssib_ad_5",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "One side of a person's mouth pulls slightly upward and backward in an asymmetrical gesture during a performance review. This specific expression uniquely denotes:",
          correctAnswerKey: "Contempt or moral superiority",
          options: [
            { label: "Contempt or moral superiority", value: "Contempt or moral superiority", score: 1 },
            { label: "Empathy", value: "Empathy", score: 0 },
            { label: "Surprise", value: "Surprise", score: 0 },
            { label: "Grief", value: "Grief", score: 0 }
          ],
          required: true
        },
        {
          id: "q6",
          variableName: "mssib_ad_6",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "A person receiving criticism rapidly blinks, touches their neck collar, and shifts their gaze downward. This cluster of behaviors strongly indicates:",
          correctAnswerKey: "Discomfort, stress, or self-soothing",
          options: [
            { label: "Dominance and authority", value: "Dominance and authority", score: 0 },
            { label: "Discomfort, stress, or self-soothing", value: "Discomfort, stress, or self-soothing", score: 1 },
            { label: "Extreme amusement", value: "Extreme amusement", score: 0 },
            { label: "Enthusiastic agreement", value: "Enthusiastic agreement", score: 0 }
          ],
          required: true
        },
        {
          id: "q7",
          variableName: "mssib_ad_7",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "During a tense debate, an individual's nostrils dilate (nasal flaring) and their jaw muscles clench repeatedly. What underlying emotional state is escalating?",
          correctAnswerKey: "Aggression or preparation for confrontation",
          options: [
            { label: "Aggression or preparation for confrontation", value: "Aggression or preparation for confrontation", score: 1 },
            { label: "Sadness", value: "Sadness", score: 0 },
            { label: "Extreme fatigue", value: "Extreme fatigue", score: 0 },
            { label: "Confusion", value: "Confusion", score: 0 }
          ],
          required: true
        },
        {
          id: "q8",
          variableName: "mssib_ad_8",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "When surprised by unexpected news, a person's eyebrows raise and pull together, their upper eyelids elevate, and their mouth opens slightly into a horizontal pull. Which emotion is mixed with surprise?",
          correctAnswerKey: "Fear",
          options: [
            { label: "Fear", value: "Fear", score: 1 },
            { label: "Joy", value: "Joy", score: 0 },
            { label: "Disgust", value: "Disgust", score: 0 },
            { label: "Pride", value: "Pride", score: 0 }
          ],
          required: true
        },
        {
          id: "q9",
          variableName: "mssib_ad_9",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "An interviewee leans forward, tilts their head slightly to the side, and maintains steady, relaxed eye contact without fidgeting. This non-verbal profile signals:",
          correctAnswerKey: "Active interest and engagement",
          options: [
            { label: "Active interest and engagement", value: "Active interest and engagement", score: 1 },
            { label: "Hostile evaluation", value: "Hostile evaluation", score: 0 },
            { label: "Deceitful evasion", value: "Deceitful evasion", score: 0 },
            { label: "Boredom", value: "Boredom", score: 0 }
          ],
          required: true
        },
        {
          id: "q10",
          variableName: "mssib_ad_10",
          sphereTag: "Affective_Decoding",
          type: "multiple_choice",
          text: "A listener wrinkles their nose and elevates their upper lip slightly while reviewing a proposal. This micro-expression signals:",
          correctAnswerKey: "Disgust or strong aversion",
          options: [
            { label: "Disgust or strong aversion", value: "Disgust or strong aversion", score: 1 },
            { label: "Joyful approval", value: "Joyful approval", score: 0 },
            { label: "Intellectual curiosity", value: "Intellectual curiosity", score: 0 },
            { label: "Awe", value: "Awe", score: 0 }
          ],
          required: true
        },

        // Subscale 2: Social Pragmatics & Tactical Diplomacy (11-20)
        {
          id: "q11",
          variableName: "mssib_pd_1",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "A senior team member publicly takes credit for your project contribution during an executive meeting. What is the most tactfully effective response?",
          correctAnswerKey: "Address the issue privately with them afterward using objective 'I' statements",
          options: [
            { label: "Interrupt immediately to correct them in front of the executives", value: "Interrupt immediately to correct them in front of the executives", score: 0 },
            { label: "Address the issue privately with them afterward using objective 'I' statements", value: "Address the issue privately with them afterward using objective 'I' statements", score: 1 },
            { label: "Completely ignore it and vent to other colleagues", value: "Completely ignore it and vent to other colleagues", score: 0 },
            { label: "Send an angry email blast to the whole department", value: "Send an angry email blast to the whole department", score: 0 }
          ],
          required: true
        },
        {
          id: "q12",
          variableName: "mssib_pd_2",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "A key client demands a major feature addition that falls completely outside the project scope and budget deadline. To preserve the relationship while protecting the project, you should:",
          correctAnswerKey: "Validate their underlying goal, explain scope boundaries, and present phased trade-off options",
          options: [
            { label: "Bluntly refuse their request and state it is unreasonable", value: "Bluntly refuse their request and state it is unreasonable", score: 0 },
            { label: "Validate their underlying goal, explain scope boundaries, and present phased trade-off options", value: "Validate their underlying goal, explain scope boundaries, and present phased trade-off options", score: 1 },
            { label: "Agree to everything immediately and force your team to work uncompensated overtime", value: "Agree to everything immediately and force your team to work uncompensated overtime", score: 0 },
            { label: "Ignore the client's message until the deadline passes", value: "Ignore the client's message until the deadline passes", score: 0 }
          ],
          required: true
        },
        {
          id: "q13",
          variableName: "mssib_pd_3",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "During a heated group discussion, two team members reach an angry stalemate. To de-escalate the tension productively, you should:",
          correctAnswerKey: "Reframing the debate around shared core goals and identifying common ground",
          options: [
            { label: "Tell both individuals that they are acting unprofessionally", value: "Tell both individuals that they are acting unprofessionally", score: 0 },
            { label: "Reframing the debate around shared core goals and identifying common ground", value: "Reframing the debate around shared core goals and identifying common ground", score: 1 },
            { label: "Take one person's side aggressively to end the argument quickly", value: "Take one person's side aggressively to end the argument quickly", score: 0 },
            { label: "Adjourn the meeting without summarizing next steps", value: "Adjourn the meeting without summarizing next steps", score: 0 }
          ],
          required: true
        },
        {
          id: "q14",
          variableName: "mssib_pd_4",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "You need to deliver critical constructive feedback to a sensitive direct report regarding consistent late deliverables. The most effective approach is:",
          correctAnswerKey: "Focus on specific observable behaviors, explore root causes collaboratively, and co-create an actionable timeline",
          options: [
            { label: "Email them a list of all missed dates without context", value: "Email them a list of all missed dates without context", score: 0 },
            { label: "Focus on specific observable behaviors, explore root causes collaboratively, and co-create an actionable timeline", value: "Focus on specific observable behaviors, explore root causes collaboratively, and co-create an actionable timeline", score: 1 },
            { label: "Avoid mentioning the tardiness to protect their feelings", value: "Avoid mentioning the tardiness to protect their feelings", score: 0 },
            { label: "Critique their personality traits during a public team huddle", value: "Critique their personality traits during a public team huddle", score: 0 }
          ],
          required: true
        },
        {
          id: "q15",
          variableName: "mssib_pd_5",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "A cross-functional partner is reluctant to share required project data due to past inter-departmental rivalries. To build trust, you should:",
          correctAnswerKey: "Demonstrate how sharing the data benefits their department's key metrics",
          options: [
            { label: "Report their lack of cooperation directly to senior leaders", value: "Report their lack of cooperation directly to senior leaders", score: 0 },
            { label: "Demonstrate how sharing the data benefits their department's key metrics", value: "Demonstrate how sharing the data benefits their department's key metrics", score: 1 },
            { label: "Demand the data using formal corporate policies", value: "Demand the data using formal corporate policies", score: 0 },
            { label: "Offer to complete their job responsibilities for them", value: "Offer to complete their job responsibilities for them", score: 0 }
          ],
          required: true
        },
        {
          id: "q16",
          variableName: "mssib_pd_6",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "You realize mid-presentation that a statistic you presented is incorrect. What is the best pragmatic recovery strategy?",
          correctAnswerKey: "Acknowledge the error calmly on the spot, provide the correct figure, and proceed smoothly",
          options: [
            { label: "Acknowledge the error calmly on the spot, provide the correct figure, and proceed smoothly", value: "Acknowledge the error calmly on the spot, provide the correct figure, and proceed smoothly", score: 1 },
            { label: "Pretend nothing happened and hope nobody notices", value: "Pretend nothing happened and hope nobody notices", score: 0 },
            { label: "Blame your assistant publicly for compiling wrong data", value: "Blame your assistant publicly for compiling wrong data", score: 0 },
            { label: "End the presentation immediately out of embarrassment", value: "End the presentation immediately out of embarrassment", score: 0 }
          ],
          required: true
        },
        {
          id: "q17",
          variableName: "mssib_pd_7",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "A stakeholder expresses intense skepticism about a proposed strategic shift. The first conversational move should be to:",
          correctAnswerKey: "Active listen, restate their specific concerns accurately, and validate their perspective",
          options: [
            { label: "Immediately counter their points with data slides", value: "Immediately counter their points with data slides", score: 0 },
            { label: "Active listen, restate their specific concerns accurately, and validate their perspective", value: "Active listen, restate their specific concerns accurately, and validate their perspective", score: 1 },
            { label: "Dismiss their concerns as outdated thinking", value: "Dismiss their concerns as outdated thinking", score: 0 },
            { label: "Ask them to leave the decision committee", value: "Ask them to leave the decision committee", score: 0 }
          ],
          required: true
        },
        {
          id: "q18",
          variableName: "mssib_pd_8",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "An employee comes to you upset about a personal rumor circulating in the office. The most diplomatic response is to:",
          correctAnswerKey: "Listen empathetically, re-establish clear professional standards, and address the behavior privately with involved parties",
          options: [
            { label: "Tell them to ignore office gossip and get back to work", value: "Tell them to ignore office gossip and get back to work", score: 0 },
            { label: "Listen empathetically, re-establish clear professional standards, and address the behavior privately with involved parties", value: "Listen empathetically, re-establish clear professional standards, and address the behavior privately with involved parties", score: 1 },
            { label: "Join in the conversation to discover who started it", value: "Join in the conversation to discover who started it", score: 0 },
            { label: "Broadcast a general warning message accusing specific individuals", value: "Broadcast a general warning message accusing specific individuals", score: 0 }
          ],
          required: true
        },
        {
          id: "q19",
          variableName: "mssib_pd_9",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "When negotiating a compensation increase or budget request, which framing yields the highest probability of success?",
          correctAnswerKey: "Linking your request directly to tangible value delivered and future organizational impact",
          options: [
            { label: "Focusing strictly on your personal financial needs", value: "Focusing strictly on your personal financial needs", score: 0 },
            { label: "Linking your request directly to tangible value delivered and future organizational impact", value: "Linking your request directly to tangible value delivered and future organizational impact", score: 1 },
            { label: "Comparing your salary to a colleague's in an aggressive tone", value: "Comparing your salary to a colleague's in an aggressive tone", score: 0 },
            { label: "Threatening to quit immediately if the request isn't met today", value: "Threatening to quit immediately if the request isn't met today", score: 0 }
          ],
          required: true
        },
        {
          id: "q20",
          variableName: "mssib_pd_10",
          sphereTag: "Tactical_Diplomacy",
          type: "multiple_choice",
          text: "A peer frequently interrupts you during virtual project syncs. To manage this behavior diplomatically without damaging rapport:",
          correctAnswerKey: "Use verbal bridges like 'Let me finish this thought, then I'd love your input', then turn to them",
          options: [
            { label: "Shout over them every time they speak", value: "Shout over them every time they speak", score: 0 },
            { label: "Use verbal bridges like 'Let me finish this thought, then I'd love your input', then turn to them", value: "Use verbal bridges like 'Let me finish this thought, then I'd love your input', then turn to them", score: 1 },
            { label: "Mute their microphone without warning", value: "Mute their microphone without warning", score: 0 },
            { label: "Refuse to attend future syncs", value: "Refuse to attend future syncs", score: 0 }
          ],
          required: true
        },

        // Subscale 3: Behavioral Intent & Deception Inference (21-30)
        {
          id: "q21",
          variableName: "mssib_bi_1",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "During a vendor pitch, the rep verbally promises '24/7 dedicated support', but their torso and feet are turned toward the door, and they glance at their watch. This non-verbal mismatch indicates:",
          correctAnswerKey: "Intention to exit or lack of genuine operational backing",
          options: [
            { label: "High psychological commitment to your account", value: "High psychological commitment to your account", score: 0 },
            { label: "Anxious eagerness to sign immediately", value: "Anxious eagerness to sign immediately", score: 0 },
            { label: "Intention to exit or lack of genuine operational backing", value: "Intention to exit or lack of genuine operational backing", score: 1 },
            { label: "Deep technical concentration", value: "Deep technical concentration", score: 0 }
          ],
          required: true
        },
        {
          id: "q22",
          variableName: "mssib_bi_2",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "When asked about a missing file, an employee states: 'To be completely honest with you, as far as I know, nobody on my team would ever delete that.' The heavy use of qualifying phrases ('To be completely honest', 'as far as I know') often suggests:",
          correctAnswerKey: "Linguistic distancing to reduce personal accountability or psychological ownership",
          options: [
            { label: "Linguistic distancing to reduce personal accountability or psychological ownership", value: "Linguistic distancing to reduce personal accountability or psychological ownership", score: 1 },
            { label: "Unshakable certainty and accuracy", value: "Unshakable certainty and accuracy", score: 0 },
            { label: "Superior grammatical training", value: "Superior grammatical training", score: 0 },
            { label: "Joyful celebration", value: "Joyful celebration", score: 0 }
          ],
          required: true
        },
        {
          id: "q23",
          variableName: "mssib_bi_3",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "A partner verbally agrees to a project deadline, but immediately crosses their arms tightly across their chest, leans back, and touches their throat. What is their true internal orientation?",
          correctAnswerKey: "Internal resistance, reservations, or perceived threat",
          options: [
            { label: "Unconditional enthusiasm", value: "Unconditional enthusiasm", score: 0 },
            { label: "Internal resistance, reservations, or perceived threat", value: "Internal resistance, reservations, or perceived threat", score: 1 },
            { label: "Eagerness to start work", value: "Eagerness to start work", score: 0 },
            { label: "Complete relaxation", value: "Complete relaxation", score: 0 }
          ],
          required: true
        },
        {
          id: "q24",
          variableName: "mssib_bi_4",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "In a forensic or investigative interview, a subject tells a story in perfect chronological order without minor details, but struggles immensely to tell it in reverse order. This pattern is characteristic of:",
          correctAnswerKey: "A rehearsed narrative lacking experiential memory",
          options: [
            { label: "A rehearsed narrative lacking experiential memory", value: "A rehearsed narrative lacking experiential memory", score: 1 },
            { label: "A highly accurate, lived experience", value: "A highly accurate, lived experience", score: 0 },
            { label: "Superior photographic memory", value: "Superior photographic memory", score: 0 },
            { label: "Deep emotional trauma", value: "Deep emotional trauma", score: 0 }
          ],
          required: true
        },
        {
          id: "q25",
          variableName: "mssib_bi_5",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "When questioned about a policy violation, a person responds by mirroring the exact words of the question ('No, I did not violate the expense policy on Tuesday') with rigid posture and unblinking eye contact. This response reflects:",
          correctAnswerKey: "Over-controlled, conscious impression management",
          options: [
            { label: "Over-controlled, conscious impression management", value: "Over-controlled, conscious impression management", score: 1 },
            { label: "Casual, relaxed honesty", value: "Casual, relaxed honesty", score: 0 },
            { label: "Cognitive confusion", value: "Cognitive confusion", score: 0 },
            { label: "Spontaneous humor", value: "Spontaneous humor", score: 0 }
          ],
          required: true
        },
        {
          id: "q26",
          variableName: "mssib_bi_6",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "An applicant describes a past team failure entirely using third-person pronouns ('They messed up the launch, management failed to help'), but describes successes using 'I'. This linguistic pattern reveals:",
          correctAnswerKey: "External locus of control and denial of personal responsibility",
          options: [
            { label: "External locus of control and denial of personal responsibility", value: "External locus of control and denial of personal responsibility", score: 1 },
            { label: "Strong leadership accountability", value: "Strong leadership accountability", score: 0 },
            { label: "Deep humility", value: "Deep humility", score: 0 },
            { label: "Objectivity", value: "Objectivity", score: 0 }
          ],
          required: true
        },
        {
          id: "q27",
          variableName: "mssib_bi_7",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "During a price negotiation, the seller names a figure, then immediately covers their mouth with their hand and touches their nose. This cluster of pacifying gestures points to:",
          correctAnswerKey: "Anxiety or doubt regarding the stated figure's acceptability",
          options: [
            { label: "High confidence in the price", value: "High confidence in the price", score: 0 },
            { label: "Anxiety or doubt regarding the stated figure's acceptability", value: "Anxiety or doubt regarding the stated figure's acceptability", score: 1 },
            { label: "Allergic reaction", value: "Allergic reaction", score: 0 },
            { label: "Boredom", value: "Boredom", score: 0 }
          ],
          required: true
        },
        {
          id: "q28",
          variableName: "mssib_bi_8",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "A collaborator pledges full support for your initiative, but fails to respond to follow-up emails and repeatedly misses small preliminary milestones. The true behavioral intent is best evaluated by:",
          correctAnswerKey: "Their baseline of observable actions over time",
          options: [
            { label: "Their original verbal commitment", value: "Their original verbal commitment", score: 0 },
            { label: "Their baseline of observable actions over time", value: "Their baseline of observable actions over time", score: 1 },
            { label: "Their formal job title", value: "Their formal job title", score: 0 },
            { label: "Their polite tone in person", value: "Their polite tone in person", score: 0 }
          ],
          required: true
        },
        {
          id: "q29",
          variableName: "mssib_bi_9",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "An individual answering a sensitive question provides an overly detailed history of irrelevant events preceding the event, but rushes through the actual moment in question. This technique is known as:",
          correctAnswerKey: "Prologue padding to create an illusion of transparency",
          options: [
            { label: "Prologue padding to create an illusion of transparency", value: "Prologue padding to create an illusion of transparency", score: 1 },
            { label: "Methodical reporting", value: "Methodical reporting", score: 0 },
            { label: "Chronological precision", value: "Chronological precision", score: 0 },
            { label: "Syntactic clarity", value: "Syntactic clarity", score: 0 }
          ],
          required: true
        },
        {
          id: "q30",
          variableName: "mssib_bi_10",
          sphereTag: "Behavioral_Inference",
          type: "multiple_choice",
          text: "In a group setting, Person A makes a subtle passive-aggressive comment toward Person B. Person B laughs loudly while their body stiffens and their hand grips the chair edge. Person B's reaction indicates:",
          correctAnswerKey: "Masked distress and concealed hostility",
          options: [
            { label: "Genuine enjoyment of the joke", value: "Genuine enjoyment of the joke", score: 0 },
            { label: "Masked distress and concealed hostility", value: "Masked distress and concealed hostility", score: 1 },
            { label: "Indifference to Person A", value: "Indifference to Person A", score: 0 },
            { label: "Relief", value: "Relief", score: 0 }
          ],
          required: true
        }
      ]
    }
  ],
  domains: [
    {
      id: "dom-mssib-ad",
      name: "Affective & Micro-Expression Decoding",
      description: "Measures real-time recognition of facial micro-expressions, vocal tone shifts, and non-verbal posture clusters.",
      minComponentsRequired: 1,
      componentWeights: { "comp-mssib-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-mssib-pd",
      name: "Social Pragmatics & Tactical Diplomacy",
      description: "Measures situational judgment, strategic conflict resolution, active listening, and rapport management.",
      minComponentsRequired: 1,
      componentWeights: { "comp-mssib-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-mssib-bi",
      name: "Behavioral Intent & Deception Inference",
      description: "Measures theory of mind, detection of verbal/non-verbal incongruence, and deception indicator analysis.",
      minComponentsRequired: 1,
      componentWeights: { "comp-mssib-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    }
  ],
  compositeCalculations: [
    {
      id: "mssib_social_iq",
      name: "Social Intelligence IQ Index",
      formula: "100 + 15 * ((mscib_cognitive_total_raw - 16.80) / 4.60)",
      domainWeights: { "dom-mssib-ad": 0.333, "dom-mssib-pd": 0.333, "dom-mssib-bi": 0.334 }
    }
  ],
  interpretationRules: [
    {
      id: "interp-mssib-superior",
      targetId: "mssib_social_iq",
      scoreType: "standard_score",
      minScore: 130,
      maxScore: 160,
      title: "Superior Behavioral Decoding & Diplomatic Ability",
      summary: "Exceptional mastery of affective micro-expression decoding, tactical diplomacy, and behavioral intent inference.",
      message: "Your Social Intelligence IQ Index falls in the Superior range (>= 130). You possess advanced capacity to read non-verbal cues, infer unstated motives, and navigate high-stakes diplomatic situations.",
      strengths: "Outstanding performance across Affective Decoding, Tactical Diplomacy, and Deception Inference.",
      limitations: "Standard automated evaluation.",
      nextSteps: "Highly recommended for executive leadership, high-stakes negotiation, diplomacy, and strategic HR leadership.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-mssib-high",
      targetId: "mssib_social_iq",
      scoreType: "standard_score",
      minScore: 116,
      maxScore: 129,
      title: "High Social & Tactical Intelligence",
      summary: "Above-average ability in reading subtle social cues, managing group dynamics, and identifying incongruent behavior.",
      message: "Your Social Intelligence IQ Index falls in the High range (116 – 129). You show strong proficiency in social pragmatics and behavioral analysis.",
      strengths: "Strong tactical diplomacy and non-verbal micro-expression decoding.",
      limitations: "Standard automated evaluation.",
      nextSteps: "Well-suited for team management, client relations, mediation, and organizational consulting.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-mssib-average",
      targetId: "mssib_social_iq",
      scoreType: "standard_score",
      minScore: 85,
      maxScore: 115,
      title: "Average / Standard Social Intelligence",
      summary: "Normal adult proficiency in social decoding and situational judgment.",
      message: "Your Social Intelligence IQ Index falls in the Average range (85 – 115), aligned with general population norms (Mean = 100, SD = 15).",
      strengths: "Reliable social awareness and standard interpersonal problem-solving.",
      limitations: "May occasionally miss fast-moving micro-expressions or subtle linguistic distancing cues in complex negotiations.",
      nextSteps: "Practice active listening techniques and study micro-expression gesture clusters to further elevate social decoding precision.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-mssib-below",
      targetId: "mssib_social_iq",
      scoreType: "standard_score",
      minScore: 40,
      maxScore: 84,
      title: "Below Average Social Decoding",
      summary: "Social decoding performance below standardized population norms.",
      message: "Your Social Intelligence IQ Index falls below the population average (< 85). Identifying non-verbal incongruence and applying tactical diplomacy presented notable challenge.",
      strengths: "Engaged fully with situational scenarios.",
      limitations: "Difficulty detecting concealed emotions and navigating high-tact interpersonal conflict.",
      nextSteps: "Participate in structured communication workshops and behavioral decoding training to build core social intelligence skills.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    }
  ]
};
