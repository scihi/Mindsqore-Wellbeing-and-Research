const fs = require('fs');
let content = fs.readFileSync('src/types.ts', 'utf-8');
content = content.replace("export type PortalContext = 'client' | 'research' | 'control';", "export type PortalContext = 'client' | 'research' | 'control' | 'organization' | 'reviewer';");
content = content.replace("portals?: PortalContext[];", "portals: PortalContext[];");
fs.writeFileSync('src/types.ts', content);
