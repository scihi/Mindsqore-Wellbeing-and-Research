import express from "express";
import crypto from "node:crypto";
import { ResponsesRepository } from "../repositories/responses.repository.ts";
import { DatabaseAdapter } from "../db/adapter.ts";
import { safeParse } from "../../services/serverUtils.ts";

export const participantsRouter = express.Router();

participantsRouter.post("/", (req, res) => {
  const { publicationId, participantId } = req.body;
  if (!publicationId) {
    return res.status(400).json({ error: "publicationId parameter is required." });
  }

  const p = ResponsesRepository.getQuery9(publicationId) as any;
  if (!p || p.status !== "active") {
    return res.status(410).json({ error: "This study is not currently accepting submissions." });
  }

  const partId = participantId || "part-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  // Create clean session
  const sessionId = "sess-" + crypto.randomUUID().substring(0, 8);
  const resumeToken = crypto.randomBytes(16).toString("hex");
  const resumeTokenHash = crypto.createHash("sha256").update(resumeToken).digest("hex");

  // Determine starting state
  let initialStatus = "active";
  if (p.require_consent === 1) {
    initialStatus = "consent_pending";
  } else if (p.require_eligibility === 1) {
    initialStatus = "screener_pending";
  }

  // Find project details to link workspace context
  const proj = ResponsesRepository.getQuery8(p.project_id) as any;

  ResponsesRepository.runQuery6(sessionId, publicationId, p.instrument_version_id, p.project_id, proj.workspace_id, partId, initialStatus, now, now, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), 0, null, resumeTokenHash, null);

  const session = ResponsesRepository.getQuery3(sessionId) as any;

  return res.json({
    session: {
      id: session.id,
      publicationId: session.publication_id,
      instrumentVersionId: session.instrument_version_id,
      projectId: session.project_id,
      workspaceId: session.workspace_id,
      participantId: session.participant_id,
      status: session.status,
      startedAt: session.started_at,
      lastActivityAt: session.last_activity_at,
      expiresAt: session.expires_at,
      consentAccepted: session.consent_accepted === 1,
      eligibilityResult: safeParse(session.eligibility_result, null),
      submittedAt: session.submitted_at
    },
    resumeToken
  });
});

participantsRouter.post("/resume", (req, res) => {
  const { resumeToken } = req.body;
  if (!resumeToken) {
    return res.status(400).json({ error: "resumeToken parameter is mandatory." });
  }

  const tokenHash = crypto.createHash("sha256").update(resumeToken).digest("hex");
  const session = ResponsesRepository.getQuery7(tokenHash) as any;

  if (!session) {
    return res.status(404).json({ error: "No active session found matching this resume token." });
  }

  // Load existing answers
  const answers = ResponsesRepository.allQuery(session.id) as any[];

  return res.json({
    session: {
      id: session.id,
      publicationId: session.publication_id,
      instrumentVersionId: session.instrument_version_id,
      projectId: session.project_id,
      workspaceId: session.workspace_id,
      participantId: session.participant_id,
      status: session.status,
      startedAt: session.started_at,
      lastActivityAt: session.last_activity_at,
      expiresAt: session.expires_at,
      consentAccepted: session.consent_accepted === 1,
      eligibilityResult: safeParse(session.eligibility_result, null),
      submittedAt: session.submitted_at
    },
    responses: answers.map(a => ({
      questionId: a.question_id,
      variableName: a.variable_name,
      value: a.value,
      codedValue: isNaN(Number(a.coded_value)) ? a.coded_value : Number(a.coded_value),
      timestamp: a.timestamp,
      validationState: a.validation_state
    }))
  });
});

participantsRouter.get("/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const session = ResponsesRepository.getQuery3(sessionId) as any;
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  const answers = ResponsesRepository.allQuery(sessionId) as any[];

  return res.json({
    session: {
      id: session.id,
      publicationId: session.publication_id,
      instrumentVersionId: session.instrument_version_id,
      projectId: session.project_id,
      workspaceId: session.workspace_id,
      participantId: session.participant_id,
      status: session.status,
      startedAt: session.started_at,
      lastActivityAt: session.last_activity_at,
      expiresAt: session.expires_at,
      consentAccepted: session.consent_accepted === 1,
      eligibilityResult: safeParse(session.eligibility_result, null),
      submittedAt: session.submitted_at
    },
    responses: answers.map(a => ({
      questionId: a.question_id,
      variableName: a.variable_name,
      value: a.value,
      codedValue: isNaN(Number(a.coded_value)) ? a.coded_value : Number(a.coded_value),
      timestamp: a.timestamp,
      validationState: a.validation_state
    }))
  });
});

