const fs = require('fs');
let code = fs.readFileSync('src/services/scoringEngine.ts', 'utf8');

const auditFunc = `
export function auditQuestionnaire(title: string, description: string, questions: any[], subscales: any[], scoreRanges: any[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (!title) errors.push("Title is required.");
  if (!questions || questions.length === 0) errors.push("At least one question is required.");
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}
`;

fs.writeFileSync('src/services/scoringEngine.ts', code + '\n' + auditFunc);
console.log("Restored auditQuestionnaire.");
