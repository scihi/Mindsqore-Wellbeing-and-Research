const fs = require('fs');

let shellCode = fs.readFileSync('src/features/research/ResearchShell.tsx', 'utf-8');
shellCode = shellCode.replace(/currentUser=\{currentUser\}\s+triggerNotification=\{triggerNotification\}\s+/g, '');
fs.writeFileSync('src/features/research/ResearchShell.tsx', shellCode);

let wsCode = fs.readFileSync('src/features/research/analysis/AnalysisWorkspace.tsx', 'utf-8');
wsCode = wsCode.replace(/import \{ researchBackend \} from '\.\.\/\.\.\/\.\.\/services\/researchBackend';\n/, '');
wsCode = wsCode.replace(/const newDraft = await analysisAPI.getDraft\(res.id\);/g, 'const newDraft = await analysisAPI.getDraft((res as any).id);');
wsCode = wsCode.replace(/alert\("Published as Version: " \+ res.id\);/g, 'alert("Published as Version: " + (res as any).id);');
wsCode = wsCode.replace(/setTestResult\(res.result\);/g, 'setTestResult((res as any).result);');
wsCode = wsCode.replace(/alert\("Analysis Run completed: " \+ res.id\);/g, 'alert("Analysis Run completed: " + (res as any).id);');

// Wait, the new getDraft and others are now typed `apiCall<any>`.
// TypeScript still complains about res.id?
// Let's replace res.id with (res as any).id anyway.
fs.writeFileSync('src/features/research/analysis/AnalysisWorkspace.tsx', wsCode);
console.log("Fixed typescript issues");
