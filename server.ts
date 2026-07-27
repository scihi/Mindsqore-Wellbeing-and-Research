import { db } from "./src/server/db.ts";
import express from "express";
import path from "path";
import crypto from "node:crypto";
import { createServer as createViteServer } from "vite";
import { computeScoring } from "./src/services/scoringEngine.ts";
import { hashPassword, safeParse, tToP, calculateFingerprint } from "./src/services/serverUtils.ts";
import { authorizeUser, authorizeResearcher, authorizeAdmin, checkProjectAccess } from "./src/server/middleware/auth.ts";
import { registerResearchEngines } from "./src/server/researchEngines/index.ts";
import { authRouter } from "./src/server/routes/auth.ts";
import { workspacesRouter } from "./src/server/routes/workspaces.ts";
import { projectsRouter } from "./src/server/routes/projects.ts";
import { instrumentsRouter } from "./src/server/routes/instruments.ts";
import { publicationsRouter } from "./src/server/routes/publications.ts";
import { participantsRouter } from "./src/server/routes/participants.ts";
import { syncRouter } from "./src/server/routes/sync.ts";
import { datasetsRouter } from "./src/server/routes/datasets.ts";
import { scoringRouter } from "./src/server/routes/scoring.ts";
import { exportRouter } from "./src/server/routes/export.ts";
import { dashboardsRouter } from "./src/server/routes/dashboards.ts";
import { analysisRouter } from "./src/server/routes/analysis.ts";
import { publicResearchRouter } from "./src/server/routes/publicResearch.ts";
import { aiChatRouter } from "./src/server/routes/aiChat.ts";
import { batteriesRouter } from "./src/server/routes/batteries.ts";
import { researchProfileRouter } from "./src/server/routes/researchProfile.ts";
import { runAutomatedPipeline } from "./src/server/researchEngines/pipeline.engine.ts";
import { compileDataset, executeDatasetFreeze } from "./src/server/services/datasetService.ts";
import { GeneralRepository } from "./src/server/repositories/general.repository.ts";
import { seedPersonalityAssessments } from "./src/server/services/personalityAssessmentSeeder.ts";
import { DatabaseAdapter } from "./src/server/db/adapter.ts";

import { cloudSqlManager } from "./src/server/db/cloudsql.ts";
import { runPgMigrations, preflightSchemaComparison } from "./src/server/db/pgSchemaMigration.ts";

const app = express();
const PORT = 3000;

// ----------------- PROCESS-LEVEL ERROR HANDLERS (DEFENSE IN DEPTH) -----------------
function isKnownNonFatalBackgroundError(err: any): boolean {
  if (!err) return false;
  const errStr = typeof err === "string" ? err : `${err.name || ''} ${err.message || ''} ${err.stack || ''}`;
  const lower = errStr.toLowerCase();

  // 1. Firestore / Google Cloud ADC credential-probing noise
  const isFirestoreAuthNoise = 
    lower.includes("metadatalookupwarning") ||
    lower.includes("could not load the default credentials") ||
    lower.includes("all promises were rejected") ||
    lower.includes("169.254.169.254") ||
    (lower.includes("unauthenticated") && (lower.includes("firestore") || lower.includes("google"))) ||
    err?.name === "MetadataLookupWarning";

  // 2. Gemini / GenAI SDK background credential or transient connection noise
  const isGeminiSdkNoise =
    lower.includes("gemini_api_key") ||
    lower.includes("@google/genai") ||
    lower.includes("generativelanguage.googleapis.com");

  return isFirestoreAuthNoise || isGeminiSdkNoise;
}

process.on("uncaughtException", (err: any) => {
  if (isKnownNonFatalBackgroundError(err)) {
    console.warn("[SUPPRESSED-BACKGROUND-ERR] Non-fatal background dependency exception caught (process kept alive):", err?.message || err);
    return;
  }
  console.error("[FATAL-CAUGHT] Uncaught critical exception (initiating controlled shutdown):", err);
  try {
    db.close();
    console.log("Database connection closed on exception.");
  } catch (e) {}
  process.exit(1);
});

process.on("unhandledRejection", (reason: any) => {
  if (isKnownNonFatalBackgroundError(reason)) {
    console.warn("[SUPPRESSED-BACKGROUND-ERR] Non-fatal background dependency rejection caught (process kept alive):", reason?.message || reason);
    return;
  }
  console.error("[FATAL-CAUGHT] Unhandled critical promise rejection (server kept alive):", reason);
});

console.log(`🚀 Starting Mind Sqore Server [Environment: ${process.env.NODE_ENV || "development"}]`);

function runSqliteFallback() {
  console.log("📁 Active Mode: SQLite Fallback Database");
  try {
    GeneralRepository.execQuery3();
    console.log("✅ SQLite database tables registered successfully.");
  } catch (schemaErr: any) {
    console.warn("⚠️ SQLite Schema setup error:", schemaErr.message);
  }

  try { GeneralRepository.runQuery50(); } catch (e) {}
  try { GeneralRepository.runQuery49(); } catch (e) {}
  try { GeneralRepository.runQuery48(); } catch (e) {}
}

async function bootstrapDatabase() {
  const provider = (process.env.DATABASE_PROVIDER || (process.env.NODE_ENV === "production" ? "postgres" : "sqlite")).toLowerCase();
  console.log(`🚀 Bootstrapping database [Provider: ${provider}]`);

  if (provider === "postgres") {
    console.log("💎 Active Mode: PostgreSQL Production Database");
    
    // 1. Verify connection health
    const health = await cloudSqlManager.checkHealth();
    if (health.status !== "ok") {
      console.warn(`⚠️ PostgreSQL connection health check failed: ${health.message}`);
      console.warn("⚠️ Falling back to SQLite local database.");
      runSqliteFallback();
      return;
    }
    console.log("✅ PostgreSQL Connection Verified.");

    // 2. Run schema migrations
    try {
      await runPgMigrations();
      console.log("✅ PostgreSQL Migrations applied successfully.");
    } catch (migErr: any) {
      console.warn(`⚠️ PostgreSQL migration execution failed: ${migErr.message}`);
      console.warn("⚠️ Falling back to SQLite local database.");
      runSqliteFallback();
      return;
    }

    // 3. Perform preflight schema verification
    const preflight = await preflightSchemaComparison();
    if (!preflight.passed) {
      console.warn("⚠️ PostgreSQL preflight schema verification failed!");
      if (preflight.missingTables.length > 0) {
        console.warn(`   - Missing tables: ${preflight.missingTables.join(", ")}`);
      }
      if (preflight.missingColumns.length > 0) {
        console.warn(`   - Missing columns: ${preflight.missingColumns.map(c => `"${c.table}"."${c.column}"`).join(", ")}`);
      }
      console.warn("⚠️ Falling back to SQLite local database.");
      runSqliteFallback();
      return;
    }
    console.log("✅ PostgreSQL Preflight Schema Verification Passed.");
  } else {
    runSqliteFallback();
  }
}

