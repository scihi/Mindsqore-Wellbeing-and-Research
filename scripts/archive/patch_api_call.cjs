const fs = require('fs');
let code = fs.readFileSync('src/services/researchBackend.ts', 'utf8');

code = code.replace(
  "async function apiCall<T>",
  "export async function apiCall<T>"
);

fs.writeFileSync('src/services/researchBackend.ts', code);
console.log("Exported apiCall.");
