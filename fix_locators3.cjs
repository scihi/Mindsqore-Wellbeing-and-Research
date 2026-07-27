const fs = require('fs');

let content = fs.readFileSync('e2e_high_rigor_study.cjs', 'utf8');

// Fix name placeholder
content = content.replace(
  `const nameInput = page.locator('input[placeholder*="Name"], input[placeholder*="Full Name"]').first();`,
  `const nameInput = page.locator('input[placeholder*="Jane Doe"], input[placeholder*="Name"]').first();`
);

// Fix email placeholder (login and reg)
content = content.replace(
  /input\[placeholder\*="domain\.com"\], input\[type="text"\]/g,
  'input[type="text"], input[type="email"]'
);

fs.writeFileSync('e2e_high_rigor_study.cjs', content, 'utf8');
