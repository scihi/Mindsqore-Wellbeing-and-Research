const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Fix d.outputs etc.
code = code.replace(/JSON\.parse\(d\./g, 'JSON.parse((d as any).');
code = code.replace(/JSON\.parse\(dataset\./g, 'JSON.parse((dataset as any).');
code = code.replace(/JSON\.parse\(r\./g, 'JSON.parse((r as any).');

// Fix `val` as index
code = code.replace(/responseCoding\[varId\]\[val\]/g, 'responseCoding[varId][val as string]');

// Fix max_v + 1
code = code.replace(/currentMax\.max_v/g, '(currentMax as any).max_v');

fs.writeFileSync('server.ts', code);
console.log("TypeScript errors patched in server.ts");
