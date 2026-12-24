// Which AI app sent someone here (Jordan, 22 Dec: "tag all potential connectors, cards").
// Each app has its own connector address (/mcp/claude, /mcp/chatgpt, /mcp/grok ...), so the tag doesn't depend on the app
// naming itself; ChatGPT often drops the session that carries its name. The plain /mcp address still works and makes a best guess.
// The tag rides on our links as ?via=claude, shows on the form with a way to remove it, and is saved with the report.
// It is good for counting, not proof: anyone can type a different tag into a link.
export const VIA: Record<string, string> = {
  claude: "Claude", chatgpt: "ChatGPT", grok: "Grok", gemini: "Gemini", copilot: "Copilot", perplexity: "Perplexity", mistral: "Mistral", "ai-app": "an AI app",
};
export const viaOf = (v: unknown): string => { const s = String(v ?? ""); return Object.hasOwn(VIA, s) ? s : ""; };

// Reports that came through the Grok marketplace listing (Grok, Grok Bot and Cursor all use /mcp/grok) are for our own public
// counts only: never sold, never shared with researchers, never used to train AI (Jordan, 24 Dec; Cursor Marketplace
// Publisher Terms 4.7(d) and 6.3). The mark is saved with the report. It rides on the app tag, so it can't cover someone who
// takes the tag off.
const OWN_USE_ONLY = new Set(["grok"]);
export const dataLimits = (via: unknown): "own-use-only" | undefined => OWN_USE_ONLY.has(viaOf(via)) ? "own-use-only" : undefined;
/** Any export of report-level data must use this condition: the person opted in, and nothing limits the report. */
export const SHAREABLE_SQL = "json_extract(extra_json,'$.research_ok')=1 AND json_extract(extra_json,'$.limits') IS NULL";
/** The optional "share with researchers" box isn't offered where we wouldn't share the report anyway. */
export const dropResearchBox = (html: string): string => html.replace(/<div class="chk"><input type="checkbox" id="research_ok"[^]*?<\/div>/g, "");

const HINTS: [RegExp, string][] = [[/claude|anthropic/i, "claude"], [/openai|chatgpt|codex/i, "chatgpt"], [/grok|\bxai\b/i, "grok"], [/gemini/i, "gemini"], [/copilot/i, "copilot"], [/perplexity/i, "perplexity"], [/mistral/i, "mistral"]];
/** The app behind a connector call: its own address first, then what the request says about itself. */
export function viaFromCall(path: string, userAgent: string, meta: unknown): string {
  const own = viaOf(path.split("/")[2]); if (own) return own;
  if (meta && typeof meta === "object" && Object.keys(meta).some((k) => k.startsWith("openai/"))) return "chatgpt";
  return HINTS.find(([re]) => re.test(userAgent))?.[1] ?? "ai-app";
}

/** Add the tag to one of our own links. */
export function withVia(url: string, via: string): string {
  if (!via) return url;
  const [rest, hash] = url.split("#"), [base, query] = rest.split("?");
  const kept = (query ?? "").split("&").filter((x) => x && !x.startsWith("via="));
  return `${base}?${[...kept, `via=${via}`].join("&")}${hash === undefined ? "" : `#${hash}`}`;
}

// Keep attribution visible and editable even after a report form is redisplayed
// from a POST (for example, when switching topics or correcting an answer).
// Unchecking the box omits the field without reloading or discarding a draft.
export const viaField = (value: string) => {
  const via = viaOf(value);
  return via ? `<label class="small via-note" style="grid-column:1/-1"><input type="checkbox" name="via" value="${via}" checked> Include the app name (${VIA[via]}) with this report to help us count where reports come from. Uncheck to leave it out.</label>` : "";
};
/** Carry the tag through the pages between an AI app and a sent report: our topic, guide and report links, and the forms. */
export async function viaPage(req: Request, res: Response): Promise<Response> {
  const url = new URL(req.url);
  // The search form carries this optional tag to matching-topic links; actual
  // report POSTs must take their choice from the submitted checkbox, not the URL.
  if (req.method !== "GET" && !(req.method === "POST" && url.pathname === "/report/search")) return res;
  const via = viaOf(url.searchParams.get("via"));
  if (!via) return res;
  const to = res.headers.get("location");
  if (to && /^\/(t|report|guides)(\/|\?|#|$)/.test(to)) { const h = new Headers(res.headers); h.set("location", withVia(to, via)); return new Response(null, { status: res.status, headers: h }); }
  if (!(res.headers.get("content-type") ?? "").includes("text/html")) return res;
  const html = (await res.text())
    .replace(/href="(\/(?:t|report|guides)(?=[\/?#"])[^"]*)"/g, (_m, u: string) => `href="${withVia(u.replace(/&amp;/g, "&"), via).replace(/&/g, "&amp;")}"`)
    .replace(/(<form method="post" action=")(\/report\/search)(?=")/g, (_m, prefix, action) => prefix + withVia(action, via))
    .replace(/<form method="post" action="\/(?:report|t\/[^"]*)"[^>]*>/g, (m) => m + viaField(via));
  const out = dataLimits(via) ? dropResearchBox(html) : html;
  const h = new Headers(res.headers); h.delete("content-length");
  return new Response(out, { status: res.status, headers: h });
}
