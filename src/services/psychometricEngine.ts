import jStat from "jstat";

export interface PsychometricItemConfig {
  variableName: string;
  itemLabel: string;
  reverse: boolean;
  min?: number;
  max?: number;
}

export interface PsychometricAnalysisOptions {
  confidenceLevel?: number;
  bootstrapIterations?: number;
}

export interface PsychometricItemStats {
  variableName: string;
  validN: number;
  missingN: number;
  mean: number | null;
  median: number | null;
  sd: number | null;
  variance: number | null;
  min: number | null;
  max: number | null;
  floorProportion: number | null;
  ceilingProportion: number | null;
}

export interface PsychometricItemTotalResult {
  variableName: string;
  rawCorrelation: number | null;
  correctedCorrelation: number | null;
  alphaIfDeleted: number | null;
  alphaIfDeletedChange: number | null;
  analyzedN: number;
}

export interface PsychometricEngineResult {
  originalN: number;
  analyzedN: number;
  excludedN: number;
  missingDataPolicy: string;
  itemsCount: number;
  cronbachAlpha: number | null;
  standardizedAlpha: number | null;
  itemStats: PsychometricItemStats[];
  correlationMatrix: (number | null)[][];
  pairwiseNMatrix?: (number | null)[][];
  itemTotalResults: PsychometricItemTotalResult[];
  diagnostics: string[];
  warnings: string[];
  methodMetadata: {
    engineVersion: string;
    computationTimestamp: string;
    method: string;
  };
}

export interface ValidationIssue {
  type: "error" | "warning";
  message: string;
}

export interface PsychometricValidationResult {
  isValid: boolean;
  issues: ValidationIssue[];
}

/**
 * Helper to normalize items whether provided as strings or objects
 */
export function normalizePsychometricItems(items: any[]): PsychometricItemConfig[] {
  if (!Array.isArray(items)) return [];
  return items.map(item => {
    if (typeof item === "string") {
      return { variableName: item, itemLabel: item, reverse: false };
    }
    if (item && typeof item === "object") {
      const variableName = item.variableName || item.questionId || item.name || item.id || "";
      return {
        variableName,
        itemLabel: item.itemLabel || item.label || variableName,
        reverse: Boolean(item.reverse),
        min: item.min,
        max: item.max
      };
    }
    return { variableName: "", itemLabel: "", reverse: false };
  });
}

/**
 * Validates the psychometric item configuration and data availability.
 */
export function validatePsychometricConfig(
  rawData: any[],
  rawItems: any[],
  missingDataPolicy: string = "listwise"
): PsychometricValidationResult {
  const issues: ValidationIssue[] = [];
  const items = normalizePsychometricItems(rawItems);

  // 1. Basic checks
  if (!items || items.length === 0) {
    issues.push({ type: "error", message: "No items selected for analysis." });
    return { isValid: false, issues };
  }

  if (items.length < 2) {
    issues.push({ type: "error", message: "At least two selected items are required for reliability and item analysis." });
  }

  // Check duplicate item identities
  const seenItems = new Set<string>();
  for (const item of items) {
    if (!item.variableName) {
      issues.push({ type: "error", message: "Item variable name cannot be empty." });
      continue;
    }
    if (seenItems.has(item.variableName)) {
      issues.push({ type: "error", message: `Duplicate item variable detected: "${item.variableName}".` });
    }
    seenItems.add(item.variableName);

    // Validate reverse-code bounds
    if (item.reverse) {
      if (item.min === undefined || item.max === undefined || isNaN(item.min) || isNaN(item.max)) {
        issues.push({ type: "error", message: `Item "${item.variableName}" is configured for reverse coding but is missing valid min/max bounds.` });
      } else if (item.min >= item.max) {
        issues.push({ type: "error", message: `Item "${item.variableName}" reverse bounds are invalid: min (${item.min}) must be less than max (${item.max}).` });
      }
    }
  }

  if (!rawData || rawData.length === 0) {
    issues.push({ type: "error", message: "Dataset is empty." });
    return { isValid: false, issues };
  }

  // Validate variables existence and data types
  const allKeys = Object.keys(rawData[0] || {});
  const activeItems = items.filter(item => item.variableName && allKeys.includes(item.variableName));

  for (const item of items) {
    if (!allKeys.includes(item.variableName)) {
      issues.push({ type: "error", message: `Variable "${item.variableName}" does not exist in the dataset.` });
    }
  }

  // Pre-analyze values
  const listwiseCleanData = rawData.filter(d => {
    return activeItems.every(item => {
      const val = d[item.variableName];
      return val !== null && val !== undefined && val !== "" && !isNaN(Number(val));
    });
  });

  const N_listwise = listwiseCleanData.length;

  if (missingDataPolicy === "listwise" && N_listwise < 3) {
    issues.push({ type: "error", message: `Insufficient sample size under listwise deletion (N=${N_listwise}). At least 3 complete cases are required.` });
  }

  // Check each active item for zero-variance on clean listwise data
  for (const item of activeItems) {
    const vals = listwiseCleanData.map(d => {
      let v = Number(d[item.variableName]);
      if (item.reverse && item.min !== undefined && item.max !== undefined) {
        v = item.min + item.max - v;
      }
      return v;
    });

    if (vals.length > 0) {
      const minVal = Math.min(...vals);
      const maxVal = Math.max(...vals);
      if (minVal === maxVal) {
        issues.push({ type: "warning", message: `Variable "${item.variableName}" has zero variance (all values are ${minVal}).` });
      }
    }
  }

  const isValid = !issues.some(issue => issue.type === "error");
  return { isValid, issues };
}

