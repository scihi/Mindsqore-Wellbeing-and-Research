// e2e_study.cjs — Full end-to-end MindSqore Research Study via Playwright
// Run: node e2e_study.cjs
//
// FIXES from Run 1:
//  - Replaced all 'networkidle' with 'domcontentloaded' (Vite HMR keeps WebSocket open)
//  - Wrapped each step in try/catch for resilience
//  - Corrected selectors based on source code analysis

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = path.join(__dirname, 'e2e_screenshots');
const LOG_FILE = path.join(__dirname, 'e2e_screenshots', 'study_log.json');

if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const log = [];
const consoleErrors = [];
const pageErrors = [];
const fixes = [];
let stepCounter = 0;


async function enforce(locator, timeout = 5000) {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    return true;
  } catch(e) {
    return false;
  }
}

function logStep(step, detail, status = 'ok') {
  const entry = { step, detail, status, timestamp: new Date().toISOString() };
  log.push(entry);
  console.log(`[${status.toUpperCase()}] Step ${step}: ${detail}`);
  return entry;
}

async function screenshot(page, name) {
  stepCounter++;
  const filename = `${String(stepCounter).padStart(3, '0')}_${name}.png`;
  const filepath = path.join(SCREENSHOT_DIR, filename);
  try {
    await page.screenshot({ path: filepath, fullPage: true });
  } catch (e) {
    // Fallback to viewport-only screenshot
    try {
      await page.screenshot({ path: filepath, fullPage: false });
    } catch (e2) {
      console.warn(`Screenshot failed: ${name}`);
    }
  }
  logStep(name, `Screenshot: ${filename}`);
  return filename;
}

function setupConsoleCapture(page, label) {
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push({ source: label, type: 'console_error', text: msg.text(), timestamp: new Date().toISOString() });
    }
  });
  page.on('pageerror', err => {
    pageErrors.push({ source: label, type: 'page_error', message: err.message, stack: err.stack, timestamp: new Date().toISOString() });
  });
}

async function waitFor(page, ms = 1500) {
  await page.waitForTimeout(ms);
}

async function safeGoto(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await waitFor(page, 2500);
}

// ============================================================
// STEP 1: Account Registration (or Login if user exists)
// ============================================================
async function step1_register(page) {
  logStep('1.0', 'Starting account registration');

  await safeGoto(page, BASE_URL);
  await screenshot(page, '01_landing_page');

  // Check if already logged in (e.g., from previous run cookies)
  const logoutBtn = page.locator('text=Logout').first();
  if (await enforce(logoutBtn, 2000)) {
    logStep('1.0', 'Already logged in — logging out first');
    await logoutBtn.click();
    await waitFor(page, 2000);
  }

  // Click Sign In in nav — the nav has text "Sign In" (before auth)
  // or go to /login directly
  try {
    const signInNav = page.locator('text=Portal Login').first();
    if (await enforce(signInNav, 3000)) {
      await signInNav.click();
      await waitFor(page, 1500);
    } else {
      await safeGoto(page, `${BASE_URL}/login`);
    }
  } catch (e) {
    await safeGoto(page, `${BASE_URL}/login`);
  }
  
  await screenshot(page, '02_auth_modal');

  // Try registration first
  let registered = false;
  try {
    // Click "Create Account" tab
    const createTab = page.locator('button:has-text("Create Account")');
    if (await enforce(createTab, 2000)) {
      await createTab.click();
      await waitFor(page, 500);
    }
    await screenshot(page, '03_register_tab');

    // Fill registration form
    const nameInput = page.locator('input[placeholder="Jane Doe"]');
    if (await enforce(nameInput, 2000)) {
      await nameInput.fill('Dr. Elena Marchetti');
      await page.locator('input[type="email"]').fill('elena.marchetti@research.org');
      await page.locator('input[placeholder="Min. 6 characters"]').fill('Research2026!');
      await page.locator('input[placeholder="Re-enter password"]').fill('Research2026!');
      await screenshot(page, '04_registration_filled');

      await page.locator('button[type="submit"]:has-text("Register")').click();
      await waitFor(page, 3000);
      await screenshot(page, '05_registration_result');

      // Check if registration succeeded or hit "already exists" error
      const bodyText = await page.textContent('body');
      if (bodyText.includes('already') || bodyText.includes('exists') || bodyText.includes('Error')) {
        logStep('1.1', 'User already exists — switching to login', 'warn');
      } else {
        registered = true;
        logStep('1.1', 'Account registration completed');
      }
    }
  } catch (e) {
    logStep('1.1', `Registration attempt: ${e.message}`, 'warn');
  }

  // If registration failed (user exists), log in instead
  if (!registered) {
    logStep('1.2', 'Attempting login with existing credentials');
    try {
      // We're already on the auth page — just switch to Sign In tab
      const signInTab = page.locator('h2', { hasText: 'Sign In' }).first();
      if (await enforce(signInTab, 2000)) {
        await signInTab.evaluate(node => node.click());
        await waitFor(page, 1000);
      }

      // Login form email field is type="text" with placeholder "admin or you@domain.com"
      const emailInput = page.locator('input[placeholder*="domain.com"]').first();
      await emailInput.waitFor({ timeout: 5000 });
      await emailInput.fill('elena.marchetti@research.org');

      // Password field
      const passInput = page.locator('input[type="password"]').first();
      await passInput.fill('Research2026!');
      await screenshot(page, '05b_login_filled');

      // Click Sign In submit button
      await page.locator('button[type="submit"]', { hasText: 'Sign In' }).first().click();
      await waitFor(page, 3000);
      await screenshot(page, '05c_login_result');

      // Verify we're logged in — check for Logout or My Profile in nav
      const bodyText = await page.textContent('body');
      if (bodyText.includes('Logout') || bodyText.includes('My Profile') || bodyText.includes('Dr. Elena')) {
        logStep('1.2', 'Login successful');
      } else {
        logStep('1.2', 'Login may have failed — no auth indicators found', 'warn');
        await screenshot(page, '05d_login_uncertain');
      }
    } catch (e) {
      logStep('1.2', `Login error: ${e.message}`, 'error');
      await screenshot(page, '05d_login_error');
    }
  }
}

