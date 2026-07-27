const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');
code = code.replace(
  'const result = runAnalysis((draft as any).method, joinedData, JSON.parse((draft as any).variables || "{}"), JSON.parse((draft as any).options || "{}"), (draft as any).missing_data_policy || "pairwise");',
  'const result = runAnalysis((draft as any).method, joinedData, JSON.parse((draft as any).variables || "{}"), JSON.parse((draft as any).options || "{}"), JSON.parse((draft as any).missing_data_policy || "\\"pairwise\\""));'
);
code = code.replace(
  'result = runAnalysis(method, joinedData, variables, options, version.missing_data_policy || "pairwise");',
  'result = runAnalysis(method, joinedData, variables, options, JSON.parse(version.missing_data_policy || "\\"pairwise\\""));'
);
fs.writeFileSync('server.ts', code);
