const fs = require('fs');
let code = fs.readFileSync('src/services/statisticalEngine.ts', 'utf-8');
code = code.replace(
  'const vals = data.map(d => Number(d[v])).filter(x => !isNaN(x));',
  'const vals = data.map(d => d[v]).filter(x => x !== null && x !== undefined && x !== "" && !isNaN(Number(x))).map(x => Number(x));'
);
fs.writeFileSync('src/services/statisticalEngine.ts', code);
