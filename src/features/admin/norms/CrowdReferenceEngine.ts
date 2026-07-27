import { CrowdEligibilityRules, CrowdReferenceVersion, CrowdReferenceStatus, NormTargetType } from './normsTypes';
import { SessionResult, BatterySession } from '../../../types';

/**
 * Handles statistical math and filtering for participant sessions
 */
export const CrowdReferenceEngine = {
  /**
   * Filter and collect eligible scores for a given target
   */
  getEligibleScores: (
    targetId: string,
    targetType: NormTargetType,
    allQuestionnaireSessions: SessionResult[],
    allBatterySessions: BatterySession[],
    rules: CrowdEligibilityRules
  ): { score: number; userId?: string; date: string }[] => {
    const eligible: { score: number; userId?: string; date: string }[] = [];

    if (targetType === 'scale') {
      allQuestionnaireSessions.forEach(s => {
        // Apply eligibility filters
        if (s.questionnaireId !== targetId) return;
        if (!s.completedAt) return; // Incomplete filter
        if (rules.allowedVersions.length > 0 && !rules.allowedVersions.includes(s.version || 1)) return;
        
        // Exclude system/admin sandbox accounts if flagged
        if (rules.excludeAdmins && s.userId === 'u-demo-admin') return; 
        if (rules.excludeSandbox && (s.id.startsWith('sandbox-') || s.userId === 'admin')) return;

        const score = s.results?.score;
        if (score !== undefined && score !== null) {
          eligible.push({
            score,
            userId: s.userId,
            date: s.completedAt
          });
        }
      });
    } else if (targetType === 'battery_subtest') {
      allBatterySessions.forEach(s => {
        if (!s.completedAt || s.status !== 'completed') return;
        if (rules.allowedVersions.length > 0 && !rules.allowedVersions.includes(s.batteryVersion)) return;
        if (rules.excludeAdmins && s.userId === 'admin') return;

        const compResult = s.results?.componentResults?.[targetId];
        if (compResult && compResult.rawScore !== undefined) {
          eligible.push({
            score: compResult.rawScore,
            userId: s.userId,
            date: s.completedAt
          });
        }
      });
    } else if (targetType === 'battery') {
      allBatterySessions.forEach(s => {
        if (s.batteryId !== targetId) return;
        if (!s.completedAt || s.status !== 'completed') return;
        if (rules.allowedVersions.length > 0 && !rules.allowedVersions.includes(s.batteryVersion)) return;
        if (rules.excludeAdmins && s.userId === 'admin') return;

        // Calculate a score for battery (overallReasoningIndex or first composite calculation result)
        let score = 0;
        if (s.results) {
          const compositeScores = Object.values(s.results.compositeResults);
          if (compositeScores.length > 0) {
            score = compositeScores[0];
          } else {
            const domainScores = Object.values(s.results.domainResults);
            if (domainScores.length > 0) {
              score = domainScores.reduce((a, b) => a + b, 0) / domainScores.length;
            }
          }
          eligible.push({
            score,
            userId: s.userId,
            date: s.completedAt
          });
        }
      });
    }

    // Additional deduplication to remove duplicate sessions from the same user on the same day if flagged
    if (rules.excludeManuallyFlagged) {
      // In a real database we would check flags. Locally, we keep all unique scores.
    }

    return eligible;
  },

  /**
   * Calculate descriptive statistics
   */
  calculateStats: (scores: number[]): CrowdReferenceVersion['stats'] => {
    if (scores.length === 0) {
      return { mean: 0, median: 0, sd: 0, variance: 0, min: 0, max: 0, iqr: 0 };
    }

    const sorted = [...scores].sort((a, b) => a - b);
    const n = sorted.length;

    // Mean
    const sum = sorted.reduce((a, b) => a + b, 0);
    const mean = sum / n;

    // Median
    let median = 0;
    if (n % 2 === 0) {
      median = (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    } else {
      median = sorted[Math.floor(n / 2)];
    }

    // Variance & SD
    const squareDiffs = sorted.map(value => Math.pow(value - mean, 2));
    const variance = squareDiffs.reduce((a, b) => a + b, 0) / Math.max(1, n - 1);
    const sd = Math.sqrt(variance);

    // Min & Max
    const min = sorted[0];
    const max = sorted[n - 1];

    // IQR (Q1 and Q3)
    const getPercentile = (p: number) => {
      const index = (n - 1) * p;
      const lower = Math.floor(index);
      const upper = Math.ceil(index);
      const weight = index - lower;
      return sorted[lower] * (1 - weight) + sorted[upper] * weight;
    };

    const q1 = getPercentile(0.25);
    const q3 = getPercentile(0.75);
    const iqr = q3 - q1;

    // Trimmed Mean (10% trimmed: remove top 10% and bottom 10%)
    const trimCount = Math.floor(n * 0.1);
    let trimmedMean = mean;
    if (n > 4 && trimCount > 0) {
      const trimmedScores = sorted.slice(trimCount, n - trimCount);
      trimmedMean = trimmedScores.reduce((a, b) => a + b, 0) / trimmedScores.length;
    }

    return {
      mean: parseFloat(mean.toFixed(2)),
      median: parseFloat(median.toFixed(2)),
      sd: parseFloat(sd.toFixed(2)),
      variance: parseFloat(variance.toFixed(2)),
      min,
      max,
      iqr: parseFloat(iqr.toFixed(2)),
      trimmedMean: parseFloat(trimmedMean.toFixed(2))
    };
  },

  /**
   * Calculate percentile distribution mapping (from percentile 1 to 99)
   */
  calculatePercentileDistribution: (scores: number[]): { percentile: number; rawScore: number }[] => {
    if (scores.length === 0) return [];
    const sorted = [...scores].sort((a, b) => a - b);
    const n = sorted.length;

    const percentilesToCalc = [
      1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99
    ];

    return percentilesToCalc.map(p => {
      const idx = (n - 1) * (p / 100);
      const lower = Math.floor(idx);
      const upper = Math.ceil(idx);
      const weight = idx - lower;
      const rawScore = sorted[lower] * (1 - weight) + sorted[upper] * weight;
      return {
        percentile: p,
        rawScore: parseFloat(rawScore.toFixed(2))
      };
    });
  },

  /**
   * Tie-handling percentile rank calculator.
   * Uses psychometrically standard midpoint cumulative ranking:
   * Percentile = (CountLessThan + 0.5 * CountEqualTo) / TotalCount * 100
   */
  calculatePercentileRank: (rawScore: number, distribution: number[]): number => {
    if (distribution.length === 0) return 50; // default to center
    
    let lessThan = 0;
    let equalTo = 0;

    distribution.forEach(score => {
      if (score < rawScore) lessThan++;
      else if (score === rawScore) equalTo++;
    });

    const rank = ((lessThan + 0.5 * equalTo) / distribution.length) * 100;
    return parseFloat(Math.max(1, Math.min(99, rank)).toFixed(1));
  }
};
