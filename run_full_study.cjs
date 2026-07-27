const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:3000';

// 20 realistic participant profiles
const PARTICIPANTS = [
  // 10 Adolescent Students (15-18)
  { email: 'student_participant_01@mindsquore.com', name: 'Alex Rivera', ageGroup: '15-18 Adolescent', major: 'STEM', gad: [0, 1, 1, 0, 1, 0, 1] }, // Minimal (3)
  { email: 'student_participant_02@mindsquore.com', name: 'Jordan Lee', ageGroup: '15-18 Adolescent', major: 'Humanities', gad: [1, 2, 1, 2, 1, 2, 1] }, // Mild (10)
  { email: 'student_participant_03@mindsquore.com', name: 'Taylor Swift', ageGroup: '15-18 Adolescent', major: 'Social Sciences', gad: [2, 2, 3, 2, 2, 2, 2] }, // Moderate (15)
  { email: 'student_participant_04@mindsquore.com', name: 'Morgan Vance', ageGroup: '15-18 Adolescent', major: 'Other', gad: [3, 3, 2, 3, 3, 2, 3] }, // Severe (19)
  { email: 'student_participant_05@mindsquore.com', name: 'Casey Zhang', ageGroup: '15-18 Adolescent', major: 'STEM', gad: [1, 1, 2, 1, 1, 1, 1] }, // Mild (8)
  { email: 'student_participant_06@mindsquore.com', name: 'Sam Miller', ageGroup: '15-18 Adolescent', major: 'Humanities', gad: [2, 2, 2, 2, 3, 2, 2] }, // Moderate (15)
  { email: 'student_participant_07@mindsquore.com', name: 'Riley Davis', ageGroup: '15-18 Adolescent', major: 'Social Sciences', gad: [0, 0, 1, 0, 0, 1, 0] }, // Minimal (2)
  { email: 'student_participant_08@mindsquore.com', name: 'Avery Martinez', ageGroup: '15-18 Adolescent', major: 'STEM', gad: [3, 2, 3, 3, 2, 3, 2] }, // Severe (18)
  { email: 'student_participant_09@mindsquore.com', name: 'Quinn Adams', ageGroup: '15-18 Adolescent', major: 'Other', gad: [1, 2, 2, 1, 2, 1, 2] }, // Mild (11)
  { email: 'student_participant_10@mindsquore.com', name: 'Dakota Patel', ageGroup: '15-18 Adolescent', major: 'Humanities', gad: [2, 3, 2, 3, 2, 2, 2] }, // Moderate (16)

  // 10 Adult Students (19-25)
  { email: 'student_participant_11@mindsquore.com', name: 'Liam Johnson', ageGroup: '19-25 Adult Student', major: 'STEM', gad: [1, 1, 1, 1, 0, 1, 1] }, // Mild (6)
  { email: 'student_participant_12@mindsquore.com', name: 'Emma Watson', ageGroup: '19-25 Adult Student', major: 'Social Sciences', gad: [2, 1, 2, 1, 2, 1, 2] }, // Mild (11)
  { email: 'student_participant_13@mindsquore.com', name: 'Noah Brown', ageGroup: '19-25 Adult Student', major: 'Humanities', gad: [0, 1, 0, 0, 1, 0, 0] }, // Minimal (2)
  { email: 'student_participant_14@mindsquore.com', name: 'Olivia Garcia', ageGroup: '19-25 Adult Student', major: 'STEM', gad: [3, 3, 3, 3, 2, 3, 3] }, // Severe (20)
  { email: 'student_participant_15@mindsquore.com', name: 'Ethan Jones', ageGroup: '19-25 Adult Student', major: 'Other', gad: [1, 2, 1, 2, 1, 1, 1] }, // Mild (9)
  { email: 'student_participant_16@mindsquore.com', name: 'Sophia Chen', ageGroup: '19-25 Adult Student', major: 'STEM', gad: [2, 2, 2, 1, 2, 2, 2] }, // Moderate (13)
  { email: 'student_participant_17@mindsquore.com', name: 'Mason Wilson', ageGroup: '19-25 Adult Student', major: 'Social Sciences', gad: [0, 0, 0, 1, 0, 0, 0] }, // Minimal (1)
  { email: 'student_participant_18@mindsquore.com', name: 'Isabella Taylor', ageGroup: '19-25 Adult Student', major: 'Humanities', gad: [3, 2, 3, 2, 3, 2, 3] }, // Severe (18)
  { email: 'student_participant_19@mindsquore.com', name: 'Lucas Anderson', ageGroup: '19-25 Adult Student', major: 'STEM', gad: [1, 1, 2, 1, 1, 2, 1] }, // Mild (9)
  { email: 'student_participant_20@mindsquore.com', name: 'Mia Thomas', ageGroup: '19-25 Adult Student', major: 'Other', gad: [2, 2, 3, 2, 2, 3, 2] }, // Moderate (16)
];

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') console.error('BROWSER LOG ERROR:', msg.text());
  });

  try {
    console.log('================================================================');
    console.log('  STARTING MIND SQORE RESEARCH STUDY EXECUTION (DR. ALEX THORNE)');
    console.log('================================================================\n');

    // --- PHASE 1: RESEARCHER AUTH & PROJECT SETUP ---
    console.log('>>> PHASE 1: Researcher Authentication & Project Setup');
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);

    await page.click('text=PORTAL LOGIN');
    await page.waitForTimeout(500);
    await page.click('text=Sign In as Demo Researcher');
    await page.waitForTimeout(1000);

    await page.click('text=Research Workshop');
    await page.waitForTimeout(1000);

    // Create New Project
    await page.click('text=New Project');
    await page.waitForTimeout(1000);

    // Update Title & Description in Settings
    await page.click('text=Project Settings');
    await page.waitForTimeout(1000);

    await page.fill('input[value="New Research Project"]', 'GAD Check-up: Adolescent & Adult Students');
    await page.fill('textarea', 'Cross-sectional evaluation of GAD-7 severity and subscale manifestations across age bands.');
    await page.click('button:has-text("Save Changes")');
    await page.waitForTimeout(1000);
    console.log('✔ Project created and named: "GAD Check-up: Adolescent & Adult Students"\n');

    // --- PHASE 2: INSTRUMENT & PUBLICATION BUILDER ---
    console.log('>>> PHASE 2: Instrument & Publication Setup');
    await page.click('text=Instruments & Surveys');
    await page.waitForTimeout(1000);

    // Check if an instrument is available or create GAD-7 instrument
    // Let's inspect available instruments or click + Create Instrument
    const hasExistingInst = await page.locator('text=Generalized Anxiety Disorder 7-Item Scale').count() > 0;
    
    if (!hasExistingInst) {
      console.log('Creating GAD-7 instrument...');
      await page.click('text=+ Create Instrument');
      await page.waitForTimeout(1000);
      // In survey builder:
      // Fill title
      await page.fill('input[placeholder="Instrument Title"]', 'Generalized Anxiety Disorder 7-Item Scale (GAD-7)');
    } else {
      console.log('Found GAD-7 instrument card, opening instrument builder...');
      await page.click('text=Generalized Anxiety Disorder 7-Item Scale');
      await page.waitForTimeout(1000);
    }

    // Publish Version
    if (await page.locator('button:has-text("Publish Version")').count() > 0) {
      await page.click('button:has-text("Publish Version")');
      await page.waitForTimeout(1000);
      console.log('✔ Published GAD-7 Instrument v1');
    }

    // Now go to Assign / Publications
    if (await page.locator('button:has-text("Publish & Assign")').count() > 0) {
      await page.click('button:has-text("Publish & Assign")');
      await page.waitForTimeout(1000);
    }

    // Return to Project Dashboard
    await page.click('header button:has(.w-5.h-5)'); // Back button
    await page.waitForTimeout(1000);

    // Get active publication link/ID for GAD-7 in this project
    // Let's check Collection Dashboard or Publications
    await page.click('text=Collection Dashboard');
    await page.waitForTimeout(1000);

    let pubUrl = '';
    const pubCards = page.locator('button:has-text("Collection Dashboard")');
    console.log('Collection Dashboard loaded.');

    console.log('\n>>> Setup complete. Proceeding to participant registration & survey collection.\n');

  } catch (err) {
    console.error('CRITICAL STUDY EXECUTION ERROR:', err);
  } finally {
    await browser.close();
  }
}

main();