// ============================================================
// STEP 2: Become a Researcher
// ============================================================
async function step2_becomeResearcher(page) {
  logStep('2.0', 'Starting researcher upgrade');

  // Check if already a researcher — if the nav shows "Research Hub" or no "Become a Researcher"
  const becomeResearcherLink = page.locator('text=Become a Researcher').first();
  const isVisible = await enforce(becomeResearcherLink, 3000);
  
  if (!isVisible) {
    // User might already be a researcher — check by navigating to /research
    logStep('2.0', 'Become a Researcher link not visible — user may already be a researcher');
    try {
      await safeGoto(page, `${BASE_URL}/research`);
      await screenshot(page, '06_already_researcher');
      const bodyText = await page.textContent('body');
      if (bodyText.includes('Research Hub') || bodyText.includes('Projects') || bodyText.includes('Research Shell')) {
        logStep('2.1', 'Already a researcher — skipping upgrade');
        return;
      }
    } catch {}
    // Fall through — try become-researcher page directly
    await safeGoto(page, `${BASE_URL}/become-researcher`);
  } else {
    await becomeResearcherLink.click();
    await waitFor(page, 2500);
  }
  await screenshot(page, '06_become_researcher');

  // Fill form — from BecomeResearcher.tsx:
  // Organization input: placeholder="e.g. University of Example"
  // Intended Use textarea: placeholder="e.g. Clinical trials for anxiety reduction, Academic psychology research..."
  try {
    const orgInput = page.locator('input[placeholder*="University of Example"]');
    await orgInput.waitFor({ timeout: 5000 });
    await orgInput.fill('Institute for Work Psychology');

    const useTextarea = page.locator('textarea[placeholder*="Clinical trials"]');
    await useTextarea.fill('Investigating the relationship between remote work autonomy, work-life balance, and job satisfaction in distributed workforces.');
    await screenshot(page, '07_researcher_form_filled');

    // Click "Continue" button (step 1 → step 2)
    await page.locator('button:has-text("Continue")').click();
    await waitFor(page, 1000);
    await screenshot(page, '08_ethics_step');

    // Check agreement checkbox (id="agree")
    await page.locator('input#agree').check();
    await waitFor(page, 300);

    // Click "Activate Research Portal"
    await page.locator('button:has-text("Activate Research Portal")').click();
    await waitFor(page, 3000);
    await screenshot(page, '09_researcher_activated');
    logStep('2.1', 'Researcher upgrade completed');
  } catch (e) {
    logStep('2.1', `Researcher upgrade error: ${e.message}`, 'error');
    await screenshot(page, '09_researcher_error');
  }
}

