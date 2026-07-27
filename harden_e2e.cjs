const fs = require('fs');

function hardenScript(filepath) {
  let content = fs.readFileSync(filepath, 'utf-8');

  // Replace silent catches with throws
  content = content.replace(/\.catch\(\(\) => false\)/g, "");

  // When we have if (await X.isVisible({ timeout: Y })) { ... }
  // we want it to actually fail if it's NOT visible, because these are critical steps!
  // A simple hack: replace "if (await xxx.isVisible(" with "await xxx.waitFor({ state: 'visible', timeout: 5000 }); if (true"
  // But regex is tricky for this.
  
  // Let's just write a helper function to enforce visibility
  const enforceVisibilityStr = `
async function enforce(locator, timeout = 5000) {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    return true;
  } catch(e) {
    throw new Error("UI Element missing: " + locator.toString());
  }
}
`;

  if (!content.includes('async function enforce')) {
    content = content.replace("function logStep(", enforceVisibilityStr + "\nfunction logStep(");
  }

  // Replace `await foo.isVisible({ timeout: 3000 })` with `await enforce(foo, 3000)`
  content = content.replace(/await ([a-zA-Z0-9_]+)\.isVisible\(\{ *timeout: *([0-9]+) *\}\)/g, "await enforce($1, $2)");
  content = content.replace(/await ([a-zA-Z0-9_]+)\.isVisible\(\)/g, "await enforce($1)");

  // Remove safeGoto fallback hacks in e2e_study.cjs
  content = content.replace(/} catch \{\s*await safeGoto\(page, `\$\{BASE_URL\}\/login`\);\s*\}/g, "");

  fs.writeFileSync(filepath, content, 'utf-8');
  console.log('Hardened: ' + filepath);
}

hardenScript('e2e_study.cjs');
hardenScript('e2e_high_rigor_study.cjs');
