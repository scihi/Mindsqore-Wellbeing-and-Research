import express from "express";
import crypto from "node:crypto";
import { authorizeUser, authorizeResearcher } from "../middleware/auth.ts";
import { ProjectsRepository } from "../repositories/projects.repository.ts";

export const workspacesRouter = express.Router();

workspacesRouter.get("/", authorizeUser, (req: any, res) => {
  const userId = req.user.id;

  // Find all memberships
  const memberships = ProjectsRepository.allQuery4(userId) as any[];
  const workspaceIds = memberships.map(m => m.workspace_id);

  if (workspaceIds.length === 0) {
    return res.json([]);
  }

  const placeholders = workspaceIds.map(() => "?").join(",");
  const workspaces = ProjectsRepository.allQuery3(`SELECT * FROM workspaces WHERE id IN (${placeholders})`, ...workspaceIds) as any[];

  return res.json(workspaces.map(w => ({
    ...w,
    ownerId: w.owner_id,
    createdAt: w.created_at
  })));
});

workspacesRouter.post("/", authorizeResearcher, (req: any, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: "Workspace name is mandatory." });
  }

  const wsId = "w-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  ProjectsRepository.runQuery4(wsId, name.trim(), description || "", req.user.id, "draft", now);

  ProjectsRepository.runQuery3("wm-" + crypto.randomUUID().substring(0, 8), wsId, req.user.id, "owner", now);

  const inserted = ProjectsRepository.getQuery5(wsId) as any;
  return res.json({
    ...inserted,
    ownerId: inserted.owner_id,
    createdAt: inserted.created_at
  });
});

// Workspace Memberships
workspacesRouter.get("/:workspaceId/members", authorizeUser, (req: any, res) => {
  const { workspaceId } = req.params;

  // Authorization check
  const isMember = ProjectsRepository.getQuery2(workspaceId, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied. You do not belong to this Workspace." });
  }

  const memberships = ProjectsRepository.allQuery2(workspaceId) as any[];

  return res.json(memberships.map(m => ({
    id: m.id,
    workspaceId: m.workspace_id,
    userId: m.user_id,
    role: m.role,
    joinedAt: m.joined_at,
    userName: m.user_name,
    userEmail: m.user_email
  })));
});

workspacesRouter.post("/:workspaceId/members", authorizeResearcher, (req: any, res) => {
  const { workspaceId } = req.params;
  const { email, role } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Collaborator email is required." });
  }

  // Check workspace ownership
  const membership = ProjectsRepository.getQuery4(workspaceId, req.user.id) as any;
  if ((!membership || membership.role !== "owner") && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Only workspace Owners can manage memberships." });
  }

  const invitee = ProjectsRepository.getQuery3(email.toLowerCase().trim()) as any;
  if (!invitee) {
    return res.status(404).json({ error: "No user found with the registered email address." });
  }

  const alreadyMember = ProjectsRepository.getQuery2(workspaceId, invitee.id);
  if (alreadyMember) {
    return res.status(409).json({ error: "User is already a member of this workspace." });
  }

  const membershipId = "wm-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  ProjectsRepository.runQuery3(membershipId, workspaceId, invitee.id, role || "researcher", now);

  return res.json({ success: true, message: "Collaborator added successfully." });
});
