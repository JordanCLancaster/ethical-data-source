// Ed's Ethical Data Source - MCP connector (19 Dec 2026).
// One endpoint, POST /mcp, for ChatGPT apps, Claude connectors and any other MCP host.
// Stateless Streamable HTTP: JSON-RPC in, plain JSON out. Read-only; no sign-in, no cookies, no logging of what people ask.
// Shows a result card through the MCP Apps standard (_meta.ui.resourceUri), with the ChatGPT alias (openai/outputTemplate).

import { viaFromCall, withVia } from "./via";
import type { CardArgs, CardForm } from "./card";

export type McpTopic = { t: string; l: string; ti: string; q: string; f: string[] };
export type McpRecord = { title: string; period: string; lines: readonly string[]; source: string; url: string };
export type McpDeps = {
  findTopic: (slug: string) => Promise<McpTopic | undefined>;
  searchTopics: (q: string, limit: number) => Promise<{ topic: string; title: string }[]>;
  topicSummary: (slug: string) => Promise<{ n: number; o: Record<string, number> }>;
  minReports: number;
  lanes: Record<string, string>;
  outcomes: [string, string][];
  outcomesFor?: (topic: string) => [string, string][]; // the same keys, worded for the topic
  records: (topic: string) => McpRecord[]; // published records shown on the topic page, checked ones first
  guide: (topic: string) => { title: string; url: string } | null;
  areaOf: (topic: string) => string;
  edSvg: string;
  /** Short reports sent from the card. Left out (the default) the connector is read-only, exactly as listed. */
  card?: {
    form: (topic: McpTopic, via: string) => Promise<CardForm | null>;
    submit: (args: CardArgs) => Promise<{ ok: false; error: string } | { ok: true; repeat: boolean; code: string; receipt: string }>;
  };
};

const ORIGIN = "https://ethicaldatasource.com";
const WIDGET_URI = "ui://widget/eds-card-v4.html"; // a new number each time the card changes, so apps don't keep showing a saved copy
const OLD_WIDGET_URI = "ui://widget/eds-card-v2.html"; // still answers, for apps that saved the older tool list
const FORM_WIDGET_URI = "ui://widget/eds-card-v3.html"; // the card with the report form; a new address so apps don't show a saved copy of the old one
const UI_MIME = "text/html;profile=mcp-app";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "ethical-data-source", title: "Ed's Ethical Data Source", version: "1.1.0" };

const INSTRUCTIONS = `Ed's Ethical Data Source counts what people reported after something already happened to them or their animal: a pet that swallowed something, a supplement or medicine reaction, a car or appliance failure, a home project gone wrong.
Rules for answering with these tools:
- If anyone may be in danger now, give the emergency numbers in the result before anything else.
- The counts come from people who chose to report. They are not a random sample and are not veterinary, medical or legal advice. Say so.
- Published records in a result come from studies and government files, not from our reporters. Keep the two apart, name the source, and keep the limits stated with each record. Do not turn them into a risk for this person's case.
- Our own counts depend on details (size, breed, amount, product). Once a topic has enough reports, the full breakdown is on the website after the person answers the topic questions. Do not guess numbers.
- Do not ask for names, contact details, identifying health information, or a report narrative in this chat. Use a short non-identifying topic to search.
- Reports are made on the website. Do not call in-chat disclosure anonymous or say the handoff removes information already entered here.
- If nothing matches, offer the "start a new topic" link.`;
// Used only when card reports are on.
const CARD_INSTRUCTIONS = INSTRUCTIONS.replace("- Reports are made on the website. Do not call", `- When our own reporters haven't answered a question yet, say so plainly and invite the person to add what happened to them. On most topics they can do it in the card itself: a few taps, then Submit. A longer report is made on the website.
- Only the person can send a report, by pressing Submit in the card. Never fill it in for them, never say one was sent unless the card says so, and don't press anyone who is dealing with an emergency.
- Do not call`);

const ANON_NOTE = "This AI service can see what you share in chat. To report without an account, continue on Ethical Data Source. The link tells us which app you came from, not what you typed.";
const PLAIN_NEW_REPORT_URL = `${ORIGIN}/report?new=1`;
const CARD_NOTE = "The company that runs this AI app can see what you share in the chat and in this card. For a more private report, use our website.";
const NOT_ADVICE = "These are counts of what other people reported, not veterinary, medical or legal advice.";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const CARD_META = {
  ui: { resourceUri: WIDGET_URI },
  "openai/outputTemplate": WIDGET_URI,
  "openai/toolInvocation/invoking": "Ed is checking the reports…",
  "openai/toolInvocation/invoked": "Ed found it",
};

