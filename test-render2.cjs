const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  const html = await page.content();
  if (html.includes('MindSqore')) {
    console.log('App successfully rendered. Text found.');
  } else {
    console.log('App did NOT render content!');
  }
  await browser.close();
})();
