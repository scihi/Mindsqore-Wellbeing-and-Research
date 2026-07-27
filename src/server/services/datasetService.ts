import { DatasetsRepository } from "../repositories/datasets.repository.ts";

// Helper to compile dataset cases
export function compileDataset(
  projectId: string,
  sourceScope: any,
  selectedVariables: string[],
  variableOverrides: any,
  caseExclusionRules: any,
  explicitExclusions: any,
  transformations: any[],
  missingDataConfig: any
) {
  let scope = sourceScope || {};
  let sql = "SELECT * FROM raw_submissions WHERE project_id = ?";
  const params: any[] = [projectId];

  if (scope.publicationIds && scope.publicationIds.length > 0) {
    sql += ` AND publication_id IN (${scope.publicationIds.map(() => "?").join(",")})`;
    params.push(...scope.publicationIds);
  }
  if (scope.versionIds && scope.versionIds.length > 0) {
    sql += ` AND instrument_version_id IN (${scope.versionIds.map(() => "?").join(",")})`;
    params.push(...scope.versionIds);
  }

  const rawSubs = DatasetsRepository.allQuery4(sql, ...params) as any[];

  const subIds = rawSubs.map(s => s.id);
  const amendmentsMap: Record<string, any[]> = {};
  if (subIds.length > 0) {
    const placeholders = subIds.map(() => "?").join(",");
    const amendments = DatasetsRepository.allQuery7(`SELECT * FROM response_amendments WHERE submission_id IN (${placeholders})`, ...subIds) as any[];
    amendments.forEach(am => {
      if (!amendmentsMap[am.submission_id]) amendmentsMap[am.submission_id] = [];
      amendmentsMap[am.submission_id].push(am);
    });
  }

  const sessionsMap: Record<string, any> = {};
  if (subIds.length > 0) {
    const placeholders = subIds.map(() => "?").join(",");
    const sessions = DatasetsRepository.allQuery6(`SELECT * FROM participant_sessions WHERE id IN (SELECT session_id FROM raw_submissions WHERE id IN (${placeholders}))`, ...subIds) as any[];
    sessions.forEach(sess => {
      sessionsMap[sess.id] = sess;
    });
  }

  const compiledCases: any[] = [];
  const excludedCases: any[] = [];

  const overrides = variableOverrides || {};
  const rules = caseExclusionRules || {};
  const explicitEx = explicitExclusions || {};
  const trans = transformations || [];
  const mConfig = missingDataConfig || {};

  rawSubs.forEach(sub => {
    const sess = sessionsMap[sub.session_id];
    let durationSeconds = 0;
    if (sess?.started_at && sub.submitted_at) {
      durationSeconds = Math.round((new Date(sub.submitted_at).getTime() - new Date(sess.started_at).getTime()) / 1000);
    }

    let rawParsedResp: any = [];
    try {
      rawParsedResp = typeof sub.responses === 'string' ? JSON.parse(sub.responses || "[]") : (sub.responses || []);
    } catch (e) {}

    const responseMap: Record<string, any> = {};
    const codedMap: Record<string, any> = {};

    if (Array.isArray(rawParsedResp)) {
      rawParsedResp.forEach((r: any) => {
        if (typeof r === 'object' && r !== null) {
          const qId = r.questionId || r.question_id;
          const val = r.value;
          const parsed = Number(val);
          const coded = r.codedValue !== undefined && r.codedValue !== null ? r.codedValue : (!isNaN(parsed) && val !== "" && val !== null ? parsed : val);
          
          if (qId) {
            responseMap[qId] = val;
            codedMap[qId] = coded;
          }
          if (r.variableName) {
            responseMap[r.variableName] = val;
            codedMap[r.variableName] = coded;
          }
        }
      });
    } else if (typeof rawParsedResp === 'object' && rawParsedResp !== null) {
      Object.entries(rawParsedResp).forEach(([k, v]) => {
        responseMap[k] = v;
        const num = Number(v);
        codedMap[k] = isNaN(num) ? v : num;
      });
    }

    const subAmendments = amendmentsMap[sub.id] || [];
    subAmendments.forEach(am => {
      responseMap[am.question_id] = am.new_value;
      const parsedNum = Number(am.new_value);
      codedMap[am.question_id] = isNaN(parsedNum) ? am.new_value : parsedNum;
      if (am.variable_name) {
        responseMap[am.variable_name] = am.new_value;
        codedMap[am.variable_name] = isNaN(parsedNum) ? am.new_value : parsedNum;
      } else if (am.variableName) {
        responseMap[am.variableName] = am.new_value;
        codedMap[am.variableName] = isNaN(parsedNum) ? am.new_value : parsedNum;
      }
    });

    const isSpeeder = durationSeconds > 0 && durationSeconds < (rules.speedingThreshold || 30);
    let isStraightliner = false;
    const codedVals = Object.values(codedMap).filter(v => typeof v === 'number') as number[];
    if (codedVals.length >= 4) {
      const uniqueVals = new Set(codedVals);
      if (uniqueVals.size === 1) isStraightliner = true;
    }

    const totalVarsCount = selectedVariables.length;
    let answeredCount = 0;
    let missingCount = 0;
    const resolvedValues: Record<string, any> = {};

    selectedVariables.forEach(vId => {
      let rawVal = responseMap[vId];
      let codedVal = codedMap[vId];

      if (rawVal === undefined || rawVal === null || rawVal === "") {
        missingCount++;
        resolvedValues[vId] = mConfig.missingValueLabel !== undefined ? mConfig.missingValueLabel : "";
      } else {
        answeredCount++;
        const ov = overrides[vId] || {};
        if (ov.recodeMappings && ov.recodeMappings[rawVal] !== undefined) {
          rawVal = ov.recodeMappings[rawVal];
          const parsed = Number(rawVal);
          codedVal = isNaN(parsed) ? rawVal : parsed;
        }
        if (ov.reverseCoded && typeof codedVal === 'number') {
          const minB = ov.minBound !== undefined ? Number(ov.minBound) : 0;
          const maxB = ov.maxBound !== undefined ? Number(ov.maxBound) : 3;
          codedVal = maxB + minB - codedVal;
          rawVal = String(codedVal);
        }
        resolvedValues[vId] = codedVal;
      }
    });

    const completionRate = totalVarsCount > 0 ? answeredCount / totalVarsCount : 1;

    trans.forEach(t => {
      let value: any = null;
      const srcVars = t.sourceVariables || [];
      const vals = srcVars.map((v: string) => resolvedValues[v]).filter((v: any) => typeof v === 'number');

      if (t.formulaType === 'sum') {
        value = vals.length > 0 ? vals.reduce((a: number, b: number) => a + b, 0) : null;
      } else if (t.formulaType === 'mean') {
        value = vals.length > 0 ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null;
      } else if (t.formulaType === 'difference') {
        const valA = resolvedValues[srcVars[0]];
        const valB = resolvedValues[srcVars[1]];
        if (typeof valA === 'number' && typeof valB === 'number') {
          value = valA - valB;
        }
      } else if (t.formulaType === 'product' || t.formulaType === 'multiply') {
        value = vals.length > 0 ? vals.reduce((a: number, b: number) => a * b, 1) : null;
      } else if (t.formulaType === 'linear_transformation') {
        const val = resolvedValues[srcVars[0]];
        if (typeof val === 'number') {
          const mult = t.parameters?.multiplier !== undefined ? Number(t.parameters.multiplier) : 1;
          const add = t.parameters?.addend !== undefined ? Number(t.parameters.addend) : 0;
          value = (val * mult) + add;
        }
      } else if (t.formulaType === 'conditional') {
        const condVarVal = resolvedValues[srcVars[0]];
        const threshold = t.parameters?.threshold !== undefined ? Number(t.parameters.threshold) : 0;
        const operator = t.parameters?.operator || '>=';
        
        if (typeof condVarVal === 'number') {
          let meets = false;
          if (operator === '>=') meets = condVarVal >= threshold;
          else if (operator === '>') meets = condVarVal > threshold;
          else if (operator === '<=') meets = condVarVal <= threshold;
          else if (operator === '<') meets = condVarVal < threshold;
          else if (operator === '==') meets = condVarVal === threshold;

          value = meets ? (t.parameters?.trueValue !== undefined ? t.parameters.trueValue : 1) : (t.parameters?.falseValue !== undefined ? t.parameters.falseValue : 0);
        }
      }

      resolvedValues[t.id] = value !== null ? value : (mConfig.missingValueLabel !== undefined ? mConfig.missingValueLabel : "");
    });

    let isExcluded = false;
    let excludeReason = "";

    if (explicitEx[sub.id]) {
      isExcluded = true;
      excludeReason = explicitEx[sub.id];
    } else if (rules.excludeSpeeders && isSpeeder) {
      isExcluded = true;
      excludeReason = "Excluded: Speeder";
    } else if (rules.excludeStraightliners && isStraightliner) {
      isExcluded = true;
      excludeReason = "Excluded: Straightliner";
    } else if (rules.excludeAmendments && subAmendments.length > 0) {
      isExcluded = true;
      excludeReason = "Excluded: Has Amendment";
    } else if (rules.minCompletionRate && completionRate < Number(rules.minCompletionRate)) {
      isExcluded = true;
      excludeReason = `Excluded: Completion rate (${Math.round(completionRate * 100)}%) below threshold`;
    } else if (rules.dateStart && new Date(sub.submitted_at) < new Date(rules.dateStart)) {
      isExcluded = true;
      excludeReason = "Excluded: Before start date";
    } else if (rules.dateEnd && new Date(sub.submitted_at) > new Date(rules.dateEnd)) {
      isExcluded = true;
      excludeReason = "Excluded: After end date";
    }

    const rowObj = {
      submissionId: sub.id,
      participantId: sub.participant_id || "Pseudonymous",
      publicationId: sub.publication_id,
      instrumentVersionId: sub.instrument_version_id,
      submittedAt: sub.submitted_at,
      durationSeconds,
      hasAmendments: subAmendments.length > 0,
      isSpeeder,
      isStraightliner,
      answeredCount,
      missingCount,
      values: resolvedValues
    };

    if (isExcluded) {
      excludedCases.push({ ...rowObj, excludeReason });
    } else {
      compiledCases.push(rowObj);
    }
  });

  let finalCases = compiledCases;
  if (mConfig.completeCaseFilter) {
    finalCases = compiledCases.filter(c => {
      let hasMissing = false;
      selectedVariables.forEach(vId => {
        const val = c.values[vId];
        if (val === "" || val === mConfig.missingValueLabel) {
          hasMissing = true;
        }
      });
      return !hasMissing;
    });
  }

  return {
    cases: finalCases,
    excludedCases,
    totalRawCount: rawSubs.length
  };
}

