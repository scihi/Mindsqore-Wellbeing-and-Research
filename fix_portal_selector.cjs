const fs = require('fs');
let content = fs.readFileSync('src/components/PortalSelector.tsx', 'utf-8');
content = content.replace(
  "const active = contexts.find(c => c.id === activeContext) || contexts[0];",
  "const active = contexts.find(c => c.id === activeContext) || contexts[0];\n  if (!active) return null;"
);
fs.writeFileSync('src/components/PortalSelector.tsx', content);
