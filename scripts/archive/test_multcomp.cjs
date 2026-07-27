const { adjustPValues } = await import('./dist/server.cjs').catch(() => ({}));
// Actually we can just run this logic directly or import from src

const pValues = [0.01, 0.04, 0.03, 0.005];
// Expected Bonferroni (k=4): [0.04, 0.16, 0.12, 0.02]
// Expected Holm:
// Sort: 0.005, 0.01, 0.03, 0.04
// i=0 (0.005): 0.005 * 4 = 0.02. Max = 0.02
// i=1 (0.01): 0.01 * 3 = 0.03. Max = 0.03
// i=2 (0.03): 0.03 * 2 = 0.06. Max = 0.06
// i=3 (0.04): 0.04 * 1 = 0.04. Max = 0.06 (because currentMax=0.06)
// Expected Holm order: [0.03, 0.06, 0.06, 0.02]

function adj(pValues, method) {
  if (method === "none") return [...pValues];
  if (method === "bonferroni") {
    const k = pValues.length;
    return pValues.map(p => Math.min(1.0, p * k));
  }
  if (method === "holm") {
    const k = pValues.length;
    const sortedIndices = pValues.map((p, i) => i).sort((a, b) => pValues[a] - pValues[b]);
    const adjusted = new Array(k);
    let currentMax = 0;
    for (let i = 0; i < k; i++) {
      const origIdx = sortedIndices[i];
      const p = pValues[origIdx];
      const adj = Math.min(1.0, p * (k - i));
      currentMax = Math.max(currentMax, adj);
      adjusted[origIdx] = currentMax;
    }
    return adjusted;
  }
}

console.log("Bonferroni:", adj(pValues, "bonferroni"));
console.log("Holm:", adj(pValues, "holm"));
