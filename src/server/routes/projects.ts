import express from "express";
import crypto from "node:crypto";
import { authorizeUser, authorizeResearcher } from "../middleware/auth.ts";
import { ProjectsRepository } from "../repositories/projects.repository.ts";
import { seedDefaultProjectsForWorkspace } from "../services/workspaceSeeder.ts";

export const projectsRouter = express.Router();

projectsRouter.get("/", authorizeUser, (req: any, res) => {
  const { workspaceId } = req.query;
  if (!workspaceId) {
    return res.status(400).json({ error: "workspaceId query parameter is required." });
  }

  // Authorization check
  const isMember = ProjectsRepository.getQuery2(workspaceId, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied. You do not belong to this Workspace." });
  }

  let projects = ProjectsRepository.allQuery1(workspaceId) as any[];

  // Auto-seed default research project if workspace has no projects yet
  if (projects.length === 0) {
    try {
      seedDefaultProjectsForWorkspace(workspaceId as string, req.user.id);
      projects = ProjectsRepository.allQuery1(workspaceId) as any[];
    } catch (e) {
      console.error("Auto-seed workspace projects error:", e);
    }
  }

  return res.json(projects.map(p => ({
    id: p.id,  ownerId: p.owner_id, title: p.name, shortDescription: p.description, status: p.status,
    workspaceId: p.workspace_id,
    createdAt: p.created_at,
    autoPipelineEnabled: p.auto_pipeline_enabled === 1
  })));
});

projectsRouter.post("/", authorizeResearcher, (req: any, res) => {
  const { workspaceId, name, description } = req.body;
  if (!workspaceId || !name) {
    return res.status(400).json({ error: "Workspace context and Project name are mandatory." });
  }

  // Verify workspace membership
  const isMember = ProjectsRepository.getQuery2(workspaceId, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied. You do not belong to this Workspace." });
  }

  const projectId = "p-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();

  ProjectsRepository.runQuery2(projectId, workspaceId, name.trim(), description || "", "draft", now);

  ProjectsRepository.runQuery1("pm-" + crypto.randomUUID().substring(0, 8), projectId, req.user.id, "owner", now);

  const inserted = ProjectsRepository.getQuery(projectId) as any;
  return res.json({
    id: inserted.id,
    workspaceId: inserted.workspace_id,
    ownerId: req.user.id,
    title: inserted.name,
    shortDescription: inserted.description,
    status: inserted.status,
    createdAt: inserted.created_at,
    updatedAt: inserted.created_at,
    ethicsMetadata: { reviewStatus: "approved", isExempt: false, requiresInformedConsent: true },
    dataGovernance: { sensitivityLevel: "sensitive" },
    visibility: "private",
    participantAccessMode: "public"
  });
});

projectsRouter.patch("/:projectId", authorizeResearcher, (req: any, res) => {
  const { projectId } = req.params;
  const { title, shortDescription, ethicsMetadata, autoPipelineEnabled } = req.body;

  const project = ProjectsRepository.getQuery(projectId) as any;
  if (!project) return res.status(404).json({ error: "Project not found" });

  // Authorization: must be owner or admin
  const membership = ProjectsRepository.getQuery1(projectId, req.user.id) as any;
  if (!membership && req.user.role !== 'administrator') {
    return res.status(403).json({ error: "Access denied." });
  }

  const updates: string[] = [];
  const params: any[] = [];

  if (title !== undefined) {
    if (!title.trim()) return res.status(400).json({ error: "Title cannot be empty" });
    updates.push("name = ?");
    params.push(title.trim());
  }
  if (shortDescription !== undefined) {
    updates.push("description = ?");
    params.push(shortDescription);
  }
  if (autoPipelineEnabled !== undefined) {
    updates.push("auto_pipeline_enabled = ?");
    params.push(autoPipelineEnabled ? 1 : 0);
  }

  if (updates.length > 0) {
    params.push(projectId);
    ProjectsRepository.runQuery(`UPDATE research_projects SET ${updates.join(", ")} WHERE id = ?`, ...params);
  }

  const updated = ProjectsRepository.getQuery(projectId) as any;
  return res.json({
    id: updated.id,
    workspaceId: updated.workspace_id,
    title: updated.name,
    shortDescription: updated.description,
    status: updated.status,
    autoPipelineEnabled: updated.auto_pipeline_enabled === 1,
    ethicsMetadata: ethicsMetadata || { reviewStatus: "approved" } // Simplified for now as ethics is not in DB yet
  });
});

// Get automated pipeline execution logs for a project
projectsRouter.get("/:projectId/pipeline-logs", authorizeUser, (req: any, res) => {
  const { projectId } = req.params;
  const logs = ProjectsRepository.allQuery(projectId) as any[];
  return res.json(logs.map(l => ({
    ...l,
    datasetVersionId: l.dataset_version_id,
    createdAt: l.created_at
  })));
});

projectsRouter.delete('/:id', authorizeResearcher, (req: any, res) => {
  const { id } = req.params;
  const project = ProjectsRepository.getQuery(id) as any;
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  ProjectsRepository.runQuery('DELETE FROM research_projects WHERE id = ?', id);
  res.json({ success: true, id });
});