participantsRouter.put("/:sessionId/consent", (req, res) => {
  const { sessionId } = req.params;
  const { consentAccepted } = req.body;

  const session = ResponsesRepository.getQuery3(sessionId) as any;
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  const pub = ResponsesRepository.getQuery6(session.publication_id) as any;

  let nextStatus = "active";
  if (pub.require_eligibility === 1) {
    nextStatus = "screener_pending";
  }

  ResponsesRepository.runQuery5(consentAccepted ? 1 : 0, nextStatus, new Date().toISOString(), sessionId);

  return res.json({ success: true, status: nextStatus });
});

participantsRouter.put("/:sessionId/screener", (req, res) => {
  const { sessionId } = req.params;
  const { answers } = req.body; // e.g. { "sq-age": "yes", "sq-consent": "yes" }

  const session = ResponsesRepository.getQuery3(sessionId) as any;
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  const pub = ResponsesRepository.getQuery5(session.publication_id) as any;
  const eligibility = safeParse(pub.eligibility_config, {});
  const screeners = eligibility.screenerQuestions || [];
  const conditions = eligibility.conditions || [];
  const matchType = eligibility.matchType || "all";

  let eligible = true;
  const reasons: string[] = [];

  if (conditions.length > 0) {
    const results = conditions.map((c: any) => {
      const answer = answers[c.id];
      if (!answer || !answer.trim()) {
        reasons.push(c.errorMessage || `Failed criteria: ${c.questionText || c.id}`);
        return false;
      }
      const val = answer.trim();
      const target = c.targetValue ? String(c.targetValue).trim() : '';

      let matched = false;
      switch (c.operator) {
        case 'equals':
          matched = val.toLowerCase() === target.toLowerCase();
          break;
        case 'not_equals':
          matched = val.toLowerCase() !== target.toLowerCase();
          break;
        case 'greater_than':
          matched = Number(val) > Number(target);
          break;
        case 'less_than':
          matched = Number(val) < Number(target);
          break;
        case 'in':
          const optionsIn = target.split(',').map(o => o.trim().toLowerCase());
          matched = optionsIn.includes(val.toLowerCase());
          break;
        case 'not_in':
          const optionsNotIn = target.split(',').map(o => o.trim().toLowerCase());
          matched = !optionsNotIn.includes(val.toLowerCase());
          break;
        default:
          matched = false;
      }
      if (!matched) {
        reasons.push(c.errorMessage || `Failed criteria: ${c.questionText || c.id}`);
      }
      return matched;
    });

    eligible = matchType === 'any' ? results.some((r: boolean) => r === true) : results.every((r: boolean) => r === true);
  } else {
    for (const q of screeners) {
      const ans = answers[q.id];
      if (q.required && ans !== q.expectedAnswer) {
        eligible = false;
        reasons.push(q.errorMessage || `Failed criteria: ${q.text}`);
      }
    }
  }

  const resultObj = {
    eligible,
    evaluatedAt: new Date().toISOString(),
    failures: reasons,
    answers
  };

  const nextStatus = eligible ? "active" : "disqualified";

  ResponsesRepository.runQuery4(JSON.stringify(resultObj), nextStatus, new Date().toISOString(), sessionId);

  return res.json({ success: true, status: nextStatus, result: resultObj });
});

// Incremental auto-save responses
participantsRouter.put("/:sessionId/responses", (req, res) => {
  const { sessionId } = req.params;
  const { responses } = req.body; // Array of { questionId, variableName, value, codedValue, timestamp, validationState }

  if (!Array.isArray(responses)) {
    return res.status(400).json({ error: "Responses parameter must be an array." });
  }

  const session = ResponsesRepository.getQuery4(sessionId) as any;
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  if (session.status !== "active") {
    return res.status(403).json({ error: "Cannot save responses for an inactive or finalized session." });
  }

  const now = new Date().toISOString();

  // Perform incremental saves
  for (const r of responses) {
    const id = `resp-${sessionId}-${r.questionId}`;
    ResponsesRepository.runQuery3(id, sessionId, r.questionId, r.variableName || "", String(r.value), r.codedValue !== undefined ? String(r.codedValue) : "", r.timestamp || now, r.validationState || "valid");
  }

  // Update last activity
  ResponsesRepository.runQuery2(now, sessionId);

  return res.json({ success: true });
});

