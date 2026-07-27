import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";
import path from "path";

let firestoreAdmin: ReturnType<typeof getFirestore> | null = null;
let isTemporarilyDisabled = false;

/**
 * Detect whether valid Google Cloud credentials are explicitly available
 * before calling initializeApp() / getFirestore(), preventing lazy ADC probing crashes.
 */
function hasValidAdminCredentials(): { valid: boolean; credential?: any; source?: string } {
  // 1. Explicit GOOGLE_APPLICATION_CREDENTIALS file path
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    const filePath = path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS);
    if (fs.existsSync(filePath)) {
      try {
        const keyFile = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (keyFile.private_key && keyFile.client_email) {
          return { valid: true, credential: cert(keyFile), source: `GOOGLE_APPLICATION_CREDENTIALS (${filePath})` };
        }
      } catch (e) {
        return { valid: true, source: `GOOGLE_APPLICATION_CREDENTIALS (${filePath})` };
      }
    } else {
      console.warn(`[Firebase Admin] GOOGLE_APPLICATION_CREDENTIALS environment variable points to non-existent file: ${filePath}`);
    }
  }

  // 2. Service account key JSON stored in environment variables
  const jsonEnvVars = [
    "GOOGLE_APPLICATION_CREDENTIALS_JSON",
    "FIREBASE_SERVICE_ACCOUNT_KEY",
    "FIREBASE_SERVICE_ACCOUNT",
    "GCP_SERVICE_ACCOUNT_KEY"
  ];
  for (const envVar of jsonEnvVars) {
    if (process.env[envVar]) {
      try {
        const keyObj = JSON.parse(process.env[envVar]!);
        if (keyObj.private_key && keyObj.client_email) {
          return { valid: true, credential: cert(keyObj), source: `Environment Variable (${envVar})` };
        }
      } catch (e) {
        console.warn(`[Firebase Admin] Invalid JSON in ${envVar}`);
      }
    }
  }

  // 3. Local service account key files in working directory
  const candidateFiles = ["service-account.json", "firebase-service-account.json", "gcp-key.json", "key.json"];
  for (const fileName of candidateFiles) {
    const filePath = path.resolve(process.cwd(), fileName);
    if (fs.existsSync(filePath)) {
      try {
        const keyObj = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (keyObj.private_key && keyObj.client_email) {
          return { valid: true, credential: cert(keyObj), source: `Local File (${fileName})` };
        }
      } catch (e) {}
    }
  }

  return { valid: false };
}

try {
  const configPath = path.resolve(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const credCheck = hasValidAdminCredentials();
    if (credCheck.valid) {
      const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      if (!getApps().length) {
        initializeApp({
          projectId: config.projectId,
          ...(credCheck.credential ? { credential: credCheck.credential } : {})
        });
      }
      const app = getApps()[0];
      firestoreAdmin = config.firestoreDatabaseId 
        ? getFirestore(app, config.firestoreDatabaseId)
        : getFirestore(app);
      console.log(`[Firebase Admin] Firestore connected to project: ${config.projectId} via ${credCheck.source}`);
    } else {
      console.log("[Firebase Admin] No Google Cloud Admin service account credentials found. Skipping Firebase Admin initialization; running in local DB mode.");
      firestoreAdmin = null;
    }
  }
} catch (e: any) {
  console.warn("[Firebase Admin] Firestore setup error:", e.message);
  isTemporarilyDisabled = true;
  firestoreAdmin = null;
}

function logFirestoreNotice(opName: string, errMessage: string) {
  if (errMessage.includes("PERMISSION_DENIED") || errMessage.includes("Could not load the default credentials") || errMessage.includes("7") || errMessage.includes("unauthenticated")) {
    console.info(`[ServerFirestore] ${opName} optional sync skipped (Admin permissions omitted)`);
    isTemporarilyDisabled = true; // Avoid subsequent hangs
  } else {
    console.warn(`[ServerFirestore] ${opName} error:`, errMessage);
  }
}

export const ServerFirestore = {
  /**
   * Upsert user profile to Firestore
   */
  async saveUserProfile(userId: string, data: Record<string, any>): Promise<void> {
    if (!firestoreAdmin || !userId || isTemporarilyDisabled) return;
    try {
      const userRef = firestoreAdmin.collection("users").doc(userId);
      await userRef.set({
        ...data,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (e: any) {
      logFirestoreNotice("saveUserProfile", e.message || String(e));
    }
  },

  /**
   * Retrieve user profile from Firestore
   */
  async getUserProfile(userId: string): Promise<Record<string, any> | null> {
    if (!firestoreAdmin || !userId || isTemporarilyDisabled) return null;
    try {
      const doc = await firestoreAdmin.collection("users").doc(userId).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    } catch (e: any) {
      logFirestoreNotice("getUserProfile", e.message || String(e));
      return null;
    }
  },

  /**
   * Log an activity record for a user in Firestore
   */
  async logActivity(userId: string, type: string, title: string, description?: string, metadata?: Record<string, any>): Promise<void> {
    if (!firestoreAdmin || !userId || isTemporarilyDisabled) return;
    try {
      await firestoreAdmin.collection("user_activities").add({
        userId,
        type,
        title,
        description: description || "",
        metadata: metadata || {},
        timestamp: new Date().toISOString()
      });
    } catch (e: any) {
      logFirestoreNotice("logActivity", e.message || String(e));
    }
  },

  /**
   * Query user activities sorted by timestamp
   */
  async getUserActivities(userId: string, limitCount = 50): Promise<any[]> {
    if (!firestoreAdmin || !userId || isTemporarilyDisabled) return [];
    try {
      const snapshot = await firestoreAdmin
        .collection("user_activities")
        .where("userId", "==", userId)
        .orderBy("timestamp", "desc")
        .limit(limitCount)
        .get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e: any) {
      logFirestoreNotice("getUserActivities", e.message || String(e));
      return [];
    }
  },

  /**
   * Save a user response
   */
  async saveResponse(userId: string, responseData: Record<string, any>): Promise<void> {
    if (!firestoreAdmin || !userId || isTemporarilyDisabled) return;
    try {
      await firestoreAdmin.collection("responses").add({
        userId,
        ...responseData,
        createdAt: new Date().toISOString()
      });
    } catch (e: any) {
      logFirestoreNotice("saveResponse", e.message || String(e));
    }
  }
};