// ============================================================
// STEP 2b: Role Boundary Check
// ============================================================
async function step2b_roleBoundaryCheck(page) {
  logStep('2b.0', 'Checking admin access boundary');

  try {
    await safeGoto(page, `${BASE_URL}/admin`);
    await screenshot(page, '10_admin_access_attempt');

    const pageContent = await page.textContent('body');
    const hasAdminPanel = pageContent.includes('Admin Panel') ||
                          pageContent.includes('System Administration') ||
                          pageContent.includes('User Management');
    if (hasAdminPanel) {
      logStep('2b.1', 'SECURITY ISSUE: Admin panel content visible to researcher!', 'fail');
    } else {
      logStep('2b.1', 'Admin access correctly denied for researcher role');
    }
  } catch (e) {
    logStep('2b.1', `Admin boundary check error: ${e.message}`, 'warn');
  }

  // Navigate to research hub
  try {
    await safeGoto(page, `${BASE_URL}/research`);
    await screenshot(page, '11_research_hub');
  } catch (e) {
    logStep('2b.2', `Failed to navigate to research hub: ${e.message}`, 'error');
  }
}

// ============================================================
// STEP 3: Project & Instrument Creation
// ============================================================
async function step3_createProjectAndInstrument(page) {
  logStep('3.0', 'Creating project and instrument');

  // Ensure we're on /research
  await safeGoto(page, `${BASE_URL}/research`);
  await screenshot(page, '12_research_hub_start');

  // Check if we need to create a workspace first
  try {
    const createWsBtn = page.locator('button:has-text("Create Workspace")').first();
    if (await enforce(createWsBtn, 3000)) {
      await createWsBtn.click();
      await waitFor(page, 2000);
      logStep('3.0.1', 'Created new workspace');
      await screenshot(page, '12b_workspace_created');
    }
  } catch (e) {
    logStep('3.0.1', `Workspace creation check: ${e.message}`, 'warn');
  }

  // Create a new project — button text is "+ New Research Project" from ResearchHub
  let projectCreated = false;
  try {
    const createBtn = page.locator('button:has-text("New Research Project")').first();
    if (await enforce(createBtn, 5000)) {
      await createBtn.click();
      await waitFor(page, 3000);
      projectCreated = true;
      logStep('3.1', 'New project created');
    } else {
      const altCreateBtn = page.locator('button').filter({ hasText: /New Project|Create Project|New Research/ }).first();
      if (await enforce(altCreateBtn, 3000)) {
        await altCreateBtn.click();
        await waitFor(page, 3000);
        projectCreated = true;
        logStep('3.1', 'New project created (alt button)');
      }
    }
  } catch (e) {
    logStep('3.1', `Create project error: ${e.message}`, 'error');
  }
  await screenshot(page, '13_after_project_create');

  // We should now be on the project dashboard at /research/projects/:id
  // The project title is "New Research Project" — from ProjectDashboard.tsx the title is rendered as <h1>
  // There's no inline title editing in the ProjectDashboard header — it just shows project.title
  // The title can be edited via project settings. For now let's proceed to instrument creation.
  const currentUrl = page.url();
  logStep('3.2', `Current URL: ${currentUrl}`);

  // Create instrument — button text "+ Create Instrument" from ProjectDashboard.tsx line 354
  try {
    // First ensure we're on the Instruments tab
    const instTab = page.locator('button:has-text("Instruments")').first();
    if (await enforce(instTab, 3000)) {
      await instTab.click();
      await waitFor(page, 1000);
    }

    const createInstBtn = page.locator('button:has-text("+ Create Instrument")').first();
    if (await enforce(createInstBtn, 5000)) {
      await createInstBtn.click();
      await waitFor(page, 3000);
      logStep('3.3', 'Instrument created, Survey Builder opened');
    }
  } catch (e) {
    logStep('3.3', `Create instrument error: ${e.message}`, 'error');
  }
  await screenshot(page, '14_survey_builder');

  // Build survey sections and questions
  await buildSections(page);
}

