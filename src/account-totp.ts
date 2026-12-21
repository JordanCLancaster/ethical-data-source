import { Secret, TOTP } from "otpauth";

type Query = { bind(...values: unknown[]): Query; first<T>(): Promise<T | null> };
type Database = { prepare(query: string): Query };
type Mode = "pending" | "active";
type Factor = { id: string; ciphertext: string; last_counter: number };
/** Production must provide an authenticated-encryption binding with a dedicated, versioned
 * key. Bind the supplied context as AEAD additional authenticated data; never use plaintext. */
export type FactorKeyBinding = {
  seal(plaintext: Uint8Array, context: Uint8Array): Promise<string>;
  open(ciphertext: string, context: Uint8Array): Promise<Uint8Array>;
};

export const FACTOR_SCHEMA = `
CREATE TABLE IF NOT EXISTS account_totp (
  account_id TEXT PRIMARY KEY REFERENCES accounts(account_id) ON DELETE CASCADE,
  id TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL CHECK(state IN ('pending','active')),
  enrollment_binding TEXT,
  ciphertext TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts_left INTEGER NOT NULL CHECK(attempts_left >= 0),
  last_counter INTEGER NOT NULL DEFAULT -1,
  recovery_json TEXT NOT NULL DEFAULT '[]'
);`;

const TTL = 10 * 60 * 1000;
const te = new TextEncoder();
const random = (count: number) => hex(crypto.getRandomValues(new Uint8Array(count)));
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
const normalizeRecovery = (s: string) => /^\s*(?:[0-9a-f]{8}-){3}[0-9a-f]{8}\s*$/i.test(s)
  ? s.trim().replace(/-/g, "").toLowerCase() : null;
const context = (account: string, id: string) => te.encode(JSON.stringify(["account-totp/v1", account, id]));
async function recoveryDigest(account: string, id: string, code: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", te.encode(
    JSON.stringify(["account-totp-recovery/v1", account, id, code])
  ))));
}

export function accountTotp(db: Database, key: FactorKeyBinding, now = Date.now) {
  if (typeof key?.seal !== "function" || typeof key?.open !== "function") {
    throw new Error("Authenticator encryption binding unavailable");
  }
  const sql = (q: string, ...args: unknown[]) => db.prepare(q).bind(...args);
  const active = (account: string) => sql(
    "SELECT id,ciphertext,last_counter FROM account_totp WHERE account_id=? AND state='active'", account
  ).first<Factor>();
  const fromSeed = (seed: Uint8Array, label: string) =>
    new TOTP({ issuer: "Ed's Ethical Data Source", label, secret: new Secret({ buffer: Uint8Array.from(seed).buffer }) });

  async function matchedCounter(account: string, row: Factor, input: string, at: number) {
    if (!/^\d{6}$/.test(input)) return null;
    const value = await key.open(row.ciphertext, context(account, row.id));
    try {
      const totp = fromSeed(value, account);
      const delta = totp.validate({ token: input, timestamp: at, window: 1 });
      return delta === null ? null : totp.counter({ timestamp: at }) + delta;
    } finally { value.fill(0); }
  }

  return {
    // Inputs are server-derived: recent step-up session binding, internal account ID,
    // and a user-visible account label. The URI belongs only on a no-store enrollment response.
    async begin(account: string, sessionBinding: string, label: string) {
      if (!account || !sessionBinding || !label) throw new Error("Missing enrollment context");
      const id = random(16);
      const seed = crypto.getRandomValues(new Uint8Array(20));
      try {
        const ciphertext = await key.seal(seed, context(account, id));
        const expiresAt = now() + TTL;
        const row = await sql(`INSERT INTO account_totp
          (account_id,id,state,enrollment_binding,ciphertext,expires_at,attempts_left)
          VALUES (?,?,'pending',?,?,?,5)
          ON CONFLICT(account_id) DO UPDATE SET id=excluded.id,
            enrollment_binding=excluded.enrollment_binding,ciphertext=excluded.ciphertext,
            expires_at=excluded.expires_at,attempts_left=excluded.attempts_left
          WHERE account_totp.state='pending' AND account_totp.expires_at<=?
          RETURNING id`, account, id, sessionBinding, ciphertext, expiresAt, expiresAt - TTL).first<{ id: string }>();
        return row ? { id, uri: fromSeed(seed, label).toString(), expiresAt } : null;
      } finally { seed.fill(0); }
    },
    async abort(account: string, sessionBinding: string, id: string) {
      return !!await sql(`DELETE FROM account_totp WHERE account_id=? AND state='pending'
        AND id=? AND enrollment_binding=? RETURNING id`, account, id, sessionBinding).first();
    },
    async confirm(account: string, sessionBinding: string, id: string, input: string) {
      const row = await sql(`UPDATE account_totp SET attempts_left=attempts_left-1
        WHERE account_id=? AND state='pending' AND id=? AND enrollment_binding=?
          AND expires_at>? AND attempts_left>0 RETURNING id,ciphertext,last_counter`,
      account, id, sessionBinding, now()).first<Factor>();
      if (!row) return null;
      const counter = await matchedCounter(account, row, input, now());
      if (counter === null) return null;
      const plain = Array.from({ length: 8 }, () => random(16));
      const digests = await Promise.all(plain.map(code => recoveryDigest(account, id, code)));
      const changed = await sql(`UPDATE account_totp SET state='active', enrollment_binding=NULL,
        expires_at=0, attempts_left=0, last_counter=?, recovery_json=?
        WHERE account_id=? AND state='pending' AND id=? AND enrollment_binding=?
          AND expires_at>? RETURNING id`, counter, JSON.stringify(digests),
      account, id, sessionBinding, now()).first();
      return changed ? { recoveryCodes: plain.map(code => code.match(/.{8}/g)!.join("-")) } : null;
    },
    async state(account: string): Promise<Mode | null> {
      const row = await sql(`SELECT state FROM account_totp WHERE account_id=? AND
        (state='active' OR expires_at>?)`, account, now()).first<{ state: Mode }>();
      return row?.state ?? null;
    },
    // Calling endpoint must first debit a bounded, account-bound pre-auth challenge
    // and apply account/IP rate limits. A true result isn't itself a session.
    async authenticator(account: string, input: string) {
      const row = await active(account);
      if (!row) return false;
      const counter = await matchedCounter(account, row, input, now());
      if (counter === null || counter <= row.last_counter) return false;
      return !!await sql(`UPDATE account_totp SET last_counter=? WHERE account_id=?
        AND state='active' AND id=? AND last_counter<? RETURNING id`, counter,
      account, row.id, counter).first();
    },
    async recovery(account: string, displayedCode: string) {
      const normalized = normalizeRecovery(displayedCode);
      if (!normalized) return false;
      const row = await active(account);
      if (!row) return false;
      const digest = await recoveryDigest(account, row.id, normalized);
      // SQLite atomic compare-and-delete: only one claimant gets a returned row.
      return !!await sql(`UPDATE account_totp SET recovery_json=json_remove(recovery_json,
        (SELECT '$['||key||']' FROM json_each(recovery_json) WHERE value=?))
        WHERE account_id=? AND id=? AND state='active'
          AND EXISTS(SELECT 1 FROM json_each(recovery_json) WHERE value=?) RETURNING id`,
      digest, account, row.id, digest).first();
    },
  };
}