function safeParseJson(value: any, fallback: any = {}) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch (e) {
    return value;
  }
}

export function executeDatasetFreeze(draft: any, user: any, db: any, compileDataset: any, calculateFingerprint: any, crypto: any) {
  const project_id = draft.project_id;
  const currentMax = DatasetsRepository.getMaxDatasetVersions(draft.id) as { max_v: number | null };
  const nextV = ((currentMax as any).max_v || 0) + 1;

  const sourceScope = safeParseJson((draft as any).source_scope, {});
  const selectedVariables = safeParseJson((draft as any).selected_variables, []);
  const variableOverrides = safeParseJson((draft as any).variable_overrides, {});
  const caseExclusionRules = safeParseJson((draft as any).case_exclusion_rules, {});
  const explicitExclusions = safeParseJson((draft as any).explicit_exclusions, {});
  const transformations = safeParseJson((draft as any).transformations, []);
  const missingDataConfig = safeParseJson((draft as any).missing_data_config, {});

  const compiled = compileDataset(
    project_id,
    sourceScope,
    selectedVariables,
    variableOverrides,
    caseExclusionRules,
    explicitExclusions,
    transformations,
    missingDataConfig
  );

  const fingerprint = calculateFingerprint(compiled.cases);
  const now = new Date().toISOString();
  const versionId = "dsv-" + crypto.randomUUID().substring(0, 8);

  const rawSubsSnapshot: any[] = [];
  const rawSubs = DatasetsRepository.allQuery5(project_id) as any[];
  rawSubs.forEach((s: any) => {
    rawSubsSnapshot.push({
      id: s.id,
      responses: s.responses,
      submitted_at: s.submitted_at
    });
  });

  const provenance = {
    creator: user.name || user.username,
    frozenAt: now,
    originalDraftId: draft.id,
    totalRawSubmissionsCount: compiled.totalRawCount,
    casesIncluded: compiled.cases.length,
    casesExcluded: compiled.excludedCases.length,
    variableCount: selectedVariables.length + transformations.length,
    amendmentsSnapshotCount: DatasetsRepository.countResponseAmendments(project_id).cnt,
    appliedRules: caseExclusionRules,
    qualityFlagRationale: "Exclusions are researcher-configured data-preparation decisions based on heuristic indicators, not objective proof that data is invalid.",
    excludedCaseIdentifiers: compiled.excludedCases.map((c: any) => ({
      id: c.submissionId,
      reason: c.excludeReason
    }))
  };

  DatasetsRepository.runQuery3(versionId, draft.id, nextV, project_id, draft.name, draft.description || "", user.id, now, draft.source_scope, draft.selected_variables, draft.variable_overrides, draft.case_exclusion_rules, draft.explicit_exclusions, draft.transformations, draft.missing_data_config, JSON.stringify(compiled.cases), fingerprint, JSON.stringify(provenance), draft.synthetic_data_marker ?? 0);

  const created = DatasetsRepository.getQuery1(versionId) as any;
  return {
    ...created,
    sourceScope,
    selectedVariables,
    variableOverrides,
    caseExclusionRules,
    explicitExclusions,
    transformations,
    missingDataConfig,
    provenance: safeParseJson(created.provenance_manifest, {})
  };
}

export function executeDatasetRedraft(v: any, user: any, db: any, crypto: any) {
  const draftId = "dsd-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  DatasetsRepository.runQuery2(draftId, v.project_id, `${v.name} (Copy of v${v.version_number})`, `Created from frozen version ${v.version_number} of ${v.name}.`, user.id, now, now, v.source_scope, v.selected_variables, v.variable_overrides, v.case_exclusion_rules, v.explicit_exclusions, v.transformations, v.missing_data_config, v.synthetic_data_marker ?? 0);

  const created = DatasetsRepository.getQuery6(draftId) as any;
  return {
    ...created,
    sourceScope: safeParseJson(created.source_scope, {}),
    selectedVariables: safeParseJson(created.selected_variables, []),
    variableOverrides: safeParseJson(created.variable_overrides, {}),
    caseExclusionRules: safeParseJson(created.case_exclusion_rules, {}),
    explicitExclusions: safeParseJson(created.explicit_exclusions, {}),
    transformations: safeParseJson(created.transformations, []),
    missingDataConfig: safeParseJson(created.missing_data_config, {})
  };
}
