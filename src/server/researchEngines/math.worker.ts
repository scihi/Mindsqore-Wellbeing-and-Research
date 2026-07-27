import { parentPort, workerData } from "node:worker_threads";
import { runPsychometricAnalysis } from "../../services/psychometricEngine.ts";
import { runEfaAnalysis } from "../../services/efaEngine.ts";
import { runLinearRegression, runBinaryLogisticRegression } from "../../services/modelingEngine.ts";

function executeMath() {
  if (!parentPort) {
    throw new Error("This script must be run as a worker thread.");
  }

  const { type, joinedData, row } = workerData;

  try {
    let result: any;

    if (type === "psychometric") {
      result = runPsychometricAnalysis(
        joinedData,
        row.items,
        row.missing_data_policy || "listwise",
        row.reliability_options || {}
      );
    } else if (type === "efa") {
      const isSyntheticData = workerData.isSynthetic || joinedData.isSynthetic || false;
      result = runEfaAnalysis(
        joinedData,
        row.items,
        row.missing_data_policy || "listwise",
        row.extraction_method || "pa",
        row.rotation_method || "varimax",
        row.factor_count || 0,
        row.rotation_parameters?.power || 4,
        row.factor_retention_config?.parallelReps || 30,
        row.factor_retention_config?.parallelSeed || 42,
        isSyntheticData
      );
    } else if (type === "model") {
      const modelFamily = row.model_family;
      if (modelFamily === "simple-linear" || modelFamily === "multiple-linear") {
        result = runLinearRegression(
          joinedData,
          row.outcome_variable,
          row.predictor_variables,
          row.categorical_coding || {},
          row.missing_data_policy || "listwise",
          row.confidence_level || 0.95
        );
      } else if (modelFamily === "binary-logistic") {
        result = runBinaryLogisticRegression(
          joinedData,
          row.outcome_variable,
          row.predictor_variables,
          row.categorical_coding || {},
          row.logistic_event_coding,
          row.missing_data_policy || "listwise",
          row.confidence_level || 0.95,
          row.model_options
        );
      } else {
        throw new Error(`Unsupported model family: ${modelFamily}`);
      }
    } else if (type === "battery_score") {
      const responses = workerData.responses || {};
      const answerKeys: Record<string, string> = workerData.answerKeys || {
        q1: "127", q2: "42", q3: "No ZORGS are FLIPS", q4: "Cheese", q5: "Sphere",
        q6: "64", q7: "250 m", q8: "Pyramid", q9: "T", q10: "5 hours",
        q11: "Perpetual", q12: "Practical", q13: "Designing", q14: "Oblivious", q15: "Unrefined",
        q16: "Sealed", q17: "Calmness under pressure", q18: "Spiteful", q19: "Fact", q20: "Extremely careful",
        q21: "9", q22: "Word C", q23: "2, 10, 4", q24: "8", q25: "CHARLIE",
        q26: "32", q27: "Press B", q28: "5", q29: "EJOE", q30: "True"
      };

      let gfRaw = 0;
      for (let i = 1; i <= 10; i++) {
        const qId = `q${i}`;
        const userVal = responses[qId] || responses[`mscib_gf_${i}`];
        if (userVal === answerKeys[qId] || String(userVal) === "1" || (userVal === "B" && qId === "q1")) gfRaw++;
      }

      let gcRaw = 0;
      for (let i = 11; i <= 20; i++) {
        const qId = `q${i}`;
        const userVal = responses[qId] || responses[`mscib_gc_${i - 10}`];
        if (userVal === answerKeys[qId] || String(userVal) === "1") gcRaw++;
      }

      let gwmRaw = 0;
      for (let i = 21; i <= 30; i++) {
        const qId = `q${i}`;
        const userVal = responses[qId] || responses[`mscib_gwm_${i - 20}`];
        if (userVal === answerKeys[qId] || String(userVal) === "1") gwmRaw++;
      }

      const cogTotalRaw = gfRaw + gcRaw + gwmRaw;
      const mu = workerData.normMean ?? 18.50;
      const sigma = workerData.normSd ?? 5.20;
      const iqMean = workerData.iqMean ?? 100;
      const iqSd = workerData.iqSd ?? 15;

      const compositeIq = Math.round(iqMean + iqSd * ((cogTotalRaw - mu) / sigma));

      // Likert items 31..40
      const reverseQIds = ["q33", "q35", "q37", "q40", "mscib_geq_3_r", "mscib_geq_5_r", "mscib_geq_7_r", "mscib_geq_10_r"];
      let geqRaw = 0;
      for (let i = 31; i <= 40; i++) {
        const qId = `q${i}`;
        let rawVal = Number(responses[qId] || responses[`mscib_geq_${i - 30}`] || responses[`mscib_geq_${i - 30}_r`] || 3);
        if (isNaN(rawVal)) rawVal = 3;
        
        const isReverse = reverseQIds.includes(qId) || i === 33 || i === 35 || i === 37 || i === 40;
        if (isReverse) {
          geqRaw += (6 - rawVal);
        } else {
          geqRaw += rawVal;
        }
      }

      const eqIndex = Number((geqRaw / 10).toFixed(2));

      result = {
        mscib_gf_raw: gfRaw,
        mscib_gc_raw: gcRaw,
        mscib_gwm_raw: gwmRaw,
        mscib_cognitive_total_raw: cogTotalRaw,
        mscib_composite_iq: compositeIq,
        mscib_geq_raw: geqRaw,
        mscib_eq_index: eqIndex,
        raw_score: cogTotalRaw,
        iq: compositeIq
      };
    } else {
      throw new Error(`Unknown analysis type: ${type}`);
    }

    parentPort.postMessage({ success: true, result });
  } catch (error: any) {
    parentPort.postMessage({ success: false, error: error.message || String(error) });
  }
}

executeMath();
