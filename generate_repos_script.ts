import { Project, SyntaxKind, CallExpression } from "ts-morph";
import * as fs from "fs";
import * as path from "path";

const project = new Project();
project.addSourceFilesAtPaths("src/server/**/*.ts");
project.addSourceFilesAtPaths("server.ts");

const repos = new Map<string, { methods: Map<string, { sql: string, isTemplate: boolean, action: string, argCount: number, body: string }> }>();

function getDomain(filePath: string): string {
    const f = filePath.toLowerCase();
    if (f.includes('auth')) return 'Users';
    if (f.includes('projects') || f.includes('workspaces')) return 'Projects';
    if (f.includes('publications') || f.includes('publicresearch')) return 'Publications';
    if (f.includes('participants')) return 'Responses';
    if (f.includes('datasets') || f.includes('getjoineddata')) return 'Datasets';
    if (f.includes('scoring')) return 'Scoring';
    if (f.includes('psychometric')) return 'Psychometrics';
    if (f.includes('modeling')) return 'Regression';
    if (f.includes('efa')) return 'EFA';
    if (f.includes('export')) return 'ExportHistory';
    if (f.includes('analysis')) return 'Analysis';
    if (f.includes('instruments')) return 'Instruments';
    if (f.includes('dashboards')) return 'Dashboards';
    if (f.includes('engine') || f.includes('pipeline')) return 'Engine';
    return 'General';
}

function getBaseName(sql: string, action: string): string {
    let name = "";
    const fromMatch = sql.match(/FROM\s+([a-zA-Z0-9_\$]+)/i);
    const intoMatch = sql.match(/INTO\s+([a-zA-Z0-9_\$]+)/i);
    const updateMatch = sql.match(/UPDATE\s+([a-zA-Z0-9_\$]+)/i);
    const deleteMatch = sql.match(/DELETE\s+FROM\s+([a-zA-Z0-9_\$]+)/i);

    let table = "";
    if (fromMatch) table = fromMatch[1];
    else if (intoMatch) table = intoMatch[1];
    else if (updateMatch) table = updateMatch[1];
    else if (deleteMatch) table = deleteMatch[1];
    
    // remove ${} from table if any
    table = table.replace(/[^a-zA-Z0-9_]/g, '');

    let where = "";
    const whereMatch = sql.match(/WHERE\s+([a-zA-Z0-9_]+)\s*[=<>]/i);
    if (whereMatch) where = whereMatch[1];

    if (sql.trim().toUpperCase().startsWith("SELECT")) {
        name = (action === 'get' ? 'get_' : 'find_') + table + (where ? '_by_' + where : '');
    } else if (sql.trim().toUpperCase().startsWith("INSERT")) {
        name = 'create_' + table;
    } else if (sql.trim().toUpperCase().startsWith("UPDATE")) {
        name = 'update_' + table + (where ? '_by_' + where : '');
    } else if (sql.trim().toUpperCase().startsWith("DELETE")) {
        name = 'delete_' + table + (where ? '_by_' + where : '');
    } else {
        name = action + '_query';
    }
    
    if (sql.includes('COUNT(')) name = 'count_' + table;
    if (sql.includes('MAX(')) name = 'get_max_' + table;

    const finalName = name.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').toLowerCase().replace(/_([a-z])/g, (g) => g[1].toUpperCase());
    return finalName || "query";
}

let callCounter = 0;

