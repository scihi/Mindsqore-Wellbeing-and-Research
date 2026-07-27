import express from "express";
import crypto from "node:crypto";
import { authorizeResearcher } from "../middleware/auth.ts";
import { DashboardsRepository } from "../repositories/dashboards.repository.ts";
import { safeParse } from "../../services/serverUtils.ts";

export const dashboardsRouter = express.Router();

dashboardsRouter.get("/dashboards/publications/:pubId", authorizeResearcher, (req: any, res) => {
  const { pubId } = req.params;

  const pub = DashboardsRepository.getQuery5(pubId) as any;
  if (!pub) {
    return res.status(404).json({ error: "Publication study not found." });
  }

  // Authorization check
  const project = DashboardsRepository.getQuery2(pub.project_id) as any;
  let authorized = req.user.role === "administrator";
  if (!authorized && project) {
    const workspace = DashboardsRepository.getQuery1(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DashboardsRepository.getQuery(pub.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied." });
  }

  const sessions = DashboardsRepository.allQuery2(pubId) as any[];
  const submissions = DashboardsRepository.allQuery1(pubId) as any[];

  // Calculate aggregates
  const totalSessions = sessions.length;
  const completed = sessions.filter(s => s.status === "submitted").length;
  const inProgress = sessions.filter(s => s.status === "active").length;
  const disqualified = sessions.filter(s => s.status === "disqualified").length;

  const responseSnapshots = submissions.map(s => ({
    id: s.id,
    sessionId: s.session_id,
    participantId: s.participant_id,
    responses: safeParse(s.responses, []),
    submittedAt: s.submitted_at
  }));

  const mappedSessions = sessions.map(s => ({
    id: s.id,
    sessionId: s.id,
    publicationId: s.publication_id,
    instrumentVersionId: s.instrument_version_id,
    projectId: s.project_id,
    workspaceId: s.workspace_id,
    participantId: s.participant_id,
    status: s.status,
    startedAt: s.started_at,
    lastActivityAt: s.last_activity_at,
    currentSectionIndex: s.current_section_index,
    consentState: s.consent_state,
    eligibilityState: s.eligibility_state
  }));

  return res.json({
    metrics: {
      totalSessions,
      completed,
      inProgress,
      disqualified,
      completionRate: totalSessions > 0 ? (completed / totalSessions) * 100 : 0
    },
    submissions: responseSnapshots,
    sessions: mappedSessions
  });
});

dashboardsRouter.get("/dashboards/diagnostics/:pubId", authorizeResearcher, (req: any, res) => {
  const { pubId } = req.params;

  const pub = DashboardsRepository.getQuery5(pubId) as any;
  if (!pub) {
    return res.status(404).json({ error: "Publication study not found." });
  }

  // Authorization check
  let authorized = req.user.role === "administrator";
  const project = DashboardsRepository.getQuery2(pub.project_id) as any;
  if (!authorized && project) {
    const workspace = DashboardsRepository.getQuery1(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DashboardsRepository.getQuery(pub.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied." });
  }

  const sessions = DashboardsRepository.allQuery2(pubId) as any[];
  const submissions = DashboardsRepository.allQuery1(pubId) as any[];

  // Scans
  const orphanResponses: any[] = [];
  const versionMismatches: any[] = [];
  const missingSnapshots: any[] = [];

  for (const s of sessions) {
    // 1. Missing Snapshots
    if (s.status === "submitted") {
      const snapExists = submissions.some(sub => sub.session_id === s.id);
      if (!snapExists) {
        missingSnapshots.push({
          sessionId: s.id,
          participantId: s.participant_id,
          error: "Session is marked as submitted, but has no immutable raw snapshot."
        });
      }
    }

    // 2. Version Mismatch
    if (s.instrument_version_id !== pub.instrument_version_id) {
      versionMismatches.push({
        sessionId: s.id,
        participantId: s.participant_id,
        sessionVersion: s.instrument_version_id,
        pubVersion: pub.instrument_version_id
      });
    }
  }

  // 3. Orphan responses (responses that do not belong to any active session)
  const allResps = DashboardsRepository.allQuery() as { session_id: string }[];
  for (const r of allResps) {
    const exists = DashboardsRepository.getQuery4(r.session_id);
    if (!exists) {
      orphanResponses.push({
        sessionId: r.session_id,
        error: "Responses exist for a session that does not exist in the database."
      });
    }
  }

  return res.json({
    scanCompletedAt: new Date().toISOString(),
    isHealthy: orphanResponses.length === 0 && versionMismatches.length === 0 && missingSnapshots.length === 0,
    issues: {
      orphanResponses,
      versionMismatches,
      missingSnapshots
    }
  });
});

dashboardsRouter.post("/dashboards/submissions/:subId/amend", authorizeResearcher, (req: any, res) => {
  const { subId } = req.params;
  const { questionId, originalValue, newValue, reason } = req.body;

  if (!questionId || originalValue === undefined || newValue === undefined || !reason) {
    return res.status(400).json({ error: "All audit log details (questionId, originalValue, newValue, reason) are required." });
  }

  const sub = DashboardsRepository.getQuery3(subId) as any;
  if (!sub) {
    return res.status(404).json({ error: "Submission snapshot not found." });
  }

  // Authorization check
  let authorized = req.user.role === "administrator";
  const project = DashboardsRepository.getQuery2(sub.project_id) as any;
  if (!authorized && project) {
    const workspace = DashboardsRepository.getQuery1(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = DashboardsRepository.getQuery(sub.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }
  if (!authorized) {
    return res.status(403).json({ error: "Access denied." });
  }

  // Write amendment audit log
  const amendmentId = "amend-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  DashboardsRepository.runQuery1(amendmentId, subId, questionId, String(originalValue), String(newValue), req.user.name || req.user.username, now, reason);

  // Apply amendment to the responses snapshot
  const responses = safeParse(sub.responses, []) as any[];
  const responsesArr = Array.isArray(responses) ? responses : [];
  const updatedResponses = responsesArr.map(r => {
    if (r.questionId === questionId) {
      return {
        ...r,
        value: String(newValue),
        validationState: "amended"
      };
    }
    return r;
  });

  DashboardsRepository.runQuery(JSON.stringify(updatedResponses), subId);

  return res.json({ success: true, message: "Response amended and audited successfully." });
});