// Atomic/Idempotent submission finalization
participantsRouter.post("/:sessionId/submit", (req, res) => {
  const { sessionId } = req.params;

  // Retrieve session with write lock/transaction in mind
  const session = ResponsesRepository.getQuery3(sessionId) as any;
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  if (session.status === "submitted") {
    // Already finalized - enforce idempotency, return successful existing state
    const existingSub = ResponsesRepository.getQuery2(sessionId) as any;
    return res.json({
      success: true,
      message: "Submission was already finalized.",
      submission: {
        id: existingSub.id,
        sessionId: existingSub.session_id,
        submittedAt: existingSub.submitted_at
      }
    });
  }

  if (session.status !== "active") {
    return res.status(403).json({ error: "Only active sessions can be finalized." });
  }

  // Load the responses
  const responses = ResponsesRepository.allQuery(sessionId) as any[];

  // Server-side validation check
  const p = ResponsesRepository.getQuery1(session.publication_id) as any;
  const v = ResponsesRepository.getQuery(p.instrument_version_id) as any;

  let questions = [];
  const parsedQuestions = safeParse((v as any).questions, []);
  if (Array.isArray(parsedQuestions)) {
    questions = parsedQuestions;
  } else if (parsedQuestions.sections) {
    questions = parsedQuestions.sections.flatMap((s) => s.questions || []);
  }

  // Validate required questions

  const responseMap = new Map(responses.map(r => [r.question_id, r.value]));
  const missingQuestions: string[] = [];

  for (const q of questions) {
    if (q.required && (!responseMap.has(q.id) || responseMap.get(q.id) === "")) {
      missingQuestions.push(q.text);
    }
  }

  if (missingQuestions.length > 0) {
    return res.status(422).json({
      error: "Validation failed. Mandatory questions are unanswered.",
      missingQuestions
    });
  }

  const now = new Date().toISOString();
  const submissionId = "sub-" + crypto.randomUUID().substring(0, 8);

  const formattedResponses = responses.map(r => ({
    questionId: r.question_id,
    variableName: r.variable_name,
    value: r.value,
    codedValue: isNaN(Number(r.coded_value)) ? r.coded_value : Number(r.coded_value),
    timestamp: r.timestamp,
    validationState: r.validation_state
  }));

  // Perform transaction atomic writes
  try {
    // 1. Insert Raw Submission Snapshot
    ResponsesRepository.runQuery1(submissionId, sessionId, session.publication_id, session.instrument_version_id, session.project_id, session.workspace_id, session.participant_id, JSON.stringify(formattedResponses), now);

    // 2. Set Session Status
    ResponsesRepository.runQuery(now, now, sessionId);

    return res.json({
      success: true,
      submission: {
        id: submissionId,
        sessionId,
        submittedAt: now
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: "Failed to atomically finalize submission. Please retry.", details: err.message });
  }
});

// Participant session restart endpoint
participantsRouter.post("/:sessionId/restart", (req, res) => {
  const { sessionId } = req.params;

  // 1. Retrieve the target session
  const session = ResponsesRepository.getQuery3(sessionId) as any;
  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  // 2. Retrieve its associated publication
  const p = ResponsesRepository.getQuery9(session.publication_id) as any;
  if (!p) {
    return res.status(404).json({ error: "Associated study publication not found." });
  }

  // 3. Verify that session_config.allowSessionRestarts is set to true
  const sessionConfig = safeParse(p.session_config, {});
  if (!sessionConfig.allowSessionRestarts) {
    return res.status(400).json({ error: "Session restarts are not allowed for this study." });
  }

  // 4. Safety Gate: If the existing session status is already 'submitted', REJECT the restart with HTTP 400
  if (session.status === "submitted") {
    return res.status(400).json({ error: "Completed submissions cannot be restarted." });
  }

  const now = new Date().toISOString();

  // 5. Archive Old Session: Update the status of the current session to 'archived'
  DatabaseAdapter.run(
    "UPDATE participant_sessions SET status = 'archived', last_activity_at = ? WHERE id = ?",
    now,
    sessionId
  );

  // 6. Create Fresh Session: Generate a new session row (status = 'active') tied to the same publication
  const newSessionId = "sess-" + crypto.randomUUID().substring(0, 8);
  const newResumeToken = crypto.randomBytes(16).toString("hex");
  const newResumeTokenHash = crypto.createHash("sha256").update(newResumeToken).digest("hex");

  // Determine starting state for the new session based on the publication requirements
  let initialStatus = "active";
  if (p.require_consent === 1) {
    initialStatus = "consent_pending";
  } else if (p.require_eligibility === 1) {
    initialStatus = "screener_pending";
  }

  ResponsesRepository.runQuery6(
    newSessionId,
    session.publication_id,
    session.instrument_version_id,
    session.project_id,
    session.workspace_id,
    session.participant_id,
    initialStatus,
    now,
    now,
    new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    0, // consent_accepted = 0
    null, // eligibility_result = null
    newResumeTokenHash,
    null // submitted_at = null
  );

  // 7. Audit Event: Log an event in research_audit_events
  const auditId = "aud-" + crypto.randomUUID().substring(0, 8);
  DatabaseAdapter.run(`
    INSERT INTO research_audit_events (id, workspace_id, project_id, user_id, action, resource_type, resource_id, details, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    auditId,
    session.workspace_id,
    session.project_id,
    session.participant_id,
    "PARTICIPANT_SESSION_RESTARTED",
    "participant_session",
    sessionId,
    JSON.stringify({ archivedSessionId: sessionId, newSessionId }),
    now
  );

  return res.json({
    success: true,
    newSessionId,
    newResumeToken,
    message: "Previous session archived. Fresh session initiated."
  });
});
