import type { FactorKeyBinding } from "./account-totp";

const TTL = 5 * 60_000;
const ATTEMPT_WINDOW = 15 * 60_000;
const hex = (b: Uint8Array) => Array.from(b, v => v.toString(16).padStart(2, "0")).join("");
const fromHex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], x => parseInt(x, 16));
const text = new TextEncoder();
const hash = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", text.encode(s))));
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));

export const FACTOR_FLOW_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS account_factor_challenges (
    token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
    factor_id TEXT NOT NULL, verified_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0, reset_verifier TEXT); `,
  "CREATE INDEX IF NOT EXISTS factor_challenge_expiry ON account_factor_challenges(expires_at)",
  `CREATE TABLE IF NOT EXISTS account_factor_budget (
    account_id TEXT PRIMARY KEY REFERENCES accounts(account_id) ON DELETE CASCADE,
    window INTEGER NOT NULL, attempts INTEGER NOT NULL)`,
];

export function factorKey(raw?: string): FactorKeyBinding | null {
  if (!raw || !/^[a-f\d]{64}$/i.test(raw)) return null;
  const bytes = fromHex(raw);
  const key = crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  bytes.fill(0);
  return {
    async seal(data, context) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: context }, await key, data);
      return "v1:" + hex(iv) + ":" + hex(new Uint8Array(ct));
    },
    async open(value, context) {
      const [version, nonce, ct, extra] = value.split(":");
      if (version !== "v1" || extra !== undefined || !/^[a-f0-9]{24}$/.test(nonce ?? "") || !/^[a-f0-9]{72}$/.test(ct ?? "")) throw Error("Invalid authenticator record");
      return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromHex(nonce), additionalData: context }, await key, fromHex(ct)));
    },
  };
}
export const activeFactor = async (db: D1Database, account: string) =>
  (await db.prepare("SELECT id FROM account_totp WHERE account_id=? AND state='active'").bind(account).first<{ id: string }>())?.id ?? null;

export async function startFactorChallenge(db: D1Database, account: string, factor: string, verifiedAt: number, resetVerifier: string | null) {
  const raw = token();
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM account_factor_challenges WHERE expires_at<=?").bind(now),
    db.prepare(`INSERT INTO account_factor_challenges (token_hash,account_id,factor_id,verified_at,expires_at,reset_verifier)
      VALUES (?,?,?,?,?,?)`).bind(await hash(raw), account, factor, verifiedAt, now + TTL, resetVerifier),
  ]);
  return raw;
}
export type FactorChallenge = { token_hash: string; account_id: string; factor_id: string; verified_at: number; reset_verifier: string | null };
export async function debitFactorChallenge(db: D1Database, raw: string, now = Date.now()) {
  if (!/^[a-f0-9]{64}$/.test(raw)) return null;
  const row = await db.prepare(`UPDATE account_factor_challenges SET attempts=attempts+1
    WHERE token_hash=? AND expires_at>? AND attempts<5
    AND EXISTS(SELECT 1 FROM account_totp WHERE account_id=account_factor_challenges.account_id
      AND id=account_factor_challenges.factor_id AND state='active')
    AND NOT EXISTS(SELECT 1 FROM account_credentials WHERE account_id=account_factor_challenges.account_id
      AND changed_at>account_factor_challenges.verified_at)
    RETURNING token_hash,account_id,factor_id,verified_at,reset_verifier`)
    .bind(await hash(raw), now).first<FactorChallenge>();
  if (!row) return null;
  return await debitFactorBudget(db, row.account_id, now) ? row : null;
}
export async function debitFactorBudget(db: D1Database, account: string, now = Date.now()) {
  const window = Math.floor(now / ATTEMPT_WINDOW);
  const allowed = await db.prepare(`INSERT INTO account_factor_budget(account_id,window,attempts) VALUES (?,?,1)
    ON CONFLICT(account_id) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN attempts+1 ELSE 1 END,
      window=excluded.window WHERE window<>excluded.window OR attempts<8 RETURNING account_id`)
    .bind(account, window).first();
  return !!allowed;
}
export async function claimFactorChallenge(db: D1Database, row: FactorChallenge, now = Date.now()) {
  return !!await db.prepare(`DELETE FROM account_factor_challenges WHERE token_hash=? AND expires_at>?
    AND EXISTS(SELECT 1 FROM account_totp WHERE account_id=account_factor_challenges.account_id
      AND id=account_factor_challenges.factor_id AND state='active')
    AND NOT EXISTS(SELECT 1 FROM account_credentials WHERE account_id=account_factor_challenges.account_id
      AND changed_at>account_factor_challenges.verified_at)
    RETURNING token_hash`).bind(row.token_hash, now).first();
}
