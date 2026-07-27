const fs = require('fs');
let file = 'e2e_high_rigor_study.cjs';
let content = fs.readFileSync(file, 'utf8');

// Replace conditional enforce calls with silent checks
content = content.replace(
  /if \(await enforce\(([^,]+), *([0-9]+)\)\)/g,
  'if (await $1.isVisible({ timeout: $2 }).catch(() => false))'
);
content = content.replace(
  /if \(await enforce\(([^,]+)\)\)/g,
  'if (await $1.isVisible({ timeout: 3000 }).catch(() => false))'
);

fs.writeFileSync(file, content, 'utf8');
console.log('Fixed conditional enforce');