/**
 * Runs Classical Test Theory (CTT) item and reliability analyses.
 */
export function runPsychometricAnalysis(
  rawData: any[],
  rawItems: any[],
  missingDataPolicy: string = "listwise",
  options: PsychometricAnalysisOptions = {}
): PsychometricEngineResult {
  const items = normalizePsychometricItems(rawItems);
  const warnings: string[] = [];
  const diagnostics: string[] = [];
  const timestamp = new Date().toISOString();

  // Validate first
  const validation = validatePsychometricConfig(rawData, items, missingDataPolicy);
  if (!validation.isValid) {
    const errors = validation.issues.filter(i => i.type === "error").map(i => i.message);
    throw new Error(`Validation failed: ${errors.join("; ")}`);
  }

  // Propagate warnings from validation
  validation.issues.filter(i => i.type === "warning").forEach(i => {
    warnings.push(i.message);
  });

  const originalN = rawData.length;

  // 1. Process data & reverse coding
  // Extract and clean raw numeric values. Any non-numeric, null, undefined, or empty string is treated as missing.
  const processedData = rawData.map((d, index) => {
    const row: Record<string, number | null> = {};
    items.forEach(item => {
      const origVal = d[item.variableName];
      if (origVal === null || origVal === undefined || origVal === "" || isNaN(Number(origVal))) {
        row[item.variableName] = null;
      } else {
        let val = Number(origVal);
        if (item.reverse && item.min !== undefined && item.max !== undefined) {
          val = item.min + item.max - val;
        }
        row[item.variableName] = val;
      }
    });
    return row;
  });

  // 2. Perform missing data filtering
  // Listwise subset (used for alpha, item-total stats, etc.)
  const listwiseClean = processedData.filter(d => {
    return items.every(item => d[item.variableName] !== null);
  });

  const analyzedN = listwiseClean.length;
  const excludedN = originalN - analyzedN;

  // Warn if low N
  if (analyzedN < 10) {
    warnings.push(`Low sample size detected (N=${analyzedN}). Psychometric estimates may be unstable.`);
    diagnostics.push("Interpret with caution: Very low sample size for reliability estimation.");
  }

  // 3. Item-level Descriptive Statistics (on available values per item if pairwise is allowed, else listwise)
  const itemStats: PsychometricItemStats[] = [];
  items.forEach(item => {
    // Choose data source based on policy for descriptive statistics
    const dataSource = missingDataPolicy === "pairwise" ? processedData : listwiseClean;
    const validVals = dataSource
      .map(d => d[item.variableName])
      .filter((v): v is number => v !== null);

    const validN = validVals.length;
    const missingN = originalN - validN;

    if (validN === 0) {
      itemStats.push({
        variableName: item.variableName,
        validN: 0,
        missingN,
        mean: null,
        median: null,
        sd: null,
        variance: null,
        min: null,
        max: null,
        floorProportion: null,
        ceilingProportion: null
      });
      return;
    }

    const mean = jStat.mean(validVals);
    const median = jStat.median(validVals);
    const variance = validN > 1 ? jStat.variance(validVals, true) : 0; // sample variance
    const sd = Math.sqrt(variance);
    const min = Math.min(...validVals);
    const max = Math.max(...validVals);

    const floorCount = validVals.filter(v => v === min).length;
    const ceilingCount = validVals.filter(v => v === max).length;
    const floorProportion = floorCount / validN;
    const ceilingProportion = ceilingCount / validN;

    itemStats.push({
      variableName: item.variableName,
      validN,
      missingN,
      mean,
      median,
      sd,
      variance,
      min,
      max,
      floorProportion,
      ceilingProportion
    });

    // Check floor/ceiling thresholds (e.g. > 15% high concentration warning)
    if (floorProportion > 0.15) {
      diagnostics.push(`Potential psychometric concern: High floor concentration (${(floorProportion * 100).toFixed(1)}%) on item "${item.variableName}".`);
    }
    if (ceilingProportion > 0.15) {
      diagnostics.push(`Potential psychometric concern: High ceiling concentration (${(ceilingProportion * 100).toFixed(1)}%) on item "${item.variableName}".`);
    }
  });

  // 4. Inter-item Pearson Correlation Matrix (on complete cases listwise, or pairwise-complete)
  const numItems = items.length;
  const correlationMatrix: (number | null)[][] = Array.from({ length: numItems }, () => new Array(numItems).fill(null));
  const pairwiseNMatrix: (number | null)[][] = Array.from({ length: numItems }, () => new Array(numItems).fill(null));

  for (let i = 0; i < numItems; i++) {
    correlationMatrix[i][i] = 1.0;
    pairwiseNMatrix[i][i] = missingDataPolicy === "pairwise" ? itemStats[i].validN : analyzedN;

    for (let j = i + 1; j < numItems; j++) {
      const var1 = items[i].variableName;
      const var2 = items[j].variableName;

      // Extract pairs based on missing-data policy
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
      pairwiseNMatrix[i][j] = pairN;
      pairwiseNMatrix[j][i] = pairN;

      if (pairN < 3) {
        correlationMatrix[i][j] = null;
        correlationMatrix[j][i] = null;
        warnings.push(`Insufficient overlap between items "${var1}" and "${var2}" (N=${pairN}) to calculate correlation.`);
        continue;
      }

      const x1 = pairs.map(p => p[0]);
      const x2 = pairs.map(p => p[1]);

      const sd1 = Math.sqrt(jStat.variance(x1, true));
      const sd2 = Math.sqrt(jStat.variance(x2, true));

      if (sd1 === 0 || sd2 === 0) {
        correlationMatrix[i][j] = null;
        correlationMatrix[j][i] = null;
        warnings.push(`Zero variance on one or both variables: "${var1}" or "${var2}". Correlation undefined.`);
      } else {
        const corr = jStat.corrcoeff(x1, x2);
        correlationMatrix[i][j] = isNaN(corr) ? null : corr;
        correlationMatrix[j][i] = isNaN(corr) ? null : corr;

        // Check redundency threshold (> 0.85 as indicator)
        if (corr > 0.85) {
          diagnostics.push(`Potential psychometric concern: Extremely high correlation (r = ${corr.toFixed(3)}) between "${var1}" and "${var2}", indicating possible redundant measurement.`);
        }
      }
    }
  }

  // 5. Cronbach's Alpha (on complete cases listwise)
  let cronbachAlpha: number | null = null;
  let standardizedAlpha: number | null = null;

  if (analyzedN >= 2 && numItems >= 2) {
    const listwiseItemVars = items.map(item => {
      return listwiseClean.map(row => row[item.variableName] as number);
    });

    const individualVariances = listwiseItemVars.map(v => jStat.variance(v, true));
    const sumIndividualVariances = individualVariances.reduce((a, b) => a + b, 0);

    // Compute total scores variance
    const totalScores = listwiseClean.map(row => {
      return items.reduce((sum, item) => sum + (row[item.variableName] as number), 0);
    });
    const totalVariance = jStat.variance(totalScores, true);

    if (totalVariance === 0) {
      warnings.push("Total score variance is zero. Cronbach's alpha cannot be calculated.");
    } else {
      cronbachAlpha = (numItems / (numItems - 1)) * (1 - sumIndividualVariances / totalVariance);
      if (cronbachAlpha < 0) {
        diagnostics.push(`Interpret with caution: Negative Cronbach's alpha estimate (${cronbachAlpha.toFixed(3)}). This indicates serious coding errors or mixed item directions.`);
      }
    }

    // Standardized Alpha
    // Extract non-diagonal correlation coefficients (using complete-case listwise correlation matrix for standardized alpha)
    const listwiseCorrs: number[] = [];
    for (let i = 0; i < numItems; i++) {
      for (let j = i + 1; j < numItems; j++) {
        // compute complete-case correlation
        const var1 = items[i].variableName;
        const var2 = items[j].variableName;
        const x1 = listwiseClean.map(row => row[var1] as number);
        const x2 = listwiseClean.map(row => row[var2] as number);
        const sd1 = Math.sqrt(jStat.variance(x1, true));
        const sd2 = Math.sqrt(jStat.variance(x2, true));
        if (sd1 > 0 && sd2 > 0) {
          const r = jStat.corrcoeff(x1, x2);
          if (!isNaN(r)) listwiseCorrs.push(r);
        }
      }
    }

    if (listwiseCorrs.length > 0) {
      const meanCorr = listwiseCorrs.reduce((a, b) => a + b, 0) / listwiseCorrs.length;
      if (meanCorr < 0) {
        diagnostics.push(`Potential psychometric concern: Negative average inter-item correlation (${meanCorr.toFixed(3)}). Ensure all items are coded in the same conceptual direction.`);
      }
      standardizedAlpha = (numItems * meanCorr) / (1 + (numItems - 1) * meanCorr);
    }
  }

  // 6. Item-Total and Corrected Item-Total Correlations, and Alpha-if-Item-Deleted
  // Computed using the SAME listwise-deleted complete-case dataset to maintain a constant sample N.
  const itemTotalResults: PsychometricItemTotalResult[] = [];

  if (analyzedN >= 2 && numItems >= 2) {
    // Total score for each case
    const totalScores = listwiseClean.map(row => {
      return items.reduce((sum, item) => sum + (row[item.variableName] as number), 0);
    });

    items.forEach((item, index) => {
      const varName = item.variableName;
      const x_item = listwiseClean.map(row => row[varName] as number);

      // Raw total score correlation
      let rawCorrelation: number | null = null;
      const sdItem = Math.sqrt(jStat.variance(x_item, true));
      const sdTotal = Math.sqrt(jStat.variance(totalScores, true));

      if (sdItem > 0 && sdTotal > 0) {
        const r_raw = jStat.corrcoeff(x_item, totalScores);
        rawCorrelation = isNaN(r_raw) ? null : r_raw;
      }

      // Corrected total score (excluding target item)
      const correctedTotalScores = listwiseClean.map((row, i) => totalScores[i] - (row[varName] as number));
      let correctedCorrelation: number | null = null;
      const sdCorrTotal = Math.sqrt(jStat.variance(correctedTotalScores, true));

      if (sdItem > 0 && sdCorrTotal > 0) {
        const r_corr = jStat.corrcoeff(x_item, correctedTotalScores);
        correctedCorrelation = isNaN(r_corr) ? null : r_corr;

        if (correctedCorrelation !== null && correctedCorrelation < 0.20) {
          diagnostics.push(`Potential psychometric concern: Low corrected item-total correlation (r_corrected = ${correctedCorrelation.toFixed(3)}) on item "${varName}".`);
        }
      }

      // Alpha if item deleted (using SAME listwise cases)
      let alphaIfDeleted: number | null = null;
      let alphaIfDeletedChange: number | null = null;

      if (numItems > 2) {
        // Remaining items
        const remainingItems = items.filter(it => it.variableName !== varName);
        const remainingItemVars = remainingItems.map(it => {
          return listwiseClean.map(row => row[it.variableName] as number);
        });

        const sumRemainingVariances = remainingItemVars
          .map(v => jStat.variance(v, true))
          .reduce((a, b) => a + b, 0);

        const remainingTotalScores = listwiseClean.map(row => {
          return remainingItems.reduce((sum, it) => sum + (row[it.variableName] as number), 0);
        });
        const remainingTotalVariance = jStat.variance(remainingTotalScores, true);

        if (remainingTotalVariance > 0) {
          const k_rem = numItems - 1;
          alphaIfDeleted = (k_rem / (k_rem - 1)) * (1 - sumRemainingVariances / remainingTotalVariance);
          if (cronbachAlpha !== null) {
            alphaIfDeletedChange = alphaIfDeleted - cronbachAlpha;
          }
        }
      }

      itemTotalResults.push({
        variableName: varName,
        rawCorrelation,
        correctedCorrelation,
        alphaIfDeleted,
        alphaIfDeletedChange,
        analyzedN
      });
    });
  }

  if (diagnostics.length === 0) {
    diagnostics.push("No strong diagnostic evidence detected: Core parameters meet standard descriptive CTT bounds.");
  }

  return {
    originalN,
    analyzedN,
    excludedN,
    missingDataPolicy,
    itemsCount: numItems,
    cronbachAlpha,
    standardizedAlpha,
    itemStats,
    correlationMatrix,
    pairwiseNMatrix: missingDataPolicy === "pairwise" ? pairwiseNMatrix : undefined,
    itemTotalResults,
    diagnostics,
    warnings,
    methodMetadata: {
      engineVersion: "CTT-v1.0.0",
      computationTimestamp: timestamp,
      method: "Classical Test Theory (CTT) & Cronbach's Alpha"
    }
  };
}
