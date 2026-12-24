// For the import tool's two addresses (/admin/api/...). The admin page itself left this site on 24 Dec: see worker.ts.
// Cloudflare Access sits in front of /admin and signs every request it lets through.
// We check that signature here too (header Cf-Access-Jwt-Assertion, RS256, issuer = the team domain, audience =
// the Access app's AUD tag), so a request that skipped Access gets a 404. Until ACCESS_TEAM_DOMAIN and ACCESS_AUD
// are set, they stay closed. Optional ADMIN_EMAILS (comma list) narrows it further.

export type AdminEnv = { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string; ADMIN_EMAILS?: string };
let certCache: { at: number; keys: any[] } | null = null;

function b64url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** Returns the signed-in admin's email (or service-token client id), or null. */
export async function adminIdentity(req: Request, env: AdminEnv): Promise<string | null> {
  const team = env.ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!team || !env.ACCESS_AUD) return null;
  const jwt = req.headers.get("cf-access-jwt-assertion");
  if (!jwt) return null;
  const [h, p, sig] = jwt.split(".");
  if (!h || !p || !sig) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64url(h)));
    const payload = JSON.parse(new TextDecoder().decode(b64url(p)));
    if (header.alg !== "RS256") return null;
    const now = Math.floor(Date.now() / 1000);
    if (payload.iss !== `https://${team}`) return null;
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!aud.includes(env.ACCESS_AUD)) return null;
    if (typeof payload.exp !== "number" || payload.exp < now) return null;
    if (typeof payload.nbf === "number" && payload.nbf > now + 60) return null;
    if (!certCache || Date.now() - certCache.at > 3600_000) {
      const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
      certCache = { at: Date.now(), keys: ((await r.json()) as any).keys ?? [] };
    }
    const jwk = certCache.keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(sig), new TextEncoder().encode(`${h}.${p}`));
    if (!ok) return null;
    const who = String(payload.email ?? payload.common_name ?? "");
    if (!who) return null;
    const allow = (env.ADMIN_EMAILS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (allow.length && payload.email && !allow.includes(String(payload.email).toLowerCase())) return null;
    return who;
  } catch { return null; }
}
