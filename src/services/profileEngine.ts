import { 
  Questionnaire, 
  SessionResult, 
  ProfileDomain, 
  ProfileMetricOutput, 
  DomainScoreSnapshot, 
  ProfileSnapshot, 
  InterpretationRule, 
  MatchedInterpretation,
  NormalizationMethod
} from '../types';

/**
 * Normalizes a score between 0 and 100 based on the configured normalization method and direction.
 */
export function normalizeScore(
  rawValue: number,
  method: NormalizationMethod,
  minScore: number,
  maxScore: number,
  direction: 'positive' | 'negative'
): number {
  if (maxScore === minScore) return 50; // Safeguard against divide-by-zero

  let normalized = 0;
  if (method === 'min_max') {
    normalized = ((rawValue - minScore) / (maxScore - minScore)) * 100;
  } else if (method === 'reverse_min_max') {
    normalized = ((maxScore - rawValue) / (maxScore - minScore)) * 100;
  } else if (method === 'already_normalized') {
    normalized = rawValue;
  } else {
    // Default fallback to simple min-max
    normalized = ((rawValue - minScore) / (maxScore - minScore)) * 100;
  }

  // Handle score direction
  // 'positive': higher raw score -> higher normalized score (higher represents better psychological well-being)
  // 'negative': higher raw score -> lower normalized score (lower raw score represents better psychological well-being, like anxiety)
  if (direction === 'negative') {
    normalized = 100 - normalized;
  }

  // Bound between 0 and 100
  return Math.max(0, Math.min(100, normalized));
}

/**
 * Selects eligible attempts based on the configuration (Latest, Highest, Lowest, Average).
 */
export function selectAttempts(
  sessions: SessionResult[],
  questionnaireId: string,
  rule: 'latest' | 'highest' | 'lowest' | 'average' | string,
  validityDays: number
): SessionResult[] {
  let filtered = sessions.filter(s => s.questionnaireId === questionnaireId && !s.isSavedProgress);
  
  if (validityDays > 0) {
    const cutOff = new Date();
    cutOff.setDate(cutOff.getDate() - validityDays);
    filtered = filtered.filter(s => new Date(s.completedAt) >= cutOff);
  }
  
  if (filtered.length === 0) return [];
  
  // Sort chronologically
  filtered.sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());
  
  if (rule === 'latest') {
    return [filtered[filtered.length - 1]];
  } else if (rule === 'highest') {
    const sorted = [...filtered].sort((a, b) => b.results.score - a.results.score);
    return [sorted[0]];
  } else if (rule === 'lowest') {
    const sorted = [...filtered].sort((a, b) => a.results.score - b.results.score);
    return [sorted[0]];
  } else if (rule === 'average') {
    return filtered; // Return all matching sessions to average them
  }
  
  return [filtered[filtered.length - 1]];
}

/**
 * Calculates Profile Domain Scores and Profile Completeness based on available sessions.
 */
