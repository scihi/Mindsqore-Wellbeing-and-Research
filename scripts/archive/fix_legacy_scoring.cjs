const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const legacyBlock = `    // Dynamic configuration-driven subscale scoring calculations
    // Scopes to instrument subscale configuration with questionIds
    const subscaleScores: Record<string, number> = {};
    subscales.forEach((subscale: any) => {
      let mappedQuestionIds: string[] = subscale.questionIds || [];
      if (mappedQuestionIds.length === 0) {
        // Fallback: search for questions that reference this subscaleId
        mappedQuestionIds = allQuestions
          .filter(q => q.subscaleId === subscale.id)
          .map(q => q.id);
      }

      if (mappedQuestionIds.length > 0) {
        const itemScores = mappedQuestionIds
          .map(id => {
            const val = codedMap[id];
            return val !== undefined && val !== null ? Number(val) : NaN;
          })
          .filter(v => !isNaN(v));

        if (itemScores.length > 0) {
          // GAD-7 uses clinical sum scoring, whereas workspaces like IT Study use average (mean)
          const isSumScoring = subscale.scoringMethod === 'sum' || pubId === 'pub-demo-anxiety' || subscale.id.startsWith('anx-');
          if (isSumScoring) {
            subscaleScores[subscale.id] = itemScores.reduce((a, b) => a + b, 0);
          } else {
            subscaleScores[subscale.id] = itemScores.reduce((a, b) => a + b, 0) / itemScores.length;
          }
        }
      }
    });`;

code = code.replace(legacyBlock, '    // Legacy automatic scoring removed in Stage 6 in favor of explicit Computation Runs\n    const subscaleScores: Record<string, number> = {};');

fs.writeFileSync('server.ts', code);
console.log("Legacy scoring removed.");
