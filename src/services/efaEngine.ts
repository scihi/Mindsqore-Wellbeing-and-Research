import jStat from "jstat";

export interface EfaItemConfig {
  variableName: string;
  itemLabel: string;
  reverse: boolean;
  min?: number;
  max?: number;
}

export interface EfaEngineResult {
  originalN: number;
  analyzedN: number;
  excludedN: number;
  items: string[];
  correlationMatrix: (number | null)[][];
  eigenvalues: number[];
  kmo: {
    overall: number | null;
    items: Record<string, number | null>;
  };
  bartlett: {
    chiSquare: number | null;
    df: number;
    pValue: number | null;
  };
  parallelAnalysis: {
    randomEigenvalues: number[];
  };
  loadings: number[][]; // items x factors
  rotatedLoadings: number[][]; // items x factors
  factorCorrelations: number[][]; // factors x factors
  communalities: Record<string, number>;
  factorVariance: {
    factorIndex: number;
    ssLoadings: number;
    varianceProportion: number;
    cumulativeVarianceProportion: number;
  }[];
  kaiserRecommended: number;
  parallelAnalysisRecommended: number;
  diagnostics: string[];
  warnings: string[];
  isSyntheticData: boolean;
  imputedPairCount: number;
}

// Seedable pseudo-random helper for deterministic Parallel Analysis
function seedRandom(seed: number) {
  return function() {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Matrix transposition
function transpose(A: number[][]): number[][] {
  const r = A.length;
  if (r === 0) return [];
  const c = A[0].length;
  const B = Array.from({ length: c }, () => new Array(r).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      B[j][i] = A[i][j];
    }
  }
  return B;
}

// Matrix multiplication
function multiply(A: number[][], B: number[][]): number[][] {
  const rA = A.length;
  const cA = A[0].length;
  const cB = B[0].length;
  const C = Array.from({ length: rA }, () => new Array(cB).fill(0));
  for (let i = 0; i < rA; i++) {
    for (let j = 0; j < cB; j++) {
      let sum = 0;
      for (let k = 0; k < cA; k++) {
        sum += A[i][k] * B[k][j];
      }
      C[i][j] = sum;
    }
  }
  return C;
}

// Invert matrix using Gauss-Jordan elimination with partial pivoting
function invertMatrix(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  const aug: number[][] = [];
  for (let i = 0; i < n; i++) {
    aug[i] = matrix[i].map(v => Number.isFinite(v) ? v : 0);
    for (let j = 0; j < n; j++) {
      aug[i].push(i === j ? 1 : 0);
    }
  }

  for (let i = 0; i < n; i++) {
    checkAnalysisTimeout();
    let pivotRow = i;
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(aug[j][i]) > Math.abs(aug[pivotRow][i]) || !Number.isFinite(aug[pivotRow][i])) {
        pivotRow = j;
      }
    }

    if (!Number.isFinite(aug[pivotRow][i]) || Math.abs(aug[pivotRow][i]) < 1e-12) {
      return null; // Singular or ill-conditioned matrix
    }

    if (pivotRow !== i) {
      const temp = aug[i];
      aug[i] = aug[pivotRow];
      aug[pivotRow] = temp;
    }

    const pivot = aug[i][i];
    for (let j = i; j < 2 * n; j++) {
      aug[i][j] /= pivot;
    }

    for (let j = 0; j < n; j++) {
      if (j !== i) {
        const factor = aug[j][i];
        for (let k = i; k < 2 * n; k++) {
          aug[j][k] -= factor * aug[i][k];
        }
      }
    }
  }

  const inv: number[][] = [];
  for (let i = 0; i < n; i++) {
    inv[i] = aug[i].slice(n);
  }
  return inv;
}

