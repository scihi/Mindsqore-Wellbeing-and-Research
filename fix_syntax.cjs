const fs = require('fs');

function fixSyntax(file) {
  let content = fs.readFileSync(file, 'utf8');

  // Fix the broken try without catch in e2e_study.cjs
  content = content.replace(/try {\s*const signInNav = page\.locator\('text=Sign In'\)\.first\(\);\s*if \(await enforce\(signInNav, 3000\)\) {\s*await signInNav\.click\(\);\s*await waitFor\(page, 1500\);\s*}\s*else {\s*}\s*/, `
    const signInNav = page.locator('text=Sign In').first();
    try {
      if (await enforce(signInNav, 3000)) {
        await signInNav.click();
        await waitFor(page, 1500);
      } else {
        await safeGoto(page, \`\${BASE_URL}/login\`);
      }
    } catch(e) {
      await safeGoto(page, \`\${BASE_URL}/login\`);
    }
  `);

  fs.writeFileSync(file, content, 'utf8');
}

fixSyntax('e2e_study.cjs');
// I'll do the same for e2e_high_rigor_study.cjs if needed, but the original regex only affected safeGoto in e2e_study.cjs.

console.log('Fixed syntax in e2e_study.cjs');
