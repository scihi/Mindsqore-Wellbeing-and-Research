import { Router } from "express";
import { db } from "../db.js";
import { v4 as uuidv4 } from "uuid";
import slugify from "slugify";
import { PublicationsRepository } from "../repositories/publications.repository.ts";

export const publicResearchRouter = Router();

publicResearchRouter.post("/publish", async (req: any, res: any) => {
  try {
    const { projectId, datasetVersionId, title, authors, report } = req.body;
    if (!projectId || !datasetVersionId || !title || !report) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const id = uuidv4();
    const slug = slugify(title, { lower: true, strict: true }) + '-' + id.substring(0, 6);
    const publishedAt = new Date().toISOString();

    PublicationsRepository.runQuery3(id, projectId, datasetVersionId, title, authors, report, publishedAt, slug);

    return res.json({ success: true, slug, id });
  } catch (err: any) {
    console.error("[Publish Error]", err);
    return res.status(500).json({ error: err.message });
  }
});

publicResearchRouter.get("/papers/:slug", async (req: any, res: any) => {
  try {
    const slug = req.params.slug;
    const paper = PublicationsRepository.getQuery6(slug);
    
    if (!paper) {
      return res.status(404).json({ error: "Paper not found" });
    }

    return res.json(paper);
  } catch (err: any) {
    console.error("[Get Paper Error]", err);
    return res.status(500).json({ error: err.message });
  }
});