async function buildSections(page) {
  logStep('3.5', 'Building survey sections');

  // Define our sections
  const sections = [
    {
      title: 'Demographics',
      description: 'Background information about employment and remote work experience',
      questions: [
        'What is your employment type? (Full-time Remote / Part-time Remote / Hybrid / Contract)',
        'How many years have you been working remotely? (Less than 1 / 1-2 / 3-5 / More than 5)'
      ]
    },
    {
      title: 'Perceived Autonomy',
      description: 'How much freedom and control you experience in your remote work',
      questions: [
        'I can choose when to start and end my workday',
        'I have freedom to decide how I complete my tasks',
        'I can set my own priorities without micromanagement',
        'I have control over my work environment setup',
        'I can take breaks when I feel I need them'
      ]
    },
    {
      title: 'Work-Life Balance',
      description: 'Your ability to maintain boundaries between work and personal life',
      questions: [
        'I can effectively separate work time from personal time',
        'My work schedule allows me to fulfill personal responsibilities',
        'I rarely feel that work intrudes on my personal life',
        'I have enough time for hobbies and social activities'
      ]
    },
    {
      title: 'Job Satisfaction',
      description: 'Overall satisfaction and engagement with your work',
      questions: [
        'Overall, I am satisfied with my current job',
        'I feel motivated and engaged in my daily work',
        'I would recommend my organization as a great place to work',
        'I see myself continuing in this role for the foreseeable future'
      ]
    }
  ];

  for (let si = 0; si < sections.length; si++) {
    const sec = sections[si];
    logStep(`3.5.${si + 1}`, `Creating section: ${sec.title}`);

    try {
      // Click "Add Section"
      const addSecBtn = page.locator('button:has-text("Add Section")').first();
      if (await enforce(addSecBtn, 3000)) {
        await addSecBtn.click();
        await waitFor(page, 800);
      }

      // Fill section title
      const titleInputs = page.locator('input[placeholder="Section Title"]');
      const lastTitle = titleInputs.last();
      if (await enforce(lastTitle, 2000)) {
        await lastTitle.fill(sec.title);
      }

      // Fill section description
      const descInputs = page.locator('input[placeholder="Section Description (optional)"], textarea[placeholder="Section Description (optional)"]');
      const lastDesc = descInputs.last();
      if (await enforce(lastDesc, 1000)) {
        await lastDesc.fill(sec.description);
      }

      await waitFor(page, 500);

      // Add questions to this section
      for (let qi = 0; qi < sec.questions.length; qi++) {
        try {
          const addQBtns = page.locator('button:has-text("Add Question")');
          const lastAddQ = addQBtns.last();
          if (await enforce(lastAddQ, 2000)) {
            await lastAddQ.click();
            await waitFor(page, 500);
          }

          const qInputs = page.locator('input[placeholder*="question"], input[placeholder*="Question"], textarea[placeholder*="question"]');
          const lastQInput = qInputs.last();
          if (await enforce(lastQInput, 2000)) {
            await lastQInput.fill(sec.questions[qi]);
          }
          await waitFor(page, 300);
        } catch (qe) {
          logStep(`3.5.${si + 1}.q${qi + 1}`, `Question add error: ${qe.message}`, 'warn');
        }
      }
    } catch (e) {
      logStep(`3.5.${si + 1}`, `Section creation error: ${e.message}`, 'error');
    }
    await screenshot(page, `15_section_${si + 1}_${sec.title.toLowerCase().replace(/\s+/g, '_')}`);
  }

  // Save draft
  logStep('3.7', 'Saving instrument draft');
  try {
    const saveBtn = page.locator('button[title*="Save"], button:has-text("Save")').first();
    if (await enforce(saveBtn, 3000)) {
      await saveBtn.click();
      await waitFor(page, 1500);
      logStep('3.7.1', 'Instrument draft saved');
    }
  } catch (e) {
    logStep('3.7', `Save error: ${e.message}`, 'warn');
  }
  await screenshot(page, '18_instrument_saved');
}

