import express from "express";
import crypto from "crypto";
import { authorizeUser, authorizeResearcher } from "../middleware/auth.ts";
import { PublicationsRepository } from "../repositories/publications.repository.ts";
import { safeParse } from "../../services/serverUtils.ts";

export const publicationsRouter = express.Router();

function parsePublicDiscovery(p: any) {
  try {
    const parsed = JSON.parse(p.discovery_tags || "{}");
    if (Array.isArray(parsed)) {
      return { appearInDiscovery: p.is_discovery === 1, category: "", tags: parsed };
    }
    return { appearInDiscovery: p.is_discovery === 1, ...parsed };
  } catch(e) {
    return { appearInDiscovery: p.is_discovery === 1, category: "", tags: [] };
  }
}

publicationsRouter.get("/publications", authorizeUser, (req: any, res) => {
  const { projectId } = req.query;
  if (!projectId) {
    return res.status(400).json({ error: "projectId query parameter is required." });
  }

  const project = PublicationsRepository.getQuery4(projectId) as any;
  if (!project) {
    return res.status(404).json({ error: "Project context not found." });
  }

  const isMember = PublicationsRepository.getQuery5(project.workspace_id, req.user.id);
  if (!isMember && req.user.role !== "administrator") {
    return res.status(403).json({ error: "Access denied." });
  }

  const publications = PublicationsRepository.allQuery1(projectId) as any[];
  return res.json(publications.map(p => {
    const parsedConsent = JSON.parse(p.informed_consent || "{}");
    const parsedEligibility = JSON.parse(p.eligibility_config || "{}");
    return {
      id: p.id,
      publicId: p.public_id,
      projectId: p.project_id,
      instrumentId: p.instrument_id,
      instrumentVersionId: p.instrument_version_id,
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
      duplicatePolicy: p.duplicate_participation_policy,
      accessPolicy: p.access_policy,
      mode: p.access_policy,
      collectionWindow: JSON.parse(p.collection_window || "null"),
      sessionConfig: JSON.parse(p.session_config || "{}"),
      discoveryTags: JSON.parse(p.discovery_tags || "[]"),
      publicDiscovery: parsePublicDiscovery(p),
      createdAt: p.created_at
    };
  }));
});

publicationsRouter.post("/publications", authorizeResearcher, (req: any, res) => {
  try {
    const {
      projectId, instrumentId, instrumentVersionId, title, description,
      isDiscovery, requireEligibility, requireConsent, informedConsent, consentConfiguration, eligibilityConfig, eligibilityConfiguration,
      duplicateParticipationPolicy, duplicatePolicy, accessPolicy, mode, collectionWindow, sessionConfig, discoveryTags, publicDiscovery
    } = req.body;

    if (!projectId || !instrumentId || !instrumentVersionId || !title) {
      return res.status(400).json({ error: "All required study parameters must be configured." });
    }

    const project = PublicationsRepository.getQuery4(projectId) as any;
    if (!project) {
      return res.status(404).json({ error: "Project context not found." });
    }

    let authorized = req.user.role === "administrator";
    if (!authorized && project) {
      const workspace = PublicationsRepository.getQuery3(project.workspace_id) as any;
      if (workspace && workspace.owner_id === req.user.id) {
        authorized = true;
      } else {
        const pm = PublicationsRepository.getQuery2(projectId, req.user.id);
        if (pm) authorized = true;
      }
    }

    if (!authorized) {
      return res.status(403).json({ error: "Access denied. You do not have authorization for this Project." });
    }

    const pubId = "pub-" + crypto.randomUUID().substring(0, 8);
    const publicId = "p-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();
    const finalConsent = informedConsent || consentConfiguration || {};
    const finalEligibility = eligibilityConfig || eligibilityConfiguration || {};
    const finalDuplicatePolicy = duplicatePolicy || duplicateParticipationPolicy || "prevent_cookies";
    const finalAccessPolicy = mode || accessPolicy || "public";

    const pubStatus = req.body.status || "active";
    PublicationsRepository.runQuery2(pubId, projectId, instrumentId, instrumentVersionId, title.trim(), description || "", pubStatus, publicDiscovery ? (publicDiscovery.appearInDiscovery ? 1 : 0) : (isDiscovery ? 1 : 0), requireEligibility ? 1 : 0, requireConsent ? 1 : 0, JSON.stringify(finalConsent), JSON.stringify(finalEligibility), finalDuplicatePolicy, finalAccessPolicy, JSON.stringify(collectionWindow || null), JSON.stringify(sessionConfig || {}), JSON.stringify(publicDiscovery || discoveryTags || []), publicId, now);

    const p = PublicationsRepository.getQuery1(pubId) as any;
    const parsedConsent = JSON.parse(p?.informed_consent || "{}");
    const parsedEligibility = JSON.parse(p?.eligibility_config || "{}");
    return res.json({
      id: p.id,
      publicId: p.public_id,
      projectId: p.project_id,
      instrumentId: p.instrument_id,
      instrumentVersionId: p.instrument_version_id,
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
      duplicatePolicy: p.duplicate_participation_policy,
      accessPolicy: p.access_policy,
      mode: p.access_policy,
      collectionWindow: JSON.parse(p.collection_window || "null"),
      sessionConfig: JSON.parse(p.session_config || "{}"),
      discoveryTags: JSON.parse(p.discovery_tags || "[]"),
      publicDiscovery: parsePublicDiscovery(p),
      createdAt: p.created_at
    });
  } catch (err: any) {
    console.error("POST /publications internal error:", err);
    return res.status(500).json({ error: err.message || "Failed to create publication." });
  }
});

