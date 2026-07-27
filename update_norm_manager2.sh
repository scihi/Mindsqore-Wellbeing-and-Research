cat << 'INNER_EOF' > patch2.cjs
const fs = require('fs');
let content = fs.readFileSync('src/features/battery/norms/NormAssignmentManager.tsx', 'utf-8');

content = content.replace("normsDb.saveDefinition(newNorm);", "const allDefs = normsDb.getDefinitions();\n    normsDb.saveDefinitions([...allDefs, newNorm]);");

const oldTarget = `  const dummyTarget: NormTarget = {
    id: battery.id,
    name: battery.title,
    type: 'composite',
    rawMin: 0,
    rawMax: 100,
    scoreDirection: 'positive',
    scoringMethodology: 'sum',
    intendedPopulation: 'General'
  };`;

const newTarget = `  const dummyTarget: NormTarget = {
    id: battery.id,
    name: battery.title,
    type: 'composite',
    rawMin: 0,
    rawMax: 100,
    scoreDirection: 'positive',
    scoringMethodology: 'sum',
    intendedPopulation: 'General',
    language: 'English',
    administrationMode: 'Self-report',
    timingRules: 'None',
    interpretationMethod: 'Normative'
  };`;

content = content.replace(oldTarget, newTarget);

fs.writeFileSync('src/features/battery/norms/NormAssignmentManager.tsx', content);
INNER_EOF
node patch2.cjs
