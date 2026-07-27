const fs = require('fs');

if (fs.existsSync('e2e_study.cjs')) {
  let content = fs.readFileSync('e2e_study.cjs', 'utf8');

  // Fix name placeholder
  content = content.replace(
    /input\[placeholder\*="Name"\], input\[placeholder\*="Full Name"\]/g,
    'input[placeholder*="Jane Doe"], input[placeholder*="Name"]'
  );

  // Fix email placeholder (login and reg)
  content = content.replace(
    /input\[placeholder\*="domain\.com"\], input\[type="text"\]/g,
    'input[type="text"], input[type="email"]'
  );

  fs.writeFileSync('e2e_study.cjs', content, 'utf8');
}
