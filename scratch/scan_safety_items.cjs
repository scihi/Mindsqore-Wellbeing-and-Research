const fs = require('fs');

const content = fs.readFileSync('src/services/database.ts', 'utf8');

// Match questionnaires in database.ts
const qRegex = /\{\s*id:\s*['"]([^'"]+)['"],\s*title:\s*['"]([^'"]+)['"][\s\S]*?questions:\s*\[([\s\S]*?)\]\s*,\s*subscales:/g;

const safetyKeywords = ['dead', 'die', 'death', 'suicid', 'harm', 'hurt', 'life', 'kill', 'end it', 'exist'];

let match;
let count = 0;
let flaggedCount = 0;

console.log("--- SEARCHING ALL QUESTIONNAIRES IN database.ts FOR SAFETY ITEMS ---");

while ((match = qRegex.exec(content)) !== null) {
  const qId = match[1];
  const qTitle = match[2];
  const questionsBlock = match[3];

  const itemRegex = /\{\s*id:\s*['"]([^'"]+)['"],\s*text:\s*['"]([^'"]+)['"]/g;
  let itemMatch;
  while ((itemMatch = itemRegex.exec(questionsBlock)) !== null) {
    count++;
    const itemId = itemMatch[1];
    const itemText = itemMatch[2];
    const lowerText = itemText.toLowerCase();

    // Check keywords
    const matchesKeyword = safetyKeywords.some(kw => lowerText.includes(kw));
    if (matchesKeyword) {
      console.log(`[FLAG CANDIDATE] Instrument: ${qId} (${qTitle}) | Item: ${itemId} | Text: "${itemText}"`);
      flaggedCount++;
    }
  }
}

console.log(`\nScanned ${count} total items across all questionnaires. Found ${flaggedCount} potential safety matches.`);
