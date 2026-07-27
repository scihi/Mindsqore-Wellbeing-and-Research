const fs = require('fs');
let content = fs.readFileSync('src/features/research/data/DataWorkspace.tsx', 'utf-8');
content = content.replace(/    <\/div>\n  \);\n}/, '    </div>\n    </div>\n  );\n}');
fs.writeFileSync('src/features/research/data/DataWorkspace.tsx', content);