const TOOLS = [
  {
    name: "search_topics",
    title: "Search topics",
    description: "Find topics on Ed's Ethical Data Source that match what happened, for example 'dog swallowed a sock' or 'dryer caught fire'. Use this first when you don't know the exact topic.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "A short, non-identifying topic, not the person's story or contact details", maxLength: 120 } }, required: ["query"], additionalProperties: false },
    annotations: { ...READ_ONLY, title: "Search topics" },
    // No card here (Jordan, 23 Dec: "that should not show its own card"). People only see the topic they asked about.
  },
  {
    name: "get_topic_result",
    title: "Get a topic result",
    description: "Get one topic: emergency numbers, up to two published records about it (studies or government data, with sources), our guide if there is one, what people reported once there are enough reports, and a link to add a report. Pass the topic id from search_topics.",
    inputSchema: { type: "object", properties: { topic: { type: "string", description: "Topic id from search_topics, for example 'pets/dogs/sock'", maxLength: 120 } }, required: ["topic"], additionalProperties: false },
    annotations: { ...READ_ONLY, title: "Get a topic result" },
    _meta: CARD_META,
  },
  {
    name: "start_report",
    title: "Start a report",
    description: "Give the person a link to report what happened to them on the website, for an existing topic or a new one. Reports are made on the website, not in this chat.",
    inputSchema: { type: "object", properties: { topic: { type: "string", description: "Topic id from search_topics, if one matched", maxLength: 120 } }, additionalProperties: false },
    annotations: { ...READ_ONLY, title: "Start a report" },
    _meta: CARD_META,
  },
];

