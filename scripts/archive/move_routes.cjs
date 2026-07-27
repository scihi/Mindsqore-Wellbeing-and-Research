const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const markerStartStr = "STAGE 7A: STATISTICAL ANALYSIS CORE";
const idxStartRaw = code.indexOf(markerStartStr);

if (idxStartRaw !== -1) {
  // Find start of line
  const idxStart = code.lastIndexOf("// ===", idxStartRaw);
  const endStr = "app.listen(PORT, \"0.0.0.0\"";
  const endIdx = code.indexOf(endStr, idxStart);
  
  if (idxStart !== -1 && endIdx !== -1) {
    const extracted = code.substring(idxStart, endIdx);
    code = code.substring(0, idxStart) + code.substring(endIdx);
    
    // insert before async function startServer
    const funcStart = code.indexOf("async function startServer() {");
    code = code.substring(0, funcStart) + extracted + "\n" + code.substring(funcStart);
    fs.writeFileSync('server.ts', code);
    console.log("Moved routes successfully.");
  }
}