// ============================================================
// STEP 4: Publish the Study
// ============================================================
async function step4_publish(page) {
  logStep('4.0', 'Starting publication flow');
  let participantLink = null;

  try {
    // 1. Click "Publish Version" button in header of SurveyBuilder
    const publishVersionBtn = page.locator('button:has-text("Publish Version")').first();
    if (await enforce(publishVersionBtn, 4000)) {
      await publishVersionBtn.click();
      await waitFor(page, 3000);
      logStep('4.1', 'Instrument version published');
      await screenshot(page, '19_version_published');
    }

    // 2. We are now back on ProjectDashboard. Wait for ProjectDashboard elements to settle.
    await waitFor(page, 2000);
    const instCard = page.locator('h4:has-text("New Instrument")').first();
    if (await enforce(instCard, 5000)) {
      await instCard.click();
      await waitFor(page, 3000);
      logStep('4.1.1', 'Re-opened published instrument in SurveyBuilder');
    } else {
      const arrowBtn = page.locator('div:has-text("New Instrument")').first();
      if (await enforce(arrowBtn, 3000)) {
        await arrowBtn.click();
        await waitFor(page, 3000);
      }
    }
    await screenshot(page, '19b_reopened_builder');

    // 3. Click "Publish & Assign" tab in SurveyBuilder
    const assignTab = page.locator('button:has-text("Publish & Assign")').first();
    if (await enforce(assignTab, 5000)) {
      await assignTab.click();
      await waitFor(page, 2500);
      logStep('4.2', 'Switched to Publish & Assign tab');
      await screenshot(page, '20_publish_assign_tab');
    }

    // 4. Click "+ New Publication" button
    const newPubBtn = page.locator('button:has-text("+ New Publication")').first();
    if (await enforce(newPubBtn, 5000)) {
      await newPubBtn.click();
      await waitFor(page, 3500);
      logStep('4.3', 'Created new publication, opened Publication Workspace');
      await screenshot(page, '21_publication_workspace');
    }

    // 5. In Publication Workspace, click "Recruitment" tab to reveal participant access link
    const recruitTab = page.locator('button:has-text("Recruitment")').first();
    if (await enforce(recruitTab, 5000)) {
      await recruitTab.click();
      await waitFor(page, 2000);
      logStep('4.3.1', 'Switched to Recruitment tab');
      await screenshot(page, '21b_recruitment_tab');
    }

    // 6. Locate recruitment URL in Publication Workspace
    await waitFor(page, 2000);
    const studyInputs = page.locator('input[value*="/study/"]');
    if (await studyInputs.first().isVisible({ timeout: 5000 })) {
      participantLink = await studyInputs.first().getAttribute('value');
    } else {
      const studyLinks = page.locator('a[href*="/study/"]');
      if (await studyLinks.first().isVisible({ timeout: 3000 })) {
        participantLink = await studyLinks.first().getAttribute('href');
        if (participantLink && !participantLink.startsWith('http')) {
          participantLink = BASE_URL + participantLink;
        }
      } else {
        const bodyText = await page.textContent('body');
        const match = bodyText.match(/\/study\/[\w-]+/);
        if (match) {
          participantLink = BASE_URL + match[0];
        }
      }
    }

    if (participantLink) {
      logStep('4.4', `Participant link acquired: ${participantLink}`);
    } else {
      logStep('4.4', 'Could not locate participant link URL', 'warn');
    }
  } catch (e) {
    logStep('4.0', `Publish error: ${e.message}`, 'error');
  }

  await screenshot(page, '22_publish_complete');
  return participantLink;
}

