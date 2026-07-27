import { Project, SyntaxKind } from "ts-morph";

const project = new Project();
project.addSourceFilesAtPaths("src/server/**/*.ts");
project.addSourceFilesAtPaths("server.ts");

const sourceFiles = project.getSourceFiles();
console.log(`Found ${sourceFiles.length} source files.`);

let totalReplaced = 0;

for (const sourceFile of sourceFiles) {
  if (sourceFile.getFilePath().endsWith("adapter.ts") || sourceFile.getFilePath().endsWith("db.ts")) {
    continue;
  }
  
  let modified = false;

  // We want to find `db.prepare(X).<method>(Y)` and replace it with `DatabaseAdapter.<method>(X, Y)`.
  const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);
  
  // Iterate in reverse to avoid node invalidation
  for (const callExpr of callExpressions.reverse()) {
    const expr = callExpr.getExpression();
    if (expr.getKind() === SyntaxKind.PropertyAccessExpression) {
      const propAccess = expr.asKind(SyntaxKind.PropertyAccessExpression);
      if (propAccess) {
        const method = propAccess.getName();
        if (['get', 'all', 'run'].includes(method)) {
          const innerCall = propAccess.getExpression();
          if (innerCall.getKind() === SyntaxKind.CallExpression) {
            const innerCallExpr = innerCall.asKind(SyntaxKind.CallExpression);
            if (innerCallExpr) {
              const innerPropAccess = innerCallExpr.getExpression().asKind(SyntaxKind.PropertyAccessExpression);
              if (innerPropAccess && innerPropAccess.getName() === 'prepare' && innerPropAccess.getExpression().getText() === 'db') {
                const sqlArg = innerCallExpr.getArguments()[0]?.getText();
                const params = callExpr.getArguments().map(arg => arg.getText());
                
                if (sqlArg) {
                  const paramStr = params.length > 0 ? `, ${params.join(', ')}` : '';
                  callExpr.replaceWithText(`DatabaseAdapter.${method}(${sqlArg}${paramStr})`);
                  modified = true;
                  totalReplaced++;
                }
              }
            }
          }
        }
      }
    }
  }

  // Also replace db.exec(X) -> DatabaseAdapter.exec(X)
  const execCalls = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);
  for (const callExpr of execCalls.reverse()) {
    const expr = callExpr.getExpression();
    if (expr.getKind() === SyntaxKind.PropertyAccessExpression) {
      const propAccess = expr.asKind(SyntaxKind.PropertyAccessExpression);
      if (propAccess && propAccess.getName() === 'exec' && propAccess.getExpression().getText() === 'db') {
        const sqlArg = callExpr.getArguments()[0]?.getText();
        if (sqlArg) {
          callExpr.replaceWithText(`DatabaseAdapter.exec(${sqlArg})`);
          modified = true;
          totalReplaced++;
        }
      }
    }
  }

  if (modified) {
    const dbImport = sourceFile.getImportDeclarations().find(imp => imp.getModuleSpecifierValue().endsWith("db.ts") || imp.getModuleSpecifierValue().endsWith("db"));
    
    let relativePath = "../db/adapter.ts";
    if (sourceFile.getFilePath().endsWith("server.ts")) {
       relativePath = "./src/server/db/adapter.ts";
    } else if (sourceFile.getFilePath().includes("/routes/") || sourceFile.getFilePath().includes("/middleware/")) {
       relativePath = "../db/adapter.ts";
    }
    
    if (dbImport) {
      const importText = dbImport.getText();
      if (importText.includes('DatabaseSync')) {
         // keep it, just remove 'db'
         const namedImports = dbImport.getNamedImports();
         const dbNamed = namedImports.find(n => n.getName() === 'db');
         if (dbNamed) dbNamed.remove();
      } else {
         dbImport.remove();
      }
    }
    
    const hasAdapterImport = sourceFile.getImportDeclarations().some(imp => imp.getNamedImports().some(ni => ni.getName() === 'DatabaseAdapter'));
    if (!hasAdapterImport) {
      sourceFile.addImportDeclaration({
        namedImports: ["DatabaseAdapter"],
        moduleSpecifier: relativePath
      });
    }
  }
}

project.saveSync();
console.log(`Migration complete. Replaced ${totalReplaced} calls.`);
