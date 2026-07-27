import { db } from "./src/server/db.ts";

const BASE_URL = "http://localhost:3000";
const RESEARCHER_HEADERS = {
  "Content-Type": "application/json",
  "X-User-Id": "u-demo-researcher"
};

async function runSimulation() {
  console.log("=== STARTING MINDSQORE FULL-STACK LIFECYCLE SIMULATION ===");

  // Phase 1: Create Project and Instrument
  console.log("\n--- Phase 1: Researcher Project & Study Creation ---");
  
  // 1. Get Workspace Context
  const workspacesRes = await fetch(`${BASE_URL}/api/research/workspaces`, {
    headers: RESEARCHER_HEADERS
  });
  const workspaces = await workspacesRes.json();
  const workspaceId = "w-demo-workspace";
  console.log(`Using Workspace ID: ${workspaceId}`);

  // 2. Create Project
  const projectPayload = {
    workspaceId,
    name: "High-Stakes Motivation Analysis",
    description: "A research project analyzing intrinsic/extrinsic motivation under extreme performance pressure."
  };
  const projectRes = await fetch(`${BASE_URL}/api/research/projects`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify(projectPayload)
  });
  if (!projectRes.ok) {
    throw new Error(`Failed to create project: ${await projectRes.text()}`);
  }
  const project = await projectRes.json();
  const projectId = project.id;
  console.log(`Created Project: ${project.title} (ID: ${projectId})`);

  // 3. Patch project to enable autoPipelineEnabled
  const patchRes = await fetch(`${BASE_URL}/api/research/projects/${projectId}`, {
    method: "PATCH",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({ autoPipelineEnabled: true })
  });
  if (!patchRes.ok) {
    throw new Error(`Failed to enable auto pipeline: ${await patchRes.text()}`);
  }
  console.log("Enabled Automated Pipeline for the Project.");

  // 4. Create Instrument (Survey)
  const instrumentPayload = {
    projectId,
    title: "High-Stakes Motivation and Burnout Survey",
    description: "Measuring demographics and academic/professional motivations alongside burnout factors.",
    sections: [
      {
        id: "sec-demographics",
        title: "Demographics",
        description: "Demographic and contextual background.",
        questions: [
          { id: "q-age", type: "number", text: "What is your age?", variableName: "age", required: true },
          {
            id: "q-phase",
            type: "select",
            text: "What is your current preparation phase?",
            variableName: "phase",
            required: true,
            options: [
              { label: "Undergrad", value: "Undergrad" },
              { label: "Grad", value: "Grad" },
              { label: "Working", value: "Working" }
            ]
          },
          {
            id: "q-assessment",
            type: "select",
            text: "What is your target assessment category?",
            variableName: "assessment",
            required: true,
            options: [
              { label: "Academic", value: "Academic" },
              { label: "Defense", value: "Defense" },
              { label: "Corporate", value: "Corporate" }
            ]
          }
        ]
      },
      {
        id: "sec-likert",
        title: "Motivation and Burnout Scales",
        description: "Please rate on a 1-5 scale.",
        questions: [
          { id: "q-im1", type: "number", text: "I study because I find the concepts inherently fascinating.", variableName: "IM_1", required: true },
          { id: "q-im2", type: "number", text: "Mastering this material gives me a sense of personal accomplishment.", variableName: "IM_2", required: true },
          { id: "q-em1", type: "number", text: "My primary drive is to pass the exam and secure my career.", variableName: "EM_1", required: true },
          { id: "q-em2", type: "number", text: "I feel pressured by external expectations to succeed.", variableName: "EM_2", required: true },
          { id: "q-bo1", type: "number", text: "I frequently feel emotionally drained by my preparation routine.", variableName: "BO_1", required: true },
          { id: "q-bo2", type: "number", text: "I struggle to maintain focus during long study sessions.", variableName: "BO_2", required: true }
        ]
      }
    ],
    settings: {}
  };
  const instrumentRes = await fetch(`${BASE_URL}/api/research/instruments`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify(instrumentPayload)
  });
  if (!instrumentRes.ok) {
    throw new Error(`Failed to create instrument: ${await instrumentRes.text()}`);
  }
  const instrument = await instrumentRes.json();
  const instrumentId = instrument.id;
  console.log(`Created Instrument Builder Survey: ${instrument.title} (ID: ${instrumentId})`);

  // 5. Publish Instrument Version
  const versionRes = await fetch(`${BASE_URL}/api/research/instruments/${instrumentId}/versions`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({})
  });
  if (!versionRes.ok) {
    throw new Error(`Failed to publish instrument version: ${await versionRes.text()}`);
  }
  const versionResult = await versionRes.json();
  const instrumentVersionId = versionResult.id;
  console.log(`Published Instrument Version: ${instrumentVersionId}`);

  // 6. Publish to catalog
  const publicationPayload = {
    projectId,
    instrumentId,
    instrumentVersionId,
    title: "High-Stakes Motivation Analysis Public Survey",
    description: "Public survey to assess motivation and burnout scales.",
    accessPolicy: "public",
    duplicateParticipationPolicy: "prevent_cookies"
  };
  const publicationRes = await fetch(`${BASE_URL}/api/research/publications`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify(publicationPayload)
  });
  if (!publicationRes.ok) {
    throw new Error(`Failed to publish study: ${await publicationRes.text()}`);
  }
  const publication = await publicationRes.json();
  const publicationId = publication.id;
  console.log(`Study Published to Catalog (ID: ${publicationId})`);

  // Activate publication/study
  const activateRes = await fetch(`${BASE_URL}/api/research/publications/${publicationId}`, {
    method: "PUT",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({ status: "active" })
  });
  if (!activateRes.ok) {
    throw new Error(`Failed to activate publication: ${await activateRes.text()}`);
  }
  console.log("Study state updated to active.");

  // Phase 2: Simulate 10 participants
  console.log("\n--- Phase 2: Programmatic Participant Response Ingestion ---");

  // 3 Intrinsically Motivated (Persona A)
  // 4 Extrinsically Pressured (Persona B)
  // 3 Mixed/Average (Persona C)
  const participants = [
    // Persona A
    { age: 20, phase: "Undergrad", assessment: "Academic", IM_1: 5, IM_2: 4, EM_1: 2, EM_2: 1, BO_1: 1, BO_2: 2 },
    { age: 22, phase: "Grad", assessment: "Academic", IM_1: 4, IM_2: 5, EM_1: 1, EM_2: 2, BO_1: 2, BO_2: 1 },
    { age: 25, phase: "Working", assessment: "Corporate", IM_1: 5, IM_2: 5, EM_1: 2, EM_2: 2, BO_1: 1, BO_2: 1 },
    // Persona B
    { age: 21, phase: "Undergrad", assessment: "Defense", IM_1: 1, IM_2: 2, EM_1: 5, EM_2: 4, BO_1: 5, BO_2: 4 },
    { age: 23, phase: "Grad", assessment: "Defense", IM_1: 2, IM_2: 1, EM_1: 4, EM_2: 5, BO_1: 4, BO_2: 5 },
    { age: 26, phase: "Working", assessment: "Corporate", IM_1: 2, IM_2: 2, EM_1: 5, EM_2: 5, BO_1: 5, BO_2: 5 },
    { age: 24, phase: "Undergrad", assessment: "Corporate", IM_1: 1, IM_2: 1, EM_1: 4, EM_2: 4, BO_1: 4, BO_2: 4 },
    // Persona C
    { age: 20, phase: "Undergrad", assessment: "Academic", IM_1: 3, IM_2: 3, EM_1: 3, EM_2: 3, BO_1: 3, BO_2: 3 },
    { age: 23, phase: "Grad", assessment: "Corporate", IM_1: 4, IM_2: 3, EM_1: 3, EM_2: 4, BO_1: 3, BO_2: 2 },
    { age: 27, phase: "Working", assessment: "Defense", IM_1: 3, IM_2: 4, EM_1: 4, EM_2: 3, BO_1: 2, BO_2: 3 }
  ];

  for (let i = 0; i < participants.length; i++) {
    const data = participants[i];
    const participantId = `sim-participant-${i + 1}`;
    
    // 1. Create participant session
    const sessRes = await fetch(`${BASE_URL}/api/research/participant/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicationId, participantId })
    });
    if (!sessRes.ok) {
      throw new Error(`Failed to start participant session: ${await sessRes.text()}`);
    }
    const sessResult = await sessRes.json();
    const sessionId = sessResult.session.id;

    // 2. Submit responses
    const responsesPayload = {
      responses: [
        { questionId: "q-age", variableName: "age", value: String(data.age), codedValue: data.age },
        { questionId: "q-phase", variableName: "phase", value: data.phase, codedValue: data.phase },
        { questionId: "q-assessment", variableName: "assessment", value: data.assessment, codedValue: data.assessment },
        { questionId: "q-im1", variableName: "IM_1", value: String(data.IM_1), codedValue: data.IM_1 },
        { questionId: "q-im2", variableName: "IM_2", value: String(data.IM_2), codedValue: data.IM_2 },
        { questionId: "q-em1", variableName: "EM_1", value: String(data.EM_1), codedValue: data.EM_1 },
        { questionId: "q-em2", variableName: "EM_2", value: String(data.EM_2), codedValue: data.EM_2 },
        { questionId: "q-bo1", variableName: "BO_1", value: String(data.BO_1), codedValue: data.BO_1 },
        { questionId: "q-bo2", variableName: "BO_2", value: String(data.BO_2), codedValue: data.BO_2 }
      ]
    };
    const saveRes = await fetch(`${BASE_URL}/api/research/participant/sessions/${sessionId}/responses`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(responsesPayload)
    });
    if (!saveRes.ok) {
      throw new Error(`Failed to save responses for session ${sessionId}: ${await saveRes.text()}`);
    }

    // 3. Finalize/Submit survey
    const submitRes = await fetch(`${BASE_URL}/api/research/participant/sessions/${sessionId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });
    if (!submitRes.ok) {
      throw new Error(`Failed to submit survey for session ${sessionId}: ${await submitRes.text()}`);
    }
    console.log(`Ingested Participant Session ${i + 1}/${participants.length}: ${participantId}`);
  }

  // Phase 3: Setup Automated Analysis Configurations (Scoring, Psychometrics, EFA, Modeling)
  console.log("\n--- Phase 3: Setting Up Pipeline Draft Configurations ---");

  // 1. Create & configure Scoring Draft
  const scoringDraftRes = await fetch(`${BASE_URL}/api/research/projects/${projectId}/scoring-drafts`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      name: "Subscale Scores Configuration",
      description: "Computes subscale mean averages for Intrinsic Motivation, Extrinsic Motivation, and Burnout.",
      instrumentVersionId
    })
  });
  if (!scoringDraftRes.ok) {
    throw new Error(`Failed to create scoring draft: ${await scoringDraftRes.text()}`);
  }
  const scoringDraftId = (await scoringDraftRes.json()).id;

  const updateScoringRes = await fetch(`${BASE_URL}/api/research/scoring-drafts/${scoringDraftId}`, {
    method: "PUT",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      outputs: [
        { id: "intrinsic_motivation", name: "Intrinsic Motivation" },
        { id: "extrinsic_motivation", name: "Extrinsic Motivation" },
        { id: "burnout", name: "Burnout" }
      ],
      itemMemberships: {
        intrinsic_motivation: ["q-im1", "q-im2"],
        extrinsic_motivation: ["q-em1", "q-em2"],
        burnout: ["q-bo1", "q-bo2"]
      },
      formulas: {
        intrinsic_motivation: { type: "average" },
        extrinsic_motivation: { type: "average" },
        burnout: { type: "average" }
      },
      responseCoding: {},
      reverseCoding: {},
      missingItemPolicies: {}
    })
  });
  if (!updateScoringRes.ok) {
    throw new Error(`Failed to update scoring draft: ${await updateScoringRes.text()}`);
  }
  console.log("Configured Scoring Draft.");

  // 2. Create & configure Psychometrics Draft
  const psychDraftRes = await fetch(`${BASE_URL}/api/research/projects/${projectId}/psychometric-drafts`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      name: "Subscale Reliability Checks"
    })
  });
  if (!psychDraftRes.ok) {
    throw new Error(`Failed to create psychometrics draft: ${await psychDraftRes.text()}`);
  }
  const psychDraftId = (await psychDraftRes.json()).id;

  const updatePsychRes = await fetch(`${BASE_URL}/api/research/psychometric-drafts/${psychDraftId}`, {
    method: "PUT",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      items: [
        { id: "q-im1", name: "IM_1", variableName: "q-im1", confirmed: true },
        { id: "q-im2", name: "IM_2", variableName: "q-im2", confirmed: true },
        { id: "q-em1", name: "EM_1", variableName: "q-em1", confirmed: true },
        { id: "q-em2", name: "EM_2", variableName: "q-em2", confirmed: true }
      ],
      missingDataPolicy: "listwise",
      reliabilityOptions: {}
    })
  });
  if (!updatePsychRes.ok) {
    throw new Error(`Failed to update psychometrics draft: ${await updatePsychRes.text()}`);
  }
  console.log("Configured Psychometric Reliability Draft.");

  // 3. Create & configure EFA Draft
  const efaDraftRes = await fetch(`${BASE_URL}/api/research/projects/${projectId}/efa-drafts`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      name: "Construct Validity EFA"
    })
  });
  if (!efaDraftRes.ok) {
    throw new Error(`Failed to create EFA draft: ${await efaDraftRes.text()}`);
  }
  const efaDraftId = (await efaDraftRes.json()).id;

  const updateEfaRes = await fetch(`${BASE_URL}/api/research/efa-drafts/${efaDraftId}`, {
    method: "PUT",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      items: [
        { id: "q-im1", name: "IM_1", variableName: "q-im1", confirmed: true },
        { id: "q-im2", name: "IM_2", variableName: "q-im2", confirmed: true },
        { id: "q-em1", name: "EM_1", variableName: "q-em1", confirmed: true },
        { id: "q-em2", name: "EM_2", variableName: "q-em2", confirmed: true },
        { id: "q-bo1", name: "BO_1", variableName: "q-bo1", confirmed: true },
        { id: "q-bo2", name: "BO_2", variableName: "q-bo2", confirmed: true }
      ],
      missingDataPolicy: "listwise",
      extractionMethod: "pa",
      factorRetentionConfig: { parallelReps: 30, parallelSeed: 42 },
      factorCount: 0,
      rotationMethod: "varimax",
      rotationParameters: { power: 4 },
      convergenceControls: { maxIterations: 100, tolerance: 1e-4 },
      researcherNotes: "EFA on subscales items."
    })
  });
  if (!updateEfaRes.ok) {
    throw new Error(`Failed to update EFA draft: ${await updateEfaRes.text()}`);
  }
  console.log("Configured EFA Draft.");

  // 4. Create & configure Model (Regression) Draft
  const modelDraftRes = await fetch(`${BASE_URL}/api/research/projects/${projectId}/model-drafts`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      name: "Burnout Regression Analysis"
    })
  });
  if (!modelDraftRes.ok) {
    throw new Error(`Failed to create model draft: ${await modelDraftRes.text()}`);
  }
  const modelDraftId = (await modelDraftRes.json()).id;

  const updateModelRes = await fetch(`${BASE_URL}/api/research/model-drafts/${modelDraftId}`, {
    method: "PUT",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify({
      model_family: "simple-linear",
      outcome_variable: "burnout",
      predictor_variables: ["intrinsic_motivation", "extrinsic_motivation"],
      categorical_coding: {},
      logistic_event_coding: "",
      missing_data_policy: "listwise",
      confidence_level: 0.95,
      model_options: {}
    })
  });
  if (!updateModelRes.ok) {
    throw new Error(`Failed to update model draft: ${await updateModelRes.text()}`);
  }
  console.log("Configured Regression Model Draft.");

  // 5. Create Dataset Draft with correct selectedVariables
  console.log("Creating and compiling Dataset Draft...");
  const datasetDraftPayload = {
    name: "Complete High-Stakes Motivation Dataset",
    description: "Compiling demographical data and item responses for motivational analysis.",
    sourceScope: { publicationIds: [publicationId] },
    selectedVariables: ["q-age", "q-phase", "q-assessment", "q-im1", "q-im2", "q-em1", "q-em2", "q-bo1", "q-bo2"],
    variableOverrides: {},
    caseExclusionRules: { speedingThreshold: 0 }, // no speed checks for simulation
    explicitExclusions: {},
    transformations: [],
    missingDataConfig: {}
  };
  const datasetDraftRes = await fetch(`${BASE_URL}/api/research/projects/${projectId}/dataset-drafts`, {
    method: "POST",
    headers: RESEARCHER_HEADERS,
    body: JSON.stringify(datasetDraftPayload)
  });
  if (!datasetDraftRes.ok) {
    throw new Error(`Failed to create dataset draft: ${await datasetDraftRes.text()}`);
  }
  const datasetDraft = await datasetDraftRes.json();
  const datasetDraftId = datasetDraft.id;
  console.log(`Dataset Draft Ready: ${datasetDraftId}`);

  // Phase 4: Freeze Dataset and Run Pipelines
  console.log("\n--- Phase 4: Freezing Dataset & Sequential Analysis Ingestion ---");

  // Freezing executes the automated analysis pipeline because we enabled autoPipelineEnabled on the project!
  const freezeRes = await fetch(`${BASE_URL}/api/research/dataset-drafts/${datasetDraftId}/freeze`, {
    method: "POST",
    headers: RESEARCHER_HEADERS
  });
  if (!freezeRes.ok) {
    throw new Error(`Failed to freeze dataset: ${await freezeRes.text()}`);
  }
  const freezeResult = await freezeRes.json();
  const datasetVersionId = freezeResult.id;
  console.log(`Dataset Frozen Successfully! Version ID: ${datasetVersionId}`);

  // Wait for the pipeline execution to complete asynchronously
  console.log("Waiting 5 seconds for the automated background pipeline logs...");
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Retrieve logs
  const logs = db.prepare("SELECT * FROM pipeline_logs WHERE project_id = ? ORDER BY created_at ASC").all(projectId) as any[];
  console.log("\nAutomated Analysis Pipeline Logs:");
  logs.forEach(log => {
    console.log(`[${log.stage.toUpperCase()}] ${log.status.toUpperCase()}: ${log.message}`);
  });

  // Verify that there are no failed stages
  const failedLogs = logs.filter(l => l.status === "failed");
  if (failedLogs.length > 0) {
    throw new Error(`Pipeline execution contains failures:\n${JSON.stringify(failedLogs, null, 2)}`);
  }

  console.log("\n=== SIMULATION COMPLETED WITH 100% SUCCESS ===");
}

runSimulation().catch(err => {
  console.error("\n❌ SIMULATION FAILURE DETECTED:");
  console.error(err);
  process.exit(1);
});
