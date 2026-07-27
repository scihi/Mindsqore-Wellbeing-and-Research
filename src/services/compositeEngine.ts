import { Questionnaire, CompositeAssessment, CompositeComponent, NormalizationRule, ComponentScoringDetail, CompositeSessionResult, CompositeInterpretationRange, CompositeDomain, CompositeCalculationTrace } from '../types';
import { calculateItemScore } from './scoringEngine';

/**
 * Safely evaluates a math expression with a restricted character set.
 */
export function evaluateSafeFormula(formula: string, variables: Record<string, number>): number {
  try {
    let sanitized = formula;
    // Replace variables
    for (const [key, val] of Object.entries(variables)) {
      // Use RegExp to replace all occurrences
      const regex = new RegExp(`\\b${key}\\b`, 'g');
      sanitized = sanitized.replace(regex, val.toString());
    }

    // Only allow numbers, basic math operators, parentheses, and decimals
    if (/[^0-9.+\-*/()\s]/.test(sanitized)) {
      throw new Error('Forbidden characters in formula');
    }

    // Use a safe Function constructor to evaluate
    // since we already sanitized the string to only contain harmless math characters
    const result = new Function(`return (${sanitized});`)();
    if (typeof result !== 'number' || isNaN(result) || !isFinite(result)) {
      return 0;
    }
    return result;
  } catch (err) {
    console.error('Error evaluating custom formula:', formula, err);
    return 0;
  }
}

/**
 * Scores an individual component questionnaire independently.
 */
export function scoreComponentScale(
  scale: Questionnaire,
  answers: Record<string, string>
): ComponentScoringDetail {
  const trace: string[] = [];
  trace.push(`Initializing scoring for component scale: "${scale.title}" (ID: ${scale.id}, Version: v${scale.version})`);

  let rawScore = 0;
  let minScore = 0;
  let maxScore = 0;

  // Initialize subscale raw totals
  const subscaleRawScores: Record<string, { name: string; score: number; maxScore: number }> = {};
  scale.subscales.forEach(sub => {
    subscaleRawScores[sub.id] = { name: sub.name, score: 0, maxScore: 0 };
  });

  scale.questions.forEach((q, idx) => {
    const qNum = idx + 1;
    // Calculate potential min and max for this question
    const optScores = q.options.map(o => Number(o.score || 0));
    const itemMin = Math.min(...optScores);
    const itemMax = Math.max(...optScores);

    minScore += itemMin;
    maxScore += itemMax;

    if (q.subscaleId && subscaleRawScores[q.subscaleId]) {
      subscaleRawScores[q.subscaleId].maxScore += itemMax;
    }

    const answer = answers[q.id];
    if (answer !== undefined) {
      const itemScore = calculateItemScore(q, answer);
      rawScore += itemScore;
      trace.push(`Prompt #${qNum} ("${q.text.substring(0, 30)}..."): Selected raw score ${itemScore} (Min: ${itemMin}, Max: ${itemMax})`);

      if (q.subscaleId && subscaleRawScores[q.subscaleId]) {
        subscaleRawScores[q.subscaleId].score += itemScore;
      }
    } else {
      trace.push(`Prompt #${qNum} ("${q.text.substring(0, 30)}..."): No answer supplied. Contributing 0 to raw score.`);
    }
  });

  trace.push(`Raw score calculated: ${rawScore} out of theoretical range [${minScore} - ${maxScore}]`);

  // Match interpretation range band
  let matchedBandLabel = 'Inconclusive';
  let matchedBandMessage = 'No matching score interpretation found.';

  const matched = scale.scoreRanges.find(r => rawScore >= r.min && rawScore <= r.max);
  if (matched) {
    matchedBandLabel = matched.label;
    matchedBandMessage = matched.message;
    trace.push(`Matched score band: "${matchedBandLabel}" (${matched.min}-${matched.max})`);
  } else {
    // fallback to closest
    if (scale.scoreRanges.length > 0) {
      const sorted = [...scale.scoreRanges].sort((a, b) => a.min - b.min);
      if (rawScore < sorted[0].min) {
        matchedBandLabel = sorted[0].label;
        matchedBandMessage = sorted[0].message;
      } else {
        matchedBandLabel = sorted[sorted.length - 1].label;
        matchedBandMessage = sorted[sorted.length - 1].message;
      }
      trace.push(`No exact score band matched. Defaulting to closest: "${matchedBandLabel}"`);
    }
  }

  return {
    scaleId: scale.id,
    scaleTitle: scale.title,
    version: scale.version,
    rawScore,
    minScore,
    maxScore,
    normalizedScore: 0, // calculated in normalization layer
    matchedBandLabel,
    matchedBandMessage,
    subscaleScores: subscaleRawScores,
    trace
  };
}

