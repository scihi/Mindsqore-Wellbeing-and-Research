// Mind Sqore Stage 6 - Scoring Engine
export function evaluateFormula(formula: string, variables: Record<string, number>): number | null {
  if (!formula) return null;
  
  try {
    const trimmed = formula.trim().toUpperCase();
    if (trimmed === 'SUM') {
      const values = Object.values(variables);
      if (values.length === 0) return 0;
      return values.reduce((sum, val) => sum + val, 0);
    }
    if (trimmed === 'MEAN' || trimmed === 'AVERAGE') {
      const values = Object.values(variables);
      if (values.length === 0) return 0;
      return values.reduce((sum, val) => sum + val, 0) / values.length;
    }

    let sanitized = formula;
    // Sort keys by length descending to avoid partial replacements (e.g. replacing 'V1' inside 'V10')
    const sortedKeys = Object.keys(variables).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      const val = variables[key];
      const regex = new RegExp(`\\b${key}\\b`, 'g');
      sanitized = sanitized.replace(regex, val !== undefined && val !== null ? val.toString() : "0");
    }

    // Only allow numbers, basic math operators, parentheses, and decimals
    if (/[^0-9.+\-*/()\s]/.test(sanitized)) {
      throw new Error('Forbidden characters in formula');
    }

    const result = new Function(`return (${sanitized});`)();
    if (typeof result !== 'number' || isNaN(result) || !isFinite(result)) {
      return null;
    }
    return result;
  } catch (err) {
    console.error('Error evaluating formula:', formula, err);
    return null;
  }
}

