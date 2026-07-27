import jStat from "jstat";
import { shapiroWilkTest } from "./statisticalEngine.ts";

// ------------------------------------
// MATRIX & LINEAR ALGEBRA HELPERS
// ------------------------------------

export function transpose(A: number[][]): number[][] {
  const r = A.length;
  if (r === 0) return [];
  const c = A[0].length;
  const T: number[][] = Array.from({ length: c }, () => new Array(r));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      T[j][i] = A[i][j];
    }
  }
  return T;
}

export function multiply(A: number[][], B: number[][]): number[][] {
  const rA = A.length;
  const cA = A[0].length;
  const rB = B.length;
  const cB = B[0].length;
  if (cA !== rB) throw new Error(`Incompatible matrices for multiplication: ${cA} vs ${rB}`);
  
  const C: number[][] = Array.from({ length: rA }, () => new Array(cB).fill(0));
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

export function invertMatrix(A: number[][]): number[][] | null {
  const n = A.length;
  // Augmented matrix [A | I]
  const M: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row = [...A[i]];
    for (let j = 0; j < n; j++) {
      row.push(j === i ? 1 : 0);
    }
    M.push(row);
  }

  for (let i = 0; i < n; i++) {
    // Partial pivot
    let maxEl = Math.abs(M[i][i]);
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(M[k][i]) > maxEl) {
        maxEl = Math.abs(M[k][i]);
        maxRow = k;
      }
    }

    if (maxRow !== i) {
      const temp = M[i];
      M[i] = M[maxRow];
      M[maxRow] = temp;
    }

    if (Math.abs(M[i][i]) < 1e-12) {
      return null; // Singular
    }

    const pivot = M[i][i];
    for (let j = i; j < 2 * n; j++) {
      M[i][j] /= pivot;
    }

    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const c = M[k][i];
        for (let j = i; j < 2 * n; j++) {
          M[k][j] -= c * M[i][j];
        }
      }
    }
  }

  // Extract the inverse
  const inv: number[][] = [];
  for (let i = 0; i < n; i++) {
    inv.push(M[i].slice(n));
  }
  return inv;
}

// Helper to solve A x = B using Gauss-Jordan with partial pivoting
export function solveGaussJordan(A: number[][], B: number[]): number[] | null {
  const n = A.length;
  const M: number[][] = [];
  for (let i = 0; i < n; i++) {
    M.push([...A[i], B[i]]);
  }

  for (let i = 0; i < n; i++) {
    let maxEl = Math.abs(M[i][i]);
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(M[k][i]) > maxEl) {
        maxEl = Math.abs(M[k][i]);
        maxRow = k;
      }
    }

    if (maxRow !== i) {
      const temp = M[i];
      M[i] = M[maxRow];
      M[maxRow] = temp;
    }

    if (Math.abs(M[i][i]) < 1e-12) {
      return null; // Singular
    }

    const pivot = M[i][i];
    for (let j = i; j <= n; j++) {
      M[i][j] /= pivot;
    }

    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const c = M[k][i];
        for (let j = i; j <= n; j++) {
          M[k][j] -= c * M[i][j];
        }
      }
    }
  }

  return M.map(row => row[n]);
}

// ------------------------------------
// CATEGORICAL & VARIABLE PREPARATION
// ------------------------------------

export interface CodingMap {
  variableName: string;
  referenceCategory: string;
  otherCategories: string[];
}

