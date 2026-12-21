import { pbkdf2, timingSafeEqual } from "node:crypto";

const ROUNDS = 600_000;
const KEY_BYTES = 32;
const SALT_BYTES = 16;
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => [...bytes].map(n => n.toString(16).padStart(2, "0")).join("");
const bytes = (s: string) => Uint8Array.from(s.match(/../g) ?? [], v => parseInt(v,16));

export function validPassword(password: string): boolean {
  return password.length >= 15 && password.length <= 256 && encoder.encode(password).length <= 1024;
}
function derive(password: string, salt: Uint8Array): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    pbkdf2(password, salt, ROUNDS, KEY_BYTES, "sha256", (e, key) => e ? reject(e) : resolve(key));
  });
}
export async function protectPassword(password: string): Promise<string> {
  if (!validPassword(password)) throw new Error("Invalid password length");
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  return `pbkdf2-sha256:${ROUNDS}:${hex(salt)}:${hex(await derive(password,salt))}`;
}
export async function verifyPassword(password: string, record: string | null): Promise<boolean> {
  if (!validPassword(password)) return false;
  // Perform the same work when the account has no password, without accepting a dummy match.
  const match = record?.match(/^pbkdf2-sha256:600000:([a-f0-9]{32}):([a-f0-9]{64})$/);
  const result = await derive(password, match ? bytes(match[1]) : new Uint8Array(SALT_BYTES));
  return timingSafeEqual(result, match ? bytes(match[2]) : new Uint8Array(KEY_BYTES)) && !!match;
}
