const fs = require('fs');
let code = fs.readFileSync('src/features/research/ResearchShell.tsx', 'utf-8');
code = code.replace(/currentUser=\{currentUser\}\s+triggerNotification=\{triggerNotification\}\s+/g, '');
fs.writeFileSync('src/features/research/ResearchShell.tsx', code);
