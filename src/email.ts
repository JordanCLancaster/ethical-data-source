// Ethical Data Source - provider-agnostic email module (decided 19 Dec: don't lock in a provider).
// Every email the site sends goes through sendEmail(). Switching provider = change EMAIL_PROVIDER.
// Optional EMAIL_FALLBACK takes over if the main provider fails.
// NOTE: adapter request formats must be checked against each provider's current docs when wiring.

export type EmailKind = "followup_link" | "lost_code_link" | "answer_ready" | "account_link";

export interface OutgoingEmail {
  to: string;            // decrypted in memory only, never logged
  kind: EmailKind;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailAdapter {
  name: string;
  send(msg: OutgoingEmail, env: Env): Promise<void>;
}

export interface Env {
  EMAIL_PROVIDER: string;      // e.g. "resend" | "postmark" | "cloudflare" | "ses"
  EMAIL_FALLBACK?: string;
  EMAIL_FROM: string;          // e.g. "Ethical Data Source <no-reply@ethicaldatasource.com>"
  EMAIL_API_KEY?: string;      // from Secrets Store, per provider
  EMAIL_FALLBACK_API_KEY?: string;
  SEND_EMAIL?: unknown;        // Cloudflare email binding, if used
}

const adapters: Record<string, EmailAdapter> = {};
export function registerAdapter(a: EmailAdapter) { adapters[a.name] = a; }

export async function sendEmail(msg: OutgoingEmail, env: Env): Promise<{ provider: string }> {
  const order = [env.EMAIL_PROVIDER, env.EMAIL_FALLBACK].filter(Boolean) as string[];
  let lastErr: unknown;
  for (const name of order) {
    const a = adapters[name];
    if (!a) { lastErr = new Error(`No adapter registered for ${name}`); continue; }
    try { await a.send(msg, env); return { provider: name }; }
    catch (e) { lastErr = e; }   // log provider + kind only, never the address
  }
  throw lastErr ?? new Error("No email provider configured");
}

// Adapters live in src/email-adapters/<provider>.ts and call registerAdapter().
