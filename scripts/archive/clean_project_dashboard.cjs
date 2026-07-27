const fs = require('fs');
let code = fs.readFileSync('src/features/research/ProjectDashboard.tsx', 'utf8');

// Strip ALL `{tab === 'scoring' && ...}` blocks.
const scoringBlockRegex = /\{\s*tab === 'scoring' && \(\s*<motion\.div[\s\S]*?<\/motion\.div>\s*\)\s*\}/g;
code = code.replace(scoringBlockRegex, '');

// Also strip stray `)}` that might have been left over from my regex
code = code.replace(/<\/motion\.div>\n\s*\)\}\n\s*\)\}/g, '</motion.div>\n        )}');

fs.writeFileSync('src/features/research/ProjectDashboard.tsx', code);
console.log("Cleaned");
