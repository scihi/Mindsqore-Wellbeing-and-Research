import { DatabaseAdapter } from "../db/adapter.ts";
import crypto from "node:crypto";

export const SessionsRepository = {
  initTable: () => {
    try {
      DatabaseAdapter.run(`
        CREATE TABLE IF NOT EXISTS auth_sessions (
          id TEXT PRIMARY KEY,
          token_hash TEXT NOT NULL,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL,
          expires_at TEXT NOT NULL
        )
      `);
    } catch (e) {
      console.error("Failed to initialize auth_sessions table:", e);
    }
  },

  createSession: (userId: string): string => {
    SessionsRepository.initTable();
    const sessionId = "sess-" + crypto.randomUUID().substring(0, 8);
    const rawToken = crypto.randomUUID() + "-" + crypto.randomBytes(16).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    DatabaseAdapter.run(
      "INSERT INTO auth_sessions (id, token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
      sessionId,
      tokenHash,
      userId,
      now.toISOString(),
      expiresAt
    );

    return rawToken;
  },

  verifySession: (rawToken: string): string | null => {
    SessionsRepository.initTable();
    if (!rawToken) return null;

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const session = DatabaseAdapter.get(
      "SELECT user_id, expires_at FROM auth_sessions WHERE token_hash = ?",
      tokenHash
    ) as { user_id: string; expires_at: string } | undefined;

    if (!session) return null;

    if (new Date(session.expires_at).getTime() < Date.now()) {
      DatabaseAdapter.run("DELETE FROM auth_sessions WHERE token_hash = ?", tokenHash);
      return null;
    }

    return session.user_id;
  }
};
