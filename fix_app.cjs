const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `            {currentUser && (currentUser.researcherProfile || currentUser.role === 'administrator') && (
              <button onClick={() => navigateTo('research_hub')} className={\`transition font-semibold text-sm \${currentView === 'research_hub' ? 'text-purple-600 font-bold' : 'text-slate-600 hover:text-slate-900'}\`}>
                Research Workshop
              </button>
            )}`;
const replacement = `            {currentUser && (currentUser.researcherProfile || currentUser.role === 'administrator') && (
              <button onClick={() => navigateTo('research_hub')} className={\`transition font-semibold text-sm \${currentView === 'research_hub' ? 'text-purple-600 font-bold' : 'text-slate-600 hover:text-slate-900'}\`}>
                Research Workshop
              </button>
            )}
            {currentUser && !currentUser.portals?.includes('research') && (
              <button onClick={() => navigateTo('become_researcher')} className={\`transition font-semibold text-sm \${currentView === 'become_researcher' ? 'text-purple-600 font-bold' : 'text-slate-600 hover:text-slate-900'} flex items-center gap-1\`}>
                <BookOpen className="w-4 h-4" />
                Become a Researcher
              </button>
            )}`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Successfully updated App.tsx CTA');
} else {
  console.log('Could not find target in App.tsx');
}