/**
 * Normalizes a raw score onto a common 0-100 scale using the configured rules.
 */
export function normalizeComponentScore(
  detail: ComponentScoringDetail,
  rule: NormalizationRule
): { normalizedScore: number; trace: string[] } {
  const normTrace: string[] = [];
  const raw = detail.rawScore;
  const min = detail.minScore;
  const max = detail.maxScore;

  normTrace.push(`Applying normalization method: "${rule.method}" for Scale: "${detail.scaleId}"`);

  let normalized = 0;

  if (max === min) {
    normTrace.push(`Warning: Minimum and maximum potential scores are equal (${min}). Defaulting to 0.`);
    return { normalizedScore: 0, trace: normTrace };
  }

  switch (rule.method) {
    case 'min_max': {
      normalized = ((raw - min) / (max - min)) * 100;
      normTrace.push(`Linear Min-Max computation: ((${raw} - ${min}) / (${max} - ${min})) * 100 = ${normalized.toFixed(3)}`);
      break;
    }
    case 'reverse_min_max': {
      normalized = 100 - (((raw - min) / (max - min)) * 100);
      normTrace.push(`Reverse Linear Min-Max computation: 100 - ((${raw} - ${min}) / (${max} - ${min})) * 100 = ${normalized.toFixed(3)}`);
      break;
    }
    case 'already_normalized': {
      normalized = raw;
      normTrace.push(`Scale explicitly marked as pre-normalized. Output raw score used directly: ${raw}`);
      break;
    }
    case 'percentile': {
      if (rule.percentileTable && rule.percentileTable.length > 0) {
        // Sort table by raw score
        const sortedTable = [...rule.percentileTable].sort((a, b) => a.raw - b.raw);
        // Find exact or closest
        const exact = sortedTable.find(item => item.raw === raw);
        if (exact) {
          normalized = exact.percentile;
          normTrace.push(`Exact percentile match located in norm-table: Raw ${raw} maps to Percentile ${normalized}`);
        } else {
          // find interpolation or closest lower
          let matchedItem = sortedTable[0];
          for (const item of sortedTable) {
            if (raw >= item.raw) {
              matchedItem = item;
            }
          }
          normalized = matchedItem.percentile;
          normTrace.push(`Approximated percentile from norm-table (closest lower match): Raw ${raw} maps to Percentile ${normalized}`);
        }
      } else {
        // fallback to standard min-max
        normalized = ((raw - min) / (max - min)) * 100;
        normTrace.push(`Percentile table empty or missing. Falling back to linear Min-Max: ${normalized.toFixed(3)}`);
      }
      break;
    }
    case 'formula': {
      if (rule.customFormula) {
        normalized = evaluateSafeFormula(rule.customFormula, { raw, min, max });
        normTrace.push(`Evaluated admin custom formula "${rule.customFormula}": Output = ${normalized.toFixed(3)}`);
      } else {
        normalized = ((raw - min) / (max - min)) * 100;
        normTrace.push(`Custom formula empty. Falling back to linear Min-Max: ${normalized.toFixed(3)}`);
      }
      break;
    }
    default: {
      normalized = ((raw - min) / (max - min)) * 100;
      normTrace.push(`Unknown normalization method. Standardizing to standard linear Min-Max: ${normalized.toFixed(3)}`);
    }
  }

  // Handle score direction and safety bounds
  if (normalized < 0) {
    normTrace.push(`Clamping calculated normalized score ${normalized.toFixed(3)} to minimum safety bound (0).`);
    normalized = 0;
  }
  if (normalized > 100) {
    normTrace.push(`Clamping calculated normalized score ${normalized.toFixed(3)} to maximum safety bound (100).`);
    normalized = 100;
  }

  return {
    normalizedScore: normalized,
    trace: normTrace
  };
}