export function prepareRegressionData(
  data: any[],
  outcomeVar: string,
  predictorVars: string[],
  categoricalCodings: Record<string, string>, // variableName -> referenceCategory
  missingPolicy: "listwise" | "pairwise"
): {
  cleanData: any[];
  outcomeValues: number[];
  designMatrix: number[][]; // N x M matrix (intercept is index 0)
  predictorNames: string[]; // Names of the columns in designMatrix (index 1 to M-1)
  codingMaps: CodingMap[];
  validationIssues: string[];
} {
  const validationIssues: string[] = [];
  const codingMaps: CodingMap[] = [];

  // Determine which predictors are categorical.
  // We can treat as categorical if we have an explicit reference category configured,
  // or if the values are strings and not strictly numeric.
  const allVars = [outcomeVar, ...predictorVars];
  
  // 1. Missingness filter (listwise deletion across all analyzed variables)
  const cleanData = data.filter(d => {
    for (const v of allVars) {
      if (d[v] === null || d[v] === undefined || d[v] === "") return false;
    }
    return true;
  });

  const N = cleanData.length;
  if (N === 0) {
    return {
      cleanData: [],
      outcomeValues: [],
      designMatrix: [],
      predictorNames: [],
      codingMaps: [],
      validationIssues: ["No valid cases after listwise missing data deletion."]
    };
  }

  // 2. Prepare outcome
  const outcomeValues = cleanData.map(d => Number(d[outcomeVar]));
  const hasOutcomeError = outcomeValues.some(x => isNaN(x));
  if (hasOutcomeError) {
    validationIssues.push(`Outcome variable "${outcomeVar}" contains non-numeric values.`);
  }

  // 3. Prepare design matrix
  const tempDesignMatrix: number[][] = Array.from({ length: N }, () => [1]); // Intercept column
  const predictorNames: string[] = [];

  for (const pred of predictorVars) {
    // Check if pred is categorical.
    // If it has a reference category, OR if it has string/non-numeric values.
    const rawVals = cleanData.map(d => d[pred]);
    const refCategory = categoricalCodings[pred];
    
    const distinctVals = Array.from(new Set(rawVals)).filter(x => x !== null && x !== undefined && x !== "");
    const isExplicitCat = refCategory !== undefined;
    const isStringLike = rawVals.some(v => typeof v === "string" && isNaN(Number(v)));

    if (isExplicitCat || isStringLike) {
      // Treat as categorical.
      const ref = refCategory || String(distinctVals[0]); // default fallback if stringLike but not explicit
      if (!distinctVals.map(String).includes(String(ref))) {
        validationIssues.push(`Reference category "${ref}" for variable "${pred}" was not found in the actual dataset.`);
        continue;
      }

      const others = distinctVals.filter(v => String(v) !== String(ref)).map(String).sort();
      codingMaps.push({
        variableName: pred,
        referenceCategory: String(ref),
        otherCategories: others
      });

      others.forEach(cat => {
        predictorNames.push(`${pred}_${cat}`);
        for (let i = 0; i < N; i++) {
          tempDesignMatrix[i].push(String(cleanData[i][pred]) === cat ? 1 : 0);
        }
      });
    } else {
      // Treat as numeric
      predictorNames.push(pred);
      for (let i = 0; i < N; i++) {
        const val = Number(cleanData[i][pred]);
        if (isNaN(val)) {
          validationIssues.push(`Variable "${pred}" contains non-numeric values and is not configured as categorical.`);
        }
        tempDesignMatrix[i].push(val);
      }
    }
  }

  return {
    cleanData,
    outcomeValues,
    designMatrix: tempDesignMatrix,
    predictorNames,
    codingMaps,
    validationIssues
  };
}

// ------------------------------------
// SIMPLE & MULTIPLE LINEAR REGRESSION
// ------------------------------------