export function computeScoring(
  instrumentVersion: any,
  datasetCases: any[],
  outputs: any[],
  itemMemberships: any,
  responseCoding: any,
  reverseCoding: any,
  formulas: any,
  missingItemPolicies: any
) {
  const results = [];
  
  for (const c of datasetCases) {
    const caseResult: any = {
      submissionId: c.submissionId,
      participantId: c.participantId,
      outputs: {},
      missing: {},
      warnings: []
    };
    
    // Evaluate base items
    const baseItems: Record<string, number | null> = {};
    for (const [varId, val] of Object.entries(c.values)) {
      if (val === undefined || val === null || val === '') {
        baseItems[varId] = null;
        continue;
      }
      
      // Base item value resolution (dataset cases already contain response-coded & reverse-coded numeric values)
      let numVal: number | null = null;
      if (typeof val === 'number') {
        numVal = val;
      } else if (!isNaN(Number(val))) {
        numVal = Number(val);
      } else if (responseCoding && responseCoding[varId] && responseCoding[varId][val as string] !== undefined) {
        numVal = Number(responseCoding[varId][val as string]);
      } else {
        caseResult.warnings.push(`Unmapped response for ${varId}: ${val}`);
        baseItems[varId] = null;
        continue;
      }
      
      baseItems[varId] = numVal;
    }
    
    // Sort outputs by dependency to ensure correct evaluation order.
    // For now, assume outputs are provided in correct topological order,
    // or we do a simple resolution loop.
    let unresolvedOutputs = [...outputs];
    let resolvedCount = -1;
    
    while (unresolvedOutputs.length > 0 && unresolvedOutputs.length !== resolvedCount) {
      resolvedCount = unresolvedOutputs.length;
      const stillUnresolved = [];
      
      for (const output of unresolvedOutputs) {
        const outId = output.id;
        const members = itemMemberships[outId] || [];
        
        let allDependenciesResolved = true;
        let validCount = 0;
        let totalSum = 0;
        
        const itemValues: number[] = [];
        
        for (const m of members) {
          let val = baseItems[m];
          if (val === undefined && caseResult.outputs[m] !== undefined) {
             val = caseResult.outputs[m];
          } else if (val === undefined) {
             val = null;
             // If dependency is not yet resolved, defer
             const isDependency = outputs.some(o => o.id === m);
             if (isDependency && !Object.keys(caseResult.outputs).includes(m) && !Object.keys(caseResult.missing).includes(m)) {
               allDependenciesResolved = false;
               break;
             }
          }
          
          if (val !== null && !isNaN(val)) {
            validCount++;
            totalSum += val;
            itemValues.push(val);
          }
        }
        
        if (!allDependenciesResolved) {
          stillUnresolved.push(output);
          continue;
        }
        
        const policy = missingItemPolicies[outId] || { type: 'require_complete' };
        let isValid = false;
        
        if (policy.type === 'require_complete') {
          isValid = validCount === members.length;
        } else if (policy.type === 'min_count') {
          isValid = validCount >= (policy.threshold || 0);
        } else if (policy.type === 'min_proportion') {
          isValid = (validCount / members.length) >= (policy.threshold || 1.0);
        }
        
        if (!isValid) {
          caseResult.missing[outId] = true;
          continue;
        }
        
        // Calculate
        let finalVal: number | null = null;
        const formulaObj = formulas ? formulas[outId] : undefined;
        let formulaType = 'sum';
        
        if (formulaObj && formulaObj.type) {
          formulaType = formulaObj.type;
        } else if (output.method) {
          formulaType = output.method;
        } else if (output.type) {
          formulaType = output.type;
        }

        if (formulaType === 'sum') {
          if (policy.prorate && validCount > 0 && validCount < members.length) {
            finalVal = (totalSum / validCount) * members.length;
          } else {
            finalVal = totalSum;
          }
        } else if (formulaType === 'mean' || formulaType === 'average' || formulaType === 'available_item_mean') {
          finalVal = validCount > 0 ? totalSum / validCount : 0;
        } else if (formulaType === 'weighted_sum' || formulaType === 'weighted_mean') {
          let weightedSum = 0;
          let totalWeight = 0;
          let weightError = false;
          
          for (const m of members) {
            let val = baseItems[m];
            if (val === undefined && caseResult.outputs[m] !== undefined) {
               val = caseResult.outputs[m];
            } else if (val === undefined) {
               val = null;
            }
            if (val !== null && !isNaN(val)) {
              let w = formulaObj && formulaObj.weights && formulaObj.weights[m] !== undefined ? Number(formulaObj.weights[m]) : 1;
              if (isNaN(w)) {
                caseResult.warnings.push(`Invalid weight for ${m} in ${outId}`);
                weightError = true;
                break;
              }
              weightedSum += (val * w);
              totalWeight += w;
            }
          }
          
          if (weightError) {
            caseResult.missing[outId] = true;
            continue;
          }
          
          if (formulaType === 'weighted_sum') {
            finalVal = weightedSum;
            // Proration for weighted sum if requested? usually not standard, but we'll leave as is.
          } else if (formulaType === 'weighted_mean') {
            if (totalWeight === 0) {
               caseResult.warnings.push(`Zero total weight for weighted mean ${outId}`);
               caseResult.missing[outId] = true;
               continue;
            }
            finalVal = weightedSum / totalWeight;
          }
        } else if (formulaType === 'difference') {
           if (members.length === 2 && validCount === 2) {
             let val1 = baseItems[members[0]] !== undefined && baseItems[members[0]] !== null ? baseItems[members[0]] : caseResult.outputs[members[0]];
             let val2 = baseItems[members[1]] !== undefined && baseItems[members[1]] !== null ? baseItems[members[1]] : caseResult.outputs[members[1]];
             finalVal = val1 - val2;
           } else {
             caseResult.missing[outId] = true;
             continue;
           }
        } else if (formulaType === 'linear_transformation') {
           if (members.length === 1 && validCount === 1) {
             let val = baseItems[members[0]] !== undefined && baseItems[members[0]] !== null ? baseItems[members[0]] : caseResult.outputs[members[0]];
             let mult = formulaObj && formulaObj.multiplier !== undefined ? Number(formulaObj.multiplier) : 1;
             let add = formulaObj && formulaObj.addend !== undefined ? Number(formulaObj.addend) : 0;
             finalVal = (val * mult) + add;
           } else {
             caseResult.missing[outId] = true;
             continue;
           }
        } else if (formulaType === 'custom') {
          finalVal = totalSum;
        } else {
          caseResult.warnings.push(`Invalid aggregation method: ${formulaType}`);
          caseResult.missing[outId] = true;
          continue;
        }
        
        caseResult.outputs[outId] = finalVal !== null ? Math.round(finalVal * 1000) / 1000 : null; // round to 3 decimal places
      }
      
      unresolvedOutputs = stillUnresolved;
    }
    
    for (const u of unresolvedOutputs) {
      caseResult.missing[u.id] = true;
      caseResult.warnings.push(`Circular dependency or unresolved inputs for ${u.id}`);
    }
    
    results.push(caseResult);
  }
  
  return results;
}


// Legacy compatibility for evaluate/composite engines
export function calculateItemScore(question: any, answer: string): number {
  if (question.type === 'likert' || question.type === 'multiple_choice') {
    const opt = question.options?.find((o: any) => o.value === answer);
    return opt?.score || 0;
  }
  if (question.type === 'slider') {
    return Number(answer) || 0;
  }
  return 0;
}


export function auditQuestionnaire(title: string, description: string, questions: any[], subscales: any[], scoreRanges: any[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (!title) errors.push("Title is required.");
  if (!questions || questions.length === 0) errors.push("At least one question is required.");
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}
