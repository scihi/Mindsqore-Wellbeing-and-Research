const fs = require('fs');
let code = fs.readFileSync('src/services/scoringEngine.ts', 'utf8');

const itemScoreFunc = `
// Legacy compatibility for evaluate/composite engines
export function calculateItemScore(question: any, answer: string): number {
  if (question.type === 'likert' || question.type === 'multiple_choice') {
    const opt = question.options?.find((o: any) => o.value === answer);
    return opt?.score || 0;
  }
  if (question.type === 'slider') {
    return Number(answer) || 0;
  }
  return 0;
}
`;

fs.writeFileSync('src/services/scoringEngine.ts', code + '\n' + itemScoreFunc);
console.log("Restored calculateItemScore.");