export function runLinearRegression(
  data: any[],
  outcomeVar: string,
  predictorVars: string[],
  categoricalCodings: Record<string, string> = {},
  missingPolicy: "listwise" | "pairwise" = "listwise",
  confLevel = 0.95
) {
  const originalN = data.length;

  // Validate basic inputs
  if (!outcomeVar) {
    return { error: "An outcome variable must be specified." };
  }
  if (!predictorVars || predictorVars.length === 0) {
    return { error: "At least one predictor variable must be specified." };
  }
  if (predictorVars.includes(outcomeVar)) {
    return { error: "Outcome and predictor variables cannot overlap." };
  }
  const uniquePredictors = new Set(predictorVars);
  if (uniquePredictors.size !== predictorVars.length) {
    return { error: "Predictor variables cannot contain duplicates." };
  }
  if (confLevel <= 0 || confLevel >= 1) {
    return { error: "Invalid confidence level. Must be between 0 and 1." };
  }

  const {
    cleanData,
    outcomeValues,
    designMatrix,
    predictorNames,
    codingMaps,
    validationIssues
  } = prepareRegressionData(data, outcomeVar, predictorVars, categoricalCodings, "listwise");

  if (validationIssues.length > 0) {
    return { error: validationIssues.join(" ") };
  }

  const N = cleanData.length;
  const P = predictorNames.length;
  const M = P + 1; // Parameters (intercept + predictors)

  if (N <= M) {
    return { error: `Insufficient sample size (N=${N}) for the number of coefficients (df_model=${M}).` };
  }

  // Check outcome variance
  const outcomeMean = jStat.mean(outcomeValues);
  const outcomeVarVal = jStat.variance(outcomeValues, true);
  if (outcomeVarVal === 0) {
    return { error: `Outcome variable "${outcomeVar}" has zero variance.` };
  }

  // Check predictor variance
  for (let j = 0; j < P; j++) {
    const colVals = designMatrix.map(row => row[j + 1]);
    const predVar = jStat.variance(colVals, true);
    if (predVar === 0) {
      return { error: `Predictor variable "${predictorNames[j]}" has zero variance.` };
    }
  }

  // Compute X^T X and X^T y
  const XT = transpose(designMatrix);
  const XTX = multiply(XT, designMatrix);
  const yCol = outcomeValues.map(y => [y]);
  const XTy = multiply(XT, yCol);
  const XTyVector = XTy.map(row => row[0]);

  // Solve normal equations
  const beta = solveGaussJordan(XTX, XTyVector);
  if (!beta) {
    return { error: "Rank-deficient or singular design matrix detected. Perfect collinearity exists among predictors." };
  }

  // Matrix inverse for standard errors
  const XTX_inv = invertMatrix(XTX);
  if (!XTX_inv) {
    return { error: "Rank-deficient or singular design matrix. Perfect collinearity exists." };
  }

  // Fitted values & residuals
  const fitted = designMatrix.map(row => {
    let sum = 0;
    for (let j = 0; j < M; j++) {
      sum += row[j] * beta[j];
    }
    return sum;
  });

  const residuals = outcomeValues.map((y, i) => y - fitted[i]);
  const RSS = residuals.reduce((sum, r) => sum + r * r, 0);
  const dfResidual = N - M;
  const s2 = RSS / dfResidual;
  const RSE = Math.sqrt(s2); // Residual standard error

  // Coefficient table
  const alpha = 1 - confLevel;
  const tCrit = jStat.studentt.inv(1 - alpha / 2, dfResidual);

  const coefTable: any[] = [];
  const paramNames = ["(Intercept)", ...predictorNames];

  for (let j = 0; j < M; j++) {
    const b = beta[j];
    const se = Math.sqrt(s2 * XTX_inv[j][j]);
    const tStat = se === 0 ? 0 : b / se;
    const pVal = 2 * (1 - jStat.studentt.cdf(Math.abs(tStat), dfResidual));
    const ciLower = b - tCrit * se;
    const ciUpper = b + tCrit * se;

    coefTable.push({
      term: paramNames[j],
      estimate: b,
      std_error: se,
      statistic: tStat,
      p_value: pVal,
      ci: { lower: ciLower, upper: ciUpper, level: confLevel }
    });
  }

  // Fit Statistics
  const TSS = outcomeValues.reduce((sum, y) => sum + Math.pow(y - outcomeMean, 1), 0); // Correct TSS formula below
  let tssSum = 0;
  for (let i = 0; i < N; i++) {
    tssSum += Math.pow(outcomeValues[i] - outcomeMean, 2);
  }
  const totalTSS = tssSum;
  const R2 = totalTSS === 0 ? 0 : 1 - RSS / totalTSS;
  const adjR2 = 1 - (1 - R2) * (N - 1) / dfResidual;

  // ANOVA F-Test
  const dfModel = P;
  const MSS = (totalTSS - RSS) / dfModel;
  const FStat = MSS / s2;
  const modelP = 1 - jStat.centralF.cdf(FStat, dfModel, dfResidual);

  // Residual Summaries
  const sortedRes = [...residuals].sort((a, b) => a - b);
  const resMin = sortedRes[0];
  const resQ1 = jStat.percentile(sortedRes, 0.25);
  const resMedian = jStat.percentile(sortedRes, 0.5);
  const resQ3 = jStat.percentile(sortedRes, 0.75);
  const resMax = sortedRes[sortedRes.length - 1];

  // Multicollinearity (VIF/Tolerance)
  const vifMap: Record<string, number> = {};
  if (P > 1) {
    // For each predictor, regress it on other predictors
    for (let j = 0; j < P; j++) {
      const subOutcomeVar = predictorNames[j];
      const subOutcomeValues = designMatrix.map(row => row[j + 1]);
      const subDesign: number[][] = designMatrix.map(row => {
        const newRow = [1];
        for (let k = 0; k < P; k++) {
          if (k !== j) newRow.push(row[k + 1]);
        }
        return newRow;
      });

      const subXT = transpose(subDesign);
      const subXTX = multiply(subXT, subDesign);
      const subXTX_inv = invertMatrix(subXTX);
      if (subXTX_inv) {
        const subOutcomeMean = jStat.mean(subOutcomeValues);
        const subOutcomeCol = subOutcomeValues.map(v => [v]);
        const subXTy = multiply(subXT, subOutcomeCol);
        const subBeta = solveGaussJordan(subXTX, subXTy.map(r => r[0]));
        if (subBeta) {
          const subFitted = subDesign.map(row => {
            let sum = 0;
            for (let k = 0; k < row.length; k++) {
              sum += row[k] * subBeta[k];
            }
            return sum;
          });
          const subRes = subOutcomeValues.map((y, i) => y - subFitted[i]);
          const subRSS = subRes.reduce((sum, r) => sum + r * r, 0);
          let subTSS = 0;
          for (let i = 0; i < N; i++) {
            subTSS += Math.pow(subOutcomeValues[i] - subOutcomeMean, 2);
          }
          const subR2 = subTSS === 0 ? 0 : 1 - subRSS / subTSS;
          const tolerance = 1 - subR2;
          const vif = tolerance <= 1e-12 ? Infinity : 1 / tolerance;
          vifMap[subOutcomeVar] = vif;
        } else {
          vifMap[subOutcomeVar] = Infinity;
        }
      } else {
        vifMap[subOutcomeVar] = Infinity;
      }
    }
  }

  // Diagnostics & Influence Statistics
  const caseDiagnostics: any[] = [];
  const diagnosticsWarnings: string[] = [];

  for (let i = 0; i < N; i++) {
    // Leverage: h_i = x_i^T * (X^T X)^-1 * x_i
    const xi = designMatrix[i];
    let hi = 0;
    for (let rowIdx = 0; rowIdx < M; rowIdx++) {
      let temp = 0;
      for (let colIdx = 0; colIdx < M; colIdx++) {
        temp += xi[colIdx] * XTX_inv[colIdx][rowIdx];
      }
      hi += temp * xi[rowIdx];
    }

    // Standardized residual: r_i = e_i / (RSE * sqrt(1 - h_i))
    const denom = RSE * Math.sqrt(Math.max(1e-12, 1 - hi));
    const stdRes = denom === 0 ? 0 : residuals[i] / denom;

    // Cook's distance: D_i = (r_i^2 * h_i) / (M * (1 - h_i))
    const cooksD = denom === 0 ? 0 : (stdRes * stdRes * hi) / (M * (1 - hi));

    caseDiagnostics.push({
      caseIndex: i,
      residual: residuals[i],
      leverage: hi,
      standardized_residual: stdRes,
      cooks_distance: cooksD
    });
  }

  // Detect and report diagnostic warnings
  const highLeverageThresh = 2 * (M / N);
  const highCooksThresh = 4 / N;
  let hasHighLeverage = false;
  let hasExtremeOutlier = false;
  let hasHighInfluence = false;

  caseDiagnostics.forEach(cd => {
    if (cd.leverage > highLeverageThresh) hasHighLeverage = true;
    if (Math.abs(cd.standardized_residual) > 2.0) hasExtremeOutlier = true;
    if (cd.cooks_distance > highCooksThresh) hasHighInfluence = true;
  });

  // Check Multicollinearity warning
  let hasMulticollinearity = false;
  Object.values(vifMap).forEach(v => {
    if (v > 5) hasMulticollinearity = true;
  });

  if (hasHighLeverage) diagnosticsWarnings.push("Potential model concern: High leverage cases detected.");
  if (hasExtremeOutlier) diagnosticsWarnings.push("Potential model concern: Extreme standardized residual cases detected.");
  if (hasHighInfluence) diagnosticsWarnings.push("Potential model concern: Influential cases (high Cook's distance) detected.");
  if (hasMulticollinearity) diagnosticsWarnings.push("Potential model concern: High multicollinearity (VIF > 5) detected.");

  if (diagnosticsWarnings.length === 0) {
    diagnosticsWarnings.push("No strong diagnostic evidence detected.");
  }

  const multicollinearity: Record<string, { vif: number; concern: boolean }> = {};
  Object.keys(vifMap).forEach(term => {
    multicollinearity[term] = {
      vif: vifMap[term],
      concern: vifMap[term] > 5
    };
  });

  const assumptionChecks = {
    normalityOfResiduals: shapiroWilkTest(residuals),
    multicollinearity
  };

  return {
    N,
    dfModel,
    dfResidual,
    coefficients: coefTable,
    r2: R2,
    adjR2,
    residualStandardError: RSE,
    fStatistic: FStat,
    pValue: modelP,
    residualSummary: {
      min: resMin,
      q1: resQ1,
      median: resMedian,
      q3: resQ3,
      max: resMax
    },
    vif: vifMap,
    caseDiagnostics,
    diagnostics: diagnosticsWarnings,
    assumptionChecks,
    codingMaps,
    numericalMethod: "Gauss-Jordan elimination with partial pivoting QR equivalence",
    original_N: originalN,
    analyzed_N: N,
    excluded_N: originalN - N,
    missing_data_policy_applied: missingPolicy
  };
}