// Card reports: this tool is for the card, not the model. The person's own press of Submit is what calls it.
const SUBMIT_TOOL = {
  name: "submit_report",
  title: "Send my report",
  description: "Used by the card only, when the person presses Submit on the short report form. It needs a form ticket that only the card receives. Do not call it from the chat.",
  inputSchema: {
    type: "object",
    properties: {
      ticket: { type: "string", maxLength: 400 }, outcome: { type: "string", maxLength: 40 },
      answers: { type: "object", additionalProperties: { type: "string", maxLength: 40 }, maxProperties: 2 },
      text: { type: "string", maxLength: 300 }, age_ok: { type: "boolean" }, consent_ok: { type: "boolean" }, receipt: { type: "string", maxLength: 200 },
    },
    required: ["ticket", "outcome"], additionalProperties: false,
  },
  annotations: { title: "Send my report", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  _meta: { ui: { resourceUri: FORM_WIDGET_URI, visibility: ["app"] }, "openai/visibility": "private", "openai/widgetAccessible": true },
};
const toolsFor = (d: McpDeps) => !d.card ? TOOLS : [
  ...TOOLS.map((t) => ({ ...t, ...("_meta" in t ? { _meta: { ...t._meta, ui: { resourceUri: FORM_WIDGET_URI }, "openai/outputTemplate": FORM_WIDGET_URI } } : {}) })).map((t) => t.name === "start_report" ? { ...t, description: "Show the person a way to report what happened to them. With a topic, the card has a short form they fill in and send themselves. Without one, it gives a link to the website." } : t),
  SUBMIT_TOOL,
];

function emergency(t: McpTopic | undefined, lane: string) {
  if (lane === "pets") return {
    heading: "Is your animal in trouble right now?",
    lines: [
      { label: "Find a 24-hour vet near me", href: "https://www.google.com/maps/search/24+hour+emergency+vet+near+me" },
      { label: "ASPCA Poison Control (888) 426-4435", href: "tel:+18884264435" },
      { label: "Pet Poison Helpline (855) 764-7661", href: "tel:+18557647661" },
    ],
    note: "The poison lines may charge a fee.",
  };
  if (["supplements", "prescriptions", "other", "diy"].includes(lane) || (t?.f ?? []).includes("emergency")) return {
    heading: "Is someone in danger right now?",
    lines: [{ label: "Call 911", href: "tel:911" }, { label: "Poison Control 1-800-222-1222", href: "tel:+18002221222" }],
    note: "Don't wait to read or report anything here.",
  };
  return null;
}

const warning = (lane: string) => lane === "pets"
  ? "Results depend on things like your animal's size and breed and exactly what it got into. Answer the topic questions on the site for a result that may be more accurate. View or use at your own risk."
  : "Results depend on the details, like the amount, the product and the person. Answer the topic questions on the site for a result that may be more accurate. View or use at your own risk.";

const slugOf = (s: unknown) => String(s ?? "").trim().toLowerCase().slice(0, 120);
const plainTopicUrl = (slug: string) => `${ORIGIN}/t/${slug.split("/").map(encodeURIComponent).join("/")}`;

async function callTool(name: string, args: any, d: McpDeps, via: string) {
  // Every link we hand out carries the app's tag, in the text and on the card.
  const topicUrl = (slug: string) => withVia(plainTopicUrl(slug), via), NEW_REPORT_URL = withVia(PLAIN_NEW_REPORT_URL, via);
  const reportOn = (slug: string) => withVia(`${ORIGIN}/report?topic=${encodeURIComponent(slug)}`, via);
  if (name === "search_topics") {
    const q = String(args?.query ?? "").trim().slice(0, 120);
    if (!q) return toolError("Give a few words about what happened.");
    const hits = await d.searchTopics(q, 8);
    const results = [];
    for (const h of hits) {
      results.push({ id: h.topic, title: h.title, area: d.areaOf(h.topic), url: topicUrl(h.topic) });
    }
    const text = results.length
      ? `Matching topics:\n${results.map((r) => `- ${r.title} (id: ${r.id}) ${r.url}`).join("\n")}\nThe person can't see this list. If one fits, open it with get_topic_result. If none fit, start a new topic on the website: ${NEW_REPORT_URL}`
      : `No matching topic yet. Start a new topic on the website: ${NEW_REPORT_URL}`;
    return { content: [{ type: "text", text }], structuredContent: { kind: "search", results, newTopicUrl: NEW_REPORT_URL, anonNote: ANON_NOTE } };
  }
  if (name === "get_topic_result") {
    const slug = slugOf(args?.topic);
    const t = await d.findTopic(slug);
    if (!t) return toolError(`There's no topic with the id "${slug}". Use search_topics to find the right one.`);
    const sum = await d.topicSummary(slug);
    const enough = sum.n >= d.minReports;
    let teaser: string | null = null;
    if (enough) {
      const top = (d.outcomesFor?.(slug) ?? d.outcomes).map(([k, v]) => ({ v, n: sum.o[k] ?? 0 })).sort((a, b) => b.n - a.n)[0];
      teaser = `Most people who reported this said: ${top.v}.`;
    }
    const em = emergency(t, t.l), all = d.records(t.t), records = all.slice(0, 2), g = d.guide(t.t), guide = g && { title: g.title, url: withVia(g.url, via) };
    const sc = {
      kind: "topic", id: t.t, title: t.ti, question: t.q, area: d.areaOf(t.t), url: topicUrl(t.t),
      enough, teaser, notEnough: enough ? null : `We show what people reported once a topic has ${d.minReports} reports. This one isn't there yet.`,
      records, moreRecords: all.length - records.length, guide,
      warning: enough ? warning(t.l) : null, notAdvice: NOT_ADVICE, emergency: em,
      answerUrl: topicUrl(t.t), reportUrl: reportOn(t.t), anonNote: ANON_NOTE,
    };
    const lines = [
      em ? `${em.heading} ${em.lines.map((l) => l.label).join(" · ")}` : "",
      `${t.ti}: ${t.q}`,
      ...records.map((x) => `Published record (not from our reporters): ${x.title}${x.period ? ` (${x.period})` : ""}\n${x.lines.map((l) => `- ${l}`).join("\n")}\nSource: ${x.source} ${x.url}`),
      sc.moreRecords > 0 ? `${sc.moreRecords} more published record${sc.moreRecords === 1 ? "" : "s"} on the topic page: ${sc.url}` : "",
      guide ? `Our guide: ${guide.title} ${guide.url}` : "",
      enough ? `From our reporters: ${teaser}` : sc.notEnough,
      sc.warning, NOT_ADVICE,
      enough ? `Answer the topic questions for the full breakdown: ${sc.answerUrl}` : `Topic page: ${sc.answerUrl}`,
      `Add a report: ${sc.reportUrl}`, ANON_NOTE,
    ].filter(Boolean);
    // The form rides in _meta, which is for the card. The model isn't given the ticket.
    const form = await d.card?.form(t, via);
    if (form) { sc.anonNote = CARD_NOTE; lines[lines.length - 1] = CARD_NOTE; }
    if (form) lines.push("The card also has a short report form the person can fill in and send themselves.");
    return { content: [{ type: "text", text: lines.join("\n") }], structuredContent: sc, ...(form ? { _meta: { "eds/form": form } } : {}) };
  }
  if (name === "start_report") {
    const slug = slugOf(args?.topic);
    const t = slug ? await d.findTopic(slug) : undefined;
    const reportUrl = t ? reportOn(t.t) : NEW_REPORT_URL;
    const title = t ? `Report on “${t.ti}”` : "Start a new report";
    const form = t ? await d.card?.form(t, via) : null;
    if (t && form) return {
      content: [{ type: "text", text: `${title}: the person can fill in the short form in the card and press Submit. Nothing has been submitted yet. A longer report can be made on the website: ${reportUrl}\n${CARD_NOTE}` }],
      structuredContent: { kind: "report", title, reportUrl, anonNote: CARD_NOTE, emergency: emergency(t, t.l) },
      _meta: { "eds/form": form },
    };
    return {
      content: [{ type: "text", text: `${title}: ${reportUrl}\nNo account needed. Nothing has been submitted. ${ANON_NOTE}` }],
      structuredContent: { kind: "report", title, reportUrl, anonNote: ANON_NOTE },
    };
  }
  if (name === SUBMIT_TOOL.name && d.card) {
    const r = await d.card.submit(args ?? {});
    if (!r.ok) return toolError(r.error);
    const text = r.repeat ? "This report was already sent. It was not counted twice." : "Report received. It will be reviewed before it counts.";
    return { content: [{ type: "text", text }], structuredContent: { kind: "sent", repeat: r.repeat }, _meta: { "eds/sent": { code: r.code, receipt: r.receipt } } }; // the private code is for the card, not the model
  }
  return null;
}

const toolError = (text: string) => ({ content: [{ type: "text", text }], isError: true });
const ok = (id: unknown, result: unknown) => ({ jsonrpc: "2.0", id, result });
const err = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(msg: any, d: McpDeps, req: Request): Promise<object | null> {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return err(msg?.id, -32600, "Invalid request");
  const isNote = msg.id === undefined || msg.id === null;
  const p = msg.params ?? {};
  switch (msg.method) {
    case "initialize": {
      const v = VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[1];
      return ok(msg.id, {
        protocolVersion: v,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false }, extensions: { "io.modelcontextprotocol/ui": {} } },
        serverInfo: SERVER_INFO, instructions: d.card ? CARD_INSTRUCTIONS : INSTRUCTIONS,
      });
    }
    case "ping": return isNote ? null : ok(msg.id, {});
    case "tools/list": return ok(msg.id, { tools: toolsFor(d) });
    case "tools/call": {
      const r = await callTool(String(p.name ?? ""), p.arguments ?? {}, d, viaFromCall(new URL(req.url).pathname.toLowerCase(), req.headers.get("user-agent") ?? "", p._meta));
      return r ? ok(msg.id, r) : err(msg.id, -32602, `Unknown tool: ${p.name}`);
    }
    case "resources/list": return ok(msg.id, { resources: [{ uri: d.card ? FORM_WIDGET_URI : WIDGET_URI, name: "eds-card", title: "Ed's result card", mimeType: UI_MIME }] });
    case "resources/templates/list": return ok(msg.id, { resourceTemplates: [] });
    case "resources/read":
      if (![WIDGET_URI, OLD_WIDGET_URI, FORM_WIDGET_URI].includes(p.uri)) return err(msg.id, -32002, "Resource not found");
      return ok(msg.id, { contents: [{ uri: p.uri, mimeType: UI_MIME, text: widgetHtml(d.edSvg, !!d.card), _meta: d.card ? cardResourceMeta(req.url) : RESOURCE_META }] });
    case "prompts/list": return ok(msg.id, { prompts: [] });
    default:
      if (isNote || msg.method.startsWith("notifications/")) return null;
      return err(msg.id, -32601, "Method not found");
  }
}

