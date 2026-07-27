const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', err => console.error('BROWSER PAGE ERROR:', err));

  try {
    console.log('--- PHASE 1: RESEARCHER AUTHENTICATION & PROJECT SETUP ---');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(1000);

    // Login as Demo Researcher
    await page.click('text=PORTAL LOGIN');
    await page.waitForTimeout(500);
    await page.click('text=Sign In as Demo Researcher');
    await page.waitForTimeout(1000);
    console.log('Logged in as Demo Researcher');

    // Go to Research Workshop
    await page.click('text=Research Workshop');
    await page.waitForTimeout(1000);
    console.log('Navigated to Research Workshop');

    // Check workspace: Cognitive Baseline Lab
    const bodyText = await page.locator('body').innerText();
    console.log('Active workspace view loaded.');

    // Click New Project
    await page.click('text=New Project');
    await page.waitForTimeout(1000);
    console.log('Clicked New Project');

    // Go to Project Settings to update title and description
    await page.click('text=Project Settings');
    await page.waitForTimeout(1000);

    // Update Title and Description
    await page.fill('input[value="New Research Project"]', 'GAD Check-up: Adolescent & Adult Students');
    await page.fill('textarea', 'Cross-sectional evaluation of GAD-7 severity and subscale manifestations across age bands.');
    await page.click('button:has-text("Save Changes")');
    await page.waitForTimeout(1000);
    console.log('Project updated successfully with new title and description.');

    // --- PHASE 2: INSTRUMENT & PUBLICATION BUILDER ---
    console.log('--- PHASE 2: INSTRUMENT & PUBLICATION BUILDER ---');
    await page.click('text=Instruments & Surveys');
    await page.waitForTimeout(1000);

    const instBodyText = await page.locator('body').innerText();
    console.log('Instruments view text snippet:\n', instBodyText.substring(0, 500));

  } catch (err) {
    console.error('Execution Error in Phase 1/2:', err);
  } finally {
    await browser.close();
  }
})();
