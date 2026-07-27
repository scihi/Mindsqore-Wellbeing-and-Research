import express from "express";
import { requireAdmin } from "../middleware/auth.ts";
import { BatteriesRepository } from "../repositories/batteries.repository.ts";
import { TestBattery } from "../../types";

export const batteriesRouter = express.Router();

// GET /api/admin/batteries - List all battery templates
batteriesRouter.get("/", requireAdmin, (req: express.Request, res: express.Response) => {
  try {
    const batteries = BatteriesRepository.getAllBatteries();
    return res.json(batteries);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to fetch battery templates." });
  }
});

// GET /api/admin/batteries/:id - Fetch single battery template
batteriesRouter.get("/:id", requireAdmin, (req: express.Request, res: express.Response) => {
  try {
    const battery = BatteriesRepository.getBatteryById(req.params.id);
    if (!battery) {
      return res.status(404).json({ error: "Battery template not found." });
    }
    return res.json(battery);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to fetch battery template." });
  }
});

// POST /api/admin/batteries - Create or publish new battery template
batteriesRouter.post("/", requireAdmin, (req: express.Request, res: express.Response) => {
  try {
    const batteryData: TestBattery = req.body;
    if (!batteryData.title) {
      return res.status(400).json({ error: "Battery title is required." });
    }

    const newBattery: TestBattery = {
      ...batteryData,
      id: batteryData.id || `bat-${Date.now()}`,
      version: batteryData.version || 1,
      active: batteryData.active !== undefined ? batteryData.active : true,
      normMean: batteryData.normMean ?? 18.50,
      normSd: batteryData.normSd ?? 5.20,
      iqMean: batteryData.iqMean ?? 100,
      iqSd: batteryData.iqSd ?? 15,
    };

    const saved = BatteriesRepository.saveBattery(newBattery);
    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to create battery template." });
  }
});

// PUT /api/admin/batteries/:id - Update existing battery template
batteriesRouter.put("/:id", requireAdmin, (req: express.Request, res: express.Response) => {
  try {
    const existing = BatteriesRepository.getBatteryById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Battery template not found." });
    }

    const updatedBattery: TestBattery = {
      ...existing,
      ...req.body,
      id: req.params.id,
      version: (existing.version || 1) + 1,
    };

    const saved = BatteriesRepository.saveBattery(updatedBattery);
    return res.json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to update battery template." });
  }
});

// DELETE /api/admin/batteries/:id - Archive battery template
batteriesRouter.delete("/:id", requireAdmin, (req: express.Request, res: express.Response) => {
  try {
    const success = BatteriesRepository.deleteBattery(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Battery template not found or deletion failed." });
    }
    return res.json({ success: true, message: `Battery ${req.params.id} archived successfully.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to delete battery template." });
  }
});