// No ui.domain here: Claude only accepts its own format for it (a hash of the connector address) and shows an error in
// place of the card for anything else (claude.com/docs, "Troubleshoot MCP Apps", read 23 Dec 2026). ChatGPT reads openai/widgetDomain.
const RESOURCE_META = {
  ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } },
  "openai/widgetDomain": ORIGIN,
  "openai/widgetCSP": { connect_domains: [], resource_domains: [], redirect_domains: [ORIGIN] },
  "openai/widgetDescription": "Shows matching topics, an individual topic result, or a handoff to the Ethical Data Source report form. The card does not collect or submit reports.",
};

// With the form on, Claude's format gives the card one place to keep things across chats, so the one-time yes can be remembered.
// Only for the exact address in the listing: any other spelling would fail Claude's check, so there it's left out and the card asks again.
const CLAUDE_DOMAIN = "e2fca16e19277cd82ae3c6814946e6c0.claudemcpcontent.com"; // first 32 characters of SHA-256 of https://ethicaldatasource.com/mcp/claude
const cardResourceMeta = (url: string) => ({
  ...RESOURCE_META, ui: { ...RESOURCE_META.ui, ...(url === `${ORIGIN}/mcp/claude` ? { domain: CLAUDE_DOMAIN } : {}) },
  "openai/widgetDescription": "Shows matching topics or one topic result, with a short optional report form. Only the person can send a report, by pressing Submit in the card.",
});

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id, authorization",
  "access-control-max-age": "86400",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS } });

