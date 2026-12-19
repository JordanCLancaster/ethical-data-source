// Resend adapter (chosen 19 Dec). API checked against resend.com/docs/api-reference/emails/send-email:
// POST https://api.resend.com/emails, Authorization: Bearer <key>, JSON {from, to, subject, text, html}.
// The key is a Worker secret (EMAIL_API_KEY), never in the repo. The address is never logged.
import { registerAdapter, type OutgoingEmail, type Env } from "../email";

registerAdapter({
  name: "resend",
  async send(msg: OutgoingEmail, env: Env) {
    if (!env.EMAIL_API_KEY) throw new Error("resend: EMAIL_API_KEY secret not set");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.EMAIL_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [msg.to], subject: msg.subject, text: msg.text, ...(msg.html ? { html: msg.html } : {}) }),
    });
    if (!res.ok) throw new Error(`resend: HTTP ${res.status} for ${msg.kind}`); // status + kind only
  },
});
