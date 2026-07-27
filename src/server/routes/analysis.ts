import { db } from "../db.ts";
import express from "express";
import { authorizeUser } from "../middleware/auth.ts";

import { runAutomatedPipeline } from "../researchEngines/pipeline.engine.ts";
import { generateStudyReport } from "../services/studyReportService.ts";
import crypto from "crypto";
import { AnalysisRepository } from "../repositories/analysis.repository.ts";
import { DatasetsRepository } from "../repositories/datasets.repository.ts";
import { EngineRepository } from "../repositories/engine.repository.ts";
import { compileDataset, executeDatasetFreeze } from "../services/datasetService.ts";
import { calculateFingerprint, safeParse } from "../../services/serverUtils.ts";

export const analysisRouter = express.Router();

AnalysisRepository.execQuery();

async function ensureDatasetAndDrafts(db: any, pub: any, user: any) {
  const projectId = pub.project_id;
  const pubId = pub.id;

  // 1. Identify dataset version
  const versions = AnalysisRepository.allQuery4(projectId) as any[];
  let datasetVersion = versions.find(v => {
    try {
      const scope = JSON.parse(v.source_scope || "{}");
      return scope.publicationIds?.includes(pubId);
    } catch (e) { return false; }
  });
  if (!datasetVersion && versions.length > 0) {
    datasetVersion = versions[0];
  }

  if (!datasetVersion) {
    // Auto-create dataset draft & freeze
    const rawSubs = AnalysisRepository.allQuery5(pubId) as any[];
    let questionIds: string[] = [];

    const instrumentVersion = AnalysisRepository.getQuery1(pub.instrument_version_id) as any;
    if (instrumentVersion) {
      try {
        const schemaStr = instrumentVersion.schema_config || instrumentVersion.questions || "{}";
        const schema = JSON.parse(schemaStr);
        if (Array.isArray(schema)) {
          questionIds = schema.map((q: any) => q.id).filter(Boolean);
        } else if (schema && schema.sections) {
          questionIds = schema.sections.flatMap((s: any) => (s.questions || []).map((q: any) => q.id)).filter(Boolean);
        } else if (schema && schema.questions && Array.isArray(schema.questions)) {
          questionIds = schema.questions.map((q: any) => q.id).filter(Boolean);
        }
      } catch (e) {}
      if (questionIds.length === 0 && instrumentVersion.questions) {
        try {
          const qArr = JSON.parse(instrumentVersion.questions);
          if (Array.isArray(qArr)) {
            questionIds = qArr.map((q: any) => q.id).filter(Boolean);
          } else if (qArr && qArr.sections) {
            questionIds = qArr.sections.flatMap((s: any) => (s.questions || []).map((q: any) => q.id)).filter(Boolean);
          }
        } catch (e) {}
      }
    }

    if (questionIds.length === 0 && rawSubs.length > 0) {
      try {
        const resp0 = JSON.parse(rawSubs[0].responses || "[]");
        questionIds = resp0.map((r: any) => r.questionId).filter(Boolean);
      } catch (e) {}
    }

    const draftId = "dsd-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const sourceScope = { publicationIds: [pubId] };

    DatasetsRepository.runQuery2(
      draftId,
      projectId,
      `${pub.title} Dataset`,
      "Auto-generated dataset draft for AI Analysis",
      user.id,
      now,
      now,
      JSON.stringify(sourceScope),
      JSON.stringify(questionIds),
      JSON.stringify({}),
      JSON.stringify({}),
      JSON.stringify({}),
      JSON.stringify([]),
      JSON.stringify({}),
      0
    );

    const draft = DatasetsRepository.getQuery6(draftId) as any;
    datasetVersion = executeDatasetFreeze(draft, user, db, compileDataset, calculateFingerprint, crypto);
  }

  // 2. Ensure engine drafts (Scoring, Psychometrics, EFA, Regression)
  let itemIds: string[] = [];
  const instrumentVersion = AnalysisRepository.getQuery1(pub.instrument_version_id) as any;
  if (instrumentVersion) {
    try {
      const schemaStr = instrumentVersion.schema_config || instrumentVersion.questions || "{}";
      const schema = JSON.parse(schemaStr);
      if (Array.isArray(schema)) {
        itemIds = schema.map((q: any) => q.variableName || q.variable_name || q.id).filter(Boolean);
      } else if (schema && schema.sections) {
        itemIds = schema.sections.flatMap((s: any) => (s.questions || []).map((q: any) => q.variableName || q.variable_name || q.id)).filter(Boolean);
      } else if (schema && schema.questions && Array.isArray(schema.questions)) {
        itemIds = schema.questions.map((q: any) => q.variableName || q.variable_name || q.id).filter(Boolean);
      }
    } catch(e) {}
    if (itemIds.length === 0 && instrumentVersion.questions) {
      try {
        const qArr = JSON.parse(instrumentVersion.questions);
        if (Array.isArray(qArr)) {
          itemIds = qArr.map((q: any) => q.variableName || q.variable_name || q.id).filter(Boolean);
        } else if (qArr && qArr.sections) {
          itemIds = qArr.sections.flatMap((s: any) => (s.questions || []).map((q: any) => q.variableName || q.variable_name || q.id)).filter(Boolean);
        }
      } catch(e) {}
    }
  }

  if (itemIds.length === 0 && datasetVersion) {
    try {
      itemIds = JSON.parse(datasetVersion.selected_variables || "[]");
    } catch(e) {}
  }

  const scoringDrafts = EngineRepository.allQuery3(projectId) as any[];
  if (scoringDrafts.length === 0 && itemIds.length > 0) {
    const scDraftId = "scd-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const subscaleDef = [{ id: "sub_total", name: "Total Score", items: itemIds, aggregation: "sum" }];
    EngineRepository.runQuery3(`
      INSERT INTO scoring_configuration_drafts (id, project_id, instrument_version_id, name, description, creator_id, created_at, updated_at, outputs, item_memberships, response_coding, reverse_coding, formulas, missing_item_policies)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, scDraftId, projectId, pub.instrument_version_id || null, "Auto Scale Scoring", "Auto-generated scoring configuration", user.id, now, now, JSON.stringify(subscaleDef), "{}", "{}", "{}", "{}", "{}");
  }

  const psychDrafts = EngineRepository.allQuery2(projectId) as any[];
  if (psychDrafts.length === 0 && itemIds.length > 0) {
    const psDraftId = "psd-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const formattedPsItems = itemIds.map(id => ({ variableName: id, itemLabel: id, reverse: false }));
    EngineRepository.runQuery3(`
      INSERT INTO psychometric_configuration_drafts (id, project_id, dataset_version_id, name, description, creator_id, created_at, updated_at, items, missing_data_policy, reliability_options)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, psDraftId, projectId, datasetVersion.id, "Scale Reliability Analysis", "Auto-generated psychometric reliability configuration", user.id, now, now, JSON.stringify(formattedPsItems), "listwise", JSON.stringify({ computeCronbachAlpha: true, computeItemTotalCorrelations: true, computeOmega: true }));
  }

  const efaDrafts = EngineRepository.allQuery1(projectId) as any[];
  if (efaDrafts.length === 0 && itemIds.length > 0) {
    const efaDraftId = "efd-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const formattedEfaItems = itemIds.map(id => ({ variableName: id, itemLabel: id, reverse: false }));
    EngineRepository.runQuery3(`
      INSERT INTO efa_configuration_drafts (id, project_id, dataset_version_id, name, description, creator_id, created_at, updated_at, items, missing_data_policy, extraction_method, factor_retention_config, rotation_method)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, efaDraftId, projectId, datasetVersion.id, "Exploratory Factor Analysis", "Auto-generated EFA configuration", user.id, now, now, JSON.stringify(formattedEfaItems), "listwise", "principal_axis", JSON.stringify({ method: "eigenvalue", value: 1 }), "promax");
  }

  const modelDrafts = EngineRepository.allQuery(projectId) as any[];
  if (modelDrafts.length === 0 && itemIds.length > 1) {
    const mdDraftId = "mdd-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const dv = itemIds[0];
    const ivs = itemIds.slice(1);
    EngineRepository.runQuery3(`
      INSERT INTO model_configuration_drafts (id, project_id, dataset_version_id, name, description, creator_id, created_at, updated_at, model_family, outcome_variable, predictor_variables, missing_data_policy, confidence_level, model_options)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, mdDraftId, projectId, datasetVersion.id, "OLS Regression Model", "Auto-generated regression model configuration", user.id, now, now, "multiple-linear", dv, JSON.stringify(ivs), "listwise", 0.95, JSON.stringify({}));
  }

  return datasetVersion;
}


