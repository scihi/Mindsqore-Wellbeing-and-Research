const fs = require('fs');
let code = fs.readFileSync('src/features/research/ProjectDashboard.tsx', 'utf8');

code = code.replace(
  "import { DataWorkspace } from './data/DataWorkspace';",
  "import { DataWorkspace } from './data/DataWorkspace';\nimport { ScoringWorkspace } from './scoring/ScoringWorkspace';"
);

code = code.replace(
  /setActiveView\('data'\)/g,
  "setActiveView('data')"
);

// We need to add the button for scoring and the view switch
const scoringButton = `
              <button 
                onClick={() => setActiveView('scoring')}
                className="w-full mt-2 py-3 px-4 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl flex items-center justify-between group transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                    <Database className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-slate-800">Scoring & Computation</h4>
                    <p className="text-[11px] text-slate-500">Define computation rules</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              </button>
`;

// Insert the button after the data button
code = code.replace(
  /<button \n\s*onClick=\{\(\) => setActiveView\('data'\)\}.*?<\/button>/s,
  match => match + scoringButton
);

const scoringView = `
          {activeView === 'scoring' && (
            <ScoringWorkspace
              projectId={project.id}
              onBack={() => setActiveView('overview')}
              currentUser={currentUser}
              triggerNotification={triggerNotification}
            />
          )}
`;

code = code.replace(
  /(<DataWorkspace.*?\/>\n\s*\}?\)?)/s,
  match => match + "\n" + scoringView
);

fs.writeFileSync('src/features/research/ProjectDashboard.tsx', code);
console.log("ProjectDashboard patched.");
