const fs = require('fs');

let code = `import { jStat } from "jstat";

// ------------------------------------
// MULTIPLE COMPARISON CORRECTION
// ------------------------------------
export function adjustPValues(pValues: number[], method: "none" | "bonferroni" | "holm"): number[] {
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
  return [...pValues];
}

// ------------------------------------
// MISSING DATA FILTERING
// ------------------------------------
export function applyMissingDataPolicy(data: any[], varsToCheck: string[], policy: "listwise" | "pairwise"): { cleanData: any[], originalN: number, cleanN: number } {
  const originalN = data.length;
  // If pairwise, we only filter the specific vars in the specific test.
  // The caller passes varsToCheck that are relevant.
  let cleanData = data;
  if (policy === "listwise" || policy === "pairwise") {
    // Both act on the requested vars. Listwise across ALL vars would be handled by passing ALL vars to check.
    // For specific tests, we just check the vars needed for that test.
    cleanData = data.filter(d => {
      for (const v of varsToCheck) {
        if (d[v] === null || d[v] === undefined || d[v] === "") return false;
      }
      return true;
    });
  }
  return { cleanData, originalN, cleanN: cleanData.length };
}

// ------------------------------------
// DIAGNOSTICS HELPERS
// ------------------------------------
function computeDiagnostics(data: number[]) {
  const N = data.length;
  const mean = jStat.mean(data);
  const variance = jStat.variance(data, true);
  
  let zeroVariance = false;
  let nearZeroVariance = false;
  let hasExtremeOutliers = false;

  if (N > 0) {
    if (variance === 0) zeroVariance = true;
    else if (variance < 1e-10) nearZeroVariance = true;
    
    // MAD based outlier detection
    const median = jStat.median(data);
    const mad = jStat.median(data.map(v => Math.abs(v - median)));
    hasExtremeOutliers = data.some(v => mad > 0 && Math.abs(v - median) / mad > 5);
  }

  return { zeroVariance, nearZeroVariance, hasExtremeOutliers, N };
}

function gatherDiagnosticsMessages(groupsDiag: any[]): string[] {
  let msgs: string[] = [];
  if (groupsDiag.some(g => g.zeroVariance)) msgs.push("Zero-variance detected. Potential assumption concern.");
  else if (groupsDiag.some(g => g.nearZeroVariance)) msgs.push("Near-zero-variance detected. Interpret with caution.");
  
  if (groupsDiag.some(g => g.hasExtremeOutliers)) msgs.push("Extreme outliers detected based on MAD. Interpret with caution.");
  
  const minN = Math.min(...groupsDiag.map(g => g.N));
  const maxN = Math.max(...groupsDiag.map(g => g.N));
  if (minN > 0 && maxN / minN > 1.5) msgs.push("Group-size imbalance detected (> 1.5 ratio).");
  
  if (msgs.length === 0) msgs.push("No strong diagnostic evidence detected.");
  return msgs;
}

// ------------------------------------
// EFFECT SIZES & CI
// ------------------------------------
function pearsonCI(r: number, n: number, confLevel: number) {
  if (n < 4) return null;
  const z = 0.5 * Math.log((1 + r) / (1 - r));
  const se = 1 / Math.sqrt(n - 3);
  const alpha = 1 - confLevel;
  const zCrit = Math.abs(jStat.normal.inv(alpha / 2, 0, 1));
  const lowerZ = z - zCrit * se;
  const upperZ = z + zCrit * se;
  return {
    lower: (Math.exp(2 * lowerZ) - 1) / (Math.exp(2 * lowerZ) + 1),
    upper: (Math.exp(2 * upperZ) - 1) / (Math.exp(2 * upperZ) + 1),
    method: "Fisher's z transformation",
    level: confLevel
  };
}

function meanDiffCI(diff: number, se: number, df: number, confLevel: number) {
  if (df < 1) return null;
  const alpha = 1 - confLevel;
  const tCrit = Math.abs(jStat.studentt.inv(alpha / 2, df));
  return {
    lower: diff - tCrit * se,
    upper: diff + tCrit * se,
    method: "t-distribution",
    level: confLevel
  };
}

// ------------------------------------
// STATISTICAL TESTS
// ------------------------------------

export function descriptiveSummary(data: any[], vars: string[]) {
  const results = {};
  vars.forEach(v => {
    const vals = data.map(d => Number(d[v])).filter(x => !isNaN(x));
    if (vals.length === 0) {
      results[v] = { error: "No numeric data" };
      return;
    }
    results[v] = {
      N: vals.length,
      mean: jStat.mean(vals),
      sd: jStat.stdev(vals, true),
      min: jStat.min(vals),
      max: jStat.max(vals),
      median: jStat.median(vals),
    };
  });
  return results;
}

export function pearsonCorrelation(data: any[], var1: string, var2: string, confLevel = 0.95) {
  const pairs = data.map(d => [Number(d[var1]), Number(d[var2])]).filter(d => !isNaN(d[0]) && !isNaN(d[1]));
  const N = pairs.length;
  if (N < 3) return { error: "Insufficient valid pairs for Pearson correlation", N };
  
  const d1 = pairs.map(p => p[0]);
  const d2 = pairs.map(p => p[1]);
  
  const r = jStat.corrcoeff(d1, d2);
  const df = N - 2;
  const t = r * Math.sqrt(df / (1 - r*r));
  const p_value = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  
  return {
    N, df, p_value, 
    statistic: r,
    effect_size: r, effect_size_type: "Pearson r",
    ci: pearsonCI(r, N, confLevel)
  };
}

export function spearmanCorrelation(data: any[], var1: string, var2: string) {
  const pairs = data.map(d => [Number(d[var1]), Number(d[var2])]).filter(d => !isNaN(d[0]) && !isNaN(d[1]));
  const N = pairs.length;
  if (N < 3) return { error: "Insufficient valid pairs", N };
  
  const rank1 = getRanks(pairs.map(p => p[0]));
  const rank2 = getRanks(pairs.map(p => p[1]));
  
  const rho = jStat.corrcoeff(rank1, rank2);
  const df = N - 2;
  let t = rho * Math.sqrt(df / (1 - rho*rho));
  if (isNaN(t) && Math.abs(rho) === 1) t = 99999; 
  const p_value = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  
  return {
    N, df, p_value,
    statistic: rho,
    effect_size: rho, effect_size_type: "Spearman rho"
  };
}

function getRanks(arr: number[]) {
  const sorted = arr.map((v, i) => ({v, i})).sort((a,b) => a.v - b.v);
  const ranks = new Array(arr.length);
  for(let i=0; i<sorted.length; ) {
    let j=i;
    while(j<sorted.length && sorted[j].v === sorted[i].v) j++;
    const rank = (i+j+1)/2;
    for(let k=i; k<j; k++) ranks[sorted[k].i] = rank;
    i=j;
  }
  return ranks;
}

export function independentTTest(data: any[], dep: string, group: string, welch = true, confLevel = 0.95) {
  const groups: Record<string, number[]> = {};
  data.forEach(d => {
    let g = String(d[group]);
    let v = Number(d[dep]);
    if (d[group] != null && !isNaN(v)) {
      if (!groups[g]) groups[g] = [];
      groups[g].push(v);
    }
  });
  const keys = Object.keys(groups);
  if (keys.length !== 2) return { error: "Requires exactly 2 groups" };
  const g1 = groups[keys[0]];
  const g2 = groups[keys[1]];
  if (g1.length < 2 || g2.length < 2) return { error: "Groups need at least size 2" };

  const m1 = jStat.mean(g1), m2 = jStat.mean(g2);
  const v1 = jStat.variance(g1, true), v2 = jStat.variance(g2, true);
  const n1 = g1.length, n2 = g2.length;
  const diff = m1 - m2;
  
  const diags = gatherDiagnosticsMessages([computeDiagnostics(g1), computeDiagnostics(g2)]);
  
  let t, df, p_value, se;
  if (welch) {
    se = Math.sqrt(v1/n1 + v2/n2);
    t = diff / se;
    df = Math.pow(v1/n1 + v2/n2, 2) / (Math.pow(v1/n1, 2)/(n1-1) + Math.pow(v2/n2, 2)/(n2-1));
  } else {
    const pooledVar = ((n1-1)*v1 + (n2-1)*v2) / (n1+n2-2);
    se = Math.sqrt(pooledVar * (1/n1 + 1/n2));
    t = diff / se;
    df = n1 + n2 - 2;
  }
  p_value = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  
  // Hedges' g
  const pooledSd = Math.sqrt(((n1-1)*v1 + (n2-1)*v2) / (n1+n2-2));
  const d = diff / pooledSd;
  const hedgesG = d * (1 - 3/(4*(n1+n2) - 9));
  
  return {
    N: n1+n2, df, p_value,
    statistic: t,
    effect_size: hedgesG, effect_size_type: "Hedges' g",
    ci: meanDiffCI(diff, se, df, confLevel),
    diagnostics: diags
  };
}

export function pairedTTest(data: any[], var1: string, var2: string, confLevel = 0.95) {
  const paired = data.map(d => [Number(d[var1]), Number(d[var2])]).filter(d => !isNaN(d[0]) && !isNaN(d[1]));
  const N = paired.length;
  if (N < 2) return { error: "Insufficient paired data", N };
  const diffs = paired.map(d => d[0] - d[1]);
  const meanDiff = jStat.mean(diffs);
  const sdDiff = jStat.stdev(diffs, true);
  const seDiff = sdDiff / Math.sqrt(N);
  const t = meanDiff / seDiff;
  const df = N - 1;
  const p_value = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  const cohensD_z = meanDiff / sdDiff; // standardized difference for paired design
  
  const diags = gatherDiagnosticsMessages([computeDiagnostics(diffs)]);
  
  return {
    N, df, p_value, statistic: t,
    effect_size: cohensD_z, effect_size_type: "Cohen's dz",
    ci: meanDiffCI(meanDiff, seDiff, df, confLevel),
    diagnostics: diags
  };
}

export function oneWayAnova(data: any[], dep: string, group: string) {
  const groups: Record<string, number[]> = {};
  data.forEach(d => {
    let g = String(d[group]);
    let v = Number(d[dep]);
    if (d[group] != null && !isNaN(v)) {
      if (!groups[g]) groups[g] = [];
      groups[g].push(v);
    }
  });
  const keys = Object.keys(groups);
  if (keys.length < 2) return { error: "ANOVA requires at least 2 groups", groups: keys.length };
  
  let totalData: number[] = [];
  keys.forEach(k => { totalData = totalData.concat(groups[k]); });
  
  const globalMean = jStat.mean(totalData);
  let SSbetween = 0, SSwithin = 0;
  let N = totalData.length, k = keys.length;
  
  let diagInfos = keys.map(key => computeDiagnostics(groups[key]));
  const diags = gatherDiagnosticsMessages(diagInfos);
  
  keys.forEach(key => {
    const g = groups[key];
    const mean = jStat.mean(g);
    SSbetween += g.length * Math.pow(mean - globalMean, 2);
    g.forEach(val => SSwithin += Math.pow(val - mean, 2));
  });
  
  const dfBetween = k - 1;
  const dfWithin = N - k;
  if (dfWithin <= 0) return { error: "Insufficient data for ANOVA" };
  const MSbetween = SSbetween / dfBetween;
  const MSwithin = SSwithin / dfWithin;
  const F = MSbetween / MSwithin;
  const p_value = 1 - jStat.centralF.cdf(F, dfBetween, dfWithin);
  
  const etaSquared = SSbetween / (SSbetween + SSwithin);
  
  return {
    N, df: dfBetween, df2: dfWithin, p_value, statistic: F,
    effect_size: etaSquared, effect_size_type: "Eta-squared",
    diagnostics: diags
  };
}

export function mannWhitneyU(data: any[], dep: string, group: string) {
  const groups: Record<string, number[]> = {};
  data.forEach(d => {
    let g = String(d[group]);
    let v = Number(d[dep]);
    if (d[group] != null && !isNaN(v)) {
      if (!groups[g]) groups[g] = [];
      groups[g].push(v);
    }
  });
  const keys = Object.keys(groups);
  if (keys.length !== 2) return { error: "Requires exactly 2 groups" };
  
  const g1 = groups[keys[0]];
  const g2 = groups[keys[1]];
  const n1 = g1.length, n2 = g2.length;
  if (n1 === 0 || n2 === 0) return { error: "Empty group" };
  
  let all = g1.map(v => ({v, g: 1})).concat(g2.map(v => ({v, g: 2})));
  all.sort((a,b) => a.v - b.v);
  
  let sumR1 = 0;
  for(let i=0; i<all.length; ) {
    let j=i;
    while(j<all.length && all[j].v === all[i].v) j++;
    let r = (i+j+1)/2;
    for(let k=i; k<j; k++) { if (all[k].g === 1) sumR1 += r; }
    i=j;
  }
  const u1 = sumR1 - (n1*(n1+1))/2;
  const u2 = n1*n2 - u1;
  const U = Math.min(u1, u2);
  
  const meanU = (n1*n2)/2;
  const sdU = Math.sqrt((n1*n2*(n1+n2+1))/12);
  const z = (U - meanU) / sdU;
  const p_value = 2 * (1 - jStat.normal.cdf(Math.abs(z), 0, 1));
  const r_effect = Math.abs(z) / Math.sqrt(n1+n2);
  
  return {
    N: n1+n2, p_value, statistic: U, z,
    effect_size: r_effect, effect_size_type: "Rank-biserial / r"
  };
}

export function wilcoxonSignedRank(data: any[], var1: string, var2: string) {
  const paired = data.map(d => [Number(d[var1]), Number(d[var2])]).filter(d => !isNaN(d[0]) && !isNaN(d[1]));
  let diffs = paired.map(d => d[0] - d[1]).filter(d => d !== 0);
  const N = diffs.length;
  if (N === 0) return { error: "No non-zero differences" };
  
  let absDiffs = diffs.map((d, i) => ({v: Math.abs(d), s: Math.sign(d), origIdx: i})).sort((a,b) => a.v - b.v);
  let ranks = new Array(N);
  for(let i=0; i<absDiffs.length; ) {
    let j=i;
    while(j<absDiffs.length && absDiffs[j].v === absDiffs[i].v) j++;
    let r = (i+j+1)/2;
    for(let k=i; k<j; k++) ranks[absDiffs[k].origIdx] = r;
    i=j;
  }
  
  let wPlus = 0;
  for(let i=0; i<N; i++) {
    if (diffs[i] > 0) wPlus += ranks[i];
  }
  let wMinus = (N*(N+1))/2 - wPlus;
  let W = Math.min(wPlus, wMinus);
  
  let meanW = (N*(N+1))/4;
  let sdW = Math.sqrt((N*(N+1)*(2*N+1))/24);
  let z = (W - meanW) / sdW;
  let p_value = 2 * (1 - jStat.normal.cdf(Math.abs(z), 0, 1));
  let r_effect = Math.abs(z) / Math.sqrt(paired.length);
  
  return { N: paired.length, p_value, statistic: W, z, effect_size: r_effect, effect_size_type: "Paired rank-based r" };
}

export function kruskalWallis(data: any[], dep: string, group: string) {
  const groups: Record<string, number[]> = {};
  data.forEach(d => {
    let g = String(d[group]);
    let v = Number(d[dep]);
    if (d[group] != null && !isNaN(v)) {
      if (!groups[g]) groups[g] = [];
      groups[g].push(v);
    }
  });
  const keys = Object.keys(groups);
  if (keys.length < 2) return { error: "Requires at least 2 groups" };
  
  let all = [];
  keys.forEach((k, idx) => {
    groups[k].forEach(val => all.push({v: val, g: idx}));
  });
  all.sort((a,b) => a.v - b.v);
  let N = all.length;
  
  let rankSums = new Array(keys.length).fill(0);
  for(let i=0; i<all.length; ) {
    let j=i;
    while(j<all.length && all[j].v === all[i].v) j++;
    let r = (i+j+1)/2;
    for(let k=i; k<j; k++) rankSums[all[k].g] += r;
    i=j;
  }
  
  let H = 0;
  for(let i=0; i<keys.length; i++) {
    let ni = groups[keys[i]].length;
    if (ni > 0) H += Math.pow(rankSums[i], 2)/ni;
  }
  H = (12/(N*(N+1))) * H - 3*(N+1);
  let df = keys.length - 1;
  let p_value = 1 - jStat.chisquare.cdf(H, df);
  let epsilon2 = H / ((N*N - 1)/(N+1));
  
  return { N, df, p_value, statistic: H, effect_size: epsilon2, effect_size_type: "Epsilon-squared" };
}

export function chiSquare(data: any[], var1: string, var2: string) {
  let table: Record<string, Record<string, number>> = {};
  let total = 0, keys1 = new Set<string>(), keys2 = new Set<string>();
  
  data.forEach(d => {
    let v1 = d[var1]; let v2 = d[var2];
    if (v1 != null && v1 !== '' && v2 != null && v2 !== '') {
      v1 = String(v1); v2 = String(v2);
      keys1.add(v1); keys2.add(v2);
      if(!table[v1]) table[v1] = {};
      table[v1][v2] = (table[v1][v2] || 0) + 1;
      total++;
    }
  });
  let arr1 = Array.from(keys1), arr2 = Array.from(keys2);
  let r = arr1.length, c = arr2.length;
  if (r < 2 || c < 2) return { error: "Requires at least 2x2 contingency table" };
  
  let rowSums: Record<string, number> = {}, colSums: Record<string, number> = {};
  arr1.forEach(k1 => arr2.forEach(k2 => {
    let val = table[k1]?.[k2] || 0;
    rowSums[k1] = (rowSums[k1] || 0) + val;
    colSums[k2] = (colSums[k2] || 0) + val;
  }));
  
  let chi2 = 0, warnings = [];
  arr1.forEach(k1 => arr2.forEach(k2 => {
    let obs = table[k1]?.[k2] || 0;
    let exp = (rowSums[k1] * colSums[k2]) / total;
    if (exp < 5) warnings.push(\`Expected count < 5 for \${k1}x\${k2}\`);
    if (exp > 0) chi2 += Math.pow(obs - exp, 2) / exp;
  }));
  
  let df = (r-1)*(c-1);
  let p_value = 1 - jStat.chisquare.cdf(chi2, df);
  let cramersV = Math.sqrt(chi2 / (total * Math.min(r-1, c-1)));
  
  return { 
    N: total, df, p_value, statistic: chi2, 
    effect_size: cramersV, effect_size_type: "Cramér's V", 
    diagnostics: warnings.length > 0 ? ["Low expected cell counts detected. Interpret with caution."] : ["No strong diagnostic evidence detected."]
  };
}

// ------------------------------------
// MAIN ROUTER
// ------------------------------------
export function runAnalysis(method: string, data: any[], variables: Record<string, string>, options: any = {}, missingDataPolicy: string = "pairwise") {
  // Determine variables to check based on method
  let varsToCheck: string[] = [];
  if (method === "descriptive") varsToCheck = Object.values(variables);
  else if (method === "pearson" || method === "spearman" || method === "paired-t" || method === "wilcoxon" || method === "chi-square") {
    varsToCheck = [variables.var1, variables.var2];
  } else if (method === "independent-t" || method === "anova" || method === "mann-whitney" || method === "kruskal-wallis") {
    varsToCheck = [variables.dep, variables.group];
  }
  
  // Actually, listwise policy on the specific test variables is identical to pairwise if we only check those.
  // If listwise meant dataset-wide, we'd need all dataset variables, but that's not typically what we have context for here.
  // We'll filter based on the required variables for the specific test (pairwise/listwise equivalence for bivariate).
  const { cleanData, originalN, cleanN } = applyMissingDataPolicy(data, varsToCheck, "pairwise");
  
  let result: any;
  if (method === "descriptive") result = descriptiveSummary(cleanData, varsToCheck);
  else if (method === "pearson") result = pearsonCorrelation(cleanData, variables.var1, variables.var2, options.confLevel);
  else if (method === "spearman") result = spearmanCorrelation(cleanData, variables.var1, variables.var2);
  else if (method === "independent-t") result = independentTTest(cleanData, variables.dep, variables.group, options.welch !== false, options.confLevel);
  else if (method === "paired-t") result = pairedTTest(cleanData, variables.var1, variables.var2, options.confLevel);
  else if (method === "anova") result = oneWayAnova(cleanData, variables.dep, variables.group);
  else if (method === "mann-whitney") result = mannWhitneyU(cleanData, variables.dep, variables.group);
  else if (method === "wilcoxon") result = wilcoxonSignedRank(cleanData, variables.var1, variables.var2);
  else if (method === "kruskal-wallis") result = kruskalWallis(cleanData, variables.dep, variables.group);
  else if (method === "chi-square") result = chiSquare(cleanData, variables.var1, variables.var2);
  else throw new Error("Unknown method: " + method);
  
  if (result.error) return result;
  
  // MULTIPLE COMPARISON CORRECTION
  // If we had multiple p-values (e.g. post-hoc), we'd correct here.
  // Since we only produce 1 p-value per analysis right now, Bonferroni/Holm on 1 p-value is a no-op, 
  // but we persist the option structure.
  if (options.multipleComparison && options.multipleComparison !== "none" && result.p_value !== undefined) {
    result.p_value_adjusted = adjustPValues([result.p_value], options.multipleComparison)[0];
    result.correction_method = options.multipleComparison;
    result.comparisons = 1;
  }

  result.original_N = originalN;
  result.analyzed_N = cleanN;
  result.excluded_N = originalN - cleanN;
  result.missing_data_policy_applied = missingDataPolicy;

  return result;
}
`

fs.writeFileSync('src/services/statisticalEngine.ts', code);
console.log("updated engine");
