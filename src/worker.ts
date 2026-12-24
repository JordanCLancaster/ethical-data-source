// The Worker's own file: the site (index.ts), and the door Jordan's own back end uses for its Ethical Data tab
// (backend.propertymgmtbot.com, 24 Dec 2026). Only a Worker on the same Cloudflare account whose settings name this entrypoint
// can call it; no web address leads to it. That back end checks the sign-in and passes the email on, and it is checked here again.
import { WorkerEntrypoint } from "cloudflare:workers";
import site, { adminDo, adminView, type Env } from "./index";

export default site;
const allowed = (env: Env, who: unknown) => typeof who === "string" && !!who && (env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((x) => x.trim()).includes(who.toLowerCase());
const NO = { ok: false as const, error: "This sign-in isn't on the site's admin list." };
export class AdminDesk extends WorkerEntrypoint<Env> {
  async view(who: string) {
    if (!allowed(this.env, who)) return NO;
    return { ok: true as const, ...(await adminView(this.env)) };
  }
  async act(who: string, form: Record<string, string>) {
    if (!allowed(this.env, who)) return { ok: false, msg: NO.error };
    return adminDo(this.env, who, form);
  }
}