/**
 * Scores a complete Composite Assessment.
 */
export function calculateCompositeAssessment(
  composite: CompositeAssessment,
  questionnaires: Questionnaire[],
  answers: Record<string, string>
): CompositeSessionResult {
  const calculationTrace: CompositeCalculationTrace[] = [];
  const logTrace = (step: string, details: string) => {
    calculationTrace.push({ step, details, timestamp: new Date().toISOString() });
  };

  logTrace('INITIALIZE_COMPOSITE', `Beginning scoring run for Composite Assessment: "${composite.title}"`);

  const componentResults: Record<string, ComponentScoringDetail> = {};
  const validComponents: string[] = [];

  // 1. Score each component questionnaire independently
  composite.components.forEach((comp, idx) => {
    const scale = questionnaires.find(q => q.id === comp.scaleId);
    if (!scale) {
      logTrace('ERROR_MISSING_COMPONENT', `Unable to locate configured component scale: ID "${comp.scaleId}"`);
      return;
    }

    logTrace('SCORING_COMPONENT_SCALE', `Invoking independent scale scoring for "${scale.title}" (Index #${idx + 1})`);
    
    // Core Scoring
    const detail = scoreComponentScale(scale, answers);

    // Apply normalization layer
    const { normalizedScore, trace: normTrace } = normalizeComponentScore(detail, comp.normalization);
    detail.normalizedScore = normalizedScore;
    detail.trace.push(...normTrace);

    componentResults[scale.id] = detail;
    validComponents.push(scale.id);

    logTrace('COMPONENT_SCORING_COMPLETE', `Scale "${scale.title}" completed. Raw: ${detail.rawScore}, Normalized out of 100: ${detail.normalizedScore.toFixed(2)}`);
  });

  // 2. Evaluate missing component rules
  const requiredCount = composite.missingDataRule?.minComponentsRequired ?? 1;
  const validCount = validComponents.length;
  const hasIncomplete = validCount < composite.components.length;

  const errors: string[] = [];
  const warnings: string[] = [];

  if (validCount < requiredCount) {
    errors.push(`Missing-data validation failed: Received ${validCount} valid components, but a minimum of ${requiredCount} is required.`);
    logTrace('DATA_INTEGRITY_FAILURE', `Insufficient valid components to produce overall score (${validCount}/${requiredCount})`);
  } else if (hasIncomplete) {
    warnings.push(`Some configured components are incomplete or missing, but the threshold of ${requiredCount} was met.`);
    logTrace('DATA_INTEGRITY_WARNING', `Proceeding with partial component data. Valid: ${validCount}, Required: ${requiredCount}`);
  }

  let compositeScore = 0;

  // 3. Composite score calculation (Weighted or Equal weight)
  if (errors.length === 0 && validCount > 0) {
    let sumNormalized = 0;
    let sumWeight = 0;

    composite.components.forEach(comp => {
      const detail = componentResults[comp.scaleId];
      if (!detail) return; // exclude incomplete

      sumNormalized += detail.normalizedScore * comp.weight;
      sumWeight += comp.weight;
    });

    if (sumWeight > 0) {
      compositeScore = sumNormalized / sumWeight;
      logTrace('CALCULATE_OVERALL_COMPOSITE', `Weighted aggregation: Sum(Normalized * Weight) = ${sumNormalized.toFixed(2)}, Sum(Weights) = ${sumWeight.toFixed(2)}. Result = ${compositeScore.toFixed(4)}`);
    } else {
      compositeScore = 0;
      logTrace('CALCULATE_OVERALL_COMPOSITE', 'All components have weight 0. Composite score is 0.');
    }
  }

  // 4. Calculate optional composite domains
  const domainResults: Record<string, { id: string; name: string; score: number }> = {};
  if (errors.length === 0) {
    composite.domains.forEach(domain => {
      logTrace('CALCULATE_DOMAIN', `Computing scores for Domain: "${domain.name}"`);
      
      let domainSum = 0;
      let domainWeightSum = 0;
      let domainCount = 0;

      domain.componentScaleIds.forEach(scaleId => {
        const detail = componentResults[scaleId];
        const comp = composite.components.find(c => c.scaleId === scaleId);
        if (!detail || !comp) return;

        domainSum += detail.normalizedScore * comp.weight;
        domainWeightSum += comp.weight;
        domainCount++;
      });

      const domainScore = domainWeightSum > 0 ? (domainSum / domainWeightSum) : 0;
      domainResults[domain.id] = {
        id: domain.id,
        name: domain.name,
        score: Math.round(domainScore * 100) / 100 // rounded to 2 decimal places for storage
      };

      logTrace('DOMAIN_COMPLETE', `Domain "${domain.name}" calculated: Average of ${domainCount} components is ${domainScore.toFixed(2)}`);
    });
  }

  // 5. Match Interpretation Range for overall composite score
  // Clamp compositeScore to integer or preserve precision
  const roundedComposite = Math.round(compositeScore);
  let matchedRange: CompositeInterpretationRange | null = null;

  composite.scoreRanges.forEach(range => {
    if (roundedComposite >= range.min && roundedComposite <= range.max) {
      matchedRange = range;
    }
  });

  if (!matchedRange && composite.scoreRanges.length > 0) {
    const sorted = [...composite.scoreRanges].sort((a, b) => a.min - b.min);
    if (roundedComposite < sorted[0].min) {
      matchedRange = sorted[0];
    } else {
      matchedRange = sorted[sorted.length - 1];
    }
  }

  // Fallback default range if none defined
  const matchedBand: CompositeInterpretationRange = matchedRange || {
    min: 0,
    max: 100,
    label: 'Standard Score (Demo Profile)',
    message: 'Your overall composite rating is within average parameters. No custom clinical band matched.',
    strengths: 'General adaptive capability',
    challenges: 'Varying specific scores',
    nextSteps: 'Observe individual scale scores for custom guidance.',
    disclaimer: 'This evaluation is informational and is not a clinical assessment.'
  };

  logTrace('MATCH_COMPOSITE_BAND', `Matched final overall score band: "${matchedBand.label}" for composite score ${roundedComposite}`);

  return {
    compositeScore: Math.round(compositeScore * 10) / 10, // Round only for storage / display helper
    matchedBand,
    componentResults,
    domainResults,
    calculationTrace,
    validationResult: {
      valid: errors.length === 0,
      errors,
      warnings
    }
  };
}

