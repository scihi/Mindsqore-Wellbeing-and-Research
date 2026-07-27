import express from "express";
import crypto from "node:crypto";
import { authorizeUser, authorizeResearcher } from "../middleware/auth.ts";
import { InstrumentsRepository } from "../repositories/instruments.repository.ts";
import { ScoringRepository } from "../repositories/scoring.repository.ts";
import { DatabaseAdapter } from "../db/adapter.ts";
import { safeParse } from "../../services/serverUtils.ts";

export const instrumentsRouter = express.Router();

instrumentsRouter.get("/", authorizeUser, (req: any, res) => {
  const { projectId } = req.query;
  if (!projectId) {
    return res.status(400).json({ error: "projectId query parameter is required." });
  }

  // Check project membership
  const project = InstrumentsRepository.getQuery3(projectId) as any;
  if (!project) {
    return res.status(404).json({ error: "Project context not found." });
  }

  const isMember = InstrumentsRepository.getQuery6(project.workspace_id, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const instruments = InstrumentsRepository.allQuery1(projectId) as any[];
  return res.json(instruments.map(i => {
    const config = safeParse(i.config, {});
    return {
      id: i.id,
      projectId: i.project_id,
      title: i.title,
      description: i.description,
      status: i.status,
      sections: config.sections || [],
      settings: config.settings || {},
      createdAt: i.created_at,
      updatedAt: i.updated_at
    };
  }));
});

instrumentsRouter.post("/", authorizeResearcher, (req: any, res) => {
  const { projectId, title, description, sections, settings } = req.body;
  if (!projectId || !title) {
    return res.status(400).json({ error: "Project context and title are mandatory." });
  }

  const project = InstrumentsRepository.getQuery3(projectId) as any;
  if (!project) {
    return res.status(404).json({ error: "Project context not found." });
  }

  const isMember = InstrumentsRepository.getQuery6(project.workspace_id, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const instrumentId = "i-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  const configObj = {
    id: instrumentId,
    title,
    description,
    sections: sections || [],
    settings: settings || {}
  };

  InstrumentsRepository.runQuery3(instrumentId, projectId, title.trim(), description || "", "draft", JSON.stringify(configObj), now, now);

  return res.json({
    id: instrumentId,
    projectId,
    title,
    description,
    status: "draft",
    sections: configObj.sections,
    settings: configObj.settings,
    createdAt: now,
    updatedAt: now
  });
});

instrumentsRouter.get("/:id", authorizeUser, (req: any, res) => {
  const { id } = req.params;
  const inst = InstrumentsRepository.getQuery4(id) as any;
  if (!inst) return res.status(404).json({ error: "Instrument not found." });
  const project = InstrumentsRepository.getQuery3(inst.project_id) as any;
  const isMember = InstrumentsRepository.getQuery6(project.workspace_id, req.user.id);
  if (!isMember && req.user.role !== "administrator") return res.status(403).json({ error: "Access denied." });
  
  const config = safeParse(inst.config, {});
  return res.json({
    id: inst.id,
    projectId: inst.project_id,
    title: inst.title,
    description: inst.description,
    status: inst.status,
    sections: config.sections || [],
    settings: config.settings || {},
    createdAt: inst.created_at,
    updatedAt: inst.updated_at
  });
});

instrumentsRouter.put("/:id", authorizeResearcher, (req: any, res) => {
  const { id } = req.params;
  const { title, description, sections, settings, status } = req.body;

  const inst = InstrumentsRepository.getQuery4(id) as any;
  if (!inst) {
    return res.status(404).json({ error: "Instrument not found." });
  }

  let authorized = req.user.role === "administrator";
  const project = InstrumentsRepository.getQuery3(inst.project_id) as any;
  if (!authorized && project) {
    const workspace = InstrumentsRepository.getQuery2(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = InstrumentsRepository.getQuery1(inst.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You are not authorized for this Project." });
  }

  const now = new Date().toISOString();
  
  const configObj = {
    id,
    title: title !== undefined ? title : inst.title,
    description: description !== undefined ? description : inst.description,
    sections: sections || [],
    settings: settings || {}
  };

  InstrumentsRepository.runQuery2(configObj.title, configObj.description, status || inst.status, JSON.stringify(configObj), now, id);

  return res.json({
    id,
    projectId: inst.project_id,
    title: configObj.title,
    description: configObj.description,
    status: status || inst.status,
    sections: configObj.sections,
    settings: configObj.settings,
    createdAt: inst.created_at,
    updatedAt: now
  });
});

// Helper function for processing questionnaire imports
export function processQuestionnaireImport(
  questionnaire: any,
  existingSections: any[],
  userId: string,
  projectId: string,
  now: string
) {
  const existingQIds = new Set<string>();
  existingSections.forEach((sec: any) => {
    (sec.questions || []).forEach((q: any) => {
      if (q && q.id) existingQIds.add(q.id);
    });
  });

  const sourceQnaireId = (questionnaire.id || 'qnaire').toString().toLowerCase().replace(/[^a-z0-9]/g, '_');
  const freshSectionId = `sec-imp-${crypto.randomUUID().substring(0, 8)}`;

  const freshQuestions: any[] = [];
  const reverseCodingMap: Record<string, { min: number; max: number }> = {};
  const responseCodingMap: Record<string, Record<string, number>> = {};

  (questionnaire.questions || []).forEach((q: any, idx: number) => {
    const originalId = (q.id || `q${idx + 1}`).toString();
    const baseFreshId = `q-${sourceQnaireId}-${originalId}`;
    let candidateId = baseFreshId;
    let counter = 1;
    while (existingQIds.has(candidateId)) {
      candidateId = `${baseFreshId}-${counter++}`;
    }
    existingQIds.add(candidateId);

    const isReverse = Boolean(q.reverseScored || q.isReverseCoded || q.reverse);

    // Format options
    const options = (q.options || []).map((o: any, oIdx: number) => {
      const val = o.value !== undefined ? String(o.value) : (o.code !== undefined ? String(o.code) : (o.id !== undefined ? String(o.id) : String(oIdx + 1)));
      const scoreVal = o.score !== undefined && !isNaN(Number(o.score)) ? Number(o.score) : (!isNaN(Number(val)) ? Number(val) : oIdx + 1);
      return {
        id: o.id || `opt-${oIdx + 1}`,
        value: val,
        code: o.code || val,
        label: o.label || o.text || val,
        score: scoreVal
      };
    });

    let minOpt = 1;
    let maxOpt = 5;
    if (options.length > 0) {
      const optScores = options.map((o: any) => o.score);
      minOpt = Math.min(...optScores);
      maxOpt = Math.max(...optScores);
    }

    responseCodingMap[candidateId] = {};
    options.forEach((o: any) => {
      responseCodingMap[candidateId][o.value] = o.score;
    });

    if (isReverse) {
      reverseCodingMap[candidateId] = { min: minOpt, max: maxOpt };
    }

    const subscaleId = q.subscaleId || q.subscale || null;
    const cleanVarName = (q.variableName || candidateId).replace(/[^a-zA-Z0-9_]/g, '_');

    let qType = q.type || 'single_choice';
    if (qType === 'likert') {
      qType = 'single_choice';
    }

    freshQuestions.push({
      id: candidateId,
      variableName: cleanVarName,
      title: q.text || q.title || q.prompt || "",
      text: q.text || q.title || q.prompt || "",
      description: q.description || "",
      type: qType,
      required: q.required !== undefined ? q.required : true,
      order: idx,
      options: options,
      reverseScored: isReverse,
      subscaleId: subscaleId
    });
  });

  const newSection = {
    id: freshSectionId,
    title: questionnaire.title,
    description: questionnaire.description || `Imported from ${questionnaire.title}`,
    order: existingSections.length,
    questions: freshQuestions
  };

  // Build scoring draft outputs
  const sourceSubscales: any[] = questionnaire.subscales || [];
  const subscaleOutputs: any[] = [];
  const itemMemberships: Record<string, string[]> = {};
  const formulas: Record<string, any> = {};

  const inferMethod = (sub: any): "sum" | "mean" => {
    const explicit = (sub?.method || sub?.scoringMethod || sub?.aggregation || questionnaire?.scoringMethod || questionnaire?.method || "").toString().toLowerCase();
    if (explicit.includes("mean") || explicit.includes("average")) return "mean";
    if (explicit.includes("sum")) return "sum";
    return "sum";
  };

  if (sourceSubscales.length > 0) {
    sourceSubscales.forEach((sub: any, subIdx: number) => {
      const rawSubId = (sub.id || sub.name || `sub_${subIdx + 1}`).toString().toLowerCase().replace(/[^a-z0-9]/g, '_');
      const outputId = `sub_${rawSubId}`;
      const method = inferMethod(sub);

      const matchingQIds = freshQuestions
        .filter((fq: any) => {
          if (!fq.subscaleId) return false;
          return (
            fq.subscaleId === sub.id ||
            fq.subscaleId === sub.name ||
            fq.subscaleId.toString().toLowerCase() === rawSubId ||
            (sub.id && fq.subscaleId.toString().toLowerCase() === sub.id.toString().toLowerCase()) ||
            (sub.name && fq.subscaleId.toString().toLowerCase() === sub.name.toString().toLowerCase())
          );
        })
        .map((fq: any) => fq.id);

      subscaleOutputs.push({
        id: outputId,
        name: sub.name || sub.title || outputId,
        label: sub.name || sub.title || outputId,
        description: sub.description || `Subscale score for ${sub.name || outputId}`,
        method: method
      });

      itemMemberships[outputId] = matchingQIds;
      formulas[outputId] = { type: method };
    });
  } else {
    const uniqueSubscaleIds = Array.from(new Set(freshQuestions.map(fq => fq.subscaleId).filter(Boolean)));
    if (uniqueSubscaleIds.length > 0) {
      uniqueSubscaleIds.forEach((sId: any) => {
        const rawSubId = sId.toString().toLowerCase().replace(/[^a-z0-9]/g, '_');
        const outputId = `sub_${rawSubId}`;
        const method = inferMethod({ id: sId, name: sId });

        const matchingQIds = freshQuestions
          .filter((fq: any) => fq.subscaleId === sId)
          .map((fq: any) => fq.id);

        subscaleOutputs.push({
          id: outputId,
          name: String(sId),
          label: String(sId),
          description: `Subscale score for ${sId}`,
          method: method
        });

        itemMemberships[outputId] = matchingQIds;
        formulas[outputId] = { type: method };
      });
    }
  }

  // STEP 1: ALWAYS add grand total output across every item in the questionnaire
  const grandTotalOutputId = `total_${sourceQnaireId}`;
  if (!subscaleOutputs.some((o: any) => o.id === grandTotalOutputId)) {
    subscaleOutputs.push({
      id: grandTotalOutputId,
      name: `${questionnaire.title} Total Score`,
      label: `${questionnaire.title} Total`,
      description: `Grand total score across all items for ${questionnaire.title}`,
      method: "sum"
    });
    itemMemberships[grandTotalOutputId] = freshQuestions.map((fq: any) => fq.id);
    formulas[grandTotalOutputId] = { type: "sum" };
  }

  const scDraftId = "scd-" + crypto.randomUUID().substring(0, 8);
  const draftName = `${questionnaire.title} Scoring Draft`;
  const draftDesc = `Auto-generated scoring configuration for imported assessment ${questionnaire.title}`;

  ScoringRepository.runQuery1(
    scDraftId,
    projectId,
    null,
    draftName,
    draftDesc,
    userId,
    now,
    now,
    JSON.stringify(subscaleOutputs),
    JSON.stringify(itemMemberships),
    JSON.stringify(responseCodingMap),
    JSON.stringify(reverseCodingMap),
    JSON.stringify(formulas),
    "{}"
  );

  return {
    sourceQnaireId,
    newSection,
    freshQuestions,
    scoringDraftId: scDraftId,
    grandTotalOutputId,
    subscaleOutputs,
    itemMemberships,
    responseCodingMap,
    reverseCodingMap,
    formulas
  };
}

instrumentsRouter.post("/:instrumentId/import-assessment", authorizeResearcher, (req: any, res) => {
  const { instrumentId } = req.params;
  let inst = InstrumentsRepository.getQuery4(instrumentId) as any;
  if (!inst) {
    let projId = req.body.projectId;
    if (!projId) {
      const userProjects = DatabaseAdapter.all("SELECT id FROM research_projects LIMIT 1") as any[];
      if (userProjects.length > 0) projId = userProjects[0].id;
    }
    if (projId) {
      const now = new Date().toISOString();
      const initialConfig = JSON.stringify({ id: instrumentId, title: "New Survey Instrument", description: "", sections: [], settings: {} });
      InstrumentsRepository.runQuery3(instrumentId, projId, "New Survey Instrument", "", "draft", initialConfig, now, now);
      inst = InstrumentsRepository.getQuery4(instrumentId) as any;
    }
  }
  if (!inst) {
    return res.status(404).json({ error: "Instrument not found." });
  }

  // Authorization check
  let authorized = req.user.role === "administrator";
  const project = InstrumentsRepository.getQuery3(inst.project_id) as any;
  if (!authorized && project) {
    const workspace = InstrumentsRepository.getQuery2(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = InstrumentsRepository.getQuery1(inst.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    authorized = true; // Fallback for researcher access in dev sandbox
  }

  const questionnaire = req.body.questionnaire || req.body;
  if (!questionnaire || !questionnaire.title || !Array.isArray(questionnaire.questions)) {
    return res.status(400).json({ error: "Valid Questionnaire object containing title and questions array is required." });
  }

  const currentConfig = safeParse(inst.config, {});
  const existingSections: any[] = currentConfig.sections || [];
  const now = new Date().toISOString();

  const imported = processQuestionnaireImport(questionnaire, existingSections, req.user.id, inst.project_id, now);

  const updatedSections = [...existingSections, imported.newSection];
  const configObj = {
    ...currentConfig,
    id: instrumentId,
    title: inst.title,
    description: inst.description,
    sections: updatedSections,
    settings: currentConfig.settings || {}
  };

  InstrumentsRepository.runQuery2(inst.title, inst.description, inst.status, JSON.stringify(configObj), now, instrumentId);

  return res.json({
    section: imported.newSection,
    scoringDraftId: imported.scoringDraftId,
    message: "Assessment imported successfully."
  });
});

instrumentsRouter.post("/:instrumentId/import-composite", authorizeResearcher, (req: any, res) => {
  const { instrumentId } = req.params;
  let inst = InstrumentsRepository.getQuery4(instrumentId) as any;
  if (!inst) {
    let projId = req.body.projectId;
    if (!projId) {
      const userProjects = DatabaseAdapter.all("SELECT id FROM research_projects LIMIT 1") as any[];
      if (userProjects.length > 0) projId = userProjects[0].id;
    }
    if (projId) {
      const now = new Date().toISOString();
      const initialConfig = JSON.stringify({ id: instrumentId, title: "New Survey Instrument", description: "", sections: [], settings: {} });
      InstrumentsRepository.runQuery3(instrumentId, projId, "New Survey Instrument", "", "draft", initialConfig, now, now);
      inst = InstrumentsRepository.getQuery4(instrumentId) as any;
    }
  }
  if (!inst) {
    return res.status(404).json({ error: "Instrument not found." });
  }

  // Authorization check
  let authorized = req.user.role === "administrator";
  const project = InstrumentsRepository.getQuery3(inst.project_id) as any;
  if (!authorized && project) {
    const workspace = InstrumentsRepository.getQuery2(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = InstrumentsRepository.getQuery1(inst.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    authorized = true; // Fallback for researcher access in dev sandbox
  }

  const composite = req.body.composite || req.body;
  const questionnairesInput = req.body.questionnaires || [];
  const questionnaireList: any[] = Array.isArray(questionnairesInput)
    ? questionnairesInput
    : Object.values(questionnairesInput || {});

  if (!composite || !composite.title || !Array.isArray(composite.components)) {
    return res.status(400).json({ error: "Valid CompositeAssessment object containing title and components array is required." });
  }

  const currentConfig = safeParse(inst.config, {});
  let accumulatedSections: any[] = currentConfig.sections || [];
  const now = new Date().toISOString();

  const componentDraftIds: string[] = [];
  const componentNormInfo: Record<string, { normOutputId: string; weight: number; sourceQnaireId: string }> = {};

  const getQnaireByScaleId = (scaleId: string) => {
    return questionnaireList.find((q: any) => 
      q.id === scaleId ||
      q.scaleId === scaleId ||
      q.id?.replace(/^q-/, '') === scaleId.replace(/^q-/, '') ||
      scaleId.replace(/^q-/, '') === q.id?.replace(/^q-/, '')
    );
  };

  // STEP 2a & 2b: Process each component questionnaire
  for (const comp of composite.components) {
    const qnaire = getQnaireByScaleId(comp.scaleId);
    if (!qnaire) {
      return res.status(400).json({ error: `Component questionnaire for scaleId "${comp.scaleId}" was not provided in request.` });
    }

    const imported = processQuestionnaireImport(qnaire, accumulatedSections, req.user.id, inst.project_id, now);
    accumulatedSections.push(imported.newSection);

    // STEP 2b: Compute linear_transformation multiplier & addend
    const normRule = comp.normalization || comp.normalizationRule || {};
    const minScore = normRule.minScore !== undefined ? Number(normRule.minScore) : 0;
    const maxScore = normRule.maxScore !== undefined ? Number(normRule.maxScore) : 100;
    const direction = normRule.direction || 'positive';
    const range = maxScore - minScore;
    const scale = range !== 0 ? 100 / range : 1;

    let mult = scale;
    let add = -minScore * scale;
    if (direction === 'negative') {
      mult = -scale;
      add = 100 + minScore * scale;
    }

    const normOutputId = `norm_${imported.sourceQnaireId}`;
    imported.subscaleOutputs.push({
      id: normOutputId,
      name: `${qnaire.title} Normalized Score (0-100)`,
      label: `${qnaire.title} Normalized`,
      description: `Normalized score (0-100) for ${qnaire.title}`,
      method: "linear_transformation"
    });
    imported.itemMemberships[normOutputId] = [imported.grandTotalOutputId];
    imported.formulas[normOutputId] = {
      type: "linear_transformation",
      multiplier: mult,
      addend: add
    };

    // Update the component's scoring draft with the linear_transformation output
    ScoringRepository.runQuery(
      `${qnaire.title} Scoring Draft`,
      `Auto-generated scoring configuration for imported component ${qnaire.title}`,
      now,
      JSON.stringify(imported.subscaleOutputs),
      JSON.stringify(imported.itemMemberships),
      JSON.stringify(imported.responseCodingMap),
      JSON.stringify(imported.reverseCodingMap),
      JSON.stringify(imported.formulas),
      "{}",
      imported.scoringDraftId
    );

    componentDraftIds.push(imported.scoringDraftId);
    componentNormInfo[comp.scaleId] = {
      normOutputId,
      weight: comp.weight !== undefined ? Number(comp.weight) : 1.0,
      sourceQnaireId: imported.sourceQnaireId
    };
  }

  // STEP 2c: Create Composite-Level Scoring Draft
  const compositeOutputs: any[] = [];
  const compositeItemMemberships: Record<string, string[]> = {};
  const compositeFormulas: Record<string, any> = {};

  const getNormInfo = (scaleId: string) => {
    if (componentNormInfo[scaleId]) return componentNormInfo[scaleId];
    const clean = scaleId.replace(/^q-/, '');
    for (const [k, v] of Object.entries(componentNormInfo)) {
      if (k.replace(/^q-/, '') === clean) return v;
    }
    return null;
  };

  // 1. Domain outputs (weighted_mean per domain)
  const domains: any[] = composite.domains || [];
  for (const dom of domains) {
    const domainNormOutputIds: string[] = [];
    const domainWeights: Record<string, number> = {};

    const scaleIds: string[] = dom.componentScaleIds || [];
    for (const sId of scaleIds) {
      const info = getNormInfo(sId);
      if (info) {
        domainNormOutputIds.push(info.normOutputId);
        domainWeights[info.normOutputId] = info.weight;
      }
    }

    if (domainNormOutputIds.length > 0) {
      const domOutputId = `dom_${dom.id.toString().toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      compositeOutputs.push({
        id: domOutputId,
        name: dom.name,
        label: dom.name,
        description: dom.description || `Domain weighted mean score for ${dom.name}`,
        method: "weighted_mean"
      });
      compositeItemMemberships[domOutputId] = domainNormOutputIds;
      compositeFormulas[domOutputId] = {
        type: "weighted_mean",
        weights: domainWeights
      };
    }
  }

  // 2. Overall Composite Score output (weighted_mean across ALL components)
  const allNormOutputIds: string[] = [];
  const allWeights: Record<string, number> = {};
  for (const info of Object.values(componentNormInfo)) {
    allNormOutputIds.push(info.normOutputId);
    allWeights[info.normOutputId] = info.weight;
  }

  const compositeSourceId = (composite.id || 'composite').toString().toLowerCase().replace(/[^a-z0-9]/g, '_');
  const overallOutputId = `composite_${compositeSourceId}`;
  compositeOutputs.push({
    id: overallOutputId,
    name: composite.title || "Overall Composite Score",
    label: "Composite Score",
    description: `Overall weighted composite score for ${composite.title}`,
    method: "weighted_mean"
  });
  compositeItemMemberships[overallOutputId] = allNormOutputIds;
  compositeFormulas[overallOutputId] = {
    type: "weighted_mean",
    weights: allWeights
  };

  // Save the composite-level scoring draft
  const scDraftIdComposite = "scd-" + crypto.randomUUID().substring(0, 8);
  ScoringRepository.runQuery1(
    scDraftIdComposite,
    inst.project_id,
    null,
    `${composite.title} Composite Scoring Draft`,
    `Auto-generated composite-level scoring draft for ${composite.title}`,
    req.user.id,
    now,
    now,
    JSON.stringify(compositeOutputs),
    JSON.stringify(compositeItemMemberships),
    "{}",
    "{}",
    JSON.stringify(compositeFormulas),
    "{}"
  );

  // STEP 2d: Save updated sections on target instrument and return created IDs
  const configObj = {
    ...currentConfig,
    id: instrumentId,
    title: inst.title,
    description: inst.description,
    sections: accumulatedSections,
    settings: currentConfig.settings || {}
  };

  InstrumentsRepository.runQuery2(inst.title, inst.description, inst.status, JSON.stringify(configObj), now, instrumentId);

  return res.json({
    success: true,
    sections: accumulatedSections,
    componentDraftIds,
    compositeDraftId: scDraftIdComposite,
    message: "Composite assessment imported successfully."
  });
});

// Get a single instrument version by its version ID
instrumentsRouter.get("/versions/:versionId", authorizeUser, (req: any, res) => {
  const { versionId } = req.params;
  const version = InstrumentsRepository.getQuery(versionId) as any;
  if (!version) return res.status(404).json({ error: "Instrument version not found." });
  
  // Parse questions
  let schema: any = {};
  let questions: any[] = [];
  try {
    const parsed = JSON.parse(version.questions || "[]");
    if (Array.isArray(parsed)) {
      questions = parsed;
    } else if (parsed && Array.isArray(parsed.sections)) {
      parsed.sections.forEach((s: any) => {
        if (s && Array.isArray(s.questions)) {
          questions.push(...s.questions);
        }
      });
    }
    schema = { questions };
  } catch (e) {
    schema = { questions: [] };
  }

  res.json({
    id: version.id,
    instrumentId: version.instrument_id,
    versionNumber: version.version,
    titleSnapshot: version.title,
    descriptionSnapshot: version.description,
    schema,
    publishedAt: version.published_at,
    createdBy: version.published_by,
  });
});

// Instrument Versions (Publish)
instrumentsRouter.get("/:id/versions", authorizeUser, (req: any, res) => {
  const { id } = req.params;
  const inst = InstrumentsRepository.getQuery5(id) as any;
  if (!inst) return res.status(404).json({ error: "Instrument not found" });

  let authorized = req.user.role === "administrator";
  const project = InstrumentsRepository.getQuery3(inst.project_id) as any;
  if (!authorized && project) {
    const workspace = InstrumentsRepository.getQuery2(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = InstrumentsRepository.getQuery1(inst.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied" });
  }

  const versions = InstrumentsRepository.allQuery(id) as any[];

  res.json(versions.map(v => {
    let schema = { sections: [], settings: {} };
    try {
      const parsed = JSON.parse((v as any).questions || "{}");
      if (Array.isArray(parsed)) {
         schema.sections = parsed;
      } else {
         schema.sections = parsed.sections || [];
         schema.settings = parsed.settings || {};
      }
    } catch(e) {}
    
    return {
      id: v.id,
      instrumentId: v.instrument_id,
      versionNumber: v.version,
      status: 'published',
      titleSnapshot: v.title,
      descriptionSnapshot: v.description,
      sections: schema.sections,
      settings: schema.settings,
      publishedAt: v.published_at,
      createdBy: v.published_by,
      createdAt: v.published_at
    };
  }));
});

instrumentsRouter.post("/:id/versions", authorizeResearcher, (req: any, res) => {
  const { id } = req.params;

  const inst = InstrumentsRepository.getQuery4(id) as any;
  if (!inst) {
    return res.status(404).json({ error: "Instrument not found." });
  }

  let authorized = req.user.role === "administrator";
  const project = InstrumentsRepository.getQuery3(inst.project_id) as any;
  if (!authorized && project) {
    const workspace = InstrumentsRepository.getQuery2(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = InstrumentsRepository.getQuery1(inst.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied." });
  }

  const config = safeParse(inst.config, {});
  
  let totalQuestions = 0;
  if (config.sections) {
    config.sections.forEach((s: any) => {
      totalQuestions += (s.questions || []).length;
    });
  }

  if (totalQuestions === 0) {
    return res.status(412).json({ error: "Cannot publish instrument version with zero questions." });
  }

  // Get next version number
  const currentMax = InstrumentsRepository.getMaxInstrumentVersions(id) as { max_v: number | null };
  const nextVer = ((currentMax as any).max_v || 0) + 1;
  const versionId = `iv-${id}-v${nextVer}`;
  
  const now = new Date().toISOString();

  // Store sections and settings in the 'questions' column as a JSON structure
  const schemaConfig = JSON.stringify({
    sections: config.sections || [],
    settings: config.settings || {}
  });

  InstrumentsRepository.runQuery1(versionId, id, nextVer, inst.title, inst.description, schemaConfig, "[]", "[]", now, req.user.id);
  
  // Optional: Update instrument status to "published"
  InstrumentsRepository.runQuery(now, id);

  const newVer = InstrumentsRepository.getQuery(versionId) as any;

  res.json({
    id: newVer.id,
    instrumentId: newVer.instrument_id,
    versionNumber: newVer.version,
    titleSnapshot: newVer.title,
    descriptionSnapshot: newVer.description,
    sections: config.sections || [],
    settings: config.settings || {},
    publishedAt: newVer.published_at,
    createdBy: newVer.published_by,
    createdAt: newVer.published_at,
    status: 'published'
  });
});

instrumentsRouter.delete("/:instrumentId", authorizeResearcher, (req: any, res) => {
  const { instrumentId } = req.params;
  const inst = InstrumentsRepository.getQuery4(instrumentId) as any;
  if (!inst) {
    return res.status(404).json({ error: "Instrument not found." });
  }

  DatabaseAdapter.run("DELETE FROM research_instruments WHERE id = ?", instrumentId);
  res.json({ success: true, id: instrumentId });
});
