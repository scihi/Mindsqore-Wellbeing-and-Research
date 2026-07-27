const fs = require('fs');
let code = fs.readFileSync('src/services/statisticalEngine.ts', 'utf-8');
code = code.replace(
  'const { cleanData, originalN, cleanN } = applyMissingDataPolicy(data, varsToCheck, "pairwise");',
  `const policy = missingDataPolicy === "listwise" ? "listwise" : "pairwise";
  let cleanData = data;
  let cleanN = data.length;
  let originalN = data.length;
  if (method === "descriptive" && policy === "pairwise") {
    // do nothing
  } else {
    cleanData = data.filter(d => {
      for (const v of varsToCheck) {
        if (d[v] === null || d[v] === undefined || d[v] === "") return false;
      }
      return true;
    });
    cleanN = cleanData.length;
  }`
);
fs.writeFileSync('src/services/statisticalEngine.ts', code);