/**
 * Validates a Composite Assessment for overlaps, missing items, and logical errors.
 */
export function validateCompositeAssessment(
  composite: CompositeAssessment,
  questionnaires: Questionnaire[]
): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!composite.title.trim()) {
    errors.push('Composite Assessment Title is required.');
  }

  if (!composite.description.trim()) {
    errors.push('Composite description is required for public directory listings.');
  }

  if (!composite.components || composite.components.length < 2) {
    errors.push('A Composite Assessment must combine at least two distinct psychological component scales.');
  } else {
    // Check component configurations
    composite.components.forEach((comp, idx) => {
      const qNum = idx + 1;
      const target = questionnaires.find(q => q.id === comp.scaleId);
      if (!target) {
        errors.push(`Component #${qNum}: Target questionnaire ID "${comp.scaleId}" does not exist in the active catalog.`);
      } else {
        if (!target.active) {
          warnings.push(`Component "${target.title}" is currently unpublished or in Draft state.`);
        }
      }

      if (comp.weight < 0) {
        errors.push(`Component #${qNum}: Scale weight cannot be negative (${comp.weight}).`);
      }

      const norm = comp.normalization;
      if (!norm) {
        errors.push(`Component #${qNum}: Score normalization rules are missing.`);
      } else {
        if (norm.minScore >= norm.maxScore) {
          errors.push(`Component #${qNum} Normalization: Theoretical minimum score (${norm.minScore}) must be strictly less than maximum score (${norm.maxScore}).`);
        }
        if (norm.method === 'formula' && !norm.customFormula) {
          errors.push(`Component #${qNum} Normalization: Custom safe formula method was selected but no formula was defined.`);
        }
        if (norm.method === 'percentile' && (!norm.percentileTable || norm.percentileTable.length === 0)) {
          errors.push(`Component #${qNum} Normalization: Percentile normalization was selected but the norm-table is empty.`);
        }
      }
    });
  }

  // 1. Validate Interpretation Ranges (overlap, gaps, boundary checks)
  if (!composite.scoreRanges || composite.scoreRanges.length === 0) {
    warnings.push('No overall composite score interpretation bands defined.');
  } else {
    const sortedRanges = [...composite.scoreRanges].sort((a, b) => a.min - b.min);
    
    // Boundary checks
    const lowestVal = sortedRanges[0].min;
    const highestVal = sortedRanges[sortedRanges.length - 1].max;

    if (lowestVal < 0 || lowestVal > 100) {
      errors.push(`Lowest interpretation boundary starts at invalid score ${lowestVal} (Must be 0-100).`);
    }
    if (highestVal < 0 || highestVal > 100) {
      errors.push(`Highest interpretation boundary ends at invalid score ${highestVal} (Must be 0-100).`);
    }

    if (lowestVal > 0) {
      warnings.push(`Scoring gap warning: No composite interpretation exists for scores below ${lowestVal}.`);
    }
    if (highestVal < 100) {
      warnings.push(`Scoring gap warning: No composite interpretation exists for scores above ${highestVal}.`);
    }

    // Overlap and Gap checks
    for (let i = 0; i < sortedRanges.length; i++) {
      const current = sortedRanges[i];

      if (current.min > current.max) {
        errors.push(`Invalid range limits in band "${current.label}": min (${current.min}) exceeds max (${current.max}).`);
      }

      if (i > 0) {
        const previous = sortedRanges[i - 1];
        if (current.min <= previous.max) {
          errors.push(`Interpretation Overlap Detected: Band "${previous.label}" (${previous.min}-${previous.max}) overlaps with "${current.label}" (${current.min}-${current.max}).`);
        } else if (current.min > previous.max + 1) {
          warnings.push(`Interpretation Gap: Scores between ${previous.max + 1} and ${current.min - 1} are not covered by any active band.`);
        }
      }
    }
  }

  // 2. Validate Domain memberships
  if (composite.domains) {
    composite.domains.forEach(domain => {
      if (domain.componentScaleIds.length === 0) {
        errors.push(`Domain "${domain.name}" is empty and contains no component scales.`);
      } else {
        domain.componentScaleIds.forEach(id => {
          const matchedComp = composite.components.find(c => c.scaleId === id);
          if (!matchedComp) {
            errors.push(`Domain "${domain.name}" references questionnaire ID "${id}" which is not configured as a component of this composite.`);
          }
        });
      }
    });
  }

  return {
    errors,
    warnings,
    valid: errors.length === 0
  };
}
