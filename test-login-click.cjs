const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => logs.push(`[PAGE ERROR] ${err.message}`));
  
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    // try to find login button and click it
    const buttons = Array.from(document.querySelectorAll('button'));
    const loginBtn = buttons.find(b => b.textContent.includes('Login') || b.textContent.includes('Sign In'));
    if (loginBtn) loginBtn.click();
  });
  
  await page.waitForTimeout(1000);
  
  // click demo researcher
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const demoBtn = buttons.find(b => b.textContent.includes('Demo Researcher'));
    if (demoBtn) demoBtn.click();
  });
  
  await page.waitForTimeout(2000);
  
  console.log('--- BROWSER LOGS ---');
  console.log(logs.join('\n'));
  await browser.close();
})();
