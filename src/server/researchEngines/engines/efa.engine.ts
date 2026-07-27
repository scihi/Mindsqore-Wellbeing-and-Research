import { runEfaAnalysis } from "../../../services/efaEngine.ts";
import type { EngineConfig } from "../types.ts";

export const efaEngineConfig: EngineConfig = {
  key: "efa",
  label: "EFA Configuration",
  draftsTable: "efa_configuration_drafts",
  versionsTable: "efa_configuration_versions",
  resultsTable: "efa_result_sets",
  resultsFkColumn: "efa_version_id",
  idPrefix: { draft: "efd", version: "efv", result: "efr" },
  defaultDraftName: "New EFA Configuration Draft",

  fields: [
    { key: "items", column: "items", json: true, default: [] },
    { key: "missingDataPolicy", column: "missing_data_policy", json: false, default: "listwise" },
    { key: "extractionMethod", column: "extraction_method", json: false, default: "pa" },
    { key: "factorRetentionConfig", column: "factor_retention_config", json: true, default: { parallelReps: 30, parallelSeed: 42 } },
    { key: "factorCount", column: "factor_count", json: false, default: 0 },
    { key: "rotationMethod", column: "rotation_method", json: false, default: "varimax" },
    { key: "rotationParameters", column: "rotation_parameters", json: true, default: { power: 4 } },
    { key: "convergenceControls", column: "convergence_controls", json: true, default: { maxIterations: 100, tolerance: 1e-4 } },
    { key: "researcherNotes", column: "researcher_notes", json: false, default: "" },
  ],

  // efa_result_sets.synthetic_data_marker has a SQLite `DEFAULT 1` and was
  // never explicitly written by the old inline route either — left to the
  // column default rather than declared as a resultExtraField.

  validate: (joinedData, row) => {
    const issues: { message: string }[] = [];
    
    // Check items length
    if (!row.items || row.items.length < 3) {
      issues.push({ message: "Exploratory Factor Analysis requires at least 3 selected items to calculate." });
    }
    
    // Check unconfirmed items
    if (row.items?.some((it: any) => it.confirmed === false)) {
      issues.push({ message: "There are unconfirmed imported items in this configuration. Please review and confirm them first." });
    }

    if (row.items && row.items.length >= 3) {
      const itemsList = row.items
        .map((it: any) => typeof it === "string" ? it : (it.variableName || it.questionId || it.name || it.id))
        .filter(Boolean) as string[];

      const uniqueItems = new Set(itemsList);
      if (uniqueItems.size !== itemsList.length) {
        issues.push({ message: "Duplicate items detected. Each variable can only be included once in the EFA configuration." });
      }

      if (itemsList.length < 3) {
        issues.push({ message: "Exploratory Factor Analysis requires at least 3 items with valid variable names." });
      } else {
        // Check dataset existence and sample size
        if (!joinedData || !Array.isArray(joinedData) || joinedData.length === 0) {
          issues.push({ message: "EFA failed: The research dataset is empty or does not exist." });
        } else {
          // Check variable mappings against dataset schema
          const firstRow = joinedData[0] || {};
          const missingVars: string[] = [];
          itemsList.forEach((name) => {
            if (!(name in firstRow)) {
              missingVars.push(name);
            }
          });

          if (missingVars.length > 0) {
            issues.push({ message: `EFA failed: Question mapping error. The following variables are missing from the dataset schema: ${missingVars.join(", ")}.` });
          } else {
            // Check sample size after policy-based deletion
            const processed = joinedData.map((d) => {
              const r: Record<string, number | null> = {};
              row.items.forEach((item: any) => {
                const name = typeof item === "string" ? item : (item.variableName || item.questionId || item.name || item.id);
                if (!name) return;
                const origVal = d[name];
                if (origVal === null || origVal === undefined || origVal === "" || isNaN(Number(origVal))) {
                  r[name] = null;
                } else {
                  r[name] = Number(origVal);
                }
              });
              return r;
            });

            const listwiseClean = processed.filter((d) => {
              return itemsList.every((name) => d[name] !== null);
            });

            const analyzedN = listwiseClean.length;
            if (analyzedN < 5) {
              issues.push({ message: `EFA failed: Insufficient non-missing sample size (N=${analyzedN} complete cases). Exploratory Factor Analysis requires at least 5 complete participant cases to perform stable calculations.` });
            } else {
              // Check for zero-variance variables
              const zeroVarVars: string[] = [];
              itemsList.forEach((name) => {
                const vals = listwiseClean.map((r) => r[name] as number);
                const mean = vals.reduce((sum, v) => sum + v, 0) / vals.length;
                const ss = vals.reduce((sum, v) => sum + (v - mean) * (v - mean), 0);
                const variance = ss / (vals.length - 1);
                if (variance < 1e-12) {
                  zeroVarVars.push(name);
                }
              });

              if (zeroVarVars.length > 0) {
                issues.push({ message: `EFA failed: Zero-variance detected on the following variables: ${zeroVarVars.join(", ")}. All participant responses for these items are identical, making correlation calculations mathematically undefined.` });
              }

              const isPairwise = row.missingDataPolicy === "pairwise" || row.missing_data_policy === "pairwise";
              if (isPairwise) {
                let imputedPairCount = 0;
                const numItems = itemsList.length;
                const totalPairs = (numItems * (numItems - 1)) / 2;

                for (let i = 0; i < numItems; i++) {
                  for (let j = i + 1; j < numItems; j++) {
                    const var1 = itemsList[i];
                    const var2 = itemsList[j];
                    const pairs = processed.filter(d => d[var1] !== null && d[var2] !== null);
                    if (pairs.length < 5) {
                      imputedPairCount++;
                    }
                  }
                }

                if (totalPairs > 0 && (imputedPairCount / totalPairs) > 0.10) {
                  const pct = ((imputedPairCount / totalPairs) * 100).toFixed(1);
                  issues.push({
                    message: `EFA failed: Insufficient pairwise overlap. ${imputedPairCount} out of ${totalPairs} off-diagonal item pairs (${pct}%) have fewer than 5 overlapping participant responses, exceeding the 10% maximum threshold for pairwise imputation.`
                  });
                }
              }
            }
          }
        }
      }
    }

    return { isValid: issues.length === 0, issues };
  },

  resultExtraFields: [
    { key: "syntheticDataMarker", column: "synthetic_data_marker", json: false, default: 1 }
  ],

  buildRunResultExtra: (result, row) => ({
    syntheticDataMarker: result?.isSyntheticData ? 1 : 0
  }),

  compute: (joinedData, row) =>
    runEfaAnalysis(
      joinedData,
      row.items,
      row.missing_data_policy || "listwise",
      row.extraction_method || "pa",
      row.rotation_method || "varimax",
      row.factor_count || 0,
      row.rotation_parameters?.power || 4,
      row.factor_retention_config?.parallelReps || 30,
      row.factor_retention_config?.parallelSeed || 42,
      (joinedData as any).isSynthetic
    ),
};