// ------------------------------------
// BINARY LOGISTIC REGRESSION (IRLS)
// ------------------------------------

export function runBinaryLogisticRegression(
  data: any[],
  outcomeVar: string,
  predictorVars: string[],
  categoricalCodings: Record<string, string> = {},
  outcomeEventCoding: string | number = "",
  missingPolicy: "listwise" | "pairwise" = "listwise",
  confLevel = 0.95,
  options?: { maxIterations?: number; tolerance?: number }
) {
  const originalN = data.length;

  if (!outcomeVar) {
    return { error: "An outcome variable must be specified." };
  }
  if (!predictorVars || predictorVars.length === 0) {
    return { error: "At least one predictor variable must be specified." };
  }
  if (predictorVars.includes(outcomeVar)) {
    return { error: "Outcome and predictor variables cannot overlap." };
  }
  const uniquePredictors = new Set(predictorVars);
  if (uniquePredictors.size !== predictorVars.length) {
    return { error: "Predictor variables cannot contain duplicates." };
  }
  if (outcomeEventCoding === undefined || outcomeEventCoding === "") {
    return { error: "Explicit event outcome coding must be specified for logistic regression." };
  }
  if (confLevel <= 0 || confLevel >= 1) {
    return { error: "Invalid confidence level. Must be between 0 and 1." };
  }

  const {
    cleanData,
    outcomeValues: rawOutcomeValues,
    designMatrix,
    predictorNames,
    codingMaps,
    validationIssues
  } = prepareRegressionData(data, outcomeVar, predictorVars, categoricalCodings, "listwise");

  if (validationIssues.length > 0) {
    return { error: validationIssues.join(" ") };
  }

  const N = cleanData.length;
  const P = predictorNames.length;
  const M = P + 1;

  if (N <= M) {
    return { error: `Insufficient sample size (N=${N}) for the number of coefficients (df_model=${M}).` };
  }

  // Code binary outcome
  const rawCleanOutcomes = cleanData.map(d => d[outcomeVar]);
  const distinctOutcomes = Array.from(new Set(rawCleanOutcomes)).filter(x => x !== null && x !== undefined && x !== "");

  if (distinctOutcomes.length !== 2) {
    return { error: `Binary logistic regression requires an outcome with exactly two distinct categories. Found: [${distinctOutcomes.join(", ")}].` };
  }

  const eventStr = String(outcomeEventCoding);
  if (!distinctOutcomes.map(String).includes(eventStr)) {
    return { error: `The specified event coding value "${outcomeEventCoding}" was not found in the outcome variable's actual categories.` };
  }

  const outcomeValues = rawCleanOutcomes.map(v => (String(v) === eventStr ? 1 : 0));

  // IRLS Solver / Newton-Raphson
  const maxIterations = options?.maxIterations ?? 50;
  const tolerance = options?.tolerance ?? 1e-8;
  let beta = new Array(M).fill(0);
  let converged = false;
  let iterCount = 0;
  let currentLogLikelihood = -Infinity;

  let XTX_inv: number[][] | null = null;
  let finalProbabilities: number[] = [];

  for (iterCount = 0; iterCount < maxIterations; iterCount++) {
    // 1. Compute fitted probabilities p_i
    const p = designMatrix.map(row => {
      let sum = 0;
      for (let j = 0; j < M; j++) {
        sum += row[j] * beta[j];
      }
      return 1 / (1 + Math.exp(-sum));
    });

    // Clamp probabilities to prevent log(0) and weights equal to zero
    const clampedP = p.map(pi => Math.max(1e-15, Math.min(1 - 1e-15, pi)));

    // Compute log-likelihood
    let logLikelihood = 0;
    for (let i = 0; i < N; i++) {
      const y = outcomeValues[i];
      const pi = clampedP[i];
      logLikelihood += y * Math.log(pi) + (1 - y) * Math.log(1 - pi);
    }

    // Check convergence
    if (iterCount > 0 && Math.abs(logLikelihood - currentLogLikelihood) < tolerance) {
      converged = true;
      currentLogLikelihood = logLikelihood;
      finalProbabilities = clampedP;
      break;
    }
    currentLogLikelihood = logLikelihood;

    // 2. Compute gradient (score) vector U = X^T * (y - p)
    const residuals = outcomeValues.map((y, i) => y - clampedP[i]);
    const U = new Array(M).fill(0);
    for (let j = 0; j < M; j++) {
      let sum = 0;
      for (let i = 0; i < N; i++) {
        sum += designMatrix[i][j] * residuals[i];
      }
      U[j] = sum;
    }

    // 3. Compute Hessian: H = -X^T * W * X
    // W is diagonal with w_ii = p_i * (1 - p_i)
    const W = clampedP.map(pi => Math.max(1e-12, pi * (1 - pi)));
    
    const XT_W: number[][] = [];
    for (let j = 0; j < M; j++) {
      const row: number[] = [];
      for (let i = 0; i < N; i++) {
        row.push(designMatrix[i][j] * W[i]);
      }
      XT_W.push(row);
    }
    const XT_W_X = multiply(XT_W, designMatrix);

    // Solve for step direction: XT_W_X * deltaBeta = U
    const deltaBeta = solveGaussJordan(XT_W_X, U);
    if (!deltaBeta) {
      break; // Singular Hessian matrix
    }

    // Update beta
    beta = beta.map((b, j) => b + deltaBeta[j]);
    XTX_inv = invertMatrix(XT_W_X); // For standard errors at final step or diagnostic
    finalProbabilities = clampedP;
  }

  if (iterCount === maxIterations) {
    converged = false;
  }

  // Compute final XT_W_X and XTX_inv if not already done
  if (!XTX_inv) {
    const W = finalProbabilities.map(pi => Math.max(1e-12, pi * (1 - pi)));
    const XT_W: number[][] = [];
    for (let j = 0; j < M; j++) {
      const row: number[] = [];
      for (let i = 0; i < N; i++) {
        row.push(designMatrix[i][j] * W[i]);
      }
      XT_W.push(row);
    }
    const XT_W_X = multiply(XT_W, designMatrix);
    XTX_inv = invertMatrix(XT_W_X);
  }

  if (!XTX_inv) {
    return { error: "Rank-deficient or singular design matrix / Hessian. Cannot compute standard errors." };
  }

  // Determine separation, extreme SE, and convergence status first
  let hasExtremeSE = false;
  for (let j = 0; j < M; j++) {
    const b = beta[j];
    const se = Math.sqrt(XTX_inv[j][j]);
    if (se > 15 || Math.abs(b) > 15) {
      hasExtremeSE = true;
    }
  }

  let hasPerfectPrediction = false;
  for (let i = 0; i < N; i++) {
    const pVal = finalProbabilities[i];
    if (pVal < 1e-5 || pVal > 1 - 1e-5) {
      hasPerfectPrediction = true;
    }
  }

  const modelIsUnstable = hasExtremeSE || hasPerfectPrediction || !converged;
  const inferenceStatus = !converged ? "non-estimable" : (modelIsUnstable ? "unstable" : "estimable");

  const diagnosticsWarnings: string[] = [];

  if (!converged) {
    diagnosticsWarnings.push("Non-convergence warning: The optimization algorithm did not converge within the maximum iteration count.");
  }
  if (hasExtremeSE) {
    diagnosticsWarnings.push("Extreme coefficient or standard error warning: Estimates may be unstable.");
  }
  if (hasPerfectPrediction) {
    diagnosticsWarnings.push("Separation / perfect prediction warning detected: Quasi-complete separation may have occurred.");
  }

  if (diagnosticsWarnings.length === 0) {
    diagnosticsWarnings.push("No strong diagnostic evidence detected.");
  }

  // Null model log-likelihood (intercept-only model)
  const meanY = jStat.mean(outcomeValues);
  const clampedMeanY = Math.max(1e-15, Math.min(1 - 1e-15, meanY));
  const nullLogLikelihood = N * (clampedMeanY * Math.log(clampedMeanY) + (1 - clampedMeanY) * Math.log(1 - clampedMeanY));

  // Likelihood ratio test
  const LRStat = 2 * (currentLogLikelihood - nullLogLikelihood);
  const dfModel = P;
  const modelP = dfModel === 0 ? 1.0 : 1 - jStat.chisquare.cdf(LRStat, dfModel);

  // AIC
  const AIC = -2 * currentLogLikelihood + 2 * M;

  // Coefficient table
  const alpha = 1 - confLevel;
  const zCrit = jStat.normal.inv(1 - alpha / 2, 0, 1);

  const coefTable: any[] = [];
  const paramNames = ["(Intercept)", ...predictorNames];

  for (let j = 0; j < M; j++) {
    const b = beta[j];
    const se = Math.sqrt(XTX_inv[j][j]);
    const zStat = se === 0 ? 0 : b / se;
    const pVal = 2 * (1 - jStat.normal.cdf(Math.abs(zStat), 0, 1));
    const ciLower = b - zCrit * se;
    const ciUpper = b + zCrit * se;

    const oddsRatio = Math.exp(b);
    const orLower = Math.exp(ciLower);
    const orUpper = Math.exp(ciUpper);

    coefTable.push({
      term: paramNames[j],
      estimate: b,
      std_error: se,
      statistic: zStat,
      p_value: pVal,
      ci: { lower: ciLower, upper: ciUpper, level: confLevel },
      odds_ratio: oddsRatio,
      ci_odds_ratio: { lower: orLower, upper: orUpper, level: confLevel },
      is_unstable: modelIsUnstable,
      trustworthy: !modelIsUnstable,
      inference_status: inferenceStatus,
      status_note: modelIsUnstable
        ? "Warning: Inference is unstable or non-estimable due to separation, extreme estimates, or non-convergence."
        : "Estimable"
    });
  }

  return {
    N,
    dfModel,
    converged,
    optimizerConverged: converged,
    inferenceStatus,
    iterations: iterCount,
    logLikelihood: currentLogLikelihood,
    nullLogLikelihood,
    likelihoodRatioStatistic: LRStat,
    pValue: modelP,
    aic: AIC,
    coefficients: coefTable,
    diagnostics: diagnosticsWarnings,
    codingMaps,
    numericalMethod: "Newton-Raphson / IRLS with probability stabilization",
    original_N: originalN,
    analyzed_N: N,
    excluded_N: originalN - N,
    missing_data_policy_applied: missingPolicy,
    maxIterations,
    convergenceTolerance: tolerance
  };
}
