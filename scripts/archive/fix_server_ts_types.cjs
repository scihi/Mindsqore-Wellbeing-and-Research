const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Fix req: any
code = code.replace(
  /app\.(get|post|put|delete)\("([^"]+)", authorizeResearcher, \(req, res\) =>/g,
  'app.$1("$2", authorizeResearcher, (req: any, res) =>'
);
code = code.replace(
  /app\.(get|post|put|delete)\("([^"]+)", authorizeUser, \(req, res\) =>/g,
  'app.$1("$2", authorizeUser, (req: any, res) =>'
);

// Fix JSON.parse(draft.outputs) issues
code = code.replace(/JSON\.parse\(draft\./g, 'JSON.parse((draft as any).');
code = code.replace(/JSON\.parse\(v\./g, 'JSON.parse((v as any).');
code = code.replace(/JSON\.parse\(version\./g, 'JSON.parse((version as any).');
code = code.replace(/JSON\.parse\(result\./g, 'JSON.parse((result as any).');
code = code.replace(/JSON\.parse\(c\./g, 'JSON.parse((c as any).');

// Fix Array.from issue in ScoringWorkspace again (maybe I missed saving it or the build didn't catch up)
let wsCode = fs.readFileSync('src/features/research/scoring/ScoringWorkspace.tsx', 'utf8');
wsCode = wsCode.replace(
  /Array\.from\(e\.target\.selectedOptions, option => option\.value\)/g,
  "Array.from(e.target.selectedOptions, (option: any) => option.value)"
);
fs.writeFileSync('src/features/research/scoring/ScoringWorkspace.tsx', wsCode);

// Fix activeView issues in ProjectDashboard (from previous patch mistake where I replaced `setActiveView('data')`)
let pdCode = fs.readFileSync('src/features/research/ProjectDashboard.tsx', 'utf8');
pdCode = pdCode.replace(/setActiveView\('data'\)/g, "setTab('data_workspace')");
pdCode = pdCode.replace(/setActiveView\('overview'\)/g, "setTab('overview')");
pdCode = pdCode.replace(/setActiveView\('scoring'\)/g, "setTab('scoring')");
pdCode = pdCode.replace(/activeView === 'scoring'/g, "tab === 'scoring'");

fs.writeFileSync('src/features/research/ProjectDashboard.tsx', pdCode);
fs.writeFileSync('server.ts', code);
console.log("Types fixed in server.ts and ProjectDashboard.");
