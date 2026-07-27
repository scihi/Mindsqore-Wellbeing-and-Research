const fs = require('fs');
let content = fs.readFileSync('src/features/research/builder/PublicationWorkspace.tsx', 'utf8');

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

         {/* RESPONSE AMENDMENT PANEL MODAL */}`;

content = content.replace("         {/* RESPONSE AMENDMENT PANEL MODAL */}", aiTabContent);
fs.writeFileSync('src/features/research/builder/PublicationWorkspace.tsx', content);