// Compute determinant using Gaussian elimination with row swaps
function computeDeterminant(matrix: number[][]): number {
  const n = matrix.length;
  const copy = matrix.map(row => row.map(v => Number.isFinite(v) ? v : 0));
  let det = 1;
  let swaps = 0;

  for (let i = 0; i < n; i++) {
    checkAnalysisTimeout();
    let pivotRow = i;
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(copy[j][i]) > Math.abs(copy[pivotRow][i])) {
        pivotRow = j;
      }
    }

    if (Math.abs(copy[pivotRow][i]) < 1e-12) {
      return 0; // Singular matrix
    }

    if (pivotRow !== i) {
      const temp = copy[i];
      copy[i] = copy[pivotRow];
      copy[pivotRow] = temp;
      swaps++;
    }

    const pivot = copy[i][i];
    det *= pivot;

    for (let j = i + 1; j < n; j++) {
      const factor = copy[j][i] / pivot;
      for (let k = i; k < n; k++) {
        copy[j][k] -= factor * copy[i][k];
      }
    }
  }

  if (swaps % 2 === 1) {
    det = -det;
  }
  return det;
}

// Jacobi Symmetric Eigenvalue algorithm
interface EigenResult {
  eigenvalues: number[];
  eigenvectors: number[][]; // columns are eigenvectors
}

let analysisStartTime = 0;
const ANALYSIS_TIMEOUT_MS = 5000;

function checkAnalysisTimeout() {
  if (analysisStartTime > 0 && Date.now() - analysisStartTime > ANALYSIS_TIMEOUT_MS) {
    throw new Error("EFA computation timed out due to slow convergence or extremely large dataset.");
  }
}

function sanitizeFinite(val: any): any {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : null;
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeFinite);
  }
  if (val !== null && typeof val === "object") {
    const cleaned: Record<string, any> = {};
    for (const key of Object.keys(val)) {
      cleaned[key] = sanitizeFinite(val[key]);
    }
    return cleaned;
  }
  return val;
}

function jacobiEigen(matrix: number[][], maxIterations = 150, tolerance = 1e-9): EigenResult {
  const n = matrix.length;
  const A = matrix.map(row => row.map(v => Number.isFinite(v) ? v : 0));
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0));

  for (let iter = 0; iter < maxIterations; iter++) {
    checkAnalysisTimeout();
    let maxVal = 0;
    let p = 0;
    let q = 0;

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(A[i][j]) > maxVal) {
          maxVal = Math.abs(A[i][j]);
          p = i;
          q = j;
        }
      }
    }

    if (maxVal < tolerance) {
      break;
    }

    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];

    let phi = 0;
    if (Math.abs(app - aqq) < 1e-15) {
      phi = (Math.PI / 4) * Math.sign(apq);
    } else {
      phi = 0.5 * Math.atan((2 * apq) / (app - aqq));
    }

    const c = Math.cos(phi);
    const s = Math.sin(phi);

    const appNew = c * c * app + s * s * aqq + 2 * s * c * apq;
    const aqqNew = s * s * app + c * c * aqq - 2 * s * c * apq;
    A[p][p] = appNew;
    A[q][q] = aqqNew;
    A[p][q] = 0;
    A[q][p] = 0;

    for (let i = 0; i < n; i++) {
      if (i !== p && i !== q) {
        const aip = A[i][p];
        const aiq = A[i][q];
        A[i][p] = c * aip + s * aiq;
        A[p][i] = A[i][p];
        A[i][q] = -s * aip + c * aiq;
        A[q][i] = A[i][q];
      }
    }

    for (let i = 0; i < n; i++) {
      const vip = V[i][p];
      const viq = V[i][q];
      V[i][p] = c * vip + s * viq;
      V[i][q] = -s * vip + c * viq;
    }
  }

  const eigenvalues = Array.from({ length: n }, (_, i) => A[i][i]);
  const indices = Array.from({ length: n }, (_, i) => i);
  indices.sort((a, b) => eigenvalues[b] - eigenvalues[a]);

  const sortedEigenvalues = indices.map(i => eigenvalues[i]);
  const sortedEigenvectors = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      sortedEigenvectors[i][j] = V[i][indices[j]];
    }
  }

  return {
    eigenvalues: sortedEigenvalues,
    eigenvectors: sortedEigenvectors
  };
}

