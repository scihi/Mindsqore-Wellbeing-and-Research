const fs = require('fs');
let content = fs.readFileSync('src/services/database.ts', 'utf-8');

const target = `  {
    id: 'u-demo-client',`;
const replacement = `  {
    id: 'u-demo-client',
    portals: ['client'],`;

content = content.replace(target, replacement);
fs.writeFileSync('src/services/database.ts', content);
console.log('Fixed database.ts');
