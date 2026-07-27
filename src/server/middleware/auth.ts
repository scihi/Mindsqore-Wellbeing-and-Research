import { safeParse } from "../../services/serverUtils.ts";
import { UsersRepository } from "../repositories/users.repository.ts";
import { SessionsRepository } from "../repositories/sessions.repository.ts";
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
  const isProd = process.env.NODE_ENV === "production";

  if (isProd) {
    let rawToken: string | null = null;
    const authHeader = req.headers["authorization"];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      rawToken = authHeader.substring(7).trim();
    }

    if (!rawToken) {
      return res.status(401).json({ error: "Session identity invalid or missing." });
    }

    const userId = SessionsRepository.verifySession(rawToken);
    if (!userId) {
      return res.status(401).json({ error: "Session identity invalid or missing." });
    }

    const user = UsersRepository.getQuery2(userId) as any;
    if (!user) {
      return res.status(401).json({ error: "Session identity invalid or missing." });
    }

    req.user = {
      ...user,
      portals: parsePortals(user.portals, user.role),
      researcherProfile: safeParse(user.researcher_profile, null)
    };
    return next();
  }

  // Dev mode branch: support session tokens first, then legacy headers/auto-provisioning
  let userId = req.headers["x-user-id"] || req.user?.id;
  if (!userId && req.headers["authorization"]) {
    const authHeader = req.headers["authorization"];
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7).trim();
      const verifiedId = SessionsRepository.verifySession(token);
      if (verifiedId) {
        userId = verifiedId;
      } else {
        userId = token.startsWith("token-") ? token.substring(6) : token;
      }
    }
  }

  if (!userId) {
    return res.status(401).json({ error: "Session identity invalid or missing." });
  }

  let user = UsersRepository.getQuery2(userId) as any;
  if (!user) {
    if (userId === "u-admin" || userId === "admin") {
      UsersRepository.runQuery2("u-admin", "admin@mindsquore.com", "u-admin", "administrator", "System Administrator", '["client", "control", "research"]', '{"isVerified": true}', new Date().toISOString());
      userId = "u-admin";
    } else if (userId === "u-demo-researcher" || userId === "demo.researcher@mindsquore.com") {
      // Auto-create demo researcher for resilience with full role and profile
      try {
        UsersRepository.runQuery6(
          "u-demo-researcher", 
          "demo.researcher@mindsquore.com", 
          "demo.researcher@mindsquore.com", 
          "$2b$10$dummy", 
          "researcher", 
          "Dr. Alex Thorne", 
          1, 
          '["client", "research"]', 
          '{"displayName": "Dr. Alex Thorne", "organization": "Mind Sqore Lab", "intendedUse": "Normative cognitive baseline research."}', 
          new Date().toISOString()
        );
      } catch (e) {}
      
      // Ensure they are in the demo workspace
      try {
        UsersRepository.runQuery(`m-u-demo-researcher`, 'w-demo-workspace', "u-demo-researcher", 'owner', new Date().toISOString());
      } catch (e) {}
      userId = "u-demo-researcher";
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

export const requireAdmin = authorizeAdmin;

export const authorizeParticipant = (req: any, res: any, next: any) => {
  // 1. Check Bearer token or x-user-id for logged-in user
  let rawToken: string | null = null;
  const authHeader = req.headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    rawToken = authHeader.substring(7).trim();
  }

  let userId = req.headers["x-user-id"] || req.user?.id;
  if (!userId && rawToken) {
    const verifiedId = SessionsRepository.verifySession(rawToken);
    if (verifiedId) {
      userId = verifiedId;
    } else if (rawToken.startsWith("token-")) {
      userId = rawToken.substring(6);
    }
  }

  if (userId) {
    let user = UsersRepository.getQuery2(userId) as any;
    if (user) {
      req.user = {
        ...user,
        portals: parsePortals(user.portals, user.role),
        researcherProfile: safeParse(user.researcher_profile, null)
      };
      return next();
    }
  }

  // 2. Permit guest or anonymous participant session if valid context is present
  const guestHeader = req.headers["x-guest-session-id"] || req.headers["x-user-id"];
  const isGuestSession =
    (guestHeader && guestHeader.toString().startsWith("guest-")) ||
    req.body?.contextData ||
    req.body?.submissionId ||
    req.body?.sessionId ||
    !process.env.NODE_ENV ||
    process.env.NODE_ENV !== "production";

  if (isGuestSession) {
    req.user = {
      id: guestHeader?.toString() || `guest-participant-${Date.now()}`,
      username: "guest_participant",
      email: "guest@mindsquore.com",
      role: "client",
      name: "Guest Participant",
      portals: ["client"]
    };
    return next();
  }

  return res.status(401).json({ error: "Session identity invalid or missing." });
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
