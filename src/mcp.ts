// Ed's Ethical Data Source - MCP connector (19 Dec 2026).
// One endpoint, POST /mcp, for ChatGPT apps, Claude connectors and any other MCP host.
// Stateless Streamable HTTP: JSON-RPC in, plain JSON out. Read-only; no sign-in, no cookies, no logging of what people ask.
// Shows a result card through the MCP Apps standard (_meta.ui.resourceUri), with the ChatGPT alias (openai/outputTemplate).

import { viaFromCall, withVia } from "./via";
import type { CardArgs, CardForm } from "./card";

export type McpTopic = { t: string; l: string; ti: string; q: string; f: string[] };
export type McpRecord = { title: string; period: string; lines: readonly string[]; source: string; url: string };
// Only these are counted, by app and by day. The words and the topic never reach the counter.
const COUNTED = new Set(["search_topics", "get_topic_result", "start_report"]);
export type McpDeps = {
  used?: (app: string, tool: string) => void;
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
const WIDGET_URI = "ui://widget/eds-card-v11.html"; // a new number each time the card changes, so apps don't keep showing a saved copy
const OLD_WIDGET_URIS = ["ui://widget/eds-card-v2.html", "ui://widget/eds-card-v3.html", "ui://widget/eds-card-v4.html", "ui://widget/eds-card-v5.html", "ui://widget/eds-card-v6.html", "ui://widget/eds-card-v8.html", "ui://widget/eds-card-v9.html", "ui://widget/eds-card-v10.html"]; // still answer, for apps that saved an older tool list
const FORM_WIDGET_URI = "ui://widget/eds-card-v12.html"; // the card with the report form; a new address so apps don't show a saved copy of the old one
const UI_MIME = "text/html;profile=mcp-app";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "ethical-data-source", title: "Ed's Ethical Data Source", version: "1.1.0" };