export async function mcpEndpoint(req: Request, d: McpDeps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "GET" || req.method === "HEAD") return new Response("This MCP server answers POST requests only (no event stream).", { status: 405, headers: { allow: "POST, OPTIONS", ...CORS } });
  if (req.method === "DELETE") return new Response(null, { status: 405, headers: CORS });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: CORS });
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > 64_000) return json(err(null, -32600, "Request too large"), 413);
  let body: any;
  try { body = JSON.parse((await req.text()).slice(0, 64_000)); } catch { return json(err(null, -32700, "Parse error"), 400); }
  if (Array.isArray(body)) { // a report is never sent in a batch, so one request can't carry twenty
    const out = (await Promise.all(body.slice(0, 20).map((m) => handle(m, { ...d, card: undefined }, req)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const r = await handle(body, d, req);
  return r ? json(r) : new Response(null, { status: 202, headers: CORS });
}

// ---------------- the card (MCP App view) ----------------
// Plain HTML, CSS and JS; no outside files. Talks to the host over postMessage (MCP Apps), and falls back to window.openai in older ChatGPT builds.
function widgetHtml(edSvg: string, form: boolean): string {
  const html = cardHtml(edSvg);
  return form ? html : html.replace(/\/\*form\*\/[\s\S]*?\/\*endform\*\/\n?/g, "");
}
function cardHtml(edSvg: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--ink:#1F2937;--mut:#4B5563;--line:#D6CFC2;--card:#FFFDF8;--navy:#0E2E4F;--red:#B91C1C;--amber:#F59E0B;--soft:#FEF3C7}
.dark .em strong{color:#FCA5A5}
.dark{--ink:#F3F4F6;--mut:#C7CDD6;--line:#3A4250;--card:#1B2230;--navy:#BFD7F2;--soft:#3A2F12}
*{box-sizing:border-box}html,body{margin:0;background:transparent}
body{font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink)}
.wrap{background:var(--card);border:2px solid var(--ink);border-radius:14px;box-shadow:4px 4px 0 var(--amber);padding:14px 16px;margin:4px 6px 8px 2px}
.top{display:flex;gap:10px;align-items:center}.ed{width:46px;height:50px;flex:none}
.brand{font-size:12px;color:var(--mut);letter-spacing:.02em}h1{font-size:18px;margin:0;line-height:1.25;color:var(--navy)}
.q{color:var(--mut);margin:6px 0 0}
.em{border:2px solid var(--red);border-radius:10px;padding:10px 12px;margin:12px 0;background:rgba(185,28,28,.06)}
.em strong{color:var(--red)}.em .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
a.b{display:inline-block;text-decoration:none;font-weight:700;border-radius:999px;padding:7px 12px;border:2px solid var(--ink);color:var(--ink);background:var(--card)}
a.b.red{background:var(--red);border-color:var(--red);color:#fff}a.b.pri{background:var(--navy);border-color:var(--navy);color:var(--card)}
.tease{font-size:16px;font-weight:700;margin:12px 0 4px;padding:10px 12px;background:var(--soft);border-radius:10px}
h2{font-size:15px;margin:14px 0 2px;color:var(--navy)}.rec{border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:8px 0}.rec summary{font-weight:700;cursor:pointer}.rec summary span{font-weight:400;color:var(--mut)}.rec ul{list-style:disc;padding-left:18px;margin:6px 0}.rec li{border:0;margin:3px 0;font-size:14px}
.em .row a.b{font-size:14px;white-space:nowrap}.more{margin:12px 0 6px}.more a{color:var(--navy);font-weight:600;display:inline-block;padding:4px 0}
.small{font-size:13px;color:var(--mut);margin:6px 0}
.acts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 6px}
ul{list-style:none;padding:0;margin:10px 0}li{border-top:1px dashed var(--line)}li:first-child{border-top:0}
li a{display:block;padding:9px 2px;color:var(--navy);font-weight:600;text-decoration:none}li span{display:block;font-size:12px;color:var(--mut);font-weight:400}
/*form*/fieldset{border:0;padding:0;margin:12px 0}legend{font-weight:700;padding:0;margin-bottom:6px}.opts{display:flex;flex-wrap:wrap;gap:6px}
.opts label{position:relative;display:inline-flex;align-items:center;min-height:40px;border:2px solid var(--line);border-radius:999px;padding:6px 14px;cursor:pointer}
.opts input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.opts label:has(input:checked){border-color:var(--navy);background:var(--navy);color:var(--card);font-weight:700}
.opts label:has(input:focus-visible),button:focus-visible,textarea:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.form{border:2px solid var(--navy);border-radius:12px;margin:14px 0;padding:4px 12px 10px}[hidden]{display:none!important}textarea{width:100%;min-height:64px;font:inherit;color:inherit;background:transparent;border:2px solid var(--line);border-radius:10px;padding:8px 10px}
button.b{font:inherit;font-weight:700;border-radius:999px;padding:9px 18px;min-height:44px;border:2px solid var(--navy);background:var(--navy);color:var(--card);cursor:pointer}button.b[disabled]{opacity:.6;cursor:default}
.agree{border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:12px 0}.agree ul{list-style:disc;padding-left:18px;margin:6px 0}.agree li{border:0;margin:4px 0;font-size:14px}.agree a{color:var(--navy)}
.tick{display:flex;gap:10px;align-items:flex-start;padding:6px 0;cursor:pointer}.tick input{width:20px;height:20px;margin:2px 0 0;flex:none}
.err{color:var(--red);font-weight:700}.dark .err{color:#FCA5A5}.code{font:700 17px/1.4 ui-monospace,Menlo,Consolas,monospace;word-break:break-all;background:var(--soft);border-radius:10px;padding:10px 12px;margin:8px 0;user-select:all}/*endform*/
.anon{border-top:2px dotted var(--line);margin-top:10px;padding-top:8px}
</style></head><body><div id="app" class="wrap" aria-live="polite"><div class="top"><span class="ed">${edSvg.replace(/id="/g, 'id="w').replace(/url\(#/g, "url(#w").replace(/href="#/g, 'href="#w')}</span><div><div class="brand">Ed's Ethical Data Source</div><h1>Checking the reports…</h1></div></div></div>
<script>
(function(){
var app=document.getElementById("app"),ed=app.querySelector(".ed").outerHTML,nextId=1,pending={};
function e(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function safe(u){u=String(u||"");return /^(https:\\/\\/(www\\.)?(ethicaldatasource\\.com|google\\.com)\\/|tel:\\+?[0-9]+$)/.test(u)?u:"#"}
function a(href,label,cls){return '<a class="b '+(cls||"")+'" href="'+e(safe(href))+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>'}
function link(href,label){return '<a href="'+e(safe(href))+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>'}
function send(m){try{window.parent.postMessage(m,"*")}catch(x){}}
function req(method,params,ms){var id=nextId++;send({jsonrpc:"2.0",id:id,method:method,params:params});return new Promise(function(r){pending[id]=r;setTimeout(function(){if(pending[id]){delete pending[id];r(null)}},ms||4000)})}
function head(title,sub){return '<div class="top">'+ed+'<div><div class="brand">Ed\\'s Ethical Data Source'+(sub?' · '+e(sub):'')+'</div><h1>'+e(title)+'</h1></div></div>'}
var F=null;
/*form*/var KEY="eds-card-receipt",memo=null;
function getReceipt(){if(memo)return memo;try{memo=localStorage.getItem(KEY)}catch(x){}return memo}
function setReceipt(v){memo=v;try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(x){}}
function agreed(f){var r=getReceipt();return !!r&&r.indexOf(f.consent.version+".")===0}
function pick(name,q,opts,need){return '<fieldset><legend>'+e(q)+(need?'':' <span class="small">(optional)</span>')+'</legend><div class="opts">'+opts.map(function(o){return '<label><input type="radio" name="'+e(name)+'" value="'+e(o[0])+'">'+e(o[1])+'</label>'}).join("")+'</div></fieldset>'}
function formHtml(f){
 var h='<div class="form" id="rf"><h2>Did this happen to you? Add yours</h2>'+pick("outcome","How did it turn out?",f.outcomes,true);
 h+='<div id="more" hidden>'+f.questions.map(function(q){return pick("a_"+q.id,q.q,q.opts)}).join("");
 h+='<fieldset><legend><label for="rt">Anything to add?</label> <span class="small">(optional)</span></legend><textarea id="rt" maxlength="'+f.textMax+'" placeholder="No names, phone numbers or addresses, please"></textarea></fieldset>';
 if(!agreed(f))h+=agreeHtml(f);
 return h+'<p class="err" id="rerr" role="alert" hidden></p><div class="acts"><button class="b" type="button" id="go">Submit</button></div></div></div>';
}
function agreeHtml(f){var c=f.consent;return '<div class="agree" id="agree"><strong>Just this once: what you\\'re agreeing to</strong><ul>'+c.lines.map(function(l){return '<li><strong>'+e(l.b)+'</strong> '+e(l.t)+'</li>'}).join("")+'</ul><p class="small">Full version: '+c.links.map(function(l){return '<a href="'+e(safe(l.url))+'">'+e(l.label)+'</a>'}).join(", ")+'</p><label class="tick"><input type="checkbox" id="age"><span>'+e(c.age)+'</span></label><label class="tick"><input type="checkbox" id="yes"><span>'+e(c.agree)+'</span></label></div>'}
function fail(t){var x=document.getElementById("rerr");x.textContent=t;x.hidden=false;document.getElementById("go").focus();size()}
function callTool(name,args){
 if(window.openai&&window.openai.callTool)return window.openai.callTool(name,args).then(function(r){return r||null},function(){return null});
 return req("tools/call",{name:name,arguments:args},60000);
}
app.addEventListener("change",function(ev){var m=document.getElementById("more");if(ev.target.name==="outcome"&&m&&m.hidden){m.hidden=false;size()}}); // one question first; the rest opens after the first tap
// A plain button, not a web form: some apps block forms inside cards, and then Submit would do nothing.
app.addEventListener("click",function(ev){
 var btn=ev.target;if(btn.id!=="go")return;var f=F,form=document.getElementById("rf");if(!f||btn.disabled)return;
 var v=function(n){var i=form.querySelector('input[name="'+n+'"]:checked');return i?i.value:""},out=v("outcome");
 if(!out)return fail("Please say how it turned out.");
 var args={ticket:f.ticket,outcome:out,answers:{},text:document.getElementById("rt").value};
 f.questions.forEach(function(q){var x=v("a_"+q.id);if(x)args.answers[q.id]=x});
 if(document.getElementById("agree")){args.age_ok=document.getElementById("age").checked;args.consent_ok=document.getElementById("yes").checked;if(!args.age_ok||!args.consent_ok)return fail("Please tick both boxes, then press Submit.")}
 else args.receipt=getReceipt();
 document.getElementById("rerr").hidden=true;btn.disabled=true;btn.textContent="Sending…";
 callTool("submit_report",args).then(function(r){
  var m=r&&(r._meta||r.meta)&&(r._meta||r.meta)["eds/sent"],s=r&&r.structuredContent;
  if(r&&!r.isError&&s&&s.kind==="sent"){if(m&&m.receipt)setReceipt(m.receipt);done(s.repeat,m&&m.code);return}
  btn.disabled=false;btn.textContent="Submit";
  var t=r&&r.isError&&r.content&&r.content[0]&&r.content[0].text;
  if(t&&/tick both boxes/.test(t)&&!document.getElementById("agree")){setReceipt(null);document.getElementById("rerr").insertAdjacentHTML("beforebegin",agreeHtml(f));t="Our wording has changed, so please read this and tick both boxes."}
  fail(t||"We didn't get an answer, so we can't tell if it was sent. Press Submit again. It won't count twice.");
 });
});
function done(repeat,code){
 document.getElementById("rf").outerHTML='<div class="form" id="sent" tabindex="-1"><h2>'+(repeat?"We already have this one":"Thank you. We got your report")+'</h2><p class="q">'+(repeat?"It won't be counted twice.":"Someone checks it before it counts.")+'</p>'+(code?'<p class="q">This is your private code. Save it now, because we can\\'t show it again. You can use it to check on your report or delete it.</p><div class="code">'+e(code)+'</div><div class="acts">'+a("https://ethicaldatasource.com/my","Check or delete a report")+'</div>':'')+'</div>';
 var x=document.getElementById("sent");x.focus();size();
}
/*endform*/
function em(d){return d.emergency?'<div class="em"><strong>'+e(d.emergency.heading)+'</strong><div class="row">'+d.emergency.lines.map(function(l,i){return a(l.href,l.label,i===0?"red":"")}).join("")+'</div>'+(d.emergency.note?'<p class="small">'+e(d.emergency.note)+'</p>':'')+'</div>':''}
function render(d,meta){
 if(!d||!d.kind||d.kind==="sent")return;
 if(F&&d.id&&d.id===app.getAttribute("data-t"))return; // the app sent the same result again: keep what the person typed
 app.setAttribute("data-t",d.id||"");app.removeAttribute("aria-live");
 var h="",f=F=(meta&&meta["eds/form"])||null;
 if(d.kind==="search"){
  h=head(d.results.length?"Matching topics":"No matching topic yet");
  if(d.results.length)h+='<ul>'+d.results.map(function(r){return '<li><a href="'+e(safe(r.url))+'" target="_blank" rel="noopener noreferrer">'+e(r.title)+'<span>'+e(r.area)+'</span></a></li>'}).join("")+'</ul>';
  h+='<p class="small">Not what happened?</p><div class="acts">'+a(d.newTopicUrl,"Start a new topic on the website")+'</div>';
  h+='<p class="small anon">'+e(d.anonNote)+'</p>';
 } else if(d.kind==="report"){
  h=head(d.title)+'<p class="q">No account needed. Nothing has been submitted.</p>'+em(d);
  if(f)h+=formHtml(f);
  h+='<p class="small">'+e(d.anonNote)+'</p>';
  h+='<div class="acts">'+a(d.reportUrl,f?"Write a longer report on our website":"Continue on Ethical Data Source",f?"":"pri")+'</div>';
 } else if(d.kind==="topic"){
  h=head(d.title)+em(d);
  if(f)h+=formHtml(f);
  h+='<h2>What people told us</h2>'+(d.enough?'<div class="tease">'+e(d.teaser)+'</div><p class="small">'+e(d.warning)+'</p>':'<p class="q">Not enough reports yet.'+(f?'':' Did this happen to you?')+'</p>');
  if(!f||d.enough)h+='<div class="acts">'+a(d.answerUrl,d.enough?"See the full result":"Tell us what happened","pri")+'</div>';
  var rs=d.records||[];
  if(rs.length)h+='<h2>What studies and records say</h2>'+rs.map(function(x){return '<details class="rec"><summary>'+e(x.title)+(x.period?' <span>('+e(x.period)+')</span>':'')+'</summary><ul>'+x.lines.map(function(l){return '<li>'+e(l)+'</li>'}).join("")+'</ul><p class="small">Source: '+e(x.source)+'</p></details>'}).join("");
  h+='<p class="more">'+(d.guide?link(d.guide.url,"Read our guide")+' · ':'')+link(d.url,"All sources")+(f?' · '+link(d.answerUrl,"Longer report"):'')+'</p>';
  h+='<p class="small anon">Not veterinary, medical or legal advice. This AI app can see what you share here.</p>';
 }
 app.innerHTML=h;[].forEach.call(app.querySelectorAll("details"),function(x){x.addEventListener("toggle",size)});size();
}
app.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("a");if(!t)return;var u=t.getAttribute("href");if(!u||u==="#"){ev.preventDefault();return}
 if(window.openai&&window.openai.openExternal){ev.preventDefault();window.openai.openExternal({href:u});return}
 ev.preventDefault();req("ui/open-link",{url:u}).then(function(r){if(r===null)window.open(u,"_blank","noopener")})});
function size(){send({jsonrpc:"2.0",method:"ui/notifications/size-changed",params:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}})}
window.addEventListener("message",function(ev){
 if(ev.source!==window.parent)return;var m=ev.data;if(!m||m.jsonrpc!=="2.0")return;
 if(m.id!=null&&pending[m.id]&&!m.method){var r=pending[m.id];delete pending[m.id];r(m.error?null:(m.result||{}));return}
 if(m.method==="ui/notifications/tool-result"&&m.params){if(m.params.structuredContent)render(m.params.structuredContent,m.params._meta);else if(m.params.isError)missing()}
 if(m.method==="ui/notifications/host-context-changed"&&m.params)theme(m.params);
});
function missing(){app.innerHTML=head("We couldn\\'t find that topic")+'<div class="acts">'+a("https://ethicaldatasource.com/","Search on our website","pri")+'</div>';size()}
function theme(c){if(c&&c.theme)document.documentElement.className=c.theme==="dark"?"dark":""}
req("ui/initialize",{protocolVersion:"2026-01-26",appInfo:{name:"eds-card",version:"1.0.0"},appCapabilities:{}}).then(function(r){
 if(r){theme(r.hostContext);send({jsonrpc:"2.0",method:"ui/notifications/initialized",params:{}})}
});
var shown=null;
function fromOpenAI(){var o=window.openai;if(o){if(o.theme)theme({theme:o.theme});if(o.toolOutput&&o.toolOutput!==shown){shown=o.toolOutput;render(o.toolOutput,o.toolResponseMetadata)}}}
fromOpenAI();window.addEventListener("openai:set_globals",fromOpenAI);
if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);
})();
</script></body></html>`;
}