publicationsRouter.put("/publications/:id", authorizeResearcher, (req: any, res) => {
  const { id } = req.params;
  const {
    title, description, status, isDiscovery, requireEligibility, requireConsent,
    informedConsent, consentConfiguration, eligibilityConfig, eligibilityConfiguration,
    duplicateParticipationPolicy, duplicatePolicy, accessPolicy, mode, collectionWindow, sessionConfig, discoveryTags, publicDiscovery
  } = req.body;

  const pub = PublicationsRepository.getQuery1(id) as any;
  if (!pub) {
    return res.status(404).json({ error: "Publication not found." });
  }

  const project = PublicationsRepository.getQuery4(pub.project_id) as any;
  let authorized = req.user.role === "administrator";
  if (!authorized && project) {
    const workspace = PublicationsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = PublicationsRepository.getQuery2(pub.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }

  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You do not have authorization for this Project." });
  }

  const instrumentVersionId = req.body.instrumentVersionId;
  if (instrumentVersionId && instrumentVersionId !== pub.instrument_version_id) {
    return res.status(400).json({ error: "Unsafe publication rebinding rejected: Cannot change instrument version of an existing publication." });
  }

  const finalConsent = informedConsent !== undefined ? informedConsent : consentConfiguration;
  const finalEligibility = eligibilityConfig !== undefined ? eligibilityConfig : eligibilityConfiguration;
  const finalDuplicatePolicy = duplicatePolicy || duplicateParticipationPolicy || pub.duplicate_participation_policy;
  const finalAccessPolicy = mode || accessPolicy || pub.access_policy;
  const finalPublicId = pub.public_id || ("p-" + crypto.randomUUID().substring(0, 8));

  PublicationsRepository.runQuery1(title || pub.title, description !== undefined ? description : pub.description, status || pub.status, isDiscovery !== undefined ? (isDiscovery ? 1 : 0) : (publicDiscovery !== undefined ? (publicDiscovery.appearInDiscovery ? 1 : 0) : pub.is_discovery), requireEligibility !== undefined ? (requireEligibility ? 1 : 0) : pub.require_eligibility, requireConsent !== undefined ? (requireConsent ? 1 : 0) : pub.require_consent, finalConsent ? JSON.stringify(finalConsent) : pub.informed_consent, finalEligibility ? JSON.stringify(finalEligibility) : pub.eligibility_config, finalDuplicatePolicy, finalAccessPolicy, collectionWindow ? JSON.stringify(collectionWindow) : pub.collection_window, sessionConfig ? JSON.stringify(sessionConfig) : pub.session_config, publicDiscovery !== undefined ? JSON.stringify(publicDiscovery) : (discoveryTags ? JSON.stringify(discoveryTags) : pub.discovery_tags), finalPublicId, id);

  const updated = PublicationsRepository.getQuery1(id) as any;
  const parsedConsent = safeParse(updated.informed_consent, {});
  const parsedEligibility = safeParse(updated.eligibility_config, {});
  return res.json({
    id: updated.id,
    publicId: updated.public_id,
    projectId: updated.project_id,
    instrumentId: updated.instrument_id,
    instrumentVersionId: updated.instrument_version_id,
    title: updated.title,
    description: updated.description,
    status: updated.status,
    isDiscovery: updated.is_discovery === 1,
    requireEligibility: updated.require_eligibility === 1,
    requireConsent: updated.require_consent === 1,
    informedConsent: parsedConsent,
    consentConfiguration: parsedConsent,
    eligibilityConfig: parsedEligibility,
    eligibilityConfiguration: parsedEligibility,
    duplicateParticipationPolicy: updated.duplicate_participation_policy,
    duplicatePolicy: updated.duplicate_participation_policy,
    accessPolicy: updated.access_policy,
    mode: updated.access_policy,
    collectionWindow: safeParse(updated.collection_window, null),
    sessionConfig: safeParse(updated.session_config, {}),
    discoveryTags: safeParse(updated.discovery_tags, []),
    publicDiscovery: parsePublicDiscovery(updated),
    createdAt: updated.created_at
  });
});

