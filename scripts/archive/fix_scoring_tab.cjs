const fs = require('fs');
let code = fs.readFileSync('src/features/research/ProjectDashboard.tsx', 'utf8');

const scoringView = `
        {tab === 'scoring' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full -mx-8 -my-8 bg-slate-50 flex flex-col min-h-screen">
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
  /(\{\s*tab === 'data_workspace' && \(\s*<motion\.div.*?<DataWorkspace[\s\S]*?<\/motion\.div>\s*\)\s*\})/,
  match => match + "\n" + scoringView
);

fs.writeFileSync('src/features/research/ProjectDashboard.tsx', code);
console.log("Scoring tab injected.");
