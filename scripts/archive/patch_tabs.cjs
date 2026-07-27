const fs = require('fs');
let code = fs.readFileSync('src/features/research/ProjectDashboard.tsx', 'utf8');

code = code.replace(
  "import { ScoringWorkspace } from './scoring/ScoringWorkspace';",
  ""
);

code = code.replace(
  "import { DataWorkspace } from './data/DataWorkspace';",
  "import { DataWorkspace } from './data/DataWorkspace';\nimport { ScoringWorkspace } from './scoring/ScoringWorkspace';"
);

const scoringTab = `<button onClick={() => setTab('scoring')} className={\`py-4 text-sm font-bold border-b-2 transition \${tab === 'scoring' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700'}\`}>Scoring & Computation</button>`;
code = code.replace(
  /<button onClick=\{\(\) => setTab\('data_workspace'\)\}.*?<\/button>/,
  match => match + "\n        " + scoringTab
);

const scoringView = `
        {tab === 'scoring' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full">
            <ScoringWorkspace
              projectId={projectId}
              onBack={() => setTab('instruments')}
              currentUser={currentUser}
              triggerNotification={triggerNotification}
            />
          </motion.div>
        )}
`;

code = code.replace(
  /(\{\s*tab === 'data_workspace'.*?<\/motion\.div>\n\s*\})/s,
  match => match + "\n" + scoringView
);

fs.writeFileSync('src/features/research/ProjectDashboard.tsx', code);
console.log("ProjectDashboard tabs patched.");
