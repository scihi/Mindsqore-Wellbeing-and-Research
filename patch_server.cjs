const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

if (!code.includes('publicResearchRouter')) {
  code = code.replace(
    /import \{ analysisRouter \} from "\.\/src\/server\/routes\/analysis\.ts";/m,
    'import { analysisRouter } from "./src/server/routes/analysis.ts";\\nimport { publicResearchRouter } from "./src/server/routes/publicResearch.ts";'
  );
  code = code.replace(
    /app\.use\("\/api\/research", analysisRouter\);/m,
    'app.use("/api/research", analysisRouter);\\napp.use("/api/public", publicResearchRouter);'
  );
  fs.writeFileSync('server.ts', code);
}
