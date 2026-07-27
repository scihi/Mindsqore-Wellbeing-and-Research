import { NormDefinition } from './normsTypes';

export interface NormResult {
  sourceId: string;
  rawScore: number;
  standardScore: number | null;
  percentile: number | null;
  interpretation: string | null;
  confidenceInterval?: [number, number];
}

export function convertRawToNormative(testScore: number, norm: NormDefinition): NormResult {
  let matchedValue: number | null = null;
  let label = 'Unknown';
  let ci: [number, number] | undefined = undefined;

  // Exact match
  const matchedRow = norm.rows.find(r => r.rawScore === testScore);
  
  if (matchedRow) {
    matchedValue = matchedRow.normValue;
    label = matchedRow.interpretationLabel || 'Matched Row';
    if (matchedRow.confidenceMin !== undefined && matchedRow.confidenceMax !== undefined) {
      ci = [matchedRow.confidenceMin, matchedRow.confidenceMax];
    } else if (norm.statisticalParameters?.standardErrorOfMeasurement) {
      const sem = norm.statisticalParameters.standardErrorOfMeasurement;
      const lower = Math.max(0, matchedValue - 1.96 * sem);
      const upper = Math.min(100, matchedValue + 1.96 * sem);
      ci = [lower, upper];
    }
  } else {
    // Interpolation or out-of-range
    if (norm.rows.length > 0) {
      const sortedRows = [...norm.rows].sort((a, b) => a.rawScore - b.rawScore);
      if (testScore < sortedRows[0].rawScore) {
        if (norm.outOfRangePolicy === 'clamp') {
          matchedValue = sortedRows[0].normValue;
          label = sortedRows[0].interpretationLabel || 'Floor';
        }
      } else if (testScore > sortedRows[sortedRows.length - 1].rawScore) {
        if (norm.outOfRangePolicy === 'clamp') {
          matchedValue = sortedRows[sortedRows.length - 1].normValue;
          label = sortedRows[sortedRows.length - 1].interpretationLabel || 'Ceiling';
        }
      } else {
        // Linear interpolation
        let lower = sortedRows[0];
        let upper = sortedRows[sortedRows.length - 1];
        
        for (let i = 0; i < sortedRows.length - 1; i++) {
          if (sortedRows[i].rawScore <= testScore && sortedRows[i+1].rawScore >= testScore) {
            lower = sortedRows[i];
            upper = sortedRows[i+1];
            break;
          }
        }
        
        const ratio = (testScore - lower.rawScore) / (upper.rawScore - lower.rawScore);
        matchedValue = lower.normValue + ratio * (upper.normValue - lower.normValue);
        label = 'Interpolated Value';
      }
    }
  }

  const standardScore = norm.normType === 'standard_score' || norm.normType === 't_score' ? matchedValue : null;
  const percentile = norm.normType === 'percentile' ? matchedValue : null;

  return {
    sourceId: norm.id,
    rawScore: testScore,
    standardScore,
    percentile,
    interpretation: label,
    confidenceInterval: ci
  };
}