export function calculateProfile(
  sessions: SessionResult[],
  metrics: ProfileMetricOutput[],
  domains: ProfileDomain[],
  questionnaires: Questionnaire[],
  interpretationRules: InterpretationRule[],
  userId: string,
  enableOverall: boolean = true
): { profileSnapshot: ProfileSnapshot; trace: string[] } {
  const trace: string[] = [];
  trace.push(`Initializing psychological profile calculations for user "${userId}".`);

  const domainScores: Record<string, DomainScoreSnapshot> = {};

  // For each domain, aggregate score
  for (const domain of domains) {
    trace.push(`Calculating scores for domain: "${domain.name}" (${domain.id}).`);
    const domainMetrics = metrics.filter(m => m.domainId === domain.id && m.eligibleForOverall);
    
    if (domainMetrics.length === 0) {
      trace.push(`  No configured metrics for domain "${domain.name}". Score is empty.`);
      continue;
    }

    const contributingScores: { metricName: string; rawValue: number; normalizedValue: number; weight: number }[] = [];
    let weightedSum = 0;
    let weightSum = 0;

    for (const metric of domainMetrics) {
      const q = questionnaires.find(item => item.id === metric.sourceScaleId);
      if (!q) {
        trace.push(`  [WARNING] Questionnaire "${metric.sourceScaleId}" for metric "${metric.name}" not found.`);
        continue;
      }

      // Find selection rule - default to latest if not specified
      const attemptRule = q.retakePolicy?.attemptSelectionRule || 'latest';
      const selected = selectAttempts(sessions, metric.sourceScaleId, attemptRule, metric.validityDays);

      if (selected.length === 0) {
        trace.push(`  No eligible completed assessments found for scale "${q.title}" within the ${metric.validityDays}-day validity window.`);
        continue;
      }

      // Calculate score based on selection rule
      let rawScore = 0;
      if (attemptRule === 'average') {
        const sum = selected.reduce((acc, s) => acc + s.results.score, 0);
        rawScore = sum / selected.length;
        trace.push(`  Selected ${selected.length} attempts of "${q.title}" to calculate average raw score of ${rawScore.toFixed(1)}.`);
      } else {
        rawScore = selected[0].results.score;
        trace.push(`  Selected attempt from ${new Date(selected[0].completedAt).toLocaleDateString()} of "${q.title}" with raw score of ${rawScore}.`);
      }

      // Get scale boundaries (min/max score)
      // Usually min is 0 or sum of min options. GAD-7 min is 0, max is 21. BRS min is 6, max is 30.
      let minScore = 0;
      let maxScore = q.questions.length * 3; // default fallback
      if (metric.sourceScaleId === 'q-brs') {
        minScore = 6;
        maxScore = 30;
      } else if (metric.sourceScaleId === 'q-gad7') {
        minScore = 0;
        maxScore = 21;
      } else if (metric.sourceScaleId === 'q-ext-demo') {
        minScore = 1;
        maxScore = 7;
      } else if (metric.sourceScaleId === 'q-emores-demo') {
        minScore = 0;
        maxScore = 4;
      }

      // Normalize
      const normalizedVal = normalizeScore(rawScore, metric.normalizationMethod, minScore, maxScore, metric.scoreDirection);
      trace.push(`    Normalized Metric: "${metric.name}" (Direction: ${metric.scoreDirection}) -> ${normalizedVal.toFixed(1)}/100`);

      // Recency-weighting decay check (we could support basic recency decay if enabled, but default to simple weight)
      const effectiveWeight = metric.contributionWeight;

      contributingScores.push({
        metricName: metric.name,
        rawValue: rawScore,
        normalizedValue: normalizedVal,
        weight: effectiveWeight
      });

      weightedSum += normalizedVal * effectiveWeight;
      weightSum += effectiveWeight;
    }

    if (weightSum > 0) {
      const finalDomainScore = weightedSum / weightSum;
      domainScores[domain.id] = {
        domainId: domain.id,
        domainName: domain.name,
        score: finalDomainScore,
        contributingMetricsCount: contributingScores.length,
        contributingScores
      };
      trace.push(`  Successfully aggregated score for domain "${domain.name}" -> ${finalDomainScore.toFixed(1)}/100 (Weights sum: ${weightSum}).`);
    } else {
      trace.push(`  No active contributing metrics for domain "${domain.name}". Domain omitted from profile score calculation.`);
    }
  }

  // Calculate Overall Profile Score if enabled
  let overallScore: number | undefined = undefined;
  if (enableOverall && Object.keys(domainScores).length > 0) {
    let domainScoreSum = 0;
    let domainCount = 0;
    for (const dId in domainScores) {
      domainScoreSum += domainScores[dId].score;
      domainCount++;
    }
    overallScore = domainScoreSum / domainCount;
    trace.push(`Calculated Overall Profile Score as arithmetic average of active domains -> ${overallScore.toFixed(1)}/100.`);
  }

  // Find Matched Interpretation Rule
  trace.push('Matching registered overall interpretation rules...');
  let matchedRule: InterpretationRule | null = null;
  
  // Sort rules by priority descending
  const sortedRules = [...interpretationRules].sort((a, b) => b.priority - a.priority);

  for (const rule of sortedRules) {
    let matches = true;

    // Check domain criteria
    for (const dId in rule.domainCriteria) {
      const criteria = rule.domainCriteria[dId];
      const dScore = domainScores[dId]?.score;
      
      if (dScore === undefined) {
        // Domain is missing, so this rule is not eligible if criteria exists
        matches = false;
        break;
      }

      if (dScore < criteria.min || dScore > criteria.max) {
        matches = false;
        break;
      }
    }

    // Check overall score range if specified
    if (rule.overallRange && overallScore !== undefined) {
      if (overallScore < rule.overallRange.min || overallScore > rule.overallRange.max) {
        matches = false;
      }
    }

    if (matches) {
      matchedRule = rule;
      trace.push(`  Matched Rule: "${rule.name}" (Priority: ${rule.priority}).`);
      break;
    }
  }

  let matchedInterpretation: MatchedInterpretation | null = null;
  if (matchedRule) {
    matchedInterpretation = {
      ruleId: matchedRule.id,
      title: matchedRule.title,
      summary: matchedRule.summary,
      message: matchedRule.message,
      strengths: matchedRule.strengths,
      challenges: matchedRule.challenges,
      nextSteps: matchedRule.nextSteps,
      disclaimer: matchedRule.disclaimer
    };
  } else {
    trace.push('  No custom interpretation rule matched. Using default fallback interpretation.');
  }

  const snapshot: ProfileSnapshot = {
    id: 'snap-' + Date.now() + Math.random().toString(36).substring(2, 6),
    userId,
    createdAt: new Date().toISOString(),
    domainScores,
    overallScore,
    matchedInterpretation,
    calculationTrace: trace
  };

  return { profileSnapshot: snapshot, trace };
}

