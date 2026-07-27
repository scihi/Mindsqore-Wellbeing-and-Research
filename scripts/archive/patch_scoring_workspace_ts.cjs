const fs = require('fs');
let code = fs.readFileSync('src/features/research/scoring/ScoringWorkspace.tsx', 'utf8');

code = code.replace(
  "Array.from(e.target.selectedOptions, option => option.value)",
  "Array.from(e.target.selectedOptions, (option: any) => option.value)"
);

fs.writeFileSync('src/features/research/scoring/ScoringWorkspace.tsx', code);
console.log("Patched ScoringWorkspace.tsx TS error.");
