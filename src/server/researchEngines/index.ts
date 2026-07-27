import type { Express } from "express";
import { registerEngineRoutes } from "./registerEngineRoutes.ts";
import { analysisEngineConfig } from "./engines/analysis.engine.ts";
import { modelingEngineConfig } from "./engines/modeling.engine.ts";
import { psychometricEngineConfig } from "./engines/psychometric.engine.ts";
import { efaEngineConfig } from "./engines/efa.engine.ts";

/**
 * Registers the Analysis, Modeling, Psychometric, and EFA research engines.
 *
 * To add a new engine: add its tables to the schema in server.ts, create a
 * new EngineConfig in ./engines/, and add one line here. That's the entire
 * integration surface — no route code to write or copy.
 */
export function registerResearchEngines(app: Express) {
  registerEngineRoutes(app, analysisEngineConfig);
  registerEngineRoutes(app, modelingEngineConfig);
  registerEngineRoutes(app, psychometricEngineConfig);
  registerEngineRoutes(app, efaEngineConfig);
}