// Varimax orthogonal rotation
function rotateVarimax(loadings: number[][], maxIterations = 100, tolerance = 1e-6): number[][] {
  const k = loadings.length;
  const m = loadings[0].length;
  if (m < 2) return loadings.map(row => row.map(v => Number.isFinite(v) ? v : 0));

  // Kaiser normalization
  const h = loadings.map(row => Math.sqrt(row.reduce((sum, val) => sum + (Number.isFinite(val) ? val * val : 0), 0)));
  const normalized = loadings.map((row, i) => row.map(val => {
    const v = Number.isFinite(val) ? val : 0;
    return h[i] > 0 ? v / h[i] : v;
  }));

  const current = normalized.map(row => row.map(v => Number.isFinite(v) ? v : 0));

  for (let iter = 0; iter < maxIterations; iter++) {
    checkAnalysisTimeout();
    let maxDifference = 0;

    for (let p = 0; p < m - 1; p++) {
      for (let q = p + 1; q < m; q++) {
        let A = 0;
        let B = 0;
        let C = 0;
        let D = 0;

        for (let i = 0; i < k; i++) {
          const xp = current[i][p];
          const xq = current[i][q];
          const u_val = xp * xp - xq * xq;
          const v_val = 2 * xp * xq;
          A += u_val;
          B += v_val;
          C += (u_val * u_val - v_val * v_val);
          D += 2 * u_val * v_val;
        }

        const num = D - (2 * A * B) / k;
        const den = C - (A * A - B * B) / k;

        const theta = 0.25 * Math.atan2(num, den);
        if (Math.abs(theta) > maxDifference) {
          maxDifference = Math.abs(theta);
        }

        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        for (let i = 0; i < k; i++) {
          const xp = current[i][p];
          const xq = current[i][q];
          current[i][p] = cos * xp + sin * xq;
          current[i][q] = -sin * xp + cos * xq;
        }
      }
    }

    if (maxDifference < tolerance) {
      break;
    }
  }

  // Denormalize
  const rotated = current.map((row, i) => row.map(val => val * h[i]));
  return rotated;
}

// Promax oblique rotation
interface PromaxResult {
  patternMatrix: number[][]; // loadings, items x factors
  factorCorrelations: number[][]; // factors x factors
}

function rotatePromax(loadings: number[][], power = 4): PromaxResult {
  const k = loadings.length;
  const m = loadings[0].length;
  if (m < 2) {
    return {
      patternMatrix: loadings.map(row => [...row]),
      factorCorrelations: [[1.0]]
    };
  }

  // 1. Get Varimax orthogonal loadings as basis
  const varimaxLoadings = rotateVarimax(loadings);

  // 2. Construct the target matrix P based on the specified power
  const P = varimaxLoadings.map(row => {
    return row.map(val => {
      const absVal = Math.abs(val);
      if (absVal === 0) return 0;
      return Math.pow(absVal, power) * Math.sign(val);
    });
  });

  // 3. Procrustes fit: W = (V^T * V)^-1 * V^T * P
  // Let V = varimaxLoadings
  const V_T = transpose(varimaxLoadings);
  const V_T_V = multiply(V_T, varimaxLoadings);
  const V_T_V_inv = invertMatrix(V_T_V);

  if (!V_T_V_inv) {
    // Fallback to Varimax if singular in Promax
    return {
      patternMatrix: varimaxLoadings,
      factorCorrelations: Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => i === j ? 1 : 0))
    };
  }

  const V_T_P = multiply(V_T, P);
  const W_raw = multiply(V_T_V_inv, V_T_P); // m x m

  // 4. Normalize W to keep variance of factors at 1
  // Scale columns of W by the square root of diagonal elements of (W_raw^T * W_raw)^-1
  const W_raw_T = transpose(W_raw);
  const W_raw_T_W_raw = multiply(W_raw_T, W_raw);
  const W_raw_T_W_raw_inv = invertMatrix(W_raw_T_W_raw);

  let D: number[][] = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => i === j ? 1 : 0));
  if (W_raw_T_W_raw_inv) {
    for (let i = 0; i < m; i++) {
      const diagVal = W_raw_T_W_raw_inv[i][i];
      if (Number.isFinite(diagVal) && diagVal > 1e-12) {
        D[i][i] = 1 / Math.sqrt(diagVal);
      } else {
        D[i][i] = 1;
      }
    }
  } else {
    // Normalization fallback
    for (let j = 0; j < m; j++) {
      let sumSq = 0;
      for (let i = 0; i < m; i++) {
        const val = W_raw[i][j];
        sumSq += Number.isFinite(val) ? val * val : 0;
      }
      D[j][j] = sumSq > 1e-12 ? 1 / Math.sqrt(sumSq) : 1;
    }
  }

  const W = multiply(W_raw, D); // final transformation matrix, m x m

  // 5. Pattern Matrix (S) = V * W
  const patternMatrix = multiply(varimaxLoadings, W);

  // 6. Factor Correlations matrix Phi = W^-1 * (W^-1)^T
  const W_inv = invertMatrix(W);
  let factorCorrelations: number[][] = [];
  if (W_inv) {
    const W_inv_T = transpose(W_inv);
    factorCorrelations = multiply(W_inv, W_inv_T);
  } else {
    factorCorrelations = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => i === j ? 1.0 : 0.0));
  }

  // Ensure absolute bounds of correlations are exactly [-1, 1]
  for (let i = 0; i < m; i++) {
    factorCorrelations[i][i] = 1.0;
    for (let j = i + 1; j < m; j++) {
      const val = Math.max(-1, Math.min(1, factorCorrelations[i][j]));
      factorCorrelations[i][j] = val;
      factorCorrelations[j][i] = val;
    }
  }

  return {
    patternMatrix,
    factorCorrelations
  };
}

