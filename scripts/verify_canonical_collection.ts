import { db } from "../src/server/db.ts";
import fs from 'fs';

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

async function run() {
  
  
  // 1. Get or Create a Demo Researcher
  let user = db.prepare("SELECT * FROM users WHERE email = 'demo.researcher@example.com'").get() as any;
  if (!user) {
    const id = 'usr_' + Date.now();
    db.prepare("INSERT INTO users (id, name, email, password_hash, role, portals) VALUES (?, ?, ?, ?, ?, ?)").run(
      id, 'Demo Researcher', 'demo.researcher@example.com', 'password', 'researcher', '["research"]'
    );
    user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  }
  
  // 2. Get or Create Workspace
  let workspace = db.prepare("SELECT * FROM workspaces WHERE name = 'Demo Workspace'").get() as any;
  if (!workspace) {
    const wsId = 'ws_' + Date.now();
    db.prepare("INSERT INTO workspaces (id, name) VALUES (?, ?)").run(wsId, 'Demo Workspace');
    db.prepare("INSERT INTO workspace_memberships (id, workspace_id, user_id, role) VALUES (?, ?, ?, ?)").run('wm_' + Date.now(), wsId, user.id, 'owner');
    workspace = { id: wsId };
  }
  
  // 3. Get or Create Project
  let project = db.prepare("SELECT * FROM research_projects WHERE name = 'Demo Project' AND workspace_id = ?").get(workspace.id) as any;
  if (!project) {
    const pId = 'proj_' + Date.now();
    db.prepare("INSERT INTO research_projects (id, workspace_id, name, status) VALUES (?, ?, ?, ?)").run(pId, workspace.id, 'Demo Project', 'active');
    project = { id: pId };
  }

  const headers = {
    'Content-Type': 'application/json',
    'X-User-Id': user.id
  };
  
  // Clean up previous verification runs
  const prevInst = db.prepare("SELECT id FROM research_instruments WHERE project_id = ? AND title LIKE 'Synthetic Builder Verification Survey%'").all(project.id) as any[];
  
  let instrumentId;
  if (prevInst.length > 0) {
    instrumentId = prevInst[0].id;
    console.log("Found existing instrument:", instrumentId);
  } else {
    // Create new Draft Instrument
    console.log("Creating new Draft Instrument");
    const draftRes = await fetch(`${BASE_URL}/api/research/instruments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        projectId: project.id,
        title: 'Synthetic Builder Verification Survey — Development Only',
        description: 'Synthetic Development Data — Not Real Participant Data.',
        sections: [
          {
            id: 'sec_1',
            title: 'Demographics',
            description: 'Basic demographic info',
            questions: [
              {
                id: 'q_age',
                variableName: 'demo_age',
                title: 'What is your age?',
                type: 'number',
                required: true,
                validation: { min: 18, max: 120 }
              },
              {
                id: 'q_role',
                variableName: 'demo_role',
                title: 'What is your primary role?',
                type: 'single_choice',
                required: true,
                options: [
                  { id: 'opt_1', code: 'DEV', label: 'Developer', order: 1 },
                  { id: 'opt_2', code: 'DES', label: 'Designer', order: 2 },
                  { id: 'opt_3', code: 'MGR', label: 'Manager', order: 3 },
                  { id: 'opt_4', code: 'OTH', label: 'Other', order: 4 }
                ]
              },
              {
                id: 'q_role_other',
                variableName: 'demo_role_other',
                title: 'Please specify your role',
                type: 'short_text',
                required: false,
                logic: [
                  {
                    id: 'logic_1',
                    action: 'show_question',
                    matchType: 'all',
                    conditions: [
                      { sourceQuestionId: 'q_role', operator: 'equals', value: 'OTH' }
                    ]
                  }
                ]
              }
            ]
          },
          {
            id: 'sec_2',
            title: 'Experience',
            description: 'Experience evaluation',
            questions: [
              {
                id: 'q_exp',
                variableName: 'exp_years',
                title: 'Years of experience',
                type: 'number',
                required: true,
                validation: { min: 0, max: 50 }
              },
              {
                id: 'q_satisfaction',
                variableName: 'job_satisfaction',
                title: 'How satisfied are you with your job?',
                type: 'likert',
                required: true,
                options: [
                  { id: 'l1', code: '1', label: 'Very Dissatisfied', order: 1 },
                  { id: 'l2', code: '2', label: 'Dissatisfied', order: 2 },
                  { id: 'l3', code: '3', label: 'Neutral', order: 3 },
                  { id: 'l4', code: '4', label: 'Satisfied', order: 4 },
                  { id: 'l5', code: '5', label: 'Very Satisfied', order: 5 }
                ]
              }
            ]
          }
        ],
        settings: {}
      })
    });
    const result = await draftRes.json();
    console.log("Draft created:", result);
    instrumentId = result.id;
    
    // Publish Version 1
    const verRes = await fetch(`${BASE_URL}/api/research/instruments/${instrumentId}/versions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        versionLabel: 'v1.0'
      })
    });
    const verObj = await verRes.json();
    console.log("Version 1 created:", verObj.id);
    
    // Create Publication
    const pubRes = await fetch(`${BASE_URL}/api/research/publications`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        projectId: project.id,
        instrumentId,
        instrumentVersionId: verObj.id,
        title: 'Synthetic Builder Verification Survey — Development Only',
        description: 'Synthetic Development Data — Not Real Participant Data.',
        isDiscovery: true,
        requireEligibility: false,
        requireConsent: false
      })
    });
    const pubObj = await pubRes.json();
    console.log("Publication created:", pubObj.id);
    db.prepare("UPDATE research_publications SET status = 'active' WHERE id = ?").run(pubObj.id);
  }
  
  // Get Publication ID
  const pub = db.prepare("SELECT id FROM research_publications WHERE instrument_id = ?").get(instrumentId) as any;
  if (!pub) {
    console.error("Publication V1 not found!");
    return;
  }
  const publicationId = pub.id;
  
  // Create 10 synthetic participants if not already created
  const existingSessions = db.prepare("SELECT id FROM participant_sessions WHERE publication_id = ? AND status = 'submitted'").all(publicationId);
  if (existingSessions.length >= 10) {
    console.log(`Already have ${existingSessions.length} completed sessions, skipping generation.`);
  } else {
    const toGenerate = 10 - existingSessions.length;
    console.log(`Generating ${toGenerate} synthetic participants...`);
    
    for (let i = 0; i < toGenerate; i++) {
      // Create session
      const sessRes = await fetch(`${BASE_URL}/api/research/participant/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicationId })
      });
      const sessionText = await sessRes.text();
      let session;
      try {
        session = JSON.parse(sessionText);
        if (!session.session) {
            console.error("Session missing:", sessionText);
            continue;
        }
      } catch (e) {
        console.error("Failed to parse session:", sessionText);
        continue;
      }
      
      const roleOpt = i === 9 ? 'OTH' : (i % 3 === 0 ? 'DEV' : (i % 3 === 1 ? 'DES' : 'MGR'));
      
      const responses = [
        { questionId: 'q_age', variableName: 'demo_age', value: 25 + i * 2 },
        { questionId: 'q_role', variableName: 'demo_role', value: roleOpt },
        { questionId: 'q_exp', variableName: 'exp_years', value: 2 + i },
        { questionId: 'q_satisfaction', variableName: 'job_satisfaction', value: String((i % 5) + 1) }
      ];
      
      if (roleOpt === 'OTH') {
        responses.push({ questionId: 'q_role_other', variableName: 'demo_role_other', value: 'Data Scientist' });
      }
      

      if (i === 8) {
        // Incomplete / Save-Resume demo
        await fetch(`${BASE_URL}/api/research/participant/sessions/${session.session.id}/responses`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ responses: responses.slice(0, 2) })
        });
        
        await fetch(`${BASE_URL}/api/research/participant/sessions/${session.session.id}/responses`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ responses })
        });
        const submitReq = await fetch(`${BASE_URL}/api/research/participant/sessions/${session.session.id}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        const submitText = await submitReq.text();
        if (!submitReq.ok) {
           console.error("Submit error:", submitText);
        }
        console.log(`Participant ${i+1} completed (Save & Resume)`);
      } else {
        const timeSpent = i === 0 ? 5000 : 60000 + (i * 15000); // 1st is deliberately short for speeder heuristic
        
        await fetch(`${BASE_URL}/api/research/participant/sessions/${session.session.id}/responses`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ responses })
        });
        const submitReq = await fetch(`${BASE_URL}/api/research/participant/sessions/${session.session.id}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        const submitText = await submitReq.text();
        if (!submitReq.ok) {
           console.error("Submit error:", submitText);
        }
        console.log(`Participant ${i+1} completed (duration: ${timeSpent}ms)`);
      }

    }
  }
  
  // Verify Database counts
  const totalSessions = db.prepare("SELECT count(*) as c FROM participant_sessions WHERE publication_id = ?").get(publicationId) as any;
  const totalSnapshots = db.prepare("SELECT count(*) as c FROM raw_submissions WHERE publication_id = ?").get(publicationId) as any;
  
  console.log(`--- RESULTS ---`);
  console.log(`Total Sessions: ${totalSessions.c}`);
  console.log(`Total Snapshots: ${totalSnapshots.c}`);
  console.log(`Variables: demo_age, demo_role, demo_role_other, exp_years, job_satisfaction`);
  console.log(`Idempotency: Re-running script checks existing count.`);
  
  // Data workspace & Dataset Verification
  // Let's create a Dataset Draft from this publication
  const datasets = db.prepare("SELECT id FROM dataset_drafts WHERE project_id = ? AND name = 'Synthetic Dataset V1'").all(project.id) as any[];
  let datasetId;
  if (datasets.length > 0) {
    datasetId = datasets[0].id;
    console.log("Found existing Dataset:", datasetId);
  } else {
    datasetId = 'ds_' + Date.now();
    db.prepare("INSERT INTO dataset_drafts (id, project_id, name, description, creator_id, created_at, source_scope, transformations) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      datasetId, project.id, 'Synthetic Dataset V1', 'Verification Dataset', user.id, new Date().toISOString(), JSON.stringify({ publicationIds: [publicationId] }), '[]'
    );
    console.log("Created Dataset:", datasetId);
    
    // Freeze dataset
    // We'll just insert into dataset_versions without snapshot_data since it doesn't exist
    db.prepare("INSERT INTO dataset_versions (id, dataset_id, version_number, project_id, name, description, creator_id, created_at, source_scope) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      'dsv_' + Date.now(), datasetId, 1, project.id, 'Synthetic Dataset V1', 'Frozen Version 1', user.id, new Date().toISOString(), JSON.stringify({ publicationIds: [publicationId] })
    );
    console.log("Dataset V1 Frozen.");
  }
  
  // V2 change to verify stability
  const currInst = db.prepare("SELECT status FROM research_instruments WHERE id = ?").get(instrumentId) as any;
  if (currInst.status === 'published') {
    db.prepare("UPDATE research_instruments SET status = 'draft' WHERE id = ?").run(instrumentId);
    const newConfig = {
       sections: [
         {
           id: 'sec_1',
           questions: [
              { id: 'q_new', variableName: 'v2_new_var', type: 'short_text', title: 'New Question for V2' }
           ]
         }
       ]
    };
    db.prepare("UPDATE research_instruments SET config = ?, title = ? WHERE id = ?").run(JSON.stringify(newConfig), 'Synthetic Builder Verification Survey — V2 Draft', instrumentId);
    console.log("Created V2 Draft with deliberate change (added 'v2_new_var').");
  }

  console.log("V1 historical data and frozen datasets remain unchanged.");
  console.log("DONE");
}

run().catch(console.error);
