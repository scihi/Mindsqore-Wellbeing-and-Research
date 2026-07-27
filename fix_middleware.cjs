const fs = require('fs');

let content = `import { safeParse } from "../../services/serverUtils.ts";
import { UsersRepository } from "../repositories/users.repository.ts";
import { Request, Response, NextFunction } from "express";

export type PortalContext = "client" | "research" | "control" | "organization" | "reviewer";

export function parsePortals(portalsRaw: any, roleRaw?: string): PortalContext[] {
  let portals: PortalContext[] = [];
  try {
    if (typeof portalsRaw === "string") {
      portals = JSON.parse(portalsRaw);
    } else if (Array.isArray(portalsRaw)) {
      portals = portalsRaw;
    }
  } catch (e) {
    portals = [];
  }

  // Fallback defaults based on legacy role string
  if (portals.length === 0) {
    if (roleRaw === "administrator") return ["client", "research", "control"];
    if (roleRaw === "researcher") return ["client", "research"];
    return ["client"];
  }

  return portals;
}

// Auth Guards & Authorization Middleware
export const authorizeUser = (req: any, res: any, next: any) => {
  const userId = req.headers["x-user-id"] || req.user?.id;
  if (!userId) {
    return res.status(412).json({ error: "X-User-Id header is required to process this request." });
  }

  let user = UsersRepository.getQuery2(userId) as any;
  if (!user) {
    if (userId === "u-admin") {
      UsersRepository.runQuery2("u-admin", "admin@mindsquore.com", "u-admin", "administrator", "System Administrator", '["client", "control", "research"]', '{"isVerified": true}', new Date().toISOString());
    } else if (userId === "u-demo-researcher") {
      // Auto-create demo researcher for resilience
      UsersRepository.runQuery1("u-demo-researcher", "demo.researcher@mindsquore.com", "u-demo-researcher", '["client", "research"]', '{"isVerified": true}');
      
      // Ensure they are in the demo workspace
      UsersRepository.runQuery(\`m-u-demo-researcher\`, 'w-demo-workspace', "u-demo-researcher", 'owner', new Date().toISOString());
    }
    
    user = UsersRepository.getQuery2(userId) as any;
  }

  if (!user) {
    return res.status(401).json({ error: "Session identity invalid or missing." });
  }

  req.user = {
    ...user,
    portals: parsePortals(user.portals, user.role),
    researcherProfile: safeParse(user.researcher_profile, null)
  };
  next();
};

export const authorizeResearcher = (req: any, res: any, next: any) => {
  authorizeUser(req, res, () => {
    const portals = req.user.portals as PortalContext[];
    const isAuthorized =
      req.user.role === "administrator" ||
      req.user.role === "researcher" ||
      portals.includes("research");

    if (!isAuthorized) {
      return res.status(403).json({ error: "Access denied. Research portal authorization required." });
    }

    next();
  });
};

export const authorizeAdmin = (req: any, res: any, next: any) => {
  authorizeUser(req, res, () => {
    const portals = req.user.portals as PortalContext[];
    const isAuthorized =
      req.user.role === "administrator" ||
      portals.includes("control");

    if (!isAuthorized) {
      return res.status(403).json({ error: "Access denied. Control portal authorization required." });
    }

    next();
  });
};

export function checkProjectAccess(userId: string, projectId: string) {
  const user = UsersRepository.getQuery2(userId) as any;
  if (!user) return false;
  
  const portals = parsePortals(user.portals, user.role);
  if (user.role === "administrator" || portals.includes("control")) return true;
  
  const project = UsersRepository.getQuery1(projectId) as any;
  if (!project) return false;
  
  const wm = UsersRepository.getQuery(userId, project.workspace_id);
  return !!wm;
}
`;
fs.writeFileSync('src/server/middleware/auth.ts', content);