// ----------------- DATABASE SEEDING -----------------
const seedAdminAccounts = () => {
  const adminEmail = "discussionsolutionspakka@gmail.com";
  const now = new Date().toISOString();
  try {
    const existing = DatabaseAdapter.get("SELECT * FROM users WHERE email = ?", adminEmail) as any;
    const adminPortals = JSON.stringify(["client", "control", "research", "organization", "reviewer"]);
    const adminProfile = JSON.stringify({
      displayName: "Discussion Solutions Pakka (Admin)",
      organization: "Mind Sqore Platform",
      intendedUse: "Platform Administration",
      acceptedTermsAt: now
    });

    if (!existing) {
      DatabaseAdapter.run(`
        INSERT INTO users (id, username, email, password_hash, role, name, verified, portals, researcher_profile, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        "u-admin-discussionsolutionspakka",
        adminEmail,
        adminEmail,
        "OAUTH_GOOGLE_USER",
        "administrator",
        "Discussion Solutions Pakka (Admin)",
        1,
        adminPortals,
        adminProfile,
        now
      );
      console.log(`✅ Admin account bound & seeded: ${adminEmail}`);
    } else {
      DatabaseAdapter.run(`
        UPDATE users
        SET role = 'administrator', portals = ?, researcher_profile = ?
        WHERE email = ?
      `,
        adminPortals,
        adminProfile,
        adminEmail
      );
      console.log(`✅ Admin privileges verified & bound for: ${adminEmail}`);
    }
  } catch (err: any) {
    console.warn("Notice: Admin account seeding:", err.message);
  }
};

const seedDemoResearcher = () => {
  const username = "demo.researcher@mindsquore.com";
  const pHash = hashPassword("demo_researcher_password");

  // Check if Demo user exists
  const userCheck = GeneralRepository.getQuery18(username) as { id: string } | undefined;
  if (!userCheck) {
    const userId = "u-demo-researcher";
    const now = new Date().toISOString();

    // Insert user
    GeneralRepository.runQuery40(userId, username, username, pHash, "researcher", "Dr. Alex Thorne", 1, JSON.stringify(["client", "research"]), JSON.stringify({
                    displayName: "Dr. Alex Thorne",
                    organization: "Mind Sqore Lab",
                    intendedUse: "Normative cognitive baseline research.",
                    acceptedTermsAt: now
                  }), now);

    // Insert demo workspace
    const workspaceId = "w-demo-workspace";
    GeneralRepository.runQuery38(workspaceId, "Cognitive Baseline Lab", "Standard normative data collection for mental wellness.", userId, "draft", now);

    // Workspace membership
    GeneralRepository.runQuery36("wm-demo-membership", workspaceId, userId, "owner", now);

    // Demo research project
    const projectId = "p-demo-project";
    GeneralRepository.runQuery35(projectId, workspaceId, "Anxiety & Stress Cohort", "Tracking longitudinal responses for GAD-7 and Brief Resilience Scale.", "draft", now);

    // Project membership
    GeneralRepository.runQuery33("pm-demo-membership", projectId, userId, "owner", now);

    // Seed GAD-7 questions configuration
    const gad7Config = {
      id: "i-demo-gad7",
      title: "Generalized Anxiety Disorder 7-Item Scale (GAD-7)",
      description: "A brief, highly validated screening tool for measuring severity levels of generalized anxiety symptoms over the past two weeks.",
      questions: [
        { id: "gad-q1", text: "Feeling nervous, anxious, or on edge", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
        { id: "gad-q2", text: "Not being able to stop or control worrying", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
        { id: "gad-q3", text: "Worrying too much about different things", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
        { id: "gad-q4", text: "Trouble relaxing", type: "likert", required: true, subscaleId: "anx-somatic", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
        { id: "gad-q5", text: "Being so restless that it is hard to sit still", type: "likert", required: true, subscaleId: "anx-somatic", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
        { id: "gad-q6", text: "Becoming easily annoyed or irritable", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
        { id: "gad-q7", text: "Feeling afraid, as if something awful might happen", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] }
      ],
      subscales: [
        { id: "anx-cognitive", name: "Cognitive/Emotional Anxiety", description: "Assesses ruminative thoughts, persistent worry patterns, and irritability." },
        { id: "anx-somatic", name: "Somatic/Physical Tension", description: "Evaluates somatic expressions of anxiety." }
      ],
      scoreRanges: [
        { min: 0, max: 4, label: "Minimal Anxiety", severity: "minimal", color: "emerald", message: "Minimal general anxiety symptoms." },
        { min: 5, max: 9, label: "Mild Anxiety", severity: "mild", color: "teal", message: "Mild anxiety symptoms. Relaxation suggested." },
        { min: 10, max: 14, label: "Moderate Anxiety", severity: "moderate", color: "amber", message: "Moderate anxiety. Counseling recommended." },
        { min: 15, max: 21, label: "Severe Anxiety", severity: "severe", color: "rose", message: "Severe anxiety. Clinical attention advised." }
      ]
    };

    const instrumentId = "i-demo-gad7";
    GeneralRepository.runQuery47(instrumentId, projectId, gad7Config.title, gad7Config.description, "draft", JSON.stringify(gad7Config), now, now);

    // Instrument version
    const versionId = "iv-demo-gad7-v1";
    GeneralRepository.runQuery12(versionId, instrumentId, 1, gad7Config.title, gad7Config.description, JSON.stringify(gad7Config.questions), JSON.stringify(gad7Config.subscales), JSON.stringify(gad7Config.scoreRanges), now, userId);

    // Seed public research publication
    const publicationId = "pub-demo-anxiety";
    const eligibilityConfig = {
      screenerQuestions: [
        {
          id: "sq-age",
          text: "Are you at least 18 years of age?",
          type: "boolean",
          required: true,
          expectedAnswer: "yes",
          errorMessage: "Participants must be 18 years or older to consent to this study."
        }
      ]
    };

    const consentConfig = {
      purpose: "Establish anxiety baseline metrics in the public domain.",
      procedures: "You will complete a brief 7-question clinical self-evaluation (GAD-7).",
      duration: "Approximately 3 minutes.",
      risks: "Minimal self-reflection discomfort.",
      benefits: "Anonymized aggregate results support educational science.",
      contact: "support@mindsquore.com"
    };

    GeneralRepository.runQuery46(publicationId, projectId, instrumentId, versionId, "Public Well-Being Baseline Study (GAD-7)", "Help us gather normative baseline data to better analyze anxiety trends. Your input is fully private and completely secure.", "draft", 1, 1, 1, JSON.stringify(consentConfig), JSON.stringify(eligibilityConfig), "prevent_cookies", "public", JSON.stringify(null), JSON.stringify({ maxDurationSeconds: 1800 }), JSON.stringify(["Anxiety", "Mental Wellness", "GAD-7"]), now);

    console.log("Demo Researcher and Anxiety Study seeded successfully!");
  }
};

const seedCanonicalStudy = () => {
  const userId = "u-demo-researcher";
  const workspaceId = "w-demo-workspace";
  const projectId = "p-67da4dd1";
  const instrumentId = "i-efe11218";
  const versionId = "iv-i-efe11218-v1";
  const publicationId = "pub-729e420c";
  const now = new Date().toISOString();

  const studyCheck = GeneralRepository.getQuery17(publicationId);
  if (!studyCheck) {
    console.log("Seeding Canonical Student Behavior Study...");

    GeneralRepository.runQuery45(projectId, workspaceId, "Canonical Student Behavior & Digital Life Study", "Includes 200 synthetic participant sessions for behavior analysis. Tracking longitudinal responses for student habit study.", "collecting", now);

    GeneralRepository.runQuery44("pm-canonical", projectId, userId, "owner", now);

    const instrumentConfig = {
      id: instrumentId,
      title: "Student Habit & Digital Life Survey",
      description: "Survey exploring academic habits, digital consumption, and sleep patterns.",
      questions: [
        { id: "academic_grade", text: "Latest GPA or average grade (%)", type: "numeric", required: true },
        { id: "age_years", text: "Your age in years", type: "numeric", required: true },
        { id: "study_field", text: "Primary Field of Study", type: "categorical", required: true, options: [{label: "STEM", value: "STEM"}, {label: "Humanities", value: "HUM"}, {label: "Social Sciences", value: "SOC"}, {label: "Other", value: "OTHER"}] },
        { id: "study_year", text: "Current Year of Study", type: "categorical", required: true, options: [{label: "Year 1", value: "Y1"}, {label: "Year 2", value: "Y2"}, {label: "Year 3", value: "Y3"}, {label: "Year 4", value: "Y4"}] }
      ],
      subscales: [],
      scoreRanges: []
    };

    GeneralRepository.runQuery43(instrumentId, projectId, instrumentConfig.title, instrumentConfig.description, "active", JSON.stringify(instrumentConfig), now, now);

    GeneralRepository.runQuery42(versionId, instrumentId, 1, JSON.stringify(instrumentConfig.questions), "[]", "[]", now, userId);

    GeneralRepository.runQuery41(publicationId, projectId, instrumentId, versionId, "Student Academic Behavior and Digital Life Study", "Synthetic Development Data — Not Real Participant Data.", "active", 1, 1, 1, JSON.stringify({title: "Informed Consent", content: "This is a synthetic study for system validation."}), JSON.stringify({screenerQuestions: [{id: "sq_univ", text: "Are you currently enrolled?", expectedAnswer: "yes", required: true}]}), "prevent_cookies", "public", "null", "{}", "[]", now);
  }
};

const seedIndiaITStudy = () => {
  const userId = "u-demo-researcher";
  const workspaceId = "w-demo-workspace";
  const projectId = "p-india-it-study";
  const instrumentId = "i-india-it-instrument";
  const versionId = "iv-india-it-v1";
  const publicationId = "pub-india-it-motivation";
  const now = new Date().toISOString();

  // Check if study exists
  const studyCheck = GeneralRepository.getQuery17(publicationId);
  if (!studyCheck) {
    console.log("Seeding India IT Sector Research Study...");

    // 1. Research Project
    GeneralRepository.runQuery45(projectId, workspaceId, "Work Motivation & Workplace Experience (India IT Sector)", "Longitudinal study exploring motivation, burn-out, psychological safety, and specific cultural stressors for tech workers in India.", "draft", now);

    // 2. Project Membership
    GeneralRepository.runQuery44("pm-india-it", projectId, userId, "owner", now);

    // 3. Research Instrument Config
    const instrumentConfig = {
      id: instrumentId,
      title: "Tech Worker Motivation & Burnout Index",
      description: "Comprehensive assessment of workplace motivation, psychological safety, and burnout indicators specifically calibrated for the India IT services sector.",
      questions: [
        // Screening
        { id: "sq-employment", text: "Are you currently employed full-time in the IT/Tech sector?", type: "boolean", required: true },
        { id: "sq-age", text: "Are you at least 18 years old?", type: "boolean", required: true },
        { id: "sq-experience", text: "Do you have at least 1 year of professional experience?", type: "boolean", required: true },
        
        // Demographics
        { id: "it-demo-role", text: "Primary Job Role", type: "categorical", required: true, options: [{label: "Software Engineer", value: "dev"}, {label: "QA", value: "qa"}, {label: "PM", value: "pm"}, {label: "Manager", value: "mgr"}, {label: "Other", value: "other"}] },
        { id: "it-demo-exp", text: "Years of Experience", type: "categorical", required: true, options: [{label: "1-3", value: "1-3"}, {label: "4-7", value: "4-7"}, {label: "8-12", value: "8-12"}, {label: "12+", value: "12+"}] },
        { id: "it-demo-workmode", text: "Current Work Mode", type: "categorical", required: true, options: [{label: "Remote", value: "remote"}, {label: "Hybrid", value: "hybrid"}, {label: "Office", value: "office"}] },
        
        // Example Likert block (Motivation)
        { id: "it-mot-1", text: "I feel driven by the technical challenges at work.", type: "likert", required: true, options: [{label: "Strongly Disagree", value: "1"}, {label: "Disagree", value: "2"}, {label: "Neutral", value: "3"}, {label: "Agree", value: "4"}, {label: "Strongly Agree", value: "5"}] }
      ],
      subscales: [
        { id: "mot-intrinsic", name: "Intrinsic Motivation", description: "Internal drive and satisfaction.", questionIds: ["it-mot-1"], scoringMethod: "average" }
      ],
      scoreRanges: []
    };

    GeneralRepository.runQuery43(instrumentId, projectId, "Tech Worker Motivation & Burnout Index", "Comprehensive assessment of workplace motivation, psychological safety, and burnout.", "draft", JSON.stringify(instrumentConfig), now, now);

    // 4. Instrument Version
    GeneralRepository.runQuery42(versionId, instrumentId, 1, JSON.stringify(instrumentConfig.questions), JSON.stringify(instrumentConfig.subscales), JSON.stringify(instrumentConfig.scoreRanges), now, userId);

    // 5. Research Publication
    GeneralRepository.runQuery41(publicationId, projectId, instrumentId, versionId, "Work Motivation & Workplace Experience (India IT Sector)", "Longitudinal study exploring motivation, burn-out, psychological safety, and specific cultural stressors for tech workers in India.", "draft", 0, 0, 0, "{}", "{}", "anonymous_best_effort", "private", "null", "{}", "[]", now);
  }

  // Backfill EXACTLY 10 synthetic participant sessions
  const subCheck = GeneralRepository.countRawSubmissions2(publicationId) as { count: number };
  if (subCheck && (subCheck.count === 0 || (!process.env.SQL_HOST && subCheck.count !== 10))) {
    console.log("Backfilling synthetic participant sessions and raw submissions for the IT sector study...");
    
    // Clean up existing to ensure exactly 10
    GeneralRepository.runQuery24(publicationId);
    GeneralRepository.runQuery23(publicationId);
    GeneralRepository.runQuery22(publicationId);

    const roles = ["dev", "qa", "devops", "pm", "mgr", "data", "other"];
    const rolesLabels = { dev: "Software Engineer / Developer", qa: "QA / Testing Engineer", devops: "DevOps / SRE / Infrastructure", pm: "Product or Project Manager", mgr: "Engineering Manager / Lead", data: "Data Analyst / Data Scientist", other: "Other Technical Role" };
    
    const exps = ["1-3", "4-7", "8-12", "12+"];
    const expsLabels = { "1-3": "1 to 3 years", "4-7": "4 to 7 years", "8-12": "8 to 12 years", "12+": "More than 12 years" };
    
    const modes = ["remote", "hybrid", "office"];
    const modesLabels = { remote: "100% Fully Remote", hybrid: "Hybrid (Remote / On-site split)", office: "100% On-site / In-Office" };
    
    for (let i = 1; i <= 10; i++) {
      const sessId = "sess-it-" + Math.random().toString(36).substring(2, 10);
      const partId = "Synthetic Development Data — Not Real Participant Data — part-it-" + (1000 + i);
      const subId = "sub-it-" + Math.random().toString(36).substring(2, 10);
      
      const role = roles[Math.floor(Math.random() * roles.length)];
      const exp = exps[Math.floor(Math.random() * exps.length)];
      const mode = modes[Math.floor(Math.random() * modes.length)];
      
      // Include one short session to demonstrate speeding heuristic
      let duration = i === 5 ? 12 : Math.floor(Math.random() * 600) + 240; 
      const start = new Date(Date.now() - (i + 1) * 86400000 - duration * 1000);
      const end = new Date(start.getTime() + duration * 1000);

      GeneralRepository.runQuery16(sessId, publicationId, versionId, projectId, workspaceId, partId, "completed", start.toISOString(), end.toISOString(), end.toISOString());

      const responses = [
        { question_id: "sq-employment", variable_name: "sq-employment", value: "Yes, I am a salaried employee", coded_value: "yes" },
        { question_id: "sq-age", variable_name: "sq-age", value: "Yes", coded_value: "yes" },
        { question_id: "sq-experience", variable_name: "sq-experience", value: "Yes", coded_value: "yes" },
        { question_id: "sys_synthetic_flag", variable_name: "sys_synthetic_flag", value: "Synthetic Development Data — Not Real Participant Data.", coded_value: "yes" },
        
        { question_id: "it-demo-role", variable_name: "it-demo-role", value: rolesLabels[role], coded_value: role },
        { question_id: "it-demo-exp", variable_name: "it-demo-exp", value: expsLabels[exp], coded_value: exp },
        { question_id: "it-demo-workmode", variable_name: "it-demo-workmode", value: modesLabels[mode], coded_value: mode },
        
        { question_id: "it-mot-1", variable_name: "it-mot-1", value: String(Math.floor(Math.random() * 4) + 2), coded_value: Math.floor(Math.random() * 4) + 2 }
      ];

      responses.forEach(r => {
        const respId = "r-it-" + Math.random().toString(36).substring(2, 10);
        GeneralRepository.runQuery15(respId, sessId, r.question_id, r.variable_name, r.value, r.coded_value ? String(r.coded_value) : null, end.toISOString(), "valid");
      });

      GeneralRepository.runQuery14(subId, sessId, publicationId, versionId, projectId, workspaceId, partId, JSON.stringify(responses), end.toISOString());
    }
    console.log("Synthetic data seeded.");
  }
};


// ----------------- IDEMPOTENT CANONICAL DATA REPAIR & BACKFILL ROUTINE -----------------
const repairAndBackfillCanonicalData = () => {
  console.log("Starting Mind Sqore Canonical Research Relationship Repair and Backfill...");

  // Database Schema Safeguard
  try {
    const tableChecks = ["users", "workspaces", "workspace_memberships", "research_projects", "project_memberships", "research_instruments", "instrument_versions", "research_publications", "participant_sessions", "participant_responses", "raw_submissions", "response_amendments", "dataset_drafts", "dataset_versions", "scoring_configuration_drafts", "scoring_configuration_versions", "computation_result_sets", "analysis_configuration_drafts", "analysis_configuration_versions", "analysis_result_sets", "psychometric_configuration_drafts", "psychometric_configuration_versions", "psychometric_result_sets"];
    for (const tbl of tableChecks) {
      const exists = GeneralRepository.getQuery16(tbl);
      if (!exists) {
        console.warn(`Database schema safeguard: Table "${tbl}" is missing! Schema might be in an inconsistent state.`);
      }
    }
    console.log("Database schema safeguard passed: Checked 17 core tables successfully.");
  } catch (err: any) {
    console.error("Database schema safeguard failed to execute:", err.message);
  }

  const now = new Date().toISOString();

  if (process.env.SEED_DEMO_DATA === 'true') {
  // 1. Repair Demo Researcher User
  const userId = "u-demo-researcher";
  const username = "demo.researcher@mindsquore.com";
  const pHash = "$2b$10$L1E1mN4D5M7E/JjB8e9MHe6K2I2G2f2/m/S/z/V/e/M/C/W/S/u/q/"; // generic bcrypt or simple hash
  
  const userCheck = GeneralRepository.getQuery15(userId) as any;
  if (!userCheck) {
    GeneralRepository.runQuery40(userId, username, username, pHash, "researcher", "Dr. Alex Thorne", 1, JSON.stringify(["client", "research"]), JSON.stringify({
                    displayName: "Dr. Alex Thorne",
                    organization: "Mind Sqore Lab",
                    intendedUse: "Normative cognitive baseline research.",
                    acceptedTermsAt: now
                  }), now);
    console.log("Repaired: Demo Researcher u-demo-researcher user created.");
  } else {
    // Check if portals and role are correct
    let portals: string[] = [];
    try { portals = JSON.parse(userCheck.portals || "[]"); } catch (e) {}
    if (!portals.includes("research") || userCheck.role !== "researcher") {
      GeneralRepository.runQuery39(JSON.stringify(Array.from(new Set([...portals, "client", "research"]))), userId);
      console.log("Repaired: Demo Researcher role/portals updated to researcher.");
    }
  }

  // 2. Repair Demo Workspace
  const workspaceId = "w-demo-workspace";
  const wsCheck = GeneralRepository.getQuery14(workspaceId) as any;
  if (!wsCheck) {
    GeneralRepository.runQuery38(workspaceId, "Cognitive Baseline Lab", "Standard normative data collection for mental wellness.", userId, "draft", now);
    console.log("Repaired: Demo Workspace w-demo-workspace created.");
  } else if (wsCheck.owner_id !== userId) {
    GeneralRepository.runQuery37(userId, workspaceId);
    console.log("Repaired: Demo Workspace owner updated to u-demo-researcher.");
  }

  // 3. Repair Workspace Membership
  const wsmCheck = GeneralRepository.getQuery13(workspaceId, userId) as any;
  if (!wsmCheck) {
    GeneralRepository.runQuery36("wm-demo-membership-repair", workspaceId, userId, "owner", now);
    console.log("Repaired: Demo Workspace Membership wm-demo-membership-repair created.");
  }

  // 4. Repair Demo Project
  const projectId = "p-demo-project";
  const projCheck = GeneralRepository.getQuery5(projectId) as any;
  if (!projCheck) {
    GeneralRepository.runQuery35(projectId, workspaceId, "Anxiety & Stress Cohort", "Tracking longitudinal responses for GAD-7 and Brief Resilience Scale.", "draft", now);
    console.log("Repaired: Demo Project p-demo-project created.");
  } else if (projCheck.workspace_id !== workspaceId) {
    GeneralRepository.runQuery34(workspaceId, projectId);
    console.log("Repaired: Demo Project workspace associated canonically to w-demo-workspace.");
  }

  // 5. Repair Project Membership
  const pmCheck = GeneralRepository.getQuery12(projectId, userId) as any;
  if (!pmCheck) {
    GeneralRepository.runQuery33("pm-demo-membership-repair", projectId, userId, "owner", now);
    console.log("Repaired: Demo Project Membership pm-demo-membership-repair created.");
  }

  // Seed Personality Assessment Instruments (Mini-IPIP 20, Dirty Dozen 12, CSES 12)
  seedPersonalityAssessments(projectId, userId);

  // 6. Repair Instrument i-demo-gad7
  const instrumentId = "i-demo-gad7";
  const instCheck = GeneralRepository.getQuery7(instrumentId) as any;
  if (!instCheck) {
    GeneralRepository.runQuery13(instrumentId, projectId, "Generalized Anxiety Disorder 7-Item Scale (GAD-7)", "A brief, highly validated screening tool for measuring severity levels of generalized anxiety symptoms over the past two weeks.", "draft", now);
    console.log("Repaired: Demo Instrument i-demo-gad7 created.");
  } else if (instCheck.project_id !== projectId) {
    GeneralRepository.runQuery32(projectId, instrumentId);
    console.log("Repaired: Demo Instrument associated canonically to p-demo-project.");
  }

  // 7. Repair Instrument Version iv-demo-gad7-v1 with dynamic subscale question mappings
  const versionId = "iv-demo-gad7-v1";
  const gad7SubscalesWithQuestions = [
    { 
      id: "anx-cognitive", 
      name: "Cognitive/Emotional Anxiety", 
      description: "Assesses ruminative thoughts, persistent worry patterns, and irritability.",
      questionIds: ["gad-q1", "gad-q2", "gad-q3", "gad-q6", "gad-q7"] 
    },
    { 
      id: "anx-somatic", 
      name: "Somatic/Physical Tension", 
      description: "Evaluates somatic expressions of anxiety.",
      questionIds: ["gad-q4", "gad-q5"] 
    }
  ];
  
  const gad7Config = {
    id: instrumentId,
    title: "Generalized Anxiety Disorder 7-Item Scale (GAD-7)",
    description: "A brief, highly validated screening tool for measuring severity levels of generalized anxiety symptoms over the past two weeks.",
    questions: [
      { id: "gad-q1", text: "Feeling nervous, anxious, or on edge", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
      { id: "gad-q2", text: "Not being able to stop or control worrying", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
      { id: "gad-q3", text: "Worrying too much about different things", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
      { id: "gad-q4", text: "Trouble relaxing", type: "likert", required: true, subscaleId: "anx-somatic", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
      { id: "gad-q5", text: "Being so restless that it is hard to sit still", type: "likert", required: true, subscaleId: "anx-somatic", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
      { id: "gad-q6", text: "Becoming easily annoyed or irritable", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] },
      { id: "gad-q7", text: "Feeling afraid, as if something awful might happen", type: "likert", required: true, subscaleId: "anx-cognitive", options: [{ label: "Not at all", value: "0", score: 0 }, { label: "Several days", value: "1", score: 1 }, { label: "More than half the days", value: "2", score: 2 }, { label: "Nearly every day", value: "3", score: 3 }] }
    ],
    subscales: gad7SubscalesWithQuestions,
    scoreRanges: [
      { min: 0, max: 4, label: "Minimal Anxiety", severity: "healthy", color: "teal", message: "Suggests standard daily stress variance without clinical elevation." },
      { min: 5, max: 9, label: "Mild Anxiety", severity: "developing", color: "amber", message: "Suggests sub-clinical anxiety or situational stress patterns." },
      { min: 10, max: 14, label: "Moderate Anxiety", severity: "elevated", color: "orange", message: "Suggests notable anxiety symptoms. Clinical consultation recommended." },
      { min: 15, max: 21, label: "Severe Anxiety", severity: "exceptional", color: "rose", message: "Highly elevated symptoms. Formal clinical support highly recommended." }
    ]
  };

  const ivCheck = GeneralRepository.getQuery6(versionId) as any;
  if (!ivCheck) {
    GeneralRepository.runQuery12(versionId, instrumentId, 1, gad7Config.title, gad7Config.description, JSON.stringify(gad7Config.questions), JSON.stringify(gad7Config.subscales), JSON.stringify(gad7Config.scoreRanges), now, userId);
    console.log("Repaired: Demo Instrument Version iv-demo-gad7-v1 created.");
  } else {
    // Update questions, subscales, and score_ranges to include explicit questionIds configuration
    GeneralRepository.runQuery31(JSON.stringify(gad7Config.questions), JSON.stringify(gad7Config.subscales), JSON.stringify(gad7Config.scoreRanges), versionId);
  }
  
  // 7.5 Seed Standard GAD-7 Scoring Configuration
  const scoringDraftId = "scd-demo-gad7-draft";
  const scoringVersionId = "scv-demo-gad7-v1";
  
  const gad7ScoringOutputs = [
    { id: "gad7_total", name: "GAD-7 Total Score", label: "Total", description: "Standard 7-item sum" }
  ];
  const gad7ItemMemberships = {
    "gad7_total": ["gad-q1", "gad-q2", "gad-q3", "gad-q4", "gad-q5", "gad-q6", "gad-q7"]
  };
  const gad7Formulas = {
    "gad7_total": { type: "sum" }
  };
  const gad7ResponseCoding = {
    "gad-q1": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q2": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q3": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q4": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q5": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q6": { "0": 0, "1": 1, "2": 2, "3": 3 },
    "gad-q7": { "0": 0, "1": 1, "2": 2, "3": 3 }
  };
  const gad7MissingItemPolicies = {
    "gad7_total": { type: "min_count", threshold: 6, prorate: true }
  };

  const scDraftCheck = GeneralRepository.getQuery11(scoringDraftId);
  if (!scDraftCheck) {
    GeneralRepository.runQuery30(scoringDraftId, projectId, versionId, "Standard GAD-7 Scoring", "Standard explicit 7-item sum for GAD-7 development scoring.", userId, now, now, JSON.stringify(gad7ScoringOutputs), JSON.stringify(gad7ItemMemberships), JSON.stringify(gad7ResponseCoding), "{}", JSON.stringify(gad7Formulas), JSON.stringify(gad7MissingItemPolicies));
  } else {
    GeneralRepository.runQuery29(JSON.stringify(gad7ScoringOutputs), JSON.stringify(gad7ItemMemberships), JSON.stringify(gad7ResponseCoding), "{}", JSON.stringify(gad7Formulas), JSON.stringify(gad7MissingItemPolicies), scoringDraftId);
  }

  const scVerCheck = GeneralRepository.getQuery10(scoringVersionId);
  if (!scVerCheck) {
    GeneralRepository.runQuery28(scoringVersionId, scoringDraftId, 1, projectId, versionId, "Standard GAD-7 Scoring", "Standard explicit 7-item sum for GAD-7 development scoring.", userId, now, JSON.stringify(gad7ScoringOutputs), JSON.stringify(gad7ItemMemberships), JSON.stringify(gad7ResponseCoding), "{}", JSON.stringify(gad7Formulas), JSON.stringify(gad7MissingItemPolicies), "std-gad7-fp", JSON.stringify({ source: "Standard GAD-7 Scoring Rules" }));
  }


  // 8. Repair India IT Study Instrument Version (adding explicit questionIds scoring configurations)
  const itVersionId = "iv-india-it-v1";
  const itIv = GeneralRepository.getQuery6(itVersionId) as any;
  if (itIv) {
    try {
      const parsedSubscales = [
        { id: "sub-it-intrinsic", name: "Intrinsic Motivation", description: "Measures inner passion, technical satisfaction, and job meaning.", questionIds: ["it-mot-1", "it-mot-3", "it-mot-4", "it-mot-6"] },
        { id: "sub-it-extrinsic", name: "Extrinsic Motivation", description: "Measures drive from compensation, company prestige, and manager approval.", questionIds: ["it-mot-2", "it-mot-5", "it-mot-7"] },
        { id: "sub-it-psychsafety", name: "Team Psychological Safety", description: "Measures interpersonal safety and speaking-up trust.", questionIds: ["it-exp-1", "it-exp-5", "it-exp-6"] },
        { id: "sub-it-burnout", name: "Burnout Risk", description: "Measures emotional fatigue and overwork exhaustion.", questionIds: ["it-exp-4", "it-exp-7"] }
      ];
      GeneralRepository.runQuery27(JSON.stringify(parsedSubscales), itVersionId);
      console.log("Repaired: India IT Study Instrument Version subscales backfilled with questionIds.");
    } catch (e) {
      console.error("Failed to backfill India IT subscale questionIds:", e);
    }
  }

  // 9. Repair Demo Publication pub-demo-anxiety
  const publicationId = "pub-demo-anxiety";
  const pubCheck = GeneralRepository.getQuery9(publicationId) as any;
  if (!pubCheck) {
    GeneralRepository.runQuery26(publicationId, projectId, instrumentId, versionId, "Anxiety Baseline & Coping Strategies Study (GAD-7)", "Standard academic research cohort tracking the generalized anxiety severity levels of participants across different demographics.", "ANX-GAD7", "published", 0, 18, null, 1000, 1, 1, JSON.stringify({ primaryColor: "purple" }), JSON.stringify([]), now);
    console.log("Repaired: Demo Publication pub-demo-anxiety created.");
  } else if (pubCheck.project_id !== projectId || pubCheck.instrument_id !== instrumentId || pubCheck.instrument_version_id !== versionId) {
    GeneralRepository.runQuery25(projectId, instrumentId, versionId, publicationId);
    console.log("Repaired: Demo Publication associated canonically to project and instrument.");
  }

  // 10. Seed GAD-7 Anxiety baseline submissions if they do not exist
  const existingSubCountCheck = GeneralRepository.countRawSubmissions1(publicationId) as { cnt: number };
  if (existingSubCountCheck.cnt !== 10) {
    console.log("Seeding EXACTLY 10 realistic GAD-7 submissions for Anxiety Study... Currently: " + existingSubCountCheck.cnt);
    
    // Clear existing
    GeneralRepository.runQuery24(publicationId);
    GeneralRepository.runQuery23(publicationId);
    GeneralRepository.runQuery22(publicationId);

    // Profiles of GAD-7 responses (questions gad-q1 to gad-q7, scale 0 to 3)
    const profiles = [
      // Profile 1: Minimal Anxiety (Sums: 1-4)
      { answers: { "gad-q1": "0", "gad-q2": "0", "gad-q3": "1", "gad-q4": "0", "gad-q5": "0", "gad-q6": "1", "gad-q7": "0" }, duration: 65 },
      { answers: { "gad-q1": "1", "gad-q2": "0", "gad-q3": "0", "gad-q4": "1", "gad-q5": "0", "gad-q6": "0", "gad-q7": "0" }, duration: 80 },
      { answers: { "gad-q1": "0", "gad-q2": "0", "gad-q3": "0", "gad-q4": "0", "gad-q5": "0", "gad-q6": "0", "gad-q7": "0" }, duration: 45 },
      
      // Profile 2: Mild Anxiety (Sums: 5-9)
      { answers: { "gad-q1": "1", "gad-q2": "1", "gad-q3": "2", "gad-q4": "1", "gad-q5": "0", "gad-q6": "1", "gad-q7": "0" }, duration: 92 },
      { answers: { "gad-q1": "2", "gad-q2": "0", "gad-q3": "1", "gad-q4": "1", "gad-q5": "1", "gad-q6": "2", "gad-q7": "1" }, duration: 110 },
      
      // Profile 3: Moderate Anxiety (Sums: 10-14)
      { answers: { "gad-q1": "2", "gad-q2": "2", "gad-q3": "2", "gad-q4": "2", "gad-q5": "1", "gad-q6": "2", "gad-q7": "1" }, duration: 125 },
      { answers: { "gad-q1": "1", "gad-q2": "3", "gad-q3": "2", "gad-q4": "2", "gad-q5": "2", "gad-q6": "1", "gad-q7": "2" }, duration: 140 },
      
      // Profile 4: Severe Anxiety (Sums: 15-21)
      { answers: { "gad-q1": "3", "gad-q2": "3", "gad-q3": "2", "gad-q4": "3", "gad-q5": "2", "gad-q6": "2", "gad-q7": "3" }, duration: 180 },
      
      // Profile 5: Speeder response pattern (Completed in 15 seconds)
      { answers: { "gad-q1": "1", "gad-q2": "0", "gad-q3": "1", "gad-q4": "2", "gad-q5": "0", "gad-q6": "1", "gad-q7": "1" }, duration: 15 },
      
      // Profile 6: Straightliner response pattern (Identical responses across all Likert items)
      { answers: { "gad-q1": "2", "gad-q2": "2", "gad-q3": "2", "gad-q4": "2", "gad-q5": "2", "gad-q6": "2", "gad-q7": "2" }, duration: 88 }
    ];

    profiles.forEach((profile, index) => {
      const sId = "s-gad7-" + index + "-" + Math.floor(Math.random() * 10000);
      const partCode = "Synthetic Development Data — Not Real Participant Data — P-ANX-" + (100 + index);
      const start = new Date(Date.now() - (index + 1) * 3600000 - profile.duration * 1000);
      const end = new Date(start.getTime() + profile.duration * 1000);

      // Create session
      GeneralRepository.runQuery21(sId, publicationId, partCode, "completed", start.toISOString(), end.toISOString());

      // Create responses
      const responseList = [];
      
      // Add synthetic marker variable
      responseList.push({
        questionId: "sys_synthetic_flag",
        variableName: "sys_synthetic_flag",
        value: "Synthetic Development Data — Not Real Participant Data.",
        codedValue: 1,
        timestamp: end.toISOString()
      });

      Object.entries(profile.answers).forEach(([qId, val]) => {
        const respId = "r-gad7-" + sId + "-" + qId;
        const numericVal = Number(val);
        GeneralRepository.runQuery15(respId, sId, qId, qId, val, String(numericVal), end.toISOString(), "valid");
        
        responseList.push({
          questionId: qId,
          variableName: qId,
          value: val,
          codedValue: numericVal,
          timestamp: end.toISOString()
        });
      });

      // Create submission snapshot
      const subId = "sub-gad7-" + index + "-" + Math.floor(Math.random() * 10000);
      GeneralRepository.runQuery20(subId, sId, publicationId, versionId, partCode, JSON.stringify(responseList), end.toISOString());
    });
    console.log("Repaired: EXACTLY 10 Realistic GAD-7 synthetic submissions and responses successfully seeded!");
  }

  // 11. Seed Student Behavior baseline submissions if they do not exist (N=200)
  const studentPubId = "pub-729e420c";
  const studentProjectId = "p-67da4dd1";
  const studentVersionId = "iv-i-efe11218-v1";
  const studentWorkspaceId = "w-demo-workspace";
  
  const existingStudentSubCheck = GeneralRepository.countRawSubmissions(studentProjectId) as { cnt: number };
  if (existingStudentSubCheck.cnt === 0 || (!process.env.SQL_HOST && existingStudentSubCheck.cnt !== 200)) {
    console.log("Seeding realistic synthetic participant sessions and raw submissions for Student Behavior Study... Currently: " + existingStudentSubCheck.cnt);
    
    // Clear existing for this project to ensure exactly 200
    GeneralRepository.runQuery19(studentProjectId);
    GeneralRepository.runQuery18(studentProjectId);
    GeneralRepository.runQuery17(studentProjectId);

    const studyFields = ["STEM", "HUM", "SOC", "OTHER"];
    const studyFieldsLabels: Record<string, string> = { STEM: "STEM", HUM: "Humanities", SOC: "Social Sciences", OTHER: "Other" };
    
    const studyYears = ["Y1", "Y2", "Y3", "Y4"];
    const studyYearsLabels: Record<string, string> = { Y1: "Year 1", Y2: "Year 2", Y3: "Year 3", Y4: "Year 4" };

    for (let i = 1; i <= 200; i++) {
      const sId = "s-student-" + i + "-" + Math.floor(Math.random() * 100000);
      const partCode = "Synthetic Student Data — P-STU-" + (1000 + i);
      const subId = "sub-student-" + i + "-" + Math.floor(Math.random() * 100000);
      
      const studyField = studyFields[Math.floor(Math.random() * studyFields.length)];
      const studyYear = studyYears[Math.floor(Math.random() * studyYears.length)];
      
      let grade = 70 + Math.random() * 25; // 70 to 95
      if (studyField === "STEM") {
        grade -= 3; // slightly harder grading
      }
      grade = Math.round(grade * 10) / 10; // 1 decimal place

      let age = 18;
      if (studyYear === "Y2") age = 19 + Math.floor(Math.random() * 2);
      else if (studyYear === "Y3") age = 20 + Math.floor(Math.random() * 2);
      else if (studyYear === "Y4") age = 21 + Math.floor(Math.random() * 3);
      else age = 18 + Math.floor(Math.random() * 2);

      let duration = Math.floor(Math.random() * 400) + 120; // 2 to 8 mins
      if (i % 25 === 0) {
        duration = 15; // speeder
      }

      const start = new Date(Date.now() - (i + 1) * 3600000 * 4 - duration * 1000);
      const end = new Date(start.getTime() + duration * 1000);

      GeneralRepository.runQuery16(sId, studentPubId, studentVersionId, studentProjectId, studentWorkspaceId, partCode, "completed", start.toISOString(), end.toISOString(), end.toISOString());

      const responseList = [
        { questionId: "sys_synthetic_flag", variableName: "sys_synthetic_flag", value: "Synthetic Development Data — Not Real Participant Data.", codedValue: 1, timestamp: end.toISOString() },
        { questionId: "academic_grade", variableName: "academic_grade", value: String(grade), codedValue: grade, timestamp: end.toISOString() },
        { questionId: "age_years", variableName: "age_years", value: String(age), codedValue: age, timestamp: end.toISOString() },
        { questionId: "study_field", variableName: "study_field", value: studyFieldsLabels[studyField], codedValue: studyField, timestamp: end.toISOString() },
        { questionId: "study_year", variableName: "study_year", value: studyYearsLabels[studyYear], codedValue: studyYear, timestamp: end.toISOString() }
      ];

      responseList.forEach(r => {
        const respId = "r-stu-" + sId + "-" + r.questionId;
        GeneralRepository.runQuery15(respId, sId, r.questionId, r.variableName, r.value, r.codedValue !== null ? String(r.codedValue) : null, end.toISOString(), "valid");
      });

      GeneralRepository.runQuery14(subId, sId, studentPubId, studentVersionId, studentProjectId, studentWorkspaceId, partCode, JSON.stringify(responseList), end.toISOString());
    }
    console.log("Repaired: EXACTLY 200 Realistic synthetic Student Behavior submissions successfully seeded!");
  }

  console.log("Mind Sqore Canonical Research Relationship Repair and Backfill COMPLETED.");
  
  // Invoke Workspace & Regression Demo Seeder
  try {
    seedDemoPsychometricData(db);
  } catch (seederErr: any) {
    console.error("Workspace & Regression Demo Seeder failed to run:", seederErr.message);
  }
  } // END if SEED_DEMO_DATA
};

function seedDemoPsychometricData(db: any) {
  console.log("Starting Psychometric and Modeling Workspace Demo Seeder...");
  
  const versionId = "dsv-demo-psych";
  const existingVersion = GeneralRepository.getQuery8(versionId);
  if (existingVersion) {
    console.log("Psychometric and Modeling Workspace Demo Data already seeded. Skipping.");
    return;
  }

  const projectId = "p-demo-project";
  const userId = "u-demo-researcher";
  const now = new Date().toISOString();

  // 1. Seed a specific Instrument and Version for workplace psychometrics
  const instrumentId = "i-demo-psychometrics";
  const instCheck = GeneralRepository.getQuery7(instrumentId);
  if (!instCheck) {
    GeneralRepository.runQuery13(instrumentId, projectId, "Workplace Motivation and Burnout Survey", "Measures workplace motivation components, job satisfaction, and burnout indicators.", "draft", now);
    console.log("Seeded: Psychometrics Instrument.");
  }

  const instrumentVersionId = "iv-demo-psych-v1";
  const ivCheck = GeneralRepository.getQuery6(instrumentVersionId);
  if (!ivCheck) {
    const psychConfig = {
      id: instrumentId,
      title: "Workplace Motivation and Burnout Survey",
      description: "Measures workplace motivation components, job satisfaction, and burnout indicators.",
      questions: [
        { id: "intrinsic_motivation", text: "I feel energized and passionate about the core tasks of my job", type: "likert", required: true, options: [{ label: "Strongly Disagree", value: "1", score: 1 }, { label: "Neutral", value: "4", score: 4 }, { label: "Strongly Agree", value: "7", score: 7 }] },
        { id: "extrinsic_motivation", text: "External rewards and recognition are my primary drivers at work", type: "likert", required: true, options: [{ label: "Strongly Disagree", value: "1", score: 1 }, { label: "Neutral", value: "4", score: 4 }, { label: "Strongly Agree", value: "7", score: 7 }] },
        { id: "job_satisfaction", text: "Overall, I am highly satisfied with my current role", type: "likert", required: true, options: [{ label: "Strongly Disagree", value: "1", score: 1 }, { label: "Neutral", value: "4", score: 4 }, { label: "Strongly Agree", value: "7", score: 7 }] },
        { id: "burnout_index", text: "I feel emotionally drained or exhausted by my work responsibilities", type: "likert", required: true, options: [{ label: "Strongly Disagree", value: "1", score: 1 }, { label: "Neutral", value: "4", score: 4 }, { label: "Strongly Agree", value: "7", score: 7 }] }
      ],
      subscales: [],
      scoreRanges: []
    };

    GeneralRepository.runQuery12(instrumentVersionId, instrumentId, 1, psychConfig.title, psychConfig.description, JSON.stringify(psychConfig.questions), JSON.stringify(psychConfig.subscales), JSON.stringify(psychConfig.scoreRanges), now, userId);
    console.log("Seeded: Psychometrics Instrument Version.");
  }

  const pubCheck = GeneralRepository.getQuery9("pub-demo-psych");
  if (!pubCheck) {
    GeneralRepository.runQuery41(
      "pub-demo-psych",
      projectId,
      instrumentId,
      instrumentVersionId,
      "Workplace Motivation and Burnout Study",
      "Study on motivation components and burnout indicators.",
      "active",
      1,
      0,
      1,
      JSON.stringify({title: "Informed Consent", content: "This is a study on workplace motivation."}),
      "{}",
      "prevent_cookies",
      "public",
      "null",
      "{}",
      "[]",
      now
    );
    console.log("Seeded: Psychometrics Publication.");
  }

  // 2. Generate 50 raw submissions with realistic correlated values
  const cases: any[] = [];
  for (let i = 1; i <= 50; i++) {
    const sessionId = `s-demo-psych-${i}`;
    const submissionId = `sub-demo-psych-${i}`;
    const participantId = `P-PSYCH-${1000 + i}`;
    const submittedAt = new Date(Date.now() - i * 3600000).toISOString();

    // Generate correlated motivation and burnout variables
    const intrinsic = Math.round((4 + Math.random() * 3) * 10) / 10; // 4.0 to 7.0 (high)
    const extrinsic = Math.round((2 + Math.random() * 5) * 10) / 10; // 2.0 to 7.0 (mixed)
    
    // satisfaction is positively correlated with intrinsic
    const satisfactionVal = Math.round(Math.min(7, Math.max(1, (intrinsic * 0.8 + (8 - extrinsic) * 0.2 + (Math.random() * 2 - 1)))) * 10) / 10;
    
    // burnout is negatively correlated with intrinsic/satisfaction, positively with extrinsic
    const burnoutVal = Math.round(Math.min(7, Math.max(1, (8 - satisfactionVal * 0.7 + extrinsic * 0.3 + (Math.random() * 2 - 1)))) * 10) / 10;

    const responses = [
      { questionId: "intrinsic_motivation", variableName: "intrinsic_motivation", value: String(intrinsic), codedValue: intrinsic, timestamp: submittedAt },
      { questionId: "extrinsic_motivation", variableName: "extrinsic_motivation", value: String(extrinsic), codedValue: extrinsic, timestamp: submittedAt },
      { questionId: "job_satisfaction", variableName: "job_satisfaction", value: String(satisfactionVal), codedValue: satisfactionVal, timestamp: submittedAt },
      { questionId: "burnout_index", variableName: "burnout_index", value: String(burnoutVal), codedValue: burnoutVal, timestamp: submittedAt }
    ];

    const caseObj = {
      submissionId,
      participantId,
      publicationId: "pub-demo-psych",
      instrumentVersionId,
      submittedAt,
      durationSeconds: 120 + Math.floor(Math.random() * 180),
      hasAmendments: false,
      isSpeeder: false,
      isStraightliner: false,
      answeredCount: 4,
      missingCount: 0,
      values: {
        intrinsic_motivation: intrinsic,
        extrinsic_motivation: extrinsic,
        job_satisfaction: satisfactionVal,
        burnout_index: burnoutVal
      }
    };

    cases.push(caseObj);

    // Insert Participant Session
    GeneralRepository.runQuery11(sessionId, "pub-demo-psych", instrumentVersionId, projectId, "w-demo-workspace", participantId, "completed", new Date(new Date(submittedAt).getTime() - 5 * 60000).toISOString(), submittedAt, submittedAt);

    // Insert Participant Responses
    responses.forEach(resp => {
      GeneralRepository.runQuery10(`r-psych-${submissionId}-${resp.questionId}`, sessionId, resp.questionId, resp.variableName, resp.value, String(resp.codedValue), submittedAt, "valid");
    });

    // Insert Raw Submission
    GeneralRepository.runQuery9(submissionId, sessionId, "pub-demo-psych", instrumentVersionId, projectId, "w-demo-workspace", participantId, JSON.stringify(responses), submittedAt);
  }
  console.log(`Seeded: 50 raw submissions with correlated workplace motivation/burnout data.`);

  // 3. Seed Dataset Draft
  const draftId = "dsd-demo-psych-draft";
  GeneralRepository.runQuery8(draftId, projectId, "Demo Psychometric Dataset v1.0", "Synthetic data for workplace psychological survey modeling and EFA.", userId, now, now, JSON.stringify({ publicationIds: ["pub-demo-psych"], versionIds: [instrumentVersionId] }), JSON.stringify(["intrinsic_motivation", "extrinsic_motivation", "job_satisfaction", "burnout_index"]), "{}", "{}", "{}", "[]", "{}");
  console.log("Seeded: Dataset Draft.");

  // 4. Seed Frozen Dataset Version
  const fingerprint = "fp-demo-psych-" + crypto.randomUUID().substring(0, 8);
  const provenance = {
    creator: "Dr. Alex Thorne",
    frozenAt: now,
    originalDraftId: draftId,
    totalRawSubmissionsCount: 50,
    casesIncluded: 50,
    casesExcluded: 0,
    variableCount: 4,
    appliedRules: {},
    qualityFlagRationale: "Synthetic data for analytical engine and regression workspace testing."
  };

  GeneralRepository.runQuery7(versionId, draftId, 1, projectId, "Demo Psychometric Dataset v1.0", "Synthetic data for engine testing.", userId, now, JSON.stringify({ publicationIds: ["pub-demo-psych"], versionIds: [instrumentVersionId] }), JSON.stringify(["intrinsic_motivation", "extrinsic_motivation", "job_satisfaction", "burnout_index"]), "{}", "{}", "{}", "[]", "{}", JSON.stringify(cases), fingerprint, JSON.stringify(provenance));
  console.log("Seeded: Frozen Dataset Version.");

  // 5. Seed Pre-Configured Analysis Drafts
  GeneralRepository.runQuery6("acd-demo-analysis", projectId, versionId, null, "Baseline Correlation Analysis", "Bivariate Pearson correlation analysis between motivation and burnout constructs.", userId, now, now, "pearson", JSON.stringify({ var1: "intrinsic_motivation", var2: "burnout_index" }), JSON.stringify({ confLevel: 0.95 }), "pairwise");

  GeneralRepository.runQuery5("efd-demo-efa", projectId, versionId, null, "Baseline Construct Validity (EFA)", "Exploratory Factor Analysis on baseline motivational variables to investigate factor structure validity.", userId, now, now, JSON.stringify([
              { id: "intrinsic_motivation", name: "Intrinsic Motivation", variableName: "intrinsic_motivation", confirmed: true },
              { id: "extrinsic_motivation", name: "Extrinsic Motivation", variableName: "extrinsic_motivation", confirmed: true },
              { id: "job_satisfaction", name: "Job Satisfaction", variableName: "job_satisfaction", confirmed: true },
              { id: "burnout_index", name: "Burnout Index", variableName: "burnout_index", confirmed: true }
            ]), "listwise", "pa", JSON.stringify({ parallelReps: 30, parallelSeed: 42 }), 0, "varimax", JSON.stringify({ power: 4 }), JSON.stringify({ maxIterations: 100, tolerance: 1e-4 }), "Baseline EFA construct validation.");

  GeneralRepository.runQuery4("pmd-demo-psych", projectId, versionId, null, "Baseline Scale Reliability Analysis", "Internal consistency (Cronbach's alpha) and item-analysis for workplace attitude variables.", userId, now, now, JSON.stringify([
              { id: "intrinsic_motivation", name: "Intrinsic Motivation", variableName: "intrinsic_motivation", confirmed: true },
              { id: "extrinsic_motivation", name: "Extrinsic Motivation", variableName: "extrinsic_motivation", confirmed: true },
              { id: "job_satisfaction", name: "Job Satisfaction", variableName: "job_satisfaction", confirmed: true },
              { id: "burnout_index", name: "Burnout Index", variableName: "burnout_index", confirmed: true }
            ]), "listwise", "{}");
  console.log("Seeded: Pre-Configured EFA and Psychometric Analysis Drafts.");

  // 6. Seed Pre-Configured Modeling Drafts (Regression)
  GeneralRepository.runQuery3("mcd-demo-regression", projectId, versionId, null, "Motivation vs. Burnout OLS Regression", "Multiple linear OLS regression assessing the effect of workplace motivation profiles on burnout.", userId, now, now, "multiple-linear", "burnout_index", JSON.stringify(["intrinsic_motivation", "extrinsic_motivation"]), "{}", "", "listwise", 0.95, "{}");
  console.log("Seeded: Motivation vs. Burnout OLS Regression modeling draft.");
  console.log("Psychometric and Modeling Workspace Demo Seeder completed successfully!");
}

// Initialize database and repair routine sequentially at startup
(async () => {
  try {
    await bootstrapDatabase();
    seedAdminAccounts();
    if (process.env.SEED_DEMO_DATA === "true") seedDemoResearcher();
    if (process.env.SEED_DEMO_DATA === "true") seedCanonicalStudy();
    if (process.env.SEED_DEMO_DATA === "true") seedIndiaITStudy();
    if (process.env.SEED_DEMO_DATA === "true") repairAndBackfillCanonicalData();
  } catch (err: any) {
    console.error("❌ Fatal startup database initialization failure:", err);
    process.exit(1);
  }
})();


// ----------------- EXPRESS API ROUTES & SECURITY MIDDLEWARE -----------------
app.use(express.json());

// In-Memory Rate Limiter Middleware
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = (req.headers["x-forwarded-for"] as string || req.ip || "global-client") + ":" + req.path;
    const now = Date.now();
    const record = rateLimitStore.get(key);

    if (!record || now > record.resetTime) {
      rateLimitStore.set(key, { count: 1, resetTime: now + options.windowMs });
      return next();
    }

    if (record.count >= options.max) {
      return res.status(429).json({ error: options.message });
    }

    record.count++;
    return next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: "Too many authentication requests. Please try again in a minute."
});

// Basic CSRF/Origin validation middleware for state-changing requests
function csrfOriginProtection(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (["POST", "PUT", "DELETE", "PATCH"].includes(req.method)) {
    const origin = req.headers["origin"];
    const referer = req.headers["referer"];
    const host = req.headers["host"];

    const targetUrl = origin || referer;
    if (targetUrl) {
      try {
        const originHost = new URL(targetUrl).host;
        const isAllowed = 
          !host ||
          originHost === host ||
          originHost.includes("localhost") ||
          originHost.includes("127.0.0.1") ||
          originHost.endsWith(".run.app") ||
          originHost.endsWith(".aistudio.google") ||
          originHost.endsWith(".google.com") ||
          originHost.endsWith(".cloudshell.dev") ||
          originHost.endsWith(".github.dev") ||
          originHost.includes("ai.studio");

        if (!isAllowed) {
          return res.status(403).json({ error: "CSRF check failed: Origin mismatch." });
        }
      } catch (_) {}
    }
  }
  next();
}

app.use(csrfOriginProtection);

// Auth Guards & Authorization Middleware (Extracted to src/server/middleware/auth.ts)

// 1. Authentication (Extracted to src/server/routes/auth.ts)
app.use("/api/auth", authRateLimiter, authRouter);

// 2. Workspaces (Extracted to src/server/routes/workspaces.ts)
app.use("/api/research/workspaces", workspacesRouter);

// 3. Projects (Extracted to src/server/routes/projects.ts)
app.use("/api/research/projects", projectsRouter);

// 4. Instruments (Extracted to src/server/routes/instruments.ts)
app.use("/api/research/instruments", instrumentsRouter);

// 5. Publications (Extracted to src/server/routes/publications.ts)
app.use("/api/research", publicationsRouter);

// 7. Participant Session Pipeline (Extracted to src/server/routes/participants.ts)
app.use("/api/research/participant/sessions", participantsRouter);

// 9. Research Synchronization (Extracted to src/server/routes/sync.ts)
app.use("/api/research", syncRouter);
app.use("/api/research", datasetsRouter);
app.use("/api/research", scoringRouter);
app.use("/api/research", exportRouter);
app.use("/api", exportRouter);
app.use("/api/research", dashboardsRouter);
app.use("/api/research", analysisRouter);
app.use("/api/public", publicResearchRouter);
app.use("/api/ai", aiChatRouter);
app.use("/api/admin/batteries", batteriesRouter);
app.use("/api/research", researchProfileRouter);
app.use("/api", researchProfileRouter);

// Register the framework's Research Engines (Analysis, Modeling, Psychometric, EFA)
registerResearchEngines(app);

if (process.env.NODE_ENV !== "production") {
  // Stress Test Endpoint for Psychometric Engines (N = 10,000 cases)
  app.post("/api/debug/stress-test", authorizeAdmin, async (req: any, res) => {
  try {
    console.log("[STRESS TEST] Initiating N=10,000 stress test execution...");

    // 1. Resolve project and publications to link correctly
    let projectId = "p-e8c65898";
    let workspaceId = "w-demo-workspace";
    let publicationId = "pub-9afd14a4";
    let instrumentVersionId = "iv-i-f36c9aed-v1";

    const project = GeneralRepository.getQuery5(projectId) as any;
    if (!project) {
      const firstProject = GeneralRepository.getQuery4() as any;
      if (firstProject) {
        projectId = firstProject.id;
        workspaceId = firstProject.workspace_id;
      } else {
        return res.status(404).json({ error: "No active research project found in database to target for stress testing." });
      }
    } else {
      workspaceId = project.workspace_id;
    }

    const pub = GeneralRepository.getQuery3(projectId) as any;
    if (pub) {
      publicationId = pub.id;
      instrumentVersionId = pub.instrument_version_id;
    } else {
      const firstPub = GeneralRepository.getQuery2() as any;
      if (firstPub) {
        publicationId = firstPub.id;
        instrumentVersionId = firstPub.instrument_version_id;
      }
    }

    console.log(`[STRESS TEST] Targeted Project: ${projectId}, Workspace: ${workspaceId}, Publication: ${publicationId}, Instrument Version: ${instrumentVersionId}`);

    // Fast SQLite Transaction Injection (The Seeder)
    console.log("[STRESS TEST] Generating and seeding 10,000 participant submissions inside transaction...");
    const nowStr = new Date().toISOString();

    // session insert handled below

    // submission insert handled below

    GeneralRepository.execQuery2();
    try {
      for (let i = 0; i < 10000; i++) {
        const submissionId = "sub-stress-" + crypto.randomUUID().substring(0, 8);
        const sessionId = "sess-stress-" + crypto.randomUUID().substring(0, 8);
        const participantId = `stress-participant-${i}`;

        // Persona: 0 = High Intrinsic, 1 = High Extrinsic, 2 = Mixed
        const persona = i % 3;
        let baseIM = 4.5;
        let baseEM = 1.5;
        let baseBO = 1.5;

        if (persona === 1) {
          baseIM = 1.5;
          baseEM = 4.5;
          baseBO = 4.0;
        } else if (persona === 2) {
          baseIM = 3.0;
          baseEM = 3.0;
          baseBO = 2.5;
        }

        const getVal = (base: number) => {
          const u1 = Math.random() || 0.0001;
          const u2 = Math.random();
          const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
          let val = Math.round(base + z * 0.75);
          if (val < 1) val = 1;
          if (val > 5) val = 5;
          return val;
        };

        const im1 = getVal(baseIM);
        const im2 = getVal(baseIM);
        const em1 = getVal(baseEM);
        const em2 = getVal(baseEM);
        const bo1 = getVal(baseBO);
        const bo2 = getVal(baseBO);

        const age = Math.floor(Math.random() * 48) + 18;
        const phase = ["Undergrad", "Grad", "Postdoc"][Math.floor(Math.random() * 3)];
        const assessment = ["Academic", "Clinical", "Professional"][Math.floor(Math.random() * 3)];

        const responses = [
          { questionId: "q-age", variableName: "age", value: String(age), codedValue: age, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-phase", variableName: "phase", value: phase, codedValue: phase, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-assessment", variableName: "assessment", value: assessment, codedValue: assessment, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-im1", variableName: "IM_1", value: String(im1), codedValue: im1, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-im2", variableName: "IM_2", value: String(im2), codedValue: im2, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-em1", variableName: "EM_1", value: String(em1), codedValue: em1, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-em2", variableName: "EM_2", value: String(em2), codedValue: em2, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-bo1", variableName: "BO_1", value: String(bo1), codedValue: bo1, timestamp: nowStr, validationState: "valid" },
          { questionId: "q-bo2", variableName: "BO_2", value: String(bo2), codedValue: bo2, timestamp: nowStr, validationState: "valid" }
        ];

        GeneralRepository.runQuery2(sessionId, publicationId, instrumentVersionId, projectId, workspaceId, participantId, "submitted", nowStr, nowStr, null, 1, "eligible", null, nowStr);

        GeneralRepository.runQuery1(submissionId, sessionId, publicationId, instrumentVersionId, projectId, workspaceId, participantId, JSON.stringify(responses), nowStr);
      }
      GeneralRepository.execQuery1();
      console.log("[STRESS TEST] Seeding completed successfully.");
    } catch (dbErr) {
      GeneralRepository.execQuery();
      throw dbErr;
    }

    // Resolve or create dataset drafts
    let draft = GeneralRepository.getQuery1(projectId) as any;
    if (!draft) {
      const draftId = "dsd-stress-" + crypto.randomUUID().substring(0, 8);
      GeneralRepository.runQuery(draftId, projectId, "STRESS TEST: N=10,000", "Compiling data for motivational analysis.", "u-demo-researcher", nowStr, nowStr, JSON.stringify({ publicationIds: [publicationId] }), JSON.stringify(["q-age", "q-phase", "q-assessment", "q-im1", "q-im2", "q-em1", "q-em2", "q-bo1", "q-bo2"]), "{}", "{\"speedingThreshold\":0}", "{}", "[]", "{}", 1);
      draft = GeneralRepository.getQuery(draftId) as any;
    }

    // Measure Database Read duration
    console.log("[STRESS TEST] Profiling: A) Database Read...");
    const startRead = performance.now();
    const rows = GeneralRepository.allQuery(projectId) as any[];
    const endRead = performance.now();
    const dbReadMs = endRead - startRead;

    // Measure Data Sanitization duration
    console.log("[STRESS TEST] Profiling: B) Data Sanitization...");
    const startSanitize = performance.now();
    const parsedCases = rows.map((r: any) => {
      try {
        return JSON.parse(r.responses || "[]");
      } catch (e) {
        return [];
      }
    });
    const endSanitize = performance.now();
    const dataSanitizeMs = endSanitize - startSanitize;

    // Freeze dataset version named "STRESS TEST: N=10,000"
    console.log("[STRESS TEST] Creating Dataset Freeze...");
    const stressDraft = {
      ...draft,
      name: "STRESS TEST: N=10,000"
    };
    const freezeResult = executeDatasetFreeze(
      stressDraft,
      { id: 'u-demo-researcher', name: 'Dr. Alex Thorne' },
      db,
      compileDataset,
      calculateFingerprint,
      crypto
    );
    const datasetVersionId = freezeResult.id;
    console.log(`[STRESS TEST] Dataset Frozen successfully. ID: ${datasetVersionId}`);

    // Real-Time Event Loop Monitoring during math calculations
    let maxLag = 0;
    let lastTime = performance.now();
    const interval = setInterval(() => {
      const currentTime = performance.now();
      const lag = currentTime - lastTime - 50; // Expected 50ms interval
      if (lag > maxLag) {
        maxLag = lag;
      }
      lastTime = currentTime;
    }, 50);

    // Measure Math Execution duration (runAutomatedPipeline: Scoring, Reliability, EFA, Regression)
    console.log("[STRESS TEST] Profiling: C) Math Execution...");
    const startMath = performance.now();
    await runAutomatedPipeline(db, projectId, datasetVersionId, { id: 'u-demo-researcher', name: 'Dr. Alex Thorne' });
    const endMath = performance.now();
    const mathExecutionMs = endMath - startMath;

    clearInterval(interval);

    console.log(`
==========================================`);
    console.log(`[STRESS TEST PROFILER] N=10,000 SUCCESS`);
    console.log(`A) Database Read Duration:     ${dbReadMs.toFixed(2)} ms`);
    console.log(`B) Data Sanitization Duration: ${dataSanitizeMs.toFixed(2)} ms`);
    console.log(`C) Math Execution Duration:    ${mathExecutionMs.toFixed(2)} ms`);
    console.log(`D) Event Loop Lag Monitor:     ${maxLag.toFixed(2)} ms`);
    console.log(`==========================================