export function runEfaAnalysis(
  rawData: any[],
  items: EfaItemConfig[],
  missingDataPolicy = "listwise",
  extractionMethod = "pa", // "pa" = Principal Axis, "pca" = Principal Components (as a helper alternative)
  rotationMethod = "varimax", // "none", "varimax", "promax"
  factorCount = 0, // 0 = automatic retention (Parallel Analysis recommended)
  rotationPower = 4,
  parallelReps = 30,
  parallelSeed = 42,
  datasetIsSynthetic = false
): EfaEngineResult {
  analysisStartTime = Date.now();

  try {
    const warnings: string[] = [];
    const diagnostics: string[] = [];
    let imputedPairCount = 0;

    // Robust item name resolution
    const itemsList = items
      .map((it: any) => typeof it === "string" ? it : (it.variableName || it.questionId || it.name || it.id))
      .filter(Boolean) as string[];

    const numItems = itemsList.length;

    // Validate Items Configuration
    if (numItems < 3) {
      throw new Error("Exploratory Factor Analysis requires at least 3 selected items to calculate.");
    }

    // Validate Dataset Existence
    if (!rawData || !Array.isArray(rawData) || rawData.length === 0) {
      throw new Error("EFA failed: The research dataset is empty or does not exist.");
    }

    const originalN = rawData.length;

    // Validate Variable Mappings against Dataset Schema
    const firstRow = rawData[0] || {};
    itemsList.forEach(name => {
      if (!(name in firstRow)) {
        throw new Error(`EFA failed: Question mapping error. The variable "${name}" is missing from the dataset schema.`);
      }
    });

    // 1. Process data and reverse coding
    const processedData = rawData.map(d => {
      const row: Record<string, number | null> = {};
      items.forEach((item: any) => {
        const name = typeof item === "string" ? item : (item.variableName || item.questionId || item.name || item.id);
        if (!name) return;
        const origVal = d[name];
        if (origVal === null || origVal === undefined || origVal === "" || isNaN(Number(origVal))) {
          row[name] = null;
        } else {
          let val = Number(origVal);
          if (item.reverse && item.min !== undefined && item.max !== undefined) {
            val = item.min + item.max - val;
          }
          row[name] = val;
        }
      });
      return row;
    });

    // Filter missing values according to policy
    const listwiseClean = processedData.filter(d => {
      return itemsList.every(name => d[name] !== null);
    });

    const analyzedN = listwiseClean.length;
    const excludedN = originalN - analyzedN;

    // Validate Sample Size Bounds
    if (analyzedN < 5) {
      throw new Error(`EFA failed: Insufficient non-missing sample size (N=${analyzedN} complete cases). Exploratory Factor Analysis requires at least 5 complete participant cases to perform stable calculations.`);
    }

    if (analyzedN < 15) {
      warnings.push(`Extremely small sample size (N=${analyzedN}) for factor analysis. Results are unstable.`);
    }

    // Validate Zero-Variance Variables (Constants)
    itemsList.forEach(name => {
      const vals = listwiseClean.map(row => row[name] as number);
      const mean = vals.reduce((sum, v) => sum + v, 0) / vals.length;
      const ss = vals.reduce((sum, v) => sum + (v - mean) * (v - mean), 0);
      const variance = ss / (vals.length - 1);
      if (variance < 1e-12) {
        throw new Error(`EFA failed: Zero-variance detected on variable "${name}". All participant responses for this item are identical, making correlation calculations mathematically undefined.`);
      }
    });

    // 2. Generate Inter-item Pearson Correlation Matrix
    const correlationMatrix: (number | null)[][] = Array.from({ length: numItems }, () => new Array(numItems).fill(null));
    const cleanCorrelationMatrix: number[][] = Array.from({ length: numItems }, () => new Array(numItems).fill(1.0));

    for (let i = 0; i < numItems; i++) {
      checkAnalysisTimeout();
      correlationMatrix[i][i] = 1.0;
      cleanCorrelationMatrix[i][i] = 1.0;

      for (let j = i + 1; j < numItems; j++) {
        const var1 = itemsList[i];
        const var2 = itemsList[j];

        let pairs: [number, number][] = [];
        if (missingDataPolicy === "pairwise") {
          processedData.forEach(row => {
            const v1 = row[var1];
            const v2 = row[var2];
            if (v1 !== null && v2 !== null) {
              pairs.push([v1, v2]);
            }
          });
        } else {
          listwiseClean.forEach(row => {
            pairs.push([row[var1] as number, row[var2] as number]);
          });
        }

        const pairN = pairs.length;
        if (pairN < 5) {
          imputedPairCount++;
          correlationMatrix[i][j] = null;
          correlationMatrix[j][i] = null;
          cleanCorrelationMatrix[i][j] = 0;
          cleanCorrelationMatrix[j][i] = 0;
          warnings.push(`Insufficient overlap between items "${var1}" and "${var2}" (N=${pairN}) to calculate correlation.`);
          continue;
        }

        const x1 = pairs.map(p => p[0]);
        const x2 = pairs.map(p => p[1]);

        const sd1 = Math.sqrt(jStat.variance(x1, true));
        const sd2 = Math.sqrt(jStat.variance(x2, true));

        if (sd1 === 0 || sd2 === 0) {
          correlationMatrix[i][j] = 0;
          correlationMatrix[j][i] = 0;
          cleanCorrelationMatrix[i][j] = 0;
          cleanCorrelationMatrix[j][i] = 0;
          warnings.push(`Zero-variance detected on variable: "${sd1 === 0 ? var1 : var2}". Correlation defined as 0.`);
        } else {
          const corr = jStat.corrcoeff(x1, x2);
          const fixedCorr = isNaN(corr) ? 0 : Number(Math.max(-1, Math.min(1, corr)).toFixed(6));
          correlationMatrix[i][j] = fixedCorr;
          correlationMatrix[j][i] = fixedCorr;
          cleanCorrelationMatrix[i][j] = fixedCorr;
          cleanCorrelationMatrix[j][i] = fixedCorr;

          if (Math.abs(fixedCorr) > 0.85) {
            diagnostics.push(`Potential item redundancy: High correlation (r = ${fixedCorr.toFixed(3)}) between "${var1}" and "${var2}".`);
          }
        }
      }
    }

    // 3. Compute Kaiser-Meyer-Olkin (KMO) Measure of Sampling Adequacy
    const bartlettDf = (numItems * (numItems - 1)) / 2;
    let overallKmo: number | null = null;
    const itemKmos: Record<string, number | null> = {};
    itemsList.forEach(name => (itemKmos[name] = null));

    const invR = invertMatrix(cleanCorrelationMatrix);
    if (!invR) {
      return {
        originalN,
        analyzedN,
        excludedN,
        items: itemsList,
        correlationMatrix,
        eigenvalues: [],
        kmo: {
          overall: 0,
          items: Object.fromEntries(itemsList.map(name => [name, 0]))
        },
        bartlett: {
          chiSquare: 0,
          df: bartlettDf,
          pValue: null
        },
        parallelAnalysis: {
          randomEigenvalues: []
        },
        loadings: [],
        rotatedLoadings: [],
        factorCorrelations: [],
        communalities: {},
        factorVariance: [],
        kaiserRecommended: 0,
        parallelAnalysisRecommended: 0,
        diagnostics,
        warnings: [...warnings, "The item correlation matrix is singular or near-singular due to perfect multi-collinearity. EFA execution aborted safely."],
        isSyntheticData: datasetIsSynthetic,
        imputedPairCount
      };
    }

    // Partial correlations matrix
      const antiImageCov = Array.from({ length: numItems }, () => new Array(numItems).fill(0));
      for (let i = 0; i < numItems; i++) {
        for (let j = 0; j < numItems; j++) {
          const diagProd = invR[i][i] * invR[j][j];
          antiImageCov[i][j] = diagProd > 0 ? -invR[i][j] / Math.sqrt(diagProd) : 0;
        }
      }

      let sumR2 = 0;
      let sumPart2 = 0;
      const itemSumsR2 = new Array(numItems).fill(0);
      const itemSumsPart2 = new Array(numItems).fill(0);

      for (let i = 0; i < numItems; i++) {
        for (let j = 0; j < numItems; j++) {
          if (i !== j) {
            const rSq = cleanCorrelationMatrix[i][j] * cleanCorrelationMatrix[i][j];
            const partSq = antiImageCov[i][j] * antiImageCov[i][j];

            sumR2 += rSq;
            sumPart2 += partSq;

            itemSumsR2[i] += rSq;
            itemSumsPart2[i] += partSq;
          }
        }
      }

      const overallDenom = sumR2 + sumPart2;
      overallKmo = overallDenom > 0 ? sumR2 / overallDenom : 0;
      for (let i = 0; i < numItems; i++) {
        const denom = itemSumsR2[i] + itemSumsPart2[i];
        itemKmos[itemsList[i]] = denom > 0 ? itemSumsR2[i] / denom : 0;
      }

      if (overallKmo < 0.50) {
        diagnostics.push(`Sampling adequacy (KMO = ${overallKmo.toFixed(3)}) is unacceptable.`);
      } else if (overallKmo < 0.60) {
        diagnostics.push(`Sampling adequacy (KMO = ${overallKmo.toFixed(3)}) is miserable.`);
      } else if (overallKmo < 0.70) {
        diagnostics.push(`Sampling adequacy (KMO = ${overallKmo.toFixed(3)}) is mediocre.`);
      } else if (overallKmo < 0.80) {
        diagnostics.push(`Sampling adequacy (KMO = ${overallKmo.toFixed(3)}) is middling.`);
      } else if (overallKmo < 0.90) {
        diagnostics.push(`Sampling adequacy (KMO = ${overallKmo.toFixed(3)}) is meritorious.`);
      } else {
        diagnostics.push(`Sampling adequacy (KMO = ${overallKmo.toFixed(3)}) is marvelous.`);
      }

    // 4. Compute Bartlett's Test of Sphericity
    let bartlettChiSq: number | null = null;
    let bartlettPVal: number | null = null;

    const detR = computeDeterminant(cleanCorrelationMatrix);
    if (detR <= 0) {
      warnings.push("Determinant of correlation matrix is non-positive. Bartlett's test of sphericity cannot be calculated.");
    } else {
      // chi2 = - (N - 1 - (2k + 5)/6) * ln(det)
      const factorMultiplier = analyzedN - 1 - (2 * numItems + 5) / 6;
      bartlettChiSq = -factorMultiplier * Math.log(detR);
      if (bartlettChiSq < 0) bartlettChiSq = 0;

      try {
        bartlettPVal = 1 - jStat.chisquare.cdf(bartlettChiSq, bartlettDf);
        if (isNaN(bartlettPVal)) bartlettPVal = null;
      } catch (e) {
        bartlettPVal = null;
      }

      if (bartlettPVal !== null && bartlettPVal < 0.05) {
        diagnostics.push(`Bartlett's test is significant (p = ${bartlettPVal < 0.001 ? "< 0.001" : bartlettPVal.toFixed(4)}), indicating item correlations differ from identity structure.`);
      } else {
        diagnostics.push(`Bartlett's test is not significant (p = ${bartlettPVal !== null ? bartlettPVal.toFixed(3) : "N/A"}). Items may be independent.`);
      }
    }

    // 5. Initial Eigenvalues of unreduced Correlation Matrix
    const initialEigen = jacobiEigen(cleanCorrelationMatrix);
    const initialEigenvalues = initialEigen.eigenvalues;

    // Kaiser recommendation: eigenvalues > 1
    const kaiserRecommended = initialEigenvalues.filter(v => v > 1.0).length;

    // 6. Horn's Parallel Analysis Simulation
    const randomEigens: number[][] = [];
    const rng = seedRandom(parallelSeed);

    for (let rep = 0; rep < parallelReps; rep++) {
      checkAnalysisTimeout();
      // Generate simulated random matrix N x k
      const simData = Array.from({ length: analyzedN }, () =>
        Array.from({ length: numItems }, () => {
          // Standard normal generator via Box-Muller
          const u1 = rng();
          const u2 = rng();
          return Math.sqrt(-2.0 * Math.log(u1 || 0.0001)) * Math.cos(2.0 * Math.PI * u2);
        })
      );

      // Compute Pearson correlations of simulated data
      const simCorr = Array.from({ length: numItems }, () => new Array(numItems).fill(1.0));
      const means = Array.from({ length: numItems }, (_, col) => {
        let s = 0;
        for (let row = 0; row < analyzedN; row++) s += simData[row][col];
        return s / analyzedN;
      });

      for (let col1 = 0; col1 < numItems; col1++) {
        checkAnalysisTimeout();
        for (let col2 = col1 + 1; col2 < numItems; col2++) {
          let num = 0;
          let d1 = 0;
          let d2 = 0;
          for (let row = 0; row < analyzedN; row++) {
            const diff1 = simData[row][col1] - means[col1];
            const diff2 = simData[row][col2] - means[col2];
            num += diff1 * diff2;
            d1 += diff1 * diff1;
            d2 += diff2 * diff2;
          }
          const r = d1 > 0 && d2 > 0 ? num / Math.sqrt(d1 * d2) : 0;
          simCorr[col1][col2] = r;
          simCorr[col2][col1] = r;
        }
      }

      const simDecomp = jacobiEigen(simCorr);
      randomEigens.push(simDecomp.eigenvalues);
    }

    // Calculate the mean eigenvalue for each factor across repetitions
    const meanRandomEigenvalues = Array.from({ length: numItems }, (_, col) => {
      let sum = 0;
      for (let rep = 0; rep < parallelReps; rep++) {
        sum += randomEigens[rep][col];
      }
      return sum / parallelReps;
    });

    // Retain factors where actual eigenvalue > mean random eigenvalue
    let parallelAnalysisRecommended = 0;
    for (let i = 0; i < numItems; i++) {
      if (initialEigenvalues[i] > meanRandomEigenvalues[i]) {
        parallelAnalysisRecommended++;
      } else {
        break;
      }
    }

    // 7. Establish final requested factor count
    let m = factorCount;
    if (m <= 0) {
      m = parallelAnalysisRecommended > 0 ? parallelAnalysisRecommended : 1;
    }
    // Enforce bounds
    m = Math.max(1, Math.min(m, numItems - 1));

    // 8. Principal Axis Factoring Iterative Extraction
    let communalities: Record<string, number> = {};
    itemsList.forEach(name => (communalities[name] = 0.5)); // default fallback

    // Initial diagonal estimates: Squared Multiple Correlation (SMC)
    if (invR) {
      itemsList.forEach((name, idx) => {
        const diagVal = invR[idx][idx];
        const smc = diagVal ? 1.0 - 1.0 / diagVal : 0;
        communalities[name] = Math.max(0.01, Math.min(0.99, Number.isFinite(smc) ? smc : 0.01));
      });
    } else {
      // Fallback: maximum absolute correlation in row
      for (let i = 0; i < numItems; i++) {
        let maxAbsR = 0.01;
        for (let j = 0; j < numItems; j++) {
          if (i !== j) {
            const absR = Math.abs(cleanCorrelationMatrix[i][j]);
            if (absR > maxAbsR) maxAbsR = absR;
          }
        }
        communalities[itemsList[i]] = Math.min(0.99, maxAbsR);
      }
    }

    let finalEigenvalues = [...initialEigenvalues];
    let unrotatedLoadings = Array.from({ length: numItems }, () => new Array(m).fill(0));
    let isPafConverged = false;
    const maxPafIterations = 100;
    const pafTolerance = 1e-4;

    const reducedMatrix = cleanCorrelationMatrix.map(row => [...row]);

    for (let iter = 0; iter < maxPafIterations; iter++) {
      checkAnalysisTimeout();
      // Insert current communalities on diagonals
      for (let i = 0; i < numItems; i++) {
        reducedMatrix[i][i] = communalities[itemsList[i]];
      }

      const decomp = jacobiEigen(reducedMatrix);
      finalEigenvalues = decomp.eigenvalues;

      // Loadings matrix L = E * sqrt(Lambda)
      const newLoadings = Array.from({ length: numItems }, () => new Array(m).fill(0));
      for (let i = 0; i < numItems; i++) {
        for (let j = 0; j < m; j++) {
          const eigval = finalEigenvalues[j];
          const multiplier = eigval > 0 ? Math.sqrt(eigval) : 0;
          newLoadings[i][j] = decomp.eigenvectors[i][j] * multiplier;
        }
      }

      // Compute updated communalities
      const nextCommunalities: Record<string, number> = {};
      let maxDiff = 0;
      for (let i = 0; i < numItems; i++) {
        const name = itemsList[i];
        let sumSq = 0;
        for (let j = 0; j < m; j++) {
          sumSq += newLoadings[i][j] * newLoadings[i][j];
        }
        // Bound it to avoid Heywood cases (communalities >= 1)
        const boundedVal = Math.max(0.01, Math.min(0.995, sumSq));
        nextCommunalities[name] = boundedVal;

        const diff = Math.abs(boundedVal - communalities[name]);
        if (diff > maxDiff) maxDiff = diff;
      }

      unrotatedLoadings = newLoadings;
      communalities = nextCommunalities;

      if (maxDiff < pafTolerance) {
        isPafConverged = true;
        diagnostics.push(`PAF extraction converged successfully in ${iter + 1} iterations.`);
        break;
      }
    }

    if (!isPafConverged) {
      warnings.push(`Principal Axis Factoring did not converge within ${maxPafIterations} iterations. Communality estimates may be unstable.`);
    }

    // 9. Factor Rotations
    let patternMatrix = unrotatedLoadings.map(row => [...row]);
    let factorCorrelations: number[][] = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => i === j ? 1.0 : 0.0));

    if (rotationMethod === "varimax") {
      patternMatrix = rotateVarimax(unrotatedLoadings);
    } else if (rotationMethod === "promax") {
      const promax = rotatePromax(unrotatedLoadings, rotationPower);
      patternMatrix = promax.patternMatrix;
      factorCorrelations = promax.factorCorrelations;
    }

    // 10. Compute Factor Variance Explained Statistics
    // For unrotated / orthogonal (Varimax), variance is the sum of squared loadings per factor column
    // For Promax (oblique), we compute the sum of squared pattern loadings as an index, but report it clearly
    const factorVariance: any[] = [];
    let cumulativeVar = 0;
    const totalVarianceBase = numItems; // Since initial unreduced variables each have variance = 1.0

    for (let j = 0; j < m; j++) {
      let ssLoadings = 0;
      for (let i = 0; i < numItems; i++) {
        ssLoadings += patternMatrix[i][j] * patternMatrix[i][j];
      }
      const prop = ssLoadings / totalVarianceBase;
      cumulativeVar += prop;

      factorVariance.push({
        factorIndex: j + 1,
        ssLoadings: Number(ssLoadings.toFixed(4)),
        varianceProportion: Number(prop.toFixed(4)),
        cumulativeVarianceProportion: Number(cumulativeVar.toFixed(4))
      });
    }

    const result = {
      originalN,
      analyzedN,
      excludedN,
      items: itemsList,
      correlationMatrix,
      eigenvalues: initialEigenvalues,
      kmo: {
        overall: overallKmo,
        items: itemKmos
      },
      bartlett: {
        chiSquare: bartlettChiSq,
        df: bartlettDf,
        pValue: bartlettPVal
      },
      parallelAnalysis: {
        randomEigenvalues: meanRandomEigenvalues
      },
      loadings: unrotatedLoadings,
      rotatedLoadings: patternMatrix,
      factorCorrelations,
      communalities,
      factorVariance,
      kaiserRecommended,
      parallelAnalysisRecommended,
      diagnostics,
      warnings,
      isSyntheticData: datasetIsSynthetic,
      imputedPairCount
    };

    return sanitizeFinite(result);
  } finally {
    analysisStartTime = 0;
  }
}