const INSTRUCTIONS = `Ed's Ethical Data Source counts what people reported after something already happened to them or their animal: a pet that swallowed something, a supplement or medicine reaction, a car or appliance failure, a home project gone wrong.
Rules for answering with these tools:
- search_topics gives the topic id that the other tools take.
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
    description: "Find topics on Ed's Ethical Data Source that match what happened, for example 'dog swallowed a sock' or 'dryer caught fire'. Returns each topic's title, id and link.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "A short, non-identifying topic, not the person's story or contact details", maxLength: 120 } }, required: ["query"], additionalProperties: false },
    annotations: { ...READ_ONLY, title: "Search topics" },
    // No card here (Jordan, 23 Dec: "that should not show its own card"). People only see the topic they asked about.
  },
  {
    name: "get_topic_result",
    title: "Get a topic result",
    description: "Get one topic: emergency numbers, up to two published records about it (studies or government data, with sources), our guide if there is one, what people reported once there are enough reports, and a link to add a report.",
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
  description: "Sends the short report form in the card after the person presses Submit. Works only with the form ticket that the card receives.",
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
    brief: [{ label: "24-hour vet", href: "https://www.google.com/maps/search/24+hour+emergency+vet+near+me" }, { label: "Poison line (888) 426-4435", href: "tel:+18884264435" }],
    note: "The poison lines may charge a fee.",
  };
  if (["supplements", "prescriptions", "other", "diy"].includes(lane) || (t?.f ?? []).includes("emergency")) return {
    heading: "Is someone in danger right now?",
    lines: [{ label: "Call 911", href: "tel:911" }, { label: "Poison Control 1-800-222-1222", href: "tel:+18002221222" }],
    brief: [{ label: "Call 911", href: "tel:911" }, { label: "Poison line 1-800-222-1222", href: "tel:+18002221222" }],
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
      em ? `${em.heading} ${em.lines.map((l) => l.label).join(" · ")}. ${em.note}` : "",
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
      content: [{ type: "text", text: `${title}: ${reportUrl}\nPut this link in your reply too, because some apps don't open the button on the card.\nNo account needed. Nothing has been submitted. ${ANON_NOTE}` }],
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
      const app = viaFromCall(new URL(req.url).pathname.toLowerCase(), req.headers.get("user-agent") ?? "", p._meta), name = String(p.name ?? "");
      const r = await callTool(name, p.arguments ?? {}, d, app);
      if (r && !(r as { isError?: boolean }).isError && COUNTED.has(name)) d.used?.(app, name);
      return r ? ok(msg.id, r) : err(msg.id, -32602, `Unknown tool: ${p.name}`);
    }
    case "resources/list": return ok(msg.id, { resources: [{ uri: d.card ? FORM_WIDGET_URI : WIDGET_URI, name: "eds-card", title: "Ed's result card", mimeType: UI_MIME }] });
    case "resources/templates/list": return ok(msg.id, { resourceTemplates: [] });
    case "resources/read":
      if (![WIDGET_URI, FORM_WIDGET_URI, ...OLD_WIDGET_URIS].includes(p.uri)) return err(msg.id, -32002, "Resource not found");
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
.em{font-size:12px;line-height:20px;margin:4px 0 -6px;color:var(--mut)}.em strong{color:var(--red)}.em a{display:inline-block;color:var(--red);font-weight:600;padding:11px 3px;margin:-9px 0}.dark .em a{color:#FCA5A5}
a.b{display:inline-block;text-decoration:none;font-weight:700;border-radius:999px;padding:7px 12px;border:2px solid var(--ink);color:var(--ink);background:var(--card)}
a.b.red{background:var(--red);border-color:var(--red);color:#fff}a.b.pri{background:var(--navy);border-color:var(--navy);color:var(--card)}
.tease{font-size:16px;font-weight:700;margin:12px 0 4px;padding:10px 12px;background:var(--soft);border-radius:10px}
h2{font-size:15px;margin:14px 0 2px;color:var(--navy)}.rec{border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:8px 0}.rec summary{font-weight:700;cursor:pointer}.rec summary span{font-weight:400;color:var(--mut)}.rec ul{list-style:disc;padding-left:18px;margin:6px 0}.rec li{border:0;margin:3px 0;font-size:14px}
.more{display:flex;flex-wrap:wrap;gap:0 16px;align-items:center;margin:4px 0 0}.more a{color:var(--navy);font-weight:600;display:inline-block;padding:10px 0;min-height:44px;line-height:24px}
.small{font-size:13px;color:var(--mut);margin:6px 0}
.acts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 6px}
ul{list-style:none;padding:0;margin:10px 0}li{border-top:1px dashed var(--line)}li:first-child{border-top:0}
li a{display:block;padding:9px 2px;color:var(--navy);font-weight:600;text-decoration:none}li span{display:block;font-size:12px;color:var(--mut);font-weight:400}
button.b{font:inherit;font-weight:700;border-radius:999px;padding:9px 16px;min-height:44px;border:2px solid var(--ink);background:var(--card);color:var(--ink);cursor:pointer}
button.b.pri{background:var(--navy);border-color:var(--navy);color:var(--card)}button.b[disabled]{opacity:.6;cursor:default}
button.t{font:inherit;font-weight:600;background:none;border:0;padding:10px 0;min-height:44px;color:var(--navy);text-decoration:underline;cursor:pointer}
button:focus-visible,textarea:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--amber);outline-offset:2px}h2:focus{outline:0}
.small-top .ed{width:30px;height:32px}.small-top .brand{display:none}.small-top h1{font-size:15px}
.study ul{list-style:disc;padding-left:18px;margin:6px 0}.study li{border:0;margin:4px 0;font-size:14px}.study .acts{flex-wrap:nowrap;align-items:center}.study .acts .b{font-size:14px;line-height:22px;padding:9px 12px;min-height:44px;white-space:nowrap}.rep{margin-left:auto}.lnk{border-top:1px solid var(--line);margin-top:10px;padding-top:8px;font-size:13px;color:var(--mut)}.lnk div{display:flex;gap:8px;margin-top:6px;align-items:center;flex-wrap:wrap}.lnk a.b{min-height:44px;line-height:26px}.lnk input{flex:1;min-width:0;font:inherit;font-size:16px;color:var(--ink);background:var(--card);border:1px solid var(--mut);border-radius:8px;padding:8px 10px;min-height:44px}@media(max-width:340px){.study .acts{gap:5px}.study .acts .b{font-size:13px;padding:9px}}[hidden]{display:none!important}
/*form*/.opts{display:grid;gap:8px;margin:8px 0}.opts.two{grid-template-columns:1fr 1fr}
.opts button{font:inherit;font-size:14px;line-height:1.3;text-align:left;min-height:46px;padding:6px 12px;border:2px solid var(--line);border-radius:12px;background:transparent;color:inherit;cursor:pointer}
.opts button[aria-pressed=true]{border-color:var(--navy);background:var(--navy);color:var(--card);font-weight:700}
textarea{width:100%;min-height:62px;font:inherit;font-size:16px;color:inherit;background:transparent;border:2px solid var(--line);border-radius:10px;padding:8px 10px}
.agree{font-size:13px;margin-top:8px}.agree ul{list-style:disc;padding-left:16px;margin:2px 0}.agree li{border:0;margin:2px 0;line-height:1.35}.agree .small{margin:2px 0}.agree .tick{font-size:15px}.agree a{color:var(--navy)}
.tick{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}.tick input{width:22px;height:22px;margin:0;flex:none}
.err{color:var(--red);font-weight:700}.dark .err{color:#FCA5A5}.code{font:700 17px/1.4 ui-monospace,Menlo,Consolas,monospace;word-break:break-all;background:var(--soft);border-radius:10px;padding:10px 12px;margin:8px 0;user-select:all}/*endform*/
.anon{border-top:2px dotted var(--line);margin:4px 0 0;padding-top:6px;font-size:12px}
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
// One thing on the screen at a time (Jordan, 23 Dec): Claude cuts off a card that is too tall on a phone, and a card can't scroll.
var F=null,S=null,direct=false;
function btn(act,label,cls){return '<button type="button" class="'+(cls||"b")+'" data-act="'+act+'">'+e(label)+'</button>'}
// Emergency help is one tiny line at the top (Jordan, 23 Dec). The app's own answer still gives every number in full.
function em(d){var m=d.emergency;return m?'<p class="em"><strong>Emergency?</strong> '+(m.brief||m.lines.slice(0,2)).map(function(l){return link(l.href,l.label)}).join(" ")+'</p>':""}
// Studies: short pages, so each one fits.
function pages(d){var out=[];(d.records||[]).forEach(function(x){var pg=[],len=0;x.lines.forEach(function(l){if(pg.length&&len+l.length>250){out.push({x:x,l:pg});pg=[];len=0}pg.push(l);len+=l.length});if(pg.length)out.push({x:x,l:pg})});return out}
function study(d){var p=pages(d),i=S.page,x=p[i].x;
 return '<div class="study"><h2 tabindex="-1" id="qh">'+e(x.title)+(x.period?" ("+e(x.period)+")":"")+'</h2><p class="small">Page '+(i+1)+' of '+p.length+'. From published records, not our reporters. It can\\'t tell you what will happen in your case.</p><ul>'+p[i].l.map(function(l){return '<li>'+e(l)+'</li>'}).join("")+'</ul><p class="small">Source: '+e(x.source)+'</p><div class="acts">'+btn("back","Back")+(i<p.length-1?btn("page","Next"):"")+report(d)+'</div></div>'}
// Always in the bottom right corner of a study page (Jordan, 23 Dec). With the form it opens the first question here; without it, the website.
function report(d){return '<span class="rep">'+(F?btn("report","Submit a report","b pri"):a(d.reportUrl,"Submit a report","pri"))+'</span>'}
function foot(d,studies){return '<div class="more">'+(studies&&(d.records||[]).length?btn("study","What studies say","t"):"")+(d.guide?link(d.guide.url,"Our guide"):"")+link(d.url||d.reportUrl,d.url?"All sources":"Use our website")+'</div><p class="small anon">Not veterinary, medical or legal advice. This AI app can see what you share here.</p>'}
function home(d){
 var h=d.enough?'<div class="tease">'+e(d.teaser)+'</div>':"";
 if(F)return h+step()+foot(d,true);
 if(d.kind==="report")return h+'<p class="q">No account needed. Nothing has been submitted.</p><div class="acts">'+a(d.reportUrl,"Continue on Ethical Data Source","pri")+'</div><p class="small anon">'+e(d.anonNote)+'</p>';
 return h+(d.enough?'<p class="small">Your case may differ. Answer the questions for cases like yours.</p>':'<p class="q">Not enough reports yet. Did this happen to you?</p>')+'<div class="acts">'+a(d.answerUrl,d.enough?"See the full result":"Tell us what happened","pri")+((d.records||[]).length?btn("study","What studies say"):"")+'</div>'+foot(d);
}
function draw(focus){
 var d=S.d;app.className="wrap"+(S.at?" small-top":"");app.innerHTML=head(d.title)+em(d)+(S.at==="study"?study(d):S.at?step():home(d));
 var q=document.getElementById("qh");if(focus&&q)q.focus({preventScroll:true});size();
}
app.addEventListener("click",function(ev){
 var b=ev.target.closest&&ev.target.closest("[data-act]");if(!b||!S||b.disabled)return;var k=b.getAttribute("data-act");
 if(k==="study"){S.at="study";S.page=0;draw(true);return}
 if(k==="page"){S.page++;draw(true);return}
 if(k==="report"){S.page=0;go(0);return}
 if(k==="back"&&S.at==="study"){if(S.page)S.page--;else S.at="";draw(true);return}
 if(F)act(k,b);
});
/*form*/var KEY="eds-card-receipt",memo=null;
function getReceipt(){if(memo)return memo;try{memo=localStorage.getItem(KEY)}catch(x){}return memo}
function setReceipt(v){memo=v;try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(x){}}
function agreed(f){var r=getReceipt();return !!r&&r.indexOf(f.consent.version+".")===0}
function steps(){return ["outcome"].concat(F.questions.map(function(q){return q.id}),["text"])}
function opts(list,cur){var most=Math.max.apply(null,list.map(function(o){return o[1].length})),two=most<=30||(list.length>5&&most<=50);return '<div class="opts'+(two?" two":"")+'">'+list.map(function(o){return '<button type="button" data-act="pick" data-v="'+e(o[0])+'" aria-pressed="'+(cur===o[0])+'">'+e(o[1])+'</button>'}).join("")+'</div>'}
function terms(){var c=F.consent;return '<div class="agree" id="agree"><ul>'+c.lines.map(function(l){return '<li>'+e(l)+'</li>'}).join("")+'</ul><p class="small">Asked once. '+c.links.map(function(l){return link(l.url,l.label)}).join(", ")+'</p><label class="tick"><input type="checkbox" id="yes"'+(S.yes?" checked":"")+'><span>'+e(c.agree)+'</span></label></div>'}
function step(){
 if(S.sent)return sentHtml();
 var st=steps(),k=st[S.i],last=S.i===st.length-1,h='<div id="rf"><p class="small">'+(S.i?"Step "+(S.i+1)+" of "+st.length:"")+'</p>',H=function(t){return '<h2 tabindex="-1" id="qh">'+e(t)+'</h2>'};
 if(k==="outcome")h+=H("Did this happen to you? How did it turn out?")+opts(F.outcomes,S.a.outcome);
 else if(k==="text")h+='<h2 tabindex="-1" id="qh"><label for="rt">Anything to add? (optional)</label></h2><textarea id="rt" maxlength="'+F.textMax+'" placeholder="No names, phone numbers or addresses, please">'+e(S.text)+'</textarea>'+(S.ask?terms():"");
 else{var q=F.questions.filter(function(x){return x.id===k})[0];h+=H(q.q)+opts(q.opts,S.a[k])}
 h+='<p class="err" id="rerr" role="alert"'+(S.err?"":" hidden")+'>'+e(S.err||"")+'</p>';
 if(S.i)h+='<div class="acts">'+btn("back","Back")+(last?btn("send","Submit","b pri"):btn("next",S.a[k]?"Next":"Skip"))+'</div>';
 return h+'</div>';
}
function go(i){S.i=i;S.at=i?"form":"";S.err="";draw(true)}
function act(k,b){
 if(k==="pick"){S.a[steps()[S.i]]=b.getAttribute("data-v");go(S.i+1)}
 else if(k==="next")go(S.i+1);
 else if(k==="back")go(S.i-1);
 else if(k==="send")sendIt(b);
}
app.addEventListener("input",function(ev){var t=ev.target;if(t.id==="rt")S.text=t.value;if(t.id==="yes")S.yes=t.checked;if(S.err&&t.type==="checkbox"){S.err="";document.getElementById("rerr").hidden=true;size()}});
function fail(t){S.err=t;var x=document.getElementById("rerr"),b=app.querySelector("[data-act=send]");x.textContent=t;x.hidden=false;if(b){b.disabled=false;b.textContent="Submit";b.focus()}size()}
function callTool(name,args){
 if(window.openai&&window.openai.callTool)return window.openai.callTool(name,args).then(function(r){return r||null},function(){return null});
 return req("tools/call",{name:name,arguments:args},60000);
}
function sendIt(b){
 var f=F,args={ticket:f.ticket,outcome:S.a.outcome,answers:{},text:S.text};
 f.questions.forEach(function(q){if(S.a[q.id])args.answers[q.id]=S.a[q.id]});
 if(S.ask){args.age_ok=args.consent_ok=!!S.yes;if(!S.yes)return fail("Please tick the box, then press Submit.")}
 else args.receipt=getReceipt();
 S.err="";document.getElementById("rerr").hidden=true;b.disabled=true;b.textContent="Sending…";
 callTool("submit_report",args).then(function(r){
  if(F!==f)return;
  var m=r&&(r._meta||r.meta)&&(r._meta||r.meta)["eds/sent"],s=r&&r.structuredContent;
  if(r&&!r.isError&&s&&s.kind==="sent"){if(m&&m.receipt)setReceipt(m.receipt);S.sent={repeat:s.repeat,code:m&&m.code};S.at="form";draw(true);return}
  var t=r&&r.isError&&r.content&&r.content[0]&&r.content[0].text;
  if(t&&/tick the box/.test(t)&&!S.ask){setReceipt(null);S.ask=true;S.err="Our wording has changed, so please read this and tick the box.";draw(true);return}
  fail(t||"We didn't get an answer, so we can't tell if it was sent. Press Submit again. It won't count twice.");
 });
}
function sentHtml(){var x=S.sent;return '<div id="sent"><h2 tabindex="-1" id="qh">'+(x.repeat?"We already have this one":"Thank you. We got your report")+'</h2><p class="q">'+(x.repeat?"It won't be counted twice.":"Someone checks it before it counts.")+'</p>'+(x.code?'<p class="q">This is your private code. Save it now, because we can\\'t show it again. You can use it to check on your report or delete it.</p><div class="code">'+e(x.code)+'</div><div class="acts">'+a("https://ethicaldatasource.com/my","Check or delete a report")+'</div>':"")+'</div>'}
/*endform*/
function render(d,meta){
 if(!d||!d.kind||d.kind==="sent")return;
 var key=d.id||d.reportUrl||"";if(S&&key&&S.key===key)return; // the app sent the same result again: keep the person's place
 app.removeAttribute("aria-live");F=(meta&&meta["eds/form"])||null;S={d:d,key:key,at:"",page:0,i:0,a:{},text:""};
 /*form*/if(F)S.ask=!agreed(F);/*endform*/
 if(d.kind!=="search"){draw();return}
 var h=head(d.results.length?"Matching topics":"No matching topic yet");
 if(d.results.length)h+='<ul>'+d.results.slice(0,4).map(function(r){return '<li><a href="'+e(safe(r.url))+'" target="_blank" rel="noopener noreferrer">'+e(r.title)+'</a></li>'}).join("")+'</ul>';
 app.innerHTML=h+'<div class="acts">'+a(d.newTopicUrl,"Start a new topic on the website")+'</div>';size();
}
app.addEventListener("click",function(ev){var t=ev.target.closest&&ev.target.closest("a");if(!t)return;var u=t.getAttribute("href");if(!u||u==="#"){ev.preventDefault();return}if(t.id==="lnko")return; // a plain browser link, on purpose
 var web=u.indexOf("https:")===0;if(web&&direct){setTimeout(function(){stuck(u)},1500);return} // this app says it can't open links for us: let the browser do it
 ev.preventDefault();var late=web&&setTimeout(function(){stuck(u)},1500);
 if(window.openai&&window.openai.openExternal){window.openai.openExternal({href:u});return}
 req("ui/open-link",{url:u}).then(function(r){if(r===null){try{window.open(u,"_blank","noopener")}catch(x){}}if(web&&(r===null||r.isError)){clearTimeout(late);stuck(u)}})});
// Some apps refuse to open a link, or do nothing and say it worked. So the address is always there to copy (Jordan, 24 Dec).
function stuck(u){var o=document.getElementById("lnk");if(o)o.parentNode.removeChild(o);
 app.insertAdjacentHTML("beforeend",'<div id="lnk" class="lnk" role="status"><div><span>Didn\\'t open?</span><a class="b pri" id="lnko" href="'+e(u)+'" target="_blank" rel="noopener noreferrer">Open in your browser</a></div><div><input id="lnku" aria-label="Link to copy" readonly value="'+e(u)+'"><button type="button" class="b" id="lnkc">Copy</button></div></div>');
 var i=document.getElementById("lnku"),b=document.getElementById("lnkc");
 function pick(){i.focus();i.select();i.setSelectionRange(0,u.length)}
 i.addEventListener("focus",function(){i.select()});
 b.addEventListener("click",function(){pick();var ok=false;try{ok=document.execCommand("copy")}catch(x){}
  if(ok){b.textContent="Copied";return}
  var c=navigator.clipboard;if(c&&c.writeText)c.writeText(u).then(function(){b.textContent="Copied"},function(){b.textContent="Selected"});else b.textContent="Selected"});size()}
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
 if(r){theme(r.hostContext);var hc=r.hostCapabilities;direct=!!hc&&!hc.openLinks&&!(window.openai&&window.openai.openExternal);send({jsonrpc:"2.0",method:"ui/notifications/initialized",params:{}})}
});
var shown=null;
function fromOpenAI(){var o=window.openai;if(o){if(o.theme)theme({theme:o.theme});if(o.toolOutput&&o.toolOutput!==shown){shown=o.toolOutput;render(o.toolOutput,o.toolResponseMetadata)}}}
fromOpenAI();window.addEventListener("openai:set_globals",fromOpenAI);
if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);
})();
</script></body></html>`;
}
