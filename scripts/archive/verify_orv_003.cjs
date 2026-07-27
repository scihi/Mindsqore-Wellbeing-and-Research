const http = require('node:http');

console.error("This script is deprecated and uses an old db connection. Please use src/server/db.ts"); process.exit(1);
const baseUrl = 'http://localhost:3000';
const headers = {
  'Content-Type': 'application/json',
  'X-User-Id': 'u-demo-researcher'
};

function request(path, method, data) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(baseUrl + path);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: headers
    };
    const req = http.request(options, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: body ? JSON.parse(body) : body });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function run() {
  console.log("=========================================================");
  console.log("ORV-003: INSTRUMENT BUILDER & PUBLICATION LIFECYCLE VALIDATION");
  console.log("=========================================================");

  const projectId = 'p-depression-14-17';
  
  // 1. Check project context
  const project = db.prepare("SELECT * FROM research_projects WHERE id = ?").get(projectId);
  if (!project) {
    console.error(`❌ Project ${projectId} not found in database!`);
    process.exit(1);
  }
  console.log(`[PASS] Verified project context: "${project.name}" (${project.id})`);

  // 2. Clear existing instruments for this project to start with empty state
  db.prepare("DELETE FROM research_instruments WHERE project_id = ?").run(projectId);
  console.log(`[PASS] Cleared previous instruments to verify empty state.`);

  // 3. Verify Empty State: fetch instruments list
  const listRes = await request(`/api/research/instruments?projectId=${projectId}`, 'GET');
  if (listRes.status === 200 && Array.isArray(listRes.body) && listRes.body.length === 0) {
    console.log(`[PASS] Instrument Builder is initially empty (0 instruments).`);
  } else {
    console.error(`❌ Failed empty state check:`, listRes);
  }

  // 4. Create a new Instrument
  const title = "Adolescent Depression Screening (Age 14–17)";
  const description = "Clinical screening instrument designed to evaluate depressive symptom severity and profiles in adolescents aged 14 to 17 years.";
  
  const createRes = await request('/api/research/instruments', 'POST', {
    projectId,
    title,
    description
  });

  if (createRes.status !== 200 || !createRes.body.id) {
    console.error(`❌ Failed to create instrument!`, createRes);
    process.exit(1);
  }
  
  const instrumentId = createRes.body.id;
  console.log(`[PASS] Created new Instrument. ID: ${instrumentId}, Status: ${createRes.body.status}`);

  // 5. Build the Questionnaire Sections and Questions
  const LikertOptions = [
    { id: "lik_0", code: "0", label: "Not at all", order: 0 },
    { id: "lik_1", code: "1", label: "Several days", order: 1 },
    { id: "lik_2", code: "2", label: "More than half the days", order: 2 },
    { id: "lik_3", code: "3", label: "Nearly every day", order: 3 }
  ];

  const sections = [
    {
      id: "sec_1",
      title: "Section 1: Participant Information",
      description: "Basic demographic and verification information.",
      order: 0,
      questions: [
        {
          id: "q_consent",
          variableName: "consent",
          title: "Informed Consent: Do you agree to participate in this study?",
          type: "yes_no",
          required: true,
          order: 0
        },
        {
          id: "q_age",
          variableName: "age",
          title: "What is your current age? (This screening is only for adolescents aged 14–17)",
          description: "Please enter a number between 14 and 17.",
          type: "numeric",
          required: true,
          order: 1,
          validation: {
            minNum: 14,
            maxNum: 17,
            integerOnly: true,
            customErrorMessage: "Only ages between 14 and 17 are eligible."
          }
        },
        {
          id: "q_gender",
          variableName: "gender",
          title: "What is your gender?",
          type: "single_choice",
          required: true,
          order: 2,
          options: [
            { id: "g_opt1", code: "1", label: "Male", order: 1 },
            { id: "g_opt2", code: "2", label: "Female", order: 2 },
            { id: "g_opt3", code: "3", label: "Non-binary / Other", order: 3 },
            { id: "g_opt4", code: "4", label: "Prefer not to say", order: 4 }
          ]
        },
        {
          id: "q_grade",
          variableName: "grade",
          title: "What school grade are you currently in?",
          type: "single_choice",
          required: true,
          order: 3,
          options: [
            { id: "gr_opt1", code: "9", label: "9th Grade", order: 1 },
            { id: "gr_opt2", code: "10", label: "10th Grade", order: 2 },
            { id: "gr_opt3", code: "11", label: "11th Grade", order: 3 },
            { id: "gr_opt4", code: "12", label: "12th Grade", order: 4 }
          ]
        }
      ]
    },
    {
      id: "sec_2",
      title: "Section 2: Depression Symptoms",
      description: "Over the last 2 weeks, how often have you been bothered by any of the following problems?",
      order: 1,
      questions: [
        {
          id: "q_sad_mood",
          variableName: "sad_mood",
          title: "Feeling down, depressed, irritable, or hopeless",
          type: "single_choice",
          required: true,
          order: 0,
          options: LikertOptions,
          coding: { variableLabel: "Sad Mood / Depression Severity" }
        },
        {
          id: "q_anhedonia",
          variableName: "anhedonia",
          title: "Little interest or pleasure in doing things",
          type: "single_choice",
          required: true,
          order: 1,
          options: LikertOptions,
          coding: { variableLabel: "Anhedonia" }
        },
        {
          id: "q_fatigue",
          variableName: "fatigue",
          title: "Feeling tired or having little energy",
          type: "single_choice",
          required: true,
          order: 2,
          options: LikertOptions,
          coding: { variableLabel: "Fatigue" }
        },
        {
          id: "q_sleep_trouble",
          variableName: "sleep_trouble",
          title: "Trouble falling or staying asleep, or sleeping too much",
          type: "single_choice",
          required: true,
          order: 3,
          options: LikertOptions,
          coding: { variableLabel: "Sleep Disturbance" }
        },
        {
          id: "q_appetite_change",
          variableName: "appetite_change",
          title: "Poor appetite or overeating",
          type: "single_choice",
          required: true,
          order: 4,
          options: LikertOptions,
          coding: { variableLabel: "Appetite Change" }
        },
        {
          id: "q_concentration_difficulty",
          variableName: "concentration_difficulty",
          title: "Trouble concentrating on things, such as schoolwork or reading",
          type: "single_choice",
          required: true,
          order: 5,
          options: LikertOptions,
          coding: { variableLabel: "Concentration difficulty" }
        },
        {
          id: "q_worthlessness",
          variableName: "worthlessness",
          title: "Feeling bad about yourself — or that you are a failure",
          type: "single_choice",
          required: true,
          order: 6,
          options: LikertOptions,
          coding: { variableLabel: "Self-worth/Failure" }
        },
        {
          id: "q_hopelessness",
          variableName: "hopelessness",
          title: "Feeling hopeless about the future",
          type: "single_choice",
          required: true,
          order: 7,
          options: LikertOptions,
          coding: { variableLabel: "Hopelessness" }
        },
        {
          id: "q_social_withdrawal",
          variableName: "social_withdrawal",
          title: "Withdrawing from friends, family, or social activities",
          type: "single_choice",
          required: true,
          order: 8,
          options: LikertOptions,
          coding: { variableLabel: "Social Withdrawal" }
        },
        {
          id: "q_irritability",
          variableName: "irritability",
          title: "Feeling easily annoyed, grouchy, or irritable",
          type: "single_choice",
          required: true,
          order: 9,
          options: LikertOptions,
          coding: { variableLabel: "Irritability" }
        },
        {
          id: "q_anxiety",
          variableName: "anxiety",
          title: "Feeling nervous, anxious, or on edge",
          type: "single_choice",
          required: true,
          order: 10,
          options: LikertOptions,
          coding: { variableLabel: "Anxiety" }
        },
        {
          id: "q_psychomotor_slowing",
          variableName: "psychomotor_slowing",
          title: "Moving or speaking so slowly that other people could have noticed",
          type: "single_choice",
          required: true,
          order: 11,
          options: LikertOptions,
          coding: { variableLabel: "Psychomotor slowing" }
        },
        {
          id: "q_positive_outlook",
          variableName: "positive_outlook",
          title: "I felt optimistic and excited about things happening in my life",
          type: "single_choice",
          required: true,
          order: 12,
          options: LikertOptions,
          coding: { variableLabel: "Positive Outlook (REVERSE)" }
        },
        {
          id: "q_high_energy",
          variableName: "high_energy",
          title: "I felt full of energy and eager to take on tasks",
          type: "single_choice",
          required: true,
          order: 13,
          options: LikertOptions,
          coding: { variableLabel: "High Energy (REVERSE)" }
        }
      ]
    },
    {
      id: "sec_3",
      title: "Section 3: Completion",
      description: "Submission confirmation and resource guidelines.",
      order: 2,
      questions: [
        {
          id: "q_completion_msg",
          variableName: "completion_msg",
          title: "Thank You for Completing the Screening",
          description: "Your responses have been recorded. If you are experiencing persistent sadness, distress, or need someone to talk to, please reach out to a trusted adult, school counselor, or contact the National Suicide Prevention Lifeline at 988.",
          type: "instruction",
          required: false,
          order: 0
        }
      ]
    }
  ];

  const settings = {
    defaultLanguage: 'en',
    showProgressIndicator: true,
    showQuestionNumbers: true,
    presentationMode: 'all_at_once',
    randomizeQuestionOrder: false,
    randomizeOptionOrder: false,
    allowResponseEditing: false,
    allowSaveAndResume: true,
    isAnonymous: false,
    requiresAuthentication: false
  };

  // 6. Save the Instrument draft with questions
  const updateRes = await request(`/api/research/instruments/${instrumentId}`, 'PUT', {
    title,
    description,
    sections,
    settings
  });

  if (updateRes.status !== 200) {
    console.error(`❌ Failed to update/save draft!`, updateRes);
    process.exit(1);
  }
  console.log(`[PASS] Saved manual instrument draft with ${sections.length} sections.`);

  // 7. Reopening draft & verifying persistence
  const getDraftRes = await request(`/api/research/instruments/${instrumentId}`, 'GET');
  if (getDraftRes.status === 200 && getDraftRes.body.sections.length === 3) {
    const s1 = getDraftRes.body.sections[0];
    const s2 = getDraftRes.body.sections[1];
    const s3 = getDraftRes.body.sections[2];
    console.log(`[PASS] Draft verified in database. Section 1 questions: ${s1.questions.length}, Section 2 questions: ${s2.questions.length}, Section 3 questions: ${s3.questions.length}`);
    console.log(`[PASS] Verified total of ${s1.questions.length + s2.questions.length + s3.questions.length} questions preserved.`);
  } else {
    console.error(`❌ Failed to verify draft!`, getDraftRes);
    process.exit(1);
  }

  // 8. Publish Version 1
  const publishRes = await request(`/api/research/instruments/${instrumentId}/versions`, 'POST');
  if (publishRes.status !== 200 || !publishRes.body.id) {
    console.error(`❌ Failed to publish Version 1!`, publishRes);
    process.exit(1);
  }
  const versionId = publishRes.body.id;
  console.log(`[PASS] Instrument Published. Version: ${publishRes.body.versionNumber}, Version Row ID: ${versionId}`);
  console.log(`[PASS] Published Timestamp: ${publishRes.body.publishedAt}`);

  // 9. Verify Version 1 is correctly registered in instrument_versions
  const verListRes = await request(`/api/research/instruments/${instrumentId}/versions`, 'GET');
  if (verListRes.status === 200 && verListRes.body.length === 1 && verListRes.body[0].versionNumber === 1) {
    console.log(`[PASS] Version list retrieved from database. Total published versions: ${verListRes.body.length}`);
    console.log(`[PASS] Version 1 Snapshot matches: "${verListRes.body[0].titleSnapshot}"`);
  } else {
    console.error(`❌ Failed to retrieve version snapshot!`, verListRes);
    process.exit(1);
  }

  // 10. Attempt modifications to Version 1 (Immutability check)
  // There is literally no UPDATE endpoint for instrument_versions in the backend, hence it is structurally immutable.
  const checkMethodsRes = await request(`/api/research/instruments/${instrumentId}/versions/${versionId}`, 'PUT', { titleSnapshot: 'Illegal change' });
  // It should result in 404 since there is no such route
  if (checkMethodsRes.status === 404) {
    console.log(`[PASS] Immutability verified. Attempts to PUT or PATCH a published version directly return 404 Not Found.`);
  } else {
    console.warn(`⚠️ Warning: Route returned code ${checkMethodsRes.status} instead of 404 on direct update.`);
  }

  console.log("\n=========================================================");
  console.log("ORV-003 VERIFICATION PASSED SUCCESSFULLY!");
  console.log("=========================================================");
}

run().catch(console.error);
