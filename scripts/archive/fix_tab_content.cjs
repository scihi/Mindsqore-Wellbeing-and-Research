const fs = require('fs');
let code = fs.readFileSync('src/features/research/ProjectDashboard.tsx', 'utf8');

const scoringView = `
        {tab === 'scoring' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full -m-8">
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
console.log("Tab view injected.");
