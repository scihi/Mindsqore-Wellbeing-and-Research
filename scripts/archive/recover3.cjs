const fs = require('fs');
const map = JSON.parse(fs.readFileSync('dist/server.cjs.map', 'utf8'));
const index = map.sources.indexOf('../server.ts');
if (index !== -1) {
    if (map.sourcesContent && map.sourcesContent[index]) {
        fs.writeFileSync('server.ts.recovered', map.sourcesContent[index]);
        console.log("Recovered server.ts to server.ts.recovered");
    } else {
        console.log("No sourcesContent available");
    }
} else {
    console.log("Could not find server.ts");
}