/**
 * Calculates Profile Completeness percentage and suggestions.
 */
export function calculateProfileCompleteness(
  sessions: SessionResult[],
  metrics: ProfileMetricOutput[],
  domains: ProfileDomain[]
): {
  percentage: number;
  completedRequiredCount: number;
  totalRequiredCount: number;
  missingRequiredScales: { scaleId: string; scaleName: string; domainName: string }[];
  suggestedScales: { scaleId: string; scaleName: string; domainName: string }[];
} {
  const missingRequiredScales: { scaleId: string; scaleName: string; domainName: string }[] = [];
  const suggestedScales: { scaleId: string; scaleName: string; domainName: string }[] = [];

  const requiredMetrics = metrics.filter(m => m.minimumCompletenessRequired);
  const optionalMetrics = metrics.filter(m => !m.minimumCompletenessRequired);

  let completedRequired = 0;

  for (const metric of metrics) {
    const domain = domains.find(d => d.id === metric.domainId);
    const domainName = domain ? domain.name : 'Unknown';
    const completedSession = sessions.some(s => s.questionnaireId === metric.sourceScaleId && !s.isSavedProgress);

    if (metric.minimumCompletenessRequired) {
      if (completedSession) {
        completedRequired++;
      } else {
        missingRequiredScales.push({
          scaleId: metric.sourceScaleId,
          scaleName: metric.name,
          domainName
        });
      }
    } else {
      if (!completedSession) {
        suggestedScales.push({
          scaleId: metric.sourceScaleId,
          scaleName: metric.name,
          domainName
        });
      }
    }
  }

  const totalRequired = requiredMetrics.length;
  const percentage = totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 100;

  return {
    percentage,
    completedRequiredCount: completedRequired,
    totalRequiredCount: totalRequired,
    missingRequiredScales,
    suggestedScales
  };
}
