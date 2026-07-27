const fs = require('fs');
let content = fs.readFileSync('src/features/research/builder/PublicationWorkspace.tsx', 'utf8');

content = content.replace("import { ExportButton } from '../ExportButton';", "import { ExportButton } from '../ExportButton';\nimport { AIAnalysisWorkspace } from '../ai/AIAnalysisWorkspace';");

content = content.replace("const [tab, setTab] = useState<'config' | 'validation' | 'links' | 'collection' | 'diagnostics'>('config');", "const [tab, setTab] = useState<'config' | 'validation' | 'links' | 'collection' | 'diagnostics' | 'ai_analysis'>('config');");

const tabButtons = `<button onClick={() => setTab('ai_analysis')} className={\`px-4 py-1.5 rounded-lg text-sm font-semibold transition \${tab === 'ai_analysis' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}\`}>AI Analysis</button>
        </div>`;
content = content.replace("</button>\n        </div>", "</button>\n          " + tabButtons);

const aiTabContent = `
         {tab === 'ai_analysis' && (
           <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex-1 overflow-y-auto">
             <AIAnalysisWorkspace 
               publicationId={publicationId} 
               publications={publications} 
               triggerNotification={triggerNotification} 
             />
           </motion.div>
         )}
      </main>
`;
content = content.replace("</main>", aiTabContent);

fs.writeFileSync('src/features/research/builder/PublicationWorkspace.tsx', content);