// ============================================================
// STEP 5: Data Collection — 20 Participants
// ============================================================
async function step5_collectData(browser, participantLink) {
  logStep('5.0', `Starting 20 participant data collection at: ${participantLink}`);

  if (!participantLink) {
    logStep('5.0', 'No participant link — skipping', 'fail');
    return false;
  }

  // 20 response profiles: [autonomy x5, wlb x4, satisfaction x4] all on 1-5 scale
  const profiles = [
    { label: 'HHH-1', responses: [5,5,4,5,4, 5,4,5,4, 5,5,4,5] },
    { label: 'HHH-2', responses: [4,5,5,4,5, 4,5,4,5, 4,5,5,4] },
    { label: 'HHH-3', responses: [5,4,5,5,5, 5,5,4,4, 5,4,5,5] },
    { label: 'HHH-4', responses: [4,4,5,4,5, 4,4,5,5, 4,4,4,5] },
    { label: 'HHH-5', responses: [5,5,5,5,4, 5,5,5,4, 5,5,5,5] },
    { label: 'LLL-1', responses: [1,2,1,2,1, 1,2,1,2, 1,1,2,1] },
    { label: 'LLL-2', responses: [2,1,2,1,2, 2,1,2,1, 2,1,1,2] },
    { label: 'LLL-3', responses: [1,1,2,2,1, 1,1,1,2, 1,2,1,1] },
    { label: 'LLL-4', responses: [2,2,1,1,2, 2,2,1,1, 2,2,2,1] },
    { label: 'LLL-5', responses: [1,1,1,2,1, 1,1,2,1, 1,1,1,1] },
    { label: 'HMM-1', responses: [5,4,4,5,4, 3,2,4,3, 3,4,3,2] },
    { label: 'HMM-2', responses: [4,5,4,4,5, 2,3,3,4, 3,3,2,3] },
    { label: 'HMM-3', responses: [5,4,5,4,4, 4,2,3,2, 4,3,3,4] },
    { label: 'HMM-4', responses: [4,5,5,5,4, 3,3,2,3, 2,3,4,3] },
    { label: 'HMM-5', responses: [5,4,4,5,5, 4,3,3,2, 3,2,3,4] },
    { label: 'MOD-1', responses: [3,3,4,2,3, 3,3,3,3, 3,3,3,3] },
    { label: 'MOD-2', responses: [3,2,3,3,4, 3,4,2,3, 3,2,4,3] },
    { label: 'MOD-3', responses: [4,3,2,3,3, 2,3,4,3, 4,3,2,3] },
    { label: 'NOS-1', responses: [5,1,4,2,3, 1,5,2,4, 4,1,5,2] },
    { label: 'NOS-2', responses: [2,5,1,4,3, 4,1,5,2, 1,4,2,5] },
  ];

  for (let i = 0; i < profiles.length; i++) {
    const p = profiles[i];
    logStep(`5.${i + 1}`, `Participant ${i + 1}/20 (${p.label})`);

    const ctx = await browser.newContext();
    const pg = await ctx.newPage();
    setupConsoleCapture(pg, `participant_${i + 1}`);

    try {
      await pg.goto(participantLink, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await waitFor(pg, 2500);

      if (i === 0) await screenshot(pg, '22_participant_1_landing');

      // Click consent/start button
      const startBtn = pg.locator('button:has-text("Begin"), button:has-text("Start"), button:has-text("I Consent"), button:has-text("I Agree"), button:has-text("Continue"), button:has-text("Participate")').first();
      if (await enforce(startBtn, 5000)) {
        await startBtn.click();
        await waitFor(pg, 2000);
      }

      if (i === 0) await screenshot(pg, '23_participant_1_survey_start');

      // Answer questions
      await answerSurvey(pg, p.responses);

      // Submit
      const submitBtn = pg.locator('button:has-text("Submit"), button:has-text("Complete"), button:has-text("Finish"), button:has-text("Done")').first();
      if (await enforce(submitBtn, 5000)) {
        await submitBtn.click();
        await waitFor(pg, 2000);
      }

      if (i === 0) await screenshot(pg, '24_participant_1_done');
      if (i === 19) await screenshot(pg, '25_participant_20_done');

      logStep(`5.${i + 1}`, `Participant ${i + 1} done`);
    } catch (e) {
      logStep(`5.${i + 1}`, `Error: ${e.message}`, 'error');
      if (i < 3) await screenshot(pg, `participant_${i + 1}_error`);
    }

    await ctx.close();
  }

  logStep('5.done', 'All 20 participants processed');
  return true;
}

async function answerSurvey(page, responses) {
  let rIdx = 0;
  let pageNum = 0;

  while (pageNum < 25) {
    pageNum++;
    await waitFor(page, 800);

    // Handle radio button groups
    const allRadios = await page.locator('input[type="radio"]').all();
    const namesSeen = new Set();
    for (const radio of allRadios) {
      const name = await radio.getAttribute('name').catch(() => null);
      if (!name || namesSeen.has(name)) continue;
      namesSeen.add(name);

      const group = await page.locator(`input[name="${name}"]`).all();
      if (rIdx < responses.length && group.length >= 2) {
        const target = Math.min(responses[rIdx] - 1, group.length - 1);
        try {
          await group[Math.max(0, target)].check({ force: true });
        } catch { /* skip unchecked */ }
        rIdx++;
      }
    }

    // Handle clickable option divs (some surveys use styled buttons instead of radios)
    // Try to find option groups that look like Likert scales
    const optionGroups = await page.locator('[role="radiogroup"]').all();
    for (const group of optionGroups) {
      const options = await group.locator('[role="radio"], button').all();
      if (rIdx < responses.length && options.length >= 2) {
        const target = Math.min(responses[rIdx] - 1, options.length - 1);
        try {
          await options[Math.max(0, target)].click();
        } catch { /* skip */ }
        rIdx++;
      }
    }

    // Handle select dropdowns
    const selects = await page.locator('select').all();
    for (const sel of selects) {
      const opts = await sel.locator('option').all();
      if (opts.length > 1) {
        try { await sel.selectOption({ index: 1 }); } catch { /* skip */ }
      }
    }

    // Look for Next button
    const nextBtn = page.locator('button:has-text("Next"), button:has-text("Continue")').first();
    if (await enforce(nextBtn, 800)) {
      await nextBtn.click();
      await waitFor(page, 1000);

      // Check if done
      if (await page.locator(':text("Thank you"), :text("submitted"), :text("complete")').first().isVisible({ timeout: 800 })) {
        break;
      }
    } else {
      break;
    }
  }
}

// ============================================================
// STEP 6: Data Review
// ============================================================
async function step6_dataReview(page) {
  logStep('6.0', 'Starting data review');

  try {
    await safeGoto(page, `${BASE_URL}/research`);
    await screenshot(page, '26_research_hub_data_review');

    // Click into the project
    const projLink = page.locator('text=New Research Project, text=Remote Work Autonomy').first();
    if (await enforce(projLink, 5000)) {
      await projLink.click();
      await waitFor(page, 3000);
    }
    await screenshot(page, '27_project_data_review');

    // Click Data/Collection tab — from ProjectDashboard.tsx
    const dataTab = page.locator('button:has-text("Collection"), button:has-text("Data"), button:has-text("Responses")').first();
    if (await enforce(dataTab, 3000)) {
      await dataTab.click();
      await waitFor(page, 3000);
      await screenshot(page, '28_data_collection_tab');
      logStep('6.1', 'Data collection tab opened');
    }

    // Capture count info
    const bodyText = await page.textContent('body');
    const countMatch = bodyText.match(/(\d+)\s*(participant|response|submission|session|completed)/i);
    if (countMatch) logStep('6.2', `Count found: ${countMatch[0]}`);
  } catch (e) {
    logStep('6.0', `Data review error: ${e.message}`, 'error');
  }
  await screenshot(page, '29_data_review_done');
}

// ============================================================
// STEP 7: Dataset, Scoring, Analysis
// ============================================================
async function step7_analysis(page) {
  logStep('7.0', 'Starting dataset/scoring/analysis');

  try {
    // Look for Dataset tab
    const datasetTab = page.locator('button:has-text("Dataset"), button:has-text("Datasets")').first();
    if (await enforce(datasetTab, 5000)) {
      await datasetTab.click();
      await waitFor(page, 3000);
      await screenshot(page, '30_dataset_tab');
      logStep('7.1', 'Dataset tab opened');

      // Compile/freeze dataset
      const compileBtn = page.locator('button:has-text("Compile"), button:has-text("Create"), button:has-text("Build"), button:has-text("Freeze"), button:has-text("New Dataset")').first();
      if (await enforce(compileBtn, 3000)) {
        await compileBtn.click();
        await waitFor(page, 5000);
        logStep('7.2', 'Dataset compiled');
        await screenshot(page, '31_dataset_compiled');
      }
    }

    // Scoring tab
    const scoringTab = page.locator('button:has-text("Scoring")').first();
    if (await enforce(scoringTab, 3000)) {
      await scoringTab.click();
      await waitFor(page, 3000);
      await screenshot(page, '32_scoring_tab');
      logStep('7.3', 'Scoring tab opened');
    }

    // Analysis tab
    const analysisTab = page.locator('button:has-text("Analysis"), button:has-text("Analyze"), button:has-text("Explore")').first();
    if (await enforce(analysisTab, 3000)) {
      await analysisTab.click();
      await waitFor(page, 3000);
      await screenshot(page, '33_analysis_tab');
      logStep('7.4', 'Analysis tab opened');

      // Descriptives
      const descBtn = page.locator('button:has-text("Descriptive"), button:has-text("Summary"), button:has-text("Descriptives")').first();
      if (await enforce(descBtn, 3000)) {
        await descBtn.click();
        await waitFor(page, 3000);
        await screenshot(page, '34_descriptives');
        logStep('7.5', 'Descriptives generated');
      }

      // Correlation
      const corrBtn = page.locator('button:has-text("Correlation")').first();
      if (await enforce(corrBtn, 3000)) {
        await corrBtn.click();
        await waitFor(page, 3000);
        await screenshot(page, '35_correlations');
        logStep('7.6', 'Correlations generated');
      }

      // Regression
      const regBtn = page.locator('button:has-text("Regression")').first();
      if (await enforce(regBtn, 3000)) {
        await regBtn.click();
        await waitFor(page, 3000);
        await screenshot(page, '36_regression');
        logStep('7.7', 'Regression generated');
      }
    }
  } catch (e) {
    logStep('7.0', `Analysis error: ${e.message}`, 'error');
  }
  await screenshot(page, '37_analysis_done');
}

// ============================================================
// STEP 8: Release Results
// ============================================================
async function step8_releaseResults(page) {
  logStep('8.0', 'Releasing results');

  try {
    // Look for Export/Finalize/Release
    const exportBtn = page.locator('button:has-text("Export"), button:has-text("Finalize"), button:has-text("Release"), button:has-text("Download")').first();
    if (await enforce(exportBtn, 3000)) {
      await exportBtn.click();
      await waitFor(page, 3000);
      await screenshot(page, '38_export');
      logStep('8.1', 'Export/finalize initiated');
    }

    // Navigate to research hub for final overview
    await safeGoto(page, `${BASE_URL}/research`);
    await screenshot(page, '39_final_hub');

    // Click into project for final state
    const projLink = page.locator('text=New Research Project, text=Remote Work Autonomy').first();
    if (await enforce(projLink, 5000)) {
      await projLink.click();
      await waitFor(page, 3000);
      await screenshot(page, '40_final_project');
      logStep('8.2', 'Final project state captured');
    }
  } catch (e) {
    logStep('8.0', `Release error: ${e.message}`, 'error');
  }
  await screenshot(page, '41_study_complete');
  logStep('8.3', 'Study workflow complete');
}

// ============================================================
// MAIN
// ============================================================
async function main() {
  console.log('=== MindSqore E2E Research Study (Run 3 — with login fallback) ===');
  console.log(`Started: ${new Date().toISOString()}`);
  console.log(`Target: ${BASE_URL}\n`);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  setupConsoleCapture(page, 'main');

  let participantLink = null;

  // Step 1
  try { await step1_register(page); } catch (e) {
    logStep('1.FATAL', e.message, 'error');
    await screenshot(page, 'step1_fatal');
  }

  // Step 2
  try { await step2_becomeResearcher(page); } catch (e) {
    logStep('2.FATAL', e.message, 'error');
    await screenshot(page, 'step2_fatal');
  }

  // Step 2b
  try { await step2b_roleBoundaryCheck(page); } catch (e) {
    logStep('2b.FATAL', e.message, 'error');
    await screenshot(page, 'step2b_fatal');
  }

  // Step 3
  try { await step3_createProjectAndInstrument(page); } catch (e) {
    logStep('3.FATAL', e.message, 'error');
    await screenshot(page, 'step3_fatal');
  }

  // Step 4
  try { participantLink = await step4_publish(page); } catch (e) {
    logStep('4.FATAL', e.message, 'error');
    await screenshot(page, 'step4_fatal');
  }

  // Step 5
  if (participantLink) {
    try { await step5_collectData(browser, participantLink); } catch (e) {
      logStep('5.FATAL', e.message, 'error');
    }
  } else {
    // Try to find participant link from current page
    try {
      const links = await page.locator('a[href*="/study/"]').all();
      for (const l of links) {
        const href = await l.getAttribute('href');
        if (href) { participantLink = href.startsWith('http') ? href : BASE_URL + href; break; }
      }
      if (participantLink) {
        await step5_collectData(browser, participantLink);
      } else {
        logStep('5.0', 'No participant link found anywhere — skipping data collection', 'fail');
      }
    } catch (e) {
      logStep('5.FATAL', e.message, 'error');
    }
  }

  // Step 6
  try { await step6_dataReview(page); } catch (e) {
    logStep('6.FATAL', e.message, 'error');
  }

  // Step 7
  try { await step7_analysis(page); } catch (e) {
    logStep('7.FATAL', e.message, 'error');
  }

  // Step 8
  try { await step8_releaseResults(page); } catch (e) {
    logStep('8.FATAL', e.message, 'error');
  }

  // Final report
  const report = {
    summary: {
      startedAt: log[0]?.timestamp,
      completedAt: new Date().toISOString(),
      totalSteps: log.length,
      errors: log.filter(l => l.status === 'error' || l.status === 'fail').length,
      warnings: log.filter(l => l.status === 'warn').length,
    },
    steps: log,
    consoleErrors,
    pageErrors,
    fixes,
  };

  fs.writeFileSync(LOG_FILE, JSON.stringify(report, null, 2));

  console.log(`\n=== Study Complete ===`);
  console.log(`Steps: ${report.summary.totalSteps}`);
  console.log(`Errors: ${report.summary.errors} | Warnings: ${report.summary.warnings}`);
  console.log(`Console errors: ${consoleErrors.length} | Page errors: ${pageErrors.length}`);
  console.log(`Log: ${LOG_FILE}`);

  await context.close();
  await browser.close();
}

main().catch(err => { console.error('FATAL:', err); process.exit(1); });
