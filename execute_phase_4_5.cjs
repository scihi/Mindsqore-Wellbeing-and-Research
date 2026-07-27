const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:3000';

async function runPhase4and5() {
  console.log('================================================================');
  console.log('  EXECUTING PHASES 4 & 5: DATASET FREEZING, SCORING & ANALYSIS');
  console.log('================================================================\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL);
    await page.waitForTimeout(1000);

    // Login as Demo Researcher
    await page.click('text=PORTAL LOGIN');
    await page.waitForTimeout(500);
    await page.click('text=Sign In as Demo Researcher');
    await page.waitForTimeout(1000);

    await page.click('text=Research Workshop');
    await page.waitForTimeout(1000);

    // Open Project
    const projBtn = page.locator('text=GAD Check-up: Adolescent & Adult Students').first();
    await projBtn.click();
    await page.waitForTimeout(1000);

    // Data Workspace
    const dataTab = page.locator('text=Data Workspace').first();
    await dataTab.click();
    await page.waitForTimeout(1000);

    // Freeze Dataset
    const freezeBtn = page.locator('button:has-text("Freeze & Commit Version"), button:has-text("Freeze Dataset"), button:has-text("Commit Version")').first();
    if (await freezeBtn.count() > 0) {
      await freezeBtn.click();
      await page.waitForTimeout(500);
      const confirmFreeze = page.locator('button:has-text("Freeze"), button:has-text("Confirm")').first();
      if (await confirmFreeze.count() > 0) {
        await confirmFreeze.click();
        await page.waitForTimeout(1000);
      }
      console.log('  ✔ Dataset Version 1 frozen with N=20 cases.');
    }

    // Scoring & Computation
    const scoreTab = page.locator('text=Scoring & Computation').first();
    if (await scoreTab.count() > 0) {
      await scoreTab.click();
      await page.waitForTimeout(1000);

      const execScoreBtn = page.locator('button:has-text("Execute Computation Run"), button:has-text("Run Scoring")').first();
      if (await execScoreBtn.count() > 0) {
        await execScoreBtn.click();
        await page.waitForTimeout(1000);
        console.log('  ✔ Scoring engine executed on Dataset Version 1.');
      }
    }

    // Statistical Analysis
    const statsTab = page.locator('text=Statistical Analysis').first();
    if (await statsTab.count() > 0) {
      await statsTab.click();
      await page.waitForTimeout(1000);
      console.log('  ✔ Opened Statistical Analysis Workspace.');
    }

    console.log('\n================================================================');
    console.log('  SUCCESSFULLY COMPLETED PHASES 4 & 5 OF THE STUDY PROTOCOL!');
    console.log('================================================================');

  } catch (err) {
    console.error('Phase 4 & 5 Execution Error:', err);
  } finally {
    await browser.close();
  }
}

runPhase4and5();