publicationsRouter.delete("/publications/:id", authorizeResearcher, (req: any, res) => {
  const { id } = req.params;
  const pub = PublicationsRepository.getQuery1(id) as any;
  if (!pub) {
    return res.status(404).json({ error: "Publication not found." });
  }

  const project = PublicationsRepository.getQuery4(pub.project_id) as any;
  let authorized = req.user.role === "administrator";
  if (!authorized && project) {
    const workspace = PublicationsRepository.getQuery3(project.workspace_id) as any;
    if (workspace && workspace.owner_id === req.user.id) {
      authorized = true;
    } else {
      const pm = PublicationsRepository.getQuery2(pub.project_id, req.user.id);
      if (pm) authorized = true;
    }
  }

  if (!authorized) {
    return res.status(403).json({ error: "Access denied. You do not have authorization for this Project." });
  }

  PublicationsRepository.runQuery(id);
  res.json({ success: true });
});

// Public Studies
publicationsRouter.get("/public/publications", (req, res) => {
  // Returns discoverable publications
  const pubs = PublicationsRepository.allQuery() as any[];
  return res.json(pubs.map(p => {
    const parsedConsent = safeParse(p.informed_consent, {});
    const parsedEligibility = safeParse(p.eligibility_config, {});
    return {
      id: p.id,
      projectId: p.project_id,
      instrumentId: p.instrument_id,
      instrumentVersionId: p.instrument_version_id,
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
      duplicatePolicy: p.duplicate_participation_policy,
      accessPolicy: p.access_policy,
      mode: p.access_policy,
      collectionWindow: safeParse(p.collection_window, null),
      sessionConfig: safeParse(p.session_config, {}),
      discoveryTags: safeParse(p.discovery_tags, []),
      publicDiscovery: parsePublicDiscovery(p),
      createdAt: p.created_at
    };
  }));
});

publicationsRouter.get("/public/studies/:publicId", (req, res) => {
  const { publicId } = req.params;
  const p = PublicationsRepository.getQueryByPublicId(publicId) as any;
  if (!p) {
    return res.status(404).json({ error: "Study publication not found." });
  }

  // Fetch the matching instrument version questions
  const v = PublicationsRepository.getQuery(p.instrument_version_id) as any;
  if (!v) {
    return res.status(412).json({ error: "Instrument version configuration missing." });
  }

  const parsedConsent = safeParse(p.informed_consent, {});
  const parsedEligibility = safeParse(p.eligibility_config, {});

  return res.json({
    publication: {
      id: p.id,
      publicId: p.public_id,
      projectId: p.project_id,
      instrumentId: p.instrument_id,
      instrumentVersionId: p.instrument_version_id,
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
      duplicatePolicy: p.duplicate_participation_policy,
      accessPolicy: p.access_policy,
      mode: p.access_policy,
      collectionWindow: safeParse(p.collection_window, null),
      sessionConfig: safeParse(p.session_config, {}),
      discoveryTags: safeParse(p.discovery_tags, []),
      publicDiscovery: parsePublicDiscovery(p),
    },
    instrumentVersion: (() => {
      let schema = { sections: [], settings: {} };
      try {
        const parsed = JSON.parse((v as any).questions || "{}");
        if (parsed.sections) schema = parsed;
        else schema.sections = Array.isArray(parsed) ? parsed : [];
      } catch (e) {}
      return {
        id: v.id,
        title: v.title,
        description: v.description,
        schemaConfig: schema,
        versionNumber: v.version_number,
      };
    })()
  });
});

publicationsRouter.get("/public/publications/:id", (req, res) => {
  const { id } = req.params;
  const p = PublicationsRepository.getQuery1(id) as any;
  if (!p) {
    return res.status(404).json({ error: "Study publication not found." });
  }

  // Fetch the matching instrument version questions
  const v = PublicationsRepository.getQuery(p.instrument_version_id) as any;
  if (!v) {
    return res.status(412).json({ error: "Instrument version configuration missing." });
  }

  const parsedConsent = safeParse(p.informed_consent, {});
  const parsedEligibility = safeParse(p.eligibility_config, {});

  return res.json({
    publication: {
      id: p.id,
      projectId: p.project_id,
      instrumentId: p.instrument_id,
      instrumentVersionId: p.instrument_version_id,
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
      duplicatePolicy: p.duplicate_participation_policy,
      accessPolicy: p.access_policy,
      mode: p.access_policy,
      collectionWindow: safeParse(p.collection_window, null),
      sessionConfig: safeParse(p.session_config, {}),
      discoveryTags: safeParse(p.discovery_tags, []),
      publicDiscovery: parsePublicDiscovery(p),
    },
    instrumentVersion: (() => {
      let schema = { sections: [], settings: {} };
      try {
        const parsed = JSON.parse((v as any).questions || "{}");
        if (Array.isArray(parsed)) {
           schema.sections = parsed;
        } else {
           schema.sections = parsed.sections || [];
           schema.settings = parsed.settings || {};
        }
      } catch(e) {}
      return {
        id: v.id,
        instrumentId: v.instrument_id,
        versionNumber: v.version,
        titleSnapshot: v.title,
        descriptionSnapshot: v.description,
        sections: schema.sections,
        settings: schema.settings
      };
    })()
  });
});
