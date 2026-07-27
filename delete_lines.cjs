const fs = require('fs');
const code = fs.readFileSync('server.ts', 'utf8').split('\n');

let start = -1;
let end = -1;

for (let i = 0; i < code.length; i++) {
  if (code[i].includes('// 8. Research Analytics and Diagnostics (Researcher Only)')) {
    start = i;
  }
  if (code[i].includes('// ----------------- VITE DEVELOPMENT SERVER OR PORTAL CLIENT SERVING -----------------')) {
    end = i - 1;
    break;
  }
}

console.log(`Start: ${start}`);
console.log(`End: ${end}`);

if (start !== -1 && end !== -1) {
  code.splice(start, end - start + 1);
  fs.writeFileSync('server.ts', code.join('\n'), 'utf8');
  console.log('Lines deleted.');
}