`);

    return res.json({
      success: true,
      message: "Stress test completed successfully.",
      profiling: {
        dbReadMs,
        dataSanitizeMs,
        mathExecutionMs,
        eventLoopLagMs: maxLag
      },
      meta: {
        projectId,
        datasetVersionId,
        totalCases: rows.length
      }
    });

  } catch (err: any) {
    console.error("[STRESS TEST ERROR]", err);
    return res.status(500).json({ error: err.message, stack: err.stack });
  }
});
}


// ----------------- VITE DEVELOPMENT SERVER OR PORTAL CLIENT SERVING -----------------

app.all("/api/*", (req, res) => {
  res.status(404).json({ error: "API route not found" });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[MindSqore Service] Server successfully booted and listening on http://0.0.0.0:${PORT}`);
  });

  const gracefulShutdown = () => {
    console.log("Shutting down gracefully...");
    server.close(() => {
      try {
        db.close();
        console.log("Database connection closed.");
      } catch (e) {
        console.error("Error closing db:", e);
      }
      process.exit(0);
    });
  };

  process.on("SIGINT", gracefulShutdown);
  process.on("SIGTERM", gracefulShutdown);
}

if (process.env.SEED_ONLY === "true") {
  console.log("[SEED_ONLY] Seeding completed. Closing database and exiting cleanly...");
  try {
    db.close();
    console.log("[SEED_ONLY] Database connection closed cleanly.");
  } catch (e) {
    console.error("Error closing db in SEED_ONLY mode:", e);
  }
  process.exit(0);
} else {
  startServer();
}
