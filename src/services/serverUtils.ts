import crypto from "node:crypto";

// Helper Hashing function
export function hashPassword(password: string): string {
  // If already hashed client-side, it's a 64 hex char string. If plaintext, hash it.
  if (/^[a-f0-9]{64}$/i.test(password)) {
    return password;
  }
  return crypto.createHash("sha256").update(password + "mindsquoresalt2026").digest("hex");
}

// State Synchronization for Researcher
export const safeParse = (str: any, fallback: any = null) => {
  if (str === null || str === undefined) return fallback;
  if (typeof str === "object") return str;
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
};

// Abramowitz and Stegun approximation for cumulative normal distribution and Student's t distribution
export function tToP(t: number, df: number): number {
  t = Math.abs(t);
  if (df <= 0) return 1.0;
  if (df > 100) {
    const x = t;
    const p = 0.2316419;
    const b1 = 0.319381530;
    const b2 = -0.356563782;
    const b3 = 1.781477937;
    const b4 = -1.821255978;
    const b5 = 1.330274429;
    const k = 1 / (1 + p * x);
    const cdf = 1 - (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-x * x / 2) * (b1 * k + b2 * k*k + b3 * k**3 + b4 * k**4 + b5 * k**5);
    return Math.max(0, Math.min(1, 2 * (1 - cdf)));
  }
  
  const theta = Math.atan(t / Math.sqrt(df));
  let p = 0;
  if (df === 1) {
    p = 1 - (2 / Math.PI) * theta;
  } else if (df === 2) {
    p = 1 - t / Math.sqrt(2 + t*t);
  } else {
    const a = 1 / (df - 0.5);
    const z = t * Math.sqrt(a * Math.log(1 + t*t / df));
    const x = Math.abs(z);
    const pCoeff = 0.2316419;
    const b1 = 0.319381530;
    const b2 = -0.356563782;
    const b3 = 1.781477937;
    const b4 = -1.821255978;
    const b5 = 1.330274429;
    const k = 1 / (1 + pCoeff * x);
    const cdf = 1 - (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-x * x / 2) * (b1 * k + b2 * k*k + b3 * k**3 + b4 * k**4 + b5 * k**5);
    p = 2 * (1 - cdf);
  }
  return Math.max(0, Math.min(1, p));
}

// Helper to calculate a fingerprint/hash of compiled cases
export function calculateFingerprint(cases: any[]): string {
  const serialized = JSON.stringify(cases.map(c => ({ id: c.submissionId, vals: c.values })));
  let hash = 0;
  for (let i = 0; i < serialized.length; i++) {
    const chr = serialized.charCodeAt(i);
    hash = ((hash << 5) - hash) + chr;
    hash |= 0; // Convert to 32bit integer
  }
  return "fp-" + Math.abs(hash).toString(16);
}
