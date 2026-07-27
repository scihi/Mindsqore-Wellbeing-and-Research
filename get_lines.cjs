const fs = require('fs');
const code = fs.readFileSync('server.ts', 'utf8').split('\n');

let start1 = -1;
let end1 = -1;

for (let i = 0; i < code.length; i++) {
  if (code[i].includes('app.get("/api/research/dashboards/publications/:pubId"')) {
    start1 = i;
  }
  if (code[i].includes('app.get("/api/research/analysis-dataset/:datasetVersionId"')) {
    end1 = i - 1; 
  }
}

let start2 = -1;
let end2 = -1;
for (let i = 0; i < code.length; i++) {
  if (code[i].includes('app.get("/api/research/analysis-dataset/:datasetVersionId"')) {
    start2 = i;
  }
  if (code[i].includes('// ==========================================') && start2 !== -1 && i > start2) {
    if (code[i+1] && code[i+1].includes('// STAGE 6: SCORING & COMPUTATION ENGINE')) {
      end2 = i - 1;
    }
  }
}

console.log(`Dashboards: ${start1 + 1} to ${end1 + 1}`);
console.log(`Analysis: ${start2 + 1} to ${end2 + 1}`);