analysisRouter.get("/analysis-dataset/:datasetVersionId", authorizeUser, (req: any, res) => {
  const { datasetVersionId } = req.params;
  const v = AnalysisRepository.getQuery8(datasetVersionId) as any;
  if (!v) return res.status(404).json({ error: "Dataset version not found" });

  let authorized = req.user.role === "administrator";
  const project = AnalysisRepository.getQuery7(v.project_id) as any;
  if (!authorized && project) {
    const workspace = AnalysisRepository.getQuery6(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = AnalysisRepository.getQuery5(v.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const frozenCases = safeParse((v as any).source_submission_references, []);
  const selectedVars = safeParse((v as any).selected_variables, []);
  const overrides = safeParse((v as any).variable_overrides, {});
  const transformations = safeParse((v as any).transformations, []);

  const variablesList: any[] = [];
  selectedVars.forEach((vId: string) => {
    const ov = overrides[vId] || {};
    variablesList.push({
      id: vId,
      name: vId,
      text: ov.label || `Variable ${vId}`,
      type: "likert",
      required: true,
      options: [
        { label: "0", value: "0", score: 0 },
        { label: "1", value: "1", score: 1 },
        { label: "2", value: "2", score: 2 },
        { label: "3", value: "3", score: 3 }
      ]
    });
  });

  transformations.forEach((t: any) => {
    variablesList.push({
      id: t.id,
      name: t.id,
      text: `${t.label} (Derived - ${t.formulaType})`,
      type: "numeric",
      required: false,
      options: []
    });
  });

  const responseSnapshots = frozenCases.map((c: any) => {
    const responses: any[] = [];
    Object.entries(c.values).forEach(([varId, val]) => {
      responses.push({
        questionId: varId,
        value: String(val),
        codedValue: typeof val === 'number' ? val : Number(val)
      });
    });

    return {
      id: c.submissionId,
      sessionId: c.submissionId,
      participantId: c.participantId,
      submittedAt: c.submittedAt,
      durationSeconds: c.durationSeconds,
      responses
    };
  });

  const statsList = variablesList.map(vObj => {
    const values = frozenCases.map((c: any) => c.values[vObj.id]).filter((v: any) => typeof v === 'number') as number[];
    const count = values.length;
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = count > 0 ? sum / count : 0;
    
    const sqDiff = values.map(v => (v - mean) ** 2);
    const variance = count > 1 ? sqDiff.reduce((a, b) => a + b, 0) / (count - 1) : 0;
    const stdDev = Math.sqrt(variance);

    const frequencies: Record<string, number> = {};
    frozenCases.forEach((c: any) => {
      const val = String(c.values[vObj.id]);
      frequencies[val] = (frequencies[val] || 0) + 1;
    });

    return {
      id: vObj.id,
      name: vObj.text,
      count,
      mean: Number(mean.toFixed(2)),
      stdDev: Number(stdDev.toFixed(2)),
      variance: Number(variance.toFixed(2)),
      min: values.length > 0 ? Math.min(...values) : 0,
      max: values.length > 0 ? Math.max(...values) : 0,
      frequencies: Object.entries(frequencies).map(([val, cnt]) => ({ value: val, count: cnt }))
    };
  });

  const correlations: any[] = [];
  for (let i = 0; i < variablesList.length; i++) {
    for (let j = i; j < variablesList.length; j++) {
      const varA = variablesList[i].id;
      const varB = variablesList[j].id;

      const pairs = frozenCases.map((c: any) => ({ a: c.values[varA], b: c.values[varB] }))
        .filter((p: any) => typeof p.a === 'number' && typeof p.b === 'number') as { a: number, b: number }[];

      if (pairs.length >= 2) {
        const meanA = pairs.reduce((acc, p) => acc + p.a, 0) / pairs.length;
        const meanB = pairs.reduce((acc, p) => acc + p.b, 0) / pairs.length;

        let num = 0;
        let denA = 0;
        let denB = 0;

        pairs.forEach(p => {
          const diffA = p.a - meanA;
          const diffB = p.b - meanB;
          num += diffA * diffB;
          denA += diffA * diffA;
          denB += diffB * diffB;
        });

        const r = denA > 0 && denB > 0 ? num / Math.sqrt(denA * denB) : 0;

        correlations.push({
          var1: varA,
          var1Label: variablesList[i].text,
          var2: varB,
          var2Label: variablesList[j].text,
          r: Number(r.toFixed(3)),
          n: pairs.length
        });
      }
    }
  }

  res.json({
    scopeName: `Dataset Version: ${v.name} (v${v.version_number})`,
    isDataset: true,
    datasetName: v.name,
    versionNumber: v.version_number,
    variables: variablesList,
    submissions: responseSnapshots,
    stats: statsList,
    correlations,
    subscales: []
  });
});

analysisRouter.get("/analysis/:pubId", authorizeUser, (req: any, res) => {
  const { pubId } = req.params;
  const pub = AnalysisRepository.getQuery2(pubId) as any;
  if (!pub) {
    return res.status(404).json({ error: "Publication study not found." });
  }

  // Authorization check
  const project = AnalysisRepository.getQuery4(pub.project_id) as any;
  const isMember = AnalysisRepository.getQuery3(project.workspace_id, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied." });
  }
  
  // Fetch submissions and sessions
  const sessions = AnalysisRepository.allQuery6(pubId) as any[];
  const submissions = AnalysisRepository.allQuery5(pubId) as any[];
  const version = AnalysisRepository.getQuery1(pub.instrument_version_id) as any;

  if (!version) {
    return res.status(500).json({ error: "Instrument version not found for this study." });
  }

  // Parse questions schema
  let sections: any[] = [];
  try {
    sections = JSON.parse((version as any).schema_config || version.questions || "[]");
    // If schema_config has top-level sections
    if (sections && !Array.isArray(sections) && (sections as any).sections) {
      sections = (sections as any).sections;
    }
  } catch (e) {
    try {
      sections = JSON.parse((version as any).questions || "[]");
    } catch (err) {}
  }

  // Parse subscales & score ranges from instrument version configuration
  let subscales: any[] = [];
  let scoreRanges: any[] = [];
  try {
    const parsedConfig = JSON.parse((version as any).schema_config || "{}");
    subscales = parsedConfig.subscales || [];
    scoreRanges = parsedConfig.scoreRanges || parsedConfig.score_ranges || [];
  } catch (e) {
    try {
      subscales = JSON.parse((version as any).subscales || "[]");
      scoreRanges = JSON.parse((version as any).score_ranges || "[]");
    } catch (err) {}
  }

  // Flat list of all questions across sections
  const allQuestions: any[] = [];
  sections.forEach((sec: any) => {
    if (sec.questions) {
      sec.questions.forEach((q: any) => {
        allQuestions.push({
          ...q,
          sectionTitle: sec.title
        });
      });
    }
  });

  const responseSnapshots = submissions.map(s => {
    let rawResp: any = [];
    try {
      rawResp = typeof s.responses === 'string' ? JSON.parse(s.responses || "[]") : (s.responses || []);
    } catch (e) {
      rawResp = [];
    }
    return {
      id: s.id,
      sessionId: s.session_id,
      participantId: s.participant_id,
      responses: rawResp,
      submittedAt: s.submitted_at
    };
  });

  // Parse responses for computations
  const parsedSubmissions = responseSnapshots.map(sub => {
    const respMap: Record<string, any> = {};
    const codedMap: Record<string, any> = {};
    if (Array.isArray(sub.responses)) {
      sub.responses.forEach((r: any) => {
        if (typeof r === 'object' && r !== null) {
          if (r.questionId) respMap[r.questionId] = r.value;
          if (r.questionId) codedMap[r.questionId] = r.codedValue ?? r.value;
        }
      });
    } else if (typeof sub.responses === 'object' && sub.responses !== null) {
      Object.entries(sub.responses).forEach(([k, v]) => {
        respMap[k] = v;
        const num = Number(v);
        codedMap[k] = isNaN(num) ? v : num;
      });
    }

    // Legacy automatic scoring removed in Stage 6 in favor of explicit Computation Runs
    const subscaleScores: Record<string, number> = {};

    return {
      ...sub,
      respMap,
      codedMap,
      subscaleScores
    };
  });

  // Calculate Median/Mean completion times
  const completedSessions = sessions.filter(s => s.status === "completed" || s.status === "submitted" || s.submitted_at);
  const durations = completedSessions.map(s => {
    if (!s.started_at || !s.submitted_at) return 0;
    const start = new Date(s.started_at).getTime();
    const end = new Date(s.submitted_at).getTime();
    return (end - start) / 1000; // in seconds
  }).filter(d => d > 0);

  let meanCompletionTime = 0;
  let medianCompletionTime = 0;
  if (durations.length > 0) {
    meanCompletionTime = durations.reduce((a,b)=>a+b,0) / durations.length;
    const sorted = [...durations].sort((a,b)=>a-b);
    medianCompletionTime = sorted[Math.floor(sorted.length / 2)];
  }

  // Determine speeding pattern threshold
  let speedingThreshold = Number(req.query.speedingThreshold);
  if (isNaN(speedingThreshold) || speedingThreshold <= 0) {
    if (pubId === "pub-demo-anxiety") {
      speedingThreshold = 30; // sensible clinical default for a 7-item scale
    } else {
      speedingThreshold = 180; // default for India IT Study
    }
  }

  // Map submissions to the strict format expected by the frontend
  const mappedSubmissions = parsedSubmissions.map(s => {
    // Session duration
    const sess = sessions.find(se => se.id === s.sessionId);
    let dur = 120;
    if (sess && sess.started_at && sess.submitted_at) {
      dur = (new Date(sess.submitted_at).getTime() - new Date(sess.started_at).getTime()) / 1000;
    }

    // Speeding check
    const isSpeeding = dur < speedingThreshold;

    // Straightlining check: scan for zero variance across Likert/scale items
    const scaleValues = s.responses
      .filter((r: any) => {
        const q = allQuestions.find((qu: any) => qu.id === r.questionId);
        return q && (q.type === 'likert' || q.type === 'linear_scale' || q.type === 'numeric');
      })
      .map((r: any) => Number(r.codedValue))
      .filter((v: number) => !isNaN(v));

    const uniqueValues = new Set(scaleValues);
    const isStraightlining = scaleValues.length >= 4 && uniqueValues.size === 1;

    return {
      id: s.id,
      sessionId: s.sessionId,
      participantCode: s.participantId ? s.participantId.substring(0, 12) : `P-${s.id.substring(2, 8).toUpperCase()}`,
      submittedAt: s.submittedAt,
      durationSeconds: dur,
      answers: s.respMap,
      scores: s.subscaleScores,
      flags: {
        isSpeeding,
        isStraightlining
      }
    };
  });

  // Calculate Data Quality pattern stats
  let speeders = 0;
  let straightliners = 0;
  mappedSubmissions.forEach(sub => {
    if (sub.flags.isSpeeding) speeders++;
    if (sub.flags.isStraightlining) straightliners++;
  });

  // Descriptive stats and distributions for variables
  const mappedVariables = allQuestions.map(q => {
    // Frequency distribution
    const distribution: Record<string, number> = {};
    let totalCount = 0;

    mappedSubmissions.forEach(sub => {
      const val = sub.answers[q.id];
      if (val !== undefined && val !== null && val !== "") {
        distribution[val] = (distribution[val] || 0) + 1;
        totalCount++;
      }
    });

    // Options mapping with count and percentage
    const optionsWithPercentages = (q.options || []).map((opt: any) => {
      const count = distribution[opt.value || opt.code] || 0;
      return {
        code: opt.value || opt.code,
        label: opt.label,
        count,
        percentage: totalCount > 0 ? Number(((count / totalCount) * 100).toFixed(1)) : 0
      };
    });

    // Descriptive stats for numeric/scale questions
    let stats = null;
    if (q.type === "linear_scale" || q.type === "numeric" || q.type === "likert") {
      const vals = mappedSubmissions.map(sub => Number(sub.answers[q.id])).filter(v => !isNaN(v));
      if (vals.length > 0) {
        const sum = vals.reduce((a, b) => a + b, 0);
        const mean = sum / vals.length;
        
        const sorted = [...vals].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        
        // Mode
        const frequencies: Record<number, number> = {};
        vals.forEach(v => frequencies[v] = (frequencies[v] || 0) + 1);
        let mode = vals[0];
        let maxFreq = 0;
        for (const k in frequencies) {
          if (frequencies[k] > maxFreq) {
            maxFreq = frequencies[k];
            mode = Number(k);
          }
        }

        // Variance & SD
        const sqDiffSum = vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
        const variance = vals.length > 1 ? sqDiffSum / (vals.length - 1) : 0;
        const sd = Math.sqrt(variance);

        stats = {
          count: vals.length,
          mean: Number(mean.toFixed(2)),
          median,
          mode,
          variance: Number(variance.toFixed(2)),
          sd: Number(sd.toFixed(2)),
          min: sorted[0],
          max: sorted[sorted.length - 1]
        };
      }
    }

    return {
      id: q.id,
      variableName: q.variableName || q.id,
      title: q.title || q.text || "",
      type: q.type,
      sectionTitle: q.sectionTitle,
      options: q.options || [],
      distribution: optionsWithPercentages,
      stats
    };
  });

  res.json({
    scopeName: pub.name,
    isDataset: false,
    datasetName: "",
    versionNumber: null,
    metrics: {
      speeders,
      straightliners,
      meanCompletionTime,
      medianCompletionTime
    },
    variables: mappedVariables,
    submissions: mappedSubmissions,
    subscales,
    scoreRanges
  });
});


// AI Analysis Endpoints
analysisRouter.post("/publications/:pubId/ai-report/run", authorizeUser, async (req: any, res) => {
  const { pubId } = req.params;
  const user = req.user;

  try {
    const pub = AnalysisRepository.getQuery2(pubId) as any;
    if (!pub) return res.status(404).json({ error: "Publication not found" });

    // Identify or auto-create dataset version and drafts
    const datasetVersion = await ensureDatasetAndDrafts(db, pub, user);

    if (!datasetVersion) {
      return res.status(400).json({ error: "No dataset versions could be prepared for this project." });
    }

    const reportId = "rep-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();

    AnalysisRepository.runQuery2(reportId, pubId, datasetVersion.id, "running", now);

    // Kick off async
    setTimeout(async () => {
      try {
        const resultSets = await runAutomatedPipeline(db, pub.project_id, datasetVersion.id, user);
        
        let scoringSum: any[] = [];
        if (resultSets?.computationResultSetId) {
           scoringSum = AnalysisRepository.allQuery3(resultSets.computationResultSetId) as any[];
        }

        const psychometricSets = resultSets?.psychometricIds?.length ? AnalysisRepository.allQuery2(`SELECT * FROM psychometric_result_sets WHERE id IN (${resultSets.psychometricIds.map(() => "?").join(",")})`, ...resultSets.psychometricIds) as any[] : [];
        const efaSets = resultSets?.efaIds?.length ? AnalysisRepository.allQuery1(`SELECT * FROM efa_result_sets WHERE id IN (${resultSets.efaIds.map(() => "?").join(",")})`, ...resultSets.efaIds) as any[] : [];
        const regSets = resultSets?.regressionIds?.length ? AnalysisRepository.allQuery(`SELECT * FROM model_result_sets WHERE id IN (${resultSets.regressionIds.map(() => "?").join(",")})`, ...resultSets.regressionIds) as any[] : [];

        // Fetch instrument info
        const instrumentVersion = AnalysisRepository.getQuery1(pub.instrument_version_id) as any;
        let questions: any[] = [];
        let subscales: any[] = [];
        let scoreRanges: any[] = [];
        if (instrumentVersion) {
          try {
            const schemaStr = instrumentVersion.schema_config || instrumentVersion.questions || "{}";
            const schema = JSON.parse(schemaStr);
            if (Array.isArray(schema)) {
              questions = schema;
            } else if (schema && schema.sections) {
              questions = schema.sections.flatMap((s: any) => s.questions || []);
              subscales = schema.subscales || [];
              scoreRanges = schema.scoreRanges || schema.score_ranges || [];
            } else if (schema && schema.questions && Array.isArray(schema.questions)) {
              questions = schema.questions;
              subscales = schema.subscales || [];
              scoreRanges = schema.scoreRanges || schema.score_ranges || [];
            }
          } catch (e) {}

          if (questions.length === 0 && instrumentVersion.questions) {
            try {
              const qParsed = JSON.parse(instrumentVersion.questions);
              if (Array.isArray(qParsed)) {
                questions = qParsed;
              } else if (qParsed && qParsed.sections) {
                questions = qParsed.sections.flatMap((s: any) => s.questions || []);
                if (subscales.length === 0) subscales = qParsed.subscales || [];
                if (scoreRanges.length === 0) scoreRanges = qParsed.scoreRanges || qParsed.score_ranges || [];
              }
            } catch(e) {}
          }
          if (subscales.length === 0 && instrumentVersion.subscales) {
            try { subscales = JSON.parse(instrumentVersion.subscales); } catch(e) {}
          }
          if (scoreRanges.length === 0 && instrumentVersion.score_ranges) {
            try { scoreRanges = JSON.parse(instrumentVersion.score_ranges); } catch(e) {}
          }
        }

        const reportText = await generateStudyReport(
          pub.title,
          pub.description,
          questions,
          subscales,
          scoreRanges,
          scoringSum,
          psychometricSets,
          efaSets,
          regSets
        );

        AnalysisRepository.runQuery1(reportText, new Date().toISOString(), JSON.stringify(resultSets), reportId);

      } catch (err: any) {
        console.error("AI Report Generation Error:", err);
        AnalysisRepository.runQuery(err.message, new Date().toISOString(), reportId);
      }
    }, 0);

    return res.json({ success: true, reportId, status: "running" });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

analysisRouter.get("/publications/:pubId/ai-report", authorizeUser, async (req: any, res) => {
  const { pubId } = req.params;
  try {
    const report = AnalysisRepository.getQuery(pubId);
    if (!report) return res.json(null);
    return res.json(report);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