for (const sourceFile of project.getSourceFiles()) {
    if (sourceFile.getFilePath().includes("/db/")) continue;
    if (sourceFile.getFilePath().includes("/repositories/")) continue;
    
    const domain = getDomain(sourceFile.getFilePath());
    if (!repos.has(domain)) repos.set(domain, { methods: new Map() });
    const repo = repos.get(domain)!;

    let modified = false;

    const calls = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression);
    for (const callExpr of calls.reverse()) {
        const expr = callExpr.getExpression();
        if (expr.getKind() === SyntaxKind.PropertyAccessExpression) {
            const propAccess = expr.asKind(SyntaxKind.PropertyAccessExpression);
            if (propAccess && propAccess.getExpression().getText() === 'DatabaseAdapter') {
                const action = propAccess.getName();
                const args = callExpr.getArguments();
                if (args.length === 0) continue;

                const sqlArgNode = args[0];
                const sqlTextFull = sqlArgNode.getText(); // e.g. `"SELECT *"` or `\`SELECT ${var}\``
                let isTemplate = sqlArgNode.getKind() === SyntaxKind.TemplateExpression;
                
                let baseName = getBaseName(sqlTextFull, action);
                let methodName = baseName;
                let counter = 1;
                
                // create unique method name based on SQL (so identical queries share the method)
                let existingMethod = Array.from(repo.methods.entries()).find(([k, v]) => v.sql === sqlTextFull && v.action === action);
                
                if (existingMethod) {
                    methodName = existingMethod[0];
                } else {
                    while (repo.methods.has(methodName)) {
                        methodName = `${baseName}${counter++}`;
                    }
                    
                    // Create method body
                    let methodBody = "";
                    if (isTemplate) {
                         // we pass the sqlTextFull literally, so we need the caller to pass it as string, OR we can extract template vars.
                         // But extracting vars is hard. Let's just make the method take `sql: string` as the first param if it's dynamic.
                         // Actually, if we want to encapsulate it, we must put the template literal inside the repository!
                         // But if we put it inside the repository, the repository needs the local variables.
                         // Let's cheat slightly for template literals: the repository method takes the SQL string generated by the caller.
                         methodBody = `(sql: string, ...args: any[]) => DatabaseAdapter.${action}(sql, ...args)`;
                    } else {
                         methodBody = `(...args: any[]) => DatabaseAdapter.${action}(${sqlTextFull}, ...args)`;
                    }
                    
                    repo.methods.set(methodName, {
                        sql: sqlTextFull,
                        isTemplate,
                        action,
                        argCount: args.length - 1,
                        body: methodBody
                    });
                }
                
                // Replace call site
                if (repo.methods.get(methodName)!.isTemplate) {
                    callExpr.replaceWithText(`${domain}Repository.${methodName}(${args.map(a => a.getText()).join(', ')})`);
                } else {
                    const params = args.slice(1).map(a => a.getText());
                    callExpr.replaceWithText(`${domain}Repository.${methodName}(${params.join(', ')})`);
                }
                modified = true;
                callCounter++;
            }
        }
    }

    if (modified) {
        // Add import
        const repoName = `${domain}Repository`;
        const hasImport = sourceFile.getImportDeclarations().some(imp => imp.getNamedImports().some(n => n.getName() === repoName));
        if (!hasImport) {
            let relativePath = "../repositories/";
            if (sourceFile.getFilePath().endsWith("server.ts")) {
                relativePath = "./src/server/repositories/";
            } else if (sourceFile.getFilePath().includes("/engines/") || sourceFile.getFilePath().includes("/middleware/")) {
                relativePath = "../repositories/";
            }
            sourceFile.addImportDeclaration({
                namedImports: [repoName],
                moduleSpecifier: `${relativePath}${domain.toLowerCase()}.repository.ts` // note: omitting .ts in real code for cjs/esm, actually lets use .js or no extension. Wait, in this codebase they use .ts extension in imports.
            });
        }
        
        // Remove DatabaseAdapter import
        const dbAdapterImport = sourceFile.getImportDeclarations().find(imp => imp.getNamedImports().some(n => n.getName() === 'DatabaseAdapter'));
        if (dbAdapterImport) {
             const remaining = dbAdapterImport.getNamedImports().filter(n => n.getName() !== 'DatabaseAdapter');
             if (remaining.length === 0) dbAdapterImport.remove();
             else {
                 const adapterNode = dbAdapterImport.getNamedImports().find(n => n.getName() === 'DatabaseAdapter');
                 if (adapterNode) adapterNode.remove();
             }
        }
    }
}

project.saveSync();

// Generate repository files
if (!fs.existsSync("src/server/repositories")) {
    fs.mkdirSync("src/server/repositories", { recursive: true });
}

for (const [domain, repo] of repos.entries()) {
    let content = `import { DatabaseAdapter } from "../db/adapter.ts";\n\n`;
    content += `export const ${domain}Repository = {\n`;
    for (const [methodName, info] of repo.methods.entries()) {
        content += `  ${methodName}: ${info.body},\n`;
    }
    content += `};\n`;
    fs.writeFileSync(`src/server/repositories/${domain.toLowerCase()}.repository.ts`, content);
}

console.log(`Replaced ${callCounter} calls.`);
