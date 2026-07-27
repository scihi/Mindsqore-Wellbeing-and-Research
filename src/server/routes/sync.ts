import express from "express";
import { safeParse } from "../../services/serverUtils.ts";
import { authorizeUser } from "../middleware/auth.ts";
import { GeneralRepository } from "../repositories/general.repository.ts";

export const syncRouter = express.Router();

syncRouter.get("/sync-state", authorizeUser, (req: any, res) => {
  const userId = req.user.id;
  
  const isAdmin = req.user.role === "administrator";
  
  // 1. Workspaces
  let workspaceIds: string[] = [];
  let memberships: any[] = [];
  let workspaces: any[] = [];

  if (isAdmin) {
    workspaces = GeneralRepository.allQuery11() as any[];
    workspaceIds = workspaces.map(w => w.id);
    const placeholders = workspaceIds.length > 0 ? workspaceIds.map(() => "?").join(",") : "NULL";
    memberships = workspaceIds.length > 0 ? GeneralRepository.allQuery10(`SELECT * FROM workspace_memberships WHERE workspace_id IN (${placeholders})`, ...workspaceIds) : [];
  } else {
    memberships = GeneralRepository.allQuery9(userId) as any[];
    workspaceIds = memberships.map(m => m.workspace_id);
    
    // For demo: always include the demo workspace and ensure user has owner membership
    if (!workspaceIds.includes("w-demo-workspace")) {
      workspaceIds.push("w-demo-workspace");
      const demoMem = {
        id: `mem-${userId}-demo`,
        workspace_id: "w-demo-workspace",
        user_id: userId,
        role: "owner",
        joined_at: new Date().toISOString()
      };
      try {
        GeneralRepository.allQuery10(
          `INSERT OR IGNORE INTO workspace_memberships (id, workspace_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?)`,
          demoMem.id, demoMem.workspace_id, demoMem.user_id, demoMem.role, demoMem.joined_at
        );
      } catch (e) {}
      memberships.push(demoMem);
    }
    
    const placeholders = workspaceIds.length > 0 ? workspaceIds.map(() => "?").join(",") : "NULL";
    workspaces = workspaceIds.length > 0 ? GeneralRepository.allQuery8(`SELECT * FROM workspaces WHERE id IN (${placeholders})`, ...workspaceIds) as any[] : [];
  }
  
  const placeholders = workspaceIds.length > 0 ? workspaceIds.map(() => "?").join(",") : "NULL";
  
  // 2. Projects
  const projects = workspaceIds.length > 0 ? GeneralRepository.allQuery7(`SELECT * FROM research_projects WHERE workspace_id IN (${placeholders})`, ...workspaceIds) as any[] : [];
  const projectIds = projects.map(p => p.id);
  
  // 3. Project Memberships
  let projectMemberships: any[] = [];
  if (projectIds.length > 0) {
    const projPlaceholders = projectIds.map(() => "?").join(",");
    projectMemberships = GeneralRepository.allQuery6(`SELECT * FROM project_memberships WHERE project_id IN (${projPlaceholders})`, ...projectIds) as any[];
  }
  
  // 4. Instruments
  let instruments: any[] = [];
  if (projectIds.length > 0) {
    const projPlaceholders = projectIds.map(() => "?").join(",");
    instruments = GeneralRepository.allQuery5(`SELECT * FROM research_instruments WHERE project_id IN (${projPlaceholders})`, ...projectIds) as any[];
  }
  
  // 5. Instrument Versions
  let instrumentVersions: any[] = [];
  const instrumentIds = instruments.map(i => i.id);
  if (instrumentIds.length > 0) {
    const instPlaceholders = instrumentIds.map(() => "?").join(",");
    instrumentVersions = GeneralRepository.allQuery4(`SELECT * FROM instrument_versions WHERE instrument_id IN (${instPlaceholders})`, ...instrumentIds) as any[];
  }
  
  // 6. Publications
  let publications: any[] = [];
  if (projectIds.length > 0) {
    const projPlaceholders = projectIds.map(() => "?").join(",");
    publications = GeneralRepository.allQuery3(`SELECT * FROM research_publications WHERE project_id IN (${projPlaceholders})`, ...projectIds) as any[];
  }

  // 7. Sessions
  let sessions: any[] = [];
  if (projectIds.length > 0) {
    const projPlaceholders = projectIds.map(() => "?").join(",");
    sessions = GeneralRepository.allQuery2(`SELECT * FROM participant_sessions WHERE project_id IN (${projPlaceholders})`, ...projectIds) as any[];
  }

  // 8. Raw Submissions
  let rawSubmissions: any[] = [];
  if (projectIds.length > 0) {
    const projPlaceholders = projectIds.map(() => "?").join(",");
    rawSubmissions = GeneralRepository.allQuery1(`SELECT * FROM raw_submissions WHERE project_id IN (${projPlaceholders})`, ...projectIds) as any[];
  }
  
  return res.json({
    workspaces: workspaces.map(w => ({ 
      id: w.id, 
      name: w.name, 
      slug: w.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      ownerId: w.owner_id, 
      status: w.status, 
      createdAt: w.created_at, 
      updatedAt: w.created_at 
    })),
    workspaceMemberships: memberships.map(m => ({ 
      id: m.id, 
      workspaceId: m.workspace_id, 
      userId: m.user_id, 
      role: m.role, 
      joinedAt: m.joined_at 
    })),
    projects: projects.map(p => {
      const submissionCount = GeneralRepository.countRawSubmissions3(p.id) as any;
      return { 
        id: p.id, 
        workspaceId: p.workspace_id, 
        ownerId: "u-demo-researcher", 
        title: p.name, 
        shortDescription: p.description || "", 
        visibility: "private", 
        participantAccessMode: "public", 
        ethicsMetadata: { reviewStatus: "approved", isExempt: false, requiresInformedConsent: true }, 
        dataGovernance: { sensitivityLevel: "sensitive" }, 
        status: p.status, 
        createdAt: p.created_at, 
        updatedAt: p.created_at,
        submissionCount: submissionCount?.count || 0
      };
    }),
    projectMemberships: projectMemberships.map(pm => ({ 
      id: pm.id, 
      projectId: pm.project_id, 
      userId: pm.user_id, 
      role: pm.role, 
      joinedAt: pm.joined_at 
    })),
    instruments: instruments.map(i => {
      const config = safeParse(i.config, {});
      return {
        id: i.id,
        projectId: i.project_id,
        creatorId: "u-demo-researcher",
        title: i.title,
        description: i.description,
        type: "survey",
        language: "en",
        status: i.status,
        sections: config.sections || [],
        settings: config.settings || { showProgressIndicator: true, showQuestionNumbers: true },
        questions: config.questions || [],
        subscales: config.subscales || [],
        scoreRanges: config.scoreRanges || [],
        createdAt: i.created_at,
        updatedAt: i.updated_at
      };
    }),
    instrumentVersions: instrumentVersions.map(v => {
      const parsedQuestions = safeParse((v as any).questions, []);
      const sections = Array.isArray(parsedQuestions)
        ? parsedQuestions
        : (parsedQuestions.sections || []);
      const settings = Array.isArray(parsedQuestions)
        ? { showProgressIndicator: true, showQuestionNumbers: true }
        : (parsedQuestions.settings || { showProgressIndicator: true, showQuestionNumbers: true });
      return {
        id: v.id,
        instrumentId: v.instrument_id,
        versionNumber: v.version,
        status: "published",
        titleSnapshot: v.title,
        descriptionSnapshot: v.description,
        sections,
        settings,
        subscales: safeParse((v as any).subscales, []),
        scoreRanges: safeParse((v as any).score_ranges, []),
        publishedAt: v.published_at,
        publishedBy: v.published_by
      };
    }),
    publications: publications.map(p => {
      const parsedConsent = safeParse(p.informed_consent, {});
      const parsedEligibility = safeParse(p.eligibility_config, {});
      return {
        id: p.id,
        projectId: p.project_id,
        workspaceId: p.workspace_id || "w-demo-workspace",
        instrumentId: p.instrument_id,
        instrumentVersionId: p.instrument_version_id,
        creatorId: "u-demo-researcher",
        title: p.title,
        description: p.description,
        status: p.status,
        isDiscovery: p.is_discovery === 1,
        requireEligibility: p.require_eligibility === 1,
        requireConsent: p.require_consent === 1,
        informedConsent: parsedConsent,
        consentConfiguration: parsedConsent,
        eligibilityConfig: parsedEligibility,
        eligibilityConfiguration: parsedEligibility,
        duplicateParticipationPolicy: p.duplicate_participation_policy,
        accessPolicy: p.access_policy,
        collectionWindow: safeParse(p.collection_window, null),
        sessionConfig: safeParse(p.session_config, {}),
        discoveryTags: safeParse(p.discovery_tags, []),
        createdAt: p.created_at
      };
    }),
    sessions: sessions.map(s => ({
      id: s.id,
      publicationId: s.publication_id,
      projectId: s.project_id,
      participantId: s.participant_id,
      status: s.status,
      startTime: s.start_time,
      endTime: s.end_time,
      lastActivityAt: s.last_activity_at,
      metadata: safeParse(s.metadata, {})
    })),
    rawSubmissions: rawSubmissions.map(rs => ({
      id: rs.id,
      sessionId: rs.session_id,
      publicationId: rs.publication_id,
      projectId: rs.project_id,
      instrumentId: rs.instrument_id,
      instrumentVersionId: rs.instrument_version_id,
      responses: safeParse(rs.responses, []),
      submittedAt: rs.submitted_at,
      metadata: safeParse(rs.metadata, {})
    }))
  });
});

// Admin Migration Control API
syncRouter.post("/admin/migrate", authorizeUser, async (req: any, res) => {
  if (req.user.role !== "administrator" && req.user.role !== "researcher") {
    return res.status(403).json({ error: "Insufficient permissions to run database migrations." });
  }
  
  const confirmOverwrite = req.body.confirmOverwrite === true || req.query.confirmOverwrite === "true";
  const { runDatabaseMigration } = await import("../services/dbMigration.ts");
  
  // Execute migration in background
  runDatabaseMigration("mindscore.db", confirmOverwrite).catch(err => {
    console.error("Background migration failure:", err);
  });
  
  return res.json({ success: true, message: "Safe migration engine started in the background." });
});

syncRouter.get("/admin/migrate-status", authorizeUser, async (req: any, res) => {
  if (req.user.role !== "administrator" && req.user.role !== "researcher") {
    return res.status(403).json({ error: "Insufficient permissions." });
  }
  
  const { getMigrationStatus } = await import("../services/dbMigration.ts");
  return res.json(getMigrationStatus());
});

