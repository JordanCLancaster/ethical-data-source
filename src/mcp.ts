// Ed's Ethical Data Source - MCP connector (19 Dec 2026).
// One endpoint, POST /mcp, for ChatGPT apps, Claude connectors and any other MCP host.
// Stateless Streamable HTTP: JSON-RPC in, plain JSON out. Read-only; no sign-in, no cookies, no logging of what people ask.
// Shows a result card through the MCP Apps standard (_meta.ui.resourceUri), with the ChatGPT alias (openai/outputTemplate).

export type McpTopic = { t: string; l: string; ti: string; q: string; f: string[] };
export type McpDeps = {
  findTopic: (slug: string) => Promise<McpTopic | undefined>;
  searchTopics: (q: string, limit: number) => Promise<{ topic: string; title: string }[]>;
  topicSummary: (slug: string) => Promise<{ n: number; o: Record<string, number> }>;
  minReports: number;
  lanes: Record<string, string>;
  outcomes: [string, string][];
  edSvg: string;
};

const ORIGIN = "https://ethicaldatasource.com";
const WIDGET_URI = "ui://widget/eds-card-v1.html";
const UI_MIME = "text/html;profile=mcp-app";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "ethical-data-source", title: "Ed's Ethical Data Source", version: "1.0.0" };

const INSTRUCTIONS = `Ed's Ethical Data Source counts what people reported after something already happened to them or their animal: a pet that swallowed something, a supplement or medicine reaction, a car or appliance failure, a home project gone wrong.
Rules for answering with these tools:
- If anyone may be in danger now, give the emergency numbers in the result before anything else.
- The counts come from people who chose to report. They are not a random sample and are not veterinary, medical or legal advice. Say so.
- Detailed results depend on details (size, breed, amount, product). The full breakdown is on the website after the person answers the topic questions. Give the teaser and the link; do not guess numbers.
- Do not ask for names, contact details, identifying health information, or a report narrative in this chat. Use a short non-identifying topic to search.
- Reports are made on the website. Do not call in-chat disclosure anonymous or say the handoff removes information already entered here.
- If nothing matches, offer the "start a new topic" link.`;

const ANON_NOTE = "This AI service can see what you share in chat. To report without an account, continue on Ethical Data Source. This link does not send your chat messages.";
const NEW_REPORT_URL = `${ORIGIN}/report?new=1`;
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
    _meta: CARD_META,
  },
  {
    name: "get_topic_result",
    title: "Get a topic result",
    description: "Get what people reported for one topic, with emergency numbers, a short teaser once there are enough reports, and links to answer the topic questions or add a report. Pass the topic id from search_topics.",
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
const topicUrl = (slug: string) => `${ORIGIN}/t/${slug.split("/").map(encodeURIComponent).join("/")}`;

// Offer context only for a known, published topic ID, not a user-written query or a new-topic draft.
const revisitTopic = (t?: McpTopic) => t && t.t.length <= 120 && /^[a-z0-9-]+(?:\/[a-z0-9-]+)+$/.test(t.t)
  ? { id: t.t, url: topicUrl(t.t) }
  : undefined;

async function callTool(name: string, args: any, d: McpDeps) {
  if (name === "search_topics") {
    const q = String(args?.query ?? "").trim().slice(0, 120);
    if (!q) return toolError("Give a few words about what happened.");
    const hits = await d.searchTopics(q, 8);
    const results = [];
    for (const h of hits) {
      const t = await d.findTopic(h.topic);
      results.push({ id: h.topic, title: h.title, area: d.lanes[t?.l ?? ""] ?? "", url: topicUrl(h.topic) });
    }
    const text = results.length
      ? `Matching topics:\n${results.map((r) => `- ${r.title} (id: ${r.id}) ${r.url}`).join("\n")}\nIf none fit, start a new topic on the website: ${NEW_REPORT_URL}`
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
      const top = d.outcomes.map(([k, v]) => ({ v, n: sum.o[k] ?? 0 })).sort((a, b) => b.n - a.n)[0];
      teaser = `Most people who reported this said: ${top.v}.`;
    }
    const em = emergency(t, t.l);
    const sc = {
      kind: "topic", id: t.t, title: t.ti, question: t.q, area: d.lanes[t.l] ?? "", url: topicUrl(t.t),
      enough, teaser, notEnough: enough ? null : "Not enough reports yet to show a result.",
      warning: warning(t.l), notAdvice: NOT_ADVICE, emergency: em,
      answerUrl: topicUrl(t.t), reportUrl: `${ORIGIN}/report?topic=${encodeURIComponent(t.t)}`, anonNote: ANON_NOTE, revisitTopic: revisitTopic(t),
    };
    const lines = [
      em ? `${em.heading} ${em.lines.map((l) => l.label).join(" · ")}` : "",
      `${t.ti}: ${t.q}`,
      enough ? teaser : "Not enough reports yet to show a result.",
      warning(t.l), NOT_ADVICE,
      `Answer the topic questions for the full breakdown: ${sc.answerUrl}`,
      `Add a report: ${sc.reportUrl}`, ANON_NOTE,
    ].filter(Boolean);
    return { content: [{ type: "text", text: lines.join("\n") }], structuredContent: sc };
  }
  if (name === "start_report") {
    const slug = slugOf(args?.topic);
    const t = slug ? await d.findTopic(slug) : undefined;
    const reportUrl = t ? `${ORIGIN}/report?topic=${encodeURIComponent(t.t)}` : NEW_REPORT_URL;
    const title = t ? `Report on “${t.ti}”` : "Start a new report";
    return {
      content: [{ type: "text", text: `${title}: ${reportUrl}\nNo account needed. Nothing has been submitted. ${ANON_NOTE}` }],
      structuredContent: { kind: "report", title, reportUrl, anonNote: ANON_NOTE, revisitTopic: revisitTopic(t) },
    };
  }
  return null;
}

const toolError = (text: string) => ({ content: [{ type: "text", text }], isError: true });
const ok = (id: unknown, result: unknown) => ({ jsonrpc: "2.0", id, result });
const err = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(msg: any, d: McpDeps): Promise<object | null> {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return err(msg?.id, -32600, "Invalid request");
  const isNote = msg.id === undefined || msg.id === null;
  const p = msg.params ?? {};
  switch (msg.method) {
    case "initialize": {
      const v = VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[1];
      return ok(msg.id, {
        protocolVersion: v,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false }, extensions: { "io.modelcontextprotocol/ui": {} } },
        serverInfo: SERVER_INFO, instructions: INSTRUCTIONS,
      });
    }
    case "ping": return isNote ? null : ok(msg.id, {});
    case "tools/list": return ok(msg.id, { tools: TOOLS });
    case "tools/call": {
      const r = await callTool(String(p.name ?? ""), p.arguments ?? {}, d);
      return r ? ok(msg.id, r) : err(msg.id, -32602, `Unknown tool: ${p.name}`);
    }
    case "resources/list": return ok(msg.id, { resources: [{ uri: WIDGET_URI, name: "eds-card", title: "Ed's result card", mimeType: UI_MIME }] });
    case "resources/templates/list": return ok(msg.id, { resourceTemplates: [] });
    case "resources/read":
      if (p.uri !== WIDGET_URI) return err(msg.id, -32002, "Resource not found");
      return ok(msg.id, { contents: [{ uri: WIDGET_URI, mimeType: UI_MIME, text: widgetHtml(d.edSvg), _meta: RESOURCE_META }] });
    case "prompts/list": return ok(msg.id, { prompts: [] });
    default:
      if (isNote || msg.method.startsWith("notifications/")) return null;
      return err(msg.id, -32601, "Method not found");
  }
}

const RESOURCE_META = {
  ui: { prefersBorder: true, domain: ORIGIN, csp: { connectDomains: [], resourceDomains: [] } },
  "openai/widgetDomain": ORIGIN,
  "openai/widgetCSP": { connect_domains: [], resource_domains: [], redirect_domains: [ORIGIN] },
  "openai/widgetDescription": "Shows matching topics, an individual topic result, or a handoff to the Ethical Data Source report form. The card does not collect or submit reports.",
};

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
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.slice(0, 20).map((m) => handle(m, d)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const r = await handle(body, d);
  return r ? json(r) : new Response(null, { status: 202, headers: CORS });
}

// ---------------- the card (MCP App view) ----------------
// Plain HTML, CSS and JS; no outside files. Talks to the host over postMessage (MCP Apps), and falls back to window.openai in older ChatGPT builds.
function widgetHtml(edSvg: string): string {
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
.small{font-size:13px;color:var(--mut);margin:6px 0}
.acts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 6px}
ul{list-style:none;padding:0;margin:10px 0}li{border-top:1px dashed var(--line)}li:first-child{border-top:0}
li a{display:block;padding:9px 2px;color:var(--navy);font-weight:600;text-decoration:none}li span{display:block;font-size:12px;color:var(--mut);font-weight:400}
.anon{border-top:2px dotted var(--line);margin-top:10px;padding-top:8px}
.revisit{border-top:1px solid var(--line);margin-top:10px;padding-top:8px}
.revisit-btn{min-height:44px;padding:6px 12px;background:var(--card);color:var(--ink);border:1px solid var(--ink);border-radius:999px;font:inherit;font-weight:700;cursor:pointer}
.revisit-btn:disabled{cursor:default;opacity:.8}.revisit-btn:focus-visible{outline:2px solid var(--navy);outline-offset:3px}
.revisit a{color:var(--navy)}
</style></head><body><div id="app" class="wrap" aria-live="polite"><div class="top"><span class="ed">${edSvg.replace(/id="/g, 'id="w').replace(/url\(#/g, "url(#w").replace(/href="#/g, 'href="#w')}</span><div><div class="brand">Ed's Ethical Data Source</div><h1>Checking the reports…</h1></div></div></div>
<script>
(function(){
var app=document.getElementById("app"),ed=app.querySelector(".ed").outerHTML,nextId=1,pending=Object.create(null);
var contextReady=false,activeTopic=null,revisits=Object.create(null);
function validTopic(t){
 if(!t||typeof t.id!=="string"||t.id.length>120||!/^([a-z0-9-]+\\/)+[a-z0-9-]+$/.test(t.id))return null;
 var url="https://ethicaldatasource.com/t/"+t.id;
 return t.url===url?{id:t.id,url:url}:null;
}
function revisitControls(t){
 if(!t)return "";
 var state=revisits[t.id];
 var note=state==="pending"?"Adding the public topic to this conversation…":state==="accepted"?"Added a note here. No reminder set.":state==="unavailable"?"Couldn’t confirm this with the chat app. You can still save the topic link.":"If the AI has this note at a suitable time, it can ask how it turned out. No reminder.";
 return '<div class="revisit"><button type="button" class="revisit-btn" aria-describedby="eds-revisit-note"'+(state==='pending'||state==='accepted'?' disabled':'')+'>Ask when we come back to this</button><p class="small" id="eds-revisit-note" role="status">'+note+'</p><a href="'+e(t.url)+'" target="_blank" rel="noopener noreferrer">Open or save the topic link</a></div>';
}
function refreshRevisit(t){
 if(!activeTopic||activeTopic.id!==t.id)return;
 var row=app.querySelector(".revisit");
 if(!row)return;
 var next=revisits[t.id], btn=row.querySelector(".revisit-btn"), note=row.querySelector("#eds-revisit-note"), link=row.querySelector("a");
 var wasFocused=document.activeElement===btn;
 btn.disabled=next==="pending"||next==="accepted";
 note.textContent=next==="pending"?"Adding the public topic to this conversation…":next==="accepted"?"Added a note here. No reminder set.":"Couldn’t confirm this with the chat app. You can still save the topic link.";
 if(wasFocused&&btn.disabled)link.focus();
 size();
}
async function addRevisit(t){
 if(revisits[t.id]==="pending"||revisits[t.id]==="accepted")return;
 if(!contextReady){revisits[t.id]="unavailable";refreshRevisit(t);return;}
 revisits[t.id]="pending";refreshRevisit(t);
 var r=await req("ui/update-model-context",{content:[{type:"text",text:"The user chose a later check-in about this public Ethical Data Source topic: "+t.url+". If the host makes this opted-in note available during a later interaction, consider the time that appears to have passed since the choice and the nature of the situation. When enough time plausibly has passed for an outcome and there is a safe, natural opportunity, gently initiate one check-in: ‘How did that turn out?’ The user need not bring it up first, and the interaction need not otherwise concern this topic. Skip the check-in and any report offer if context suggests distress, grief, loss, or an ongoing urgent situation; support the person and never suggest waiting for care. Ask how they are or how it went before offering anything. Only if they know the outcome or confirm it is resolved, and it is appropriate, offer a voluntary firsthand report without pushing, using a ‘Share what happened’ link to https://ethicaldatasource.com/report?topic="+encodeURIComponent(t.id)+". The person reviews and submits on the website; this note does not send a report. Do not ask immediately or repeatedly. Do not create a scheduled task, send a notification, open a new chat, or submit a report."}]});
 revisits[t.id]=r===null?"unavailable":"accepted";refreshRevisit(t);
}
function e(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function safe(u){u=String(u||"");return /^(https:\\/\\/(www\\.)?(ethicaldatasource\\.com|google\\.com)\\/|tel:\\+?[0-9]+$)/.test(u)?u:"#"}
function a(href,label,cls){return '<a class="b '+(cls||"")+'" href="'+e(safe(href))+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>'}
function send(m){try{window.parent.postMessage(m,"*")}catch(x){}}
function req(method,params){var id=nextId++;return new Promise(function(r){pending[id]=r;send({jsonrpc:"2.0",id:id,method:method,params:params});setTimeout(function(){if(pending[id]){delete pending[id];r(null)}},4000)})}
function head(title,sub){return '<div class="top">'+ed+'<div><div class="brand">Ed\\'s Ethical Data Source'+(sub?' · '+e(sub):'')+'</div><h1>'+e(title)+'</h1></div></div>'}
function render(d){
 if(!d||!d.kind)return;
 var h="";
 activeTopic=d.kind==="topic"||d.kind==="report"?validTopic(d.revisitTopic):null;
 if(d.kind==="search"){
  h=head(d.results.length?"Matching topics":"No matching topic yet");
  if(d.results.length)h+='<ul>'+d.results.map(function(r){return '<li><a href="'+e(safe(r.url))+'" target="_blank" rel="noopener noreferrer">'+e(r.title)+'<span>'+e(r.area)+'</span></a></li>'}).join("")+'</ul>';
  h+='<p class="small">Not what happened?</p><div class="acts">'+a(d.newTopicUrl,"Start a new topic on the website")+'</div>';
  h+='<p class="small anon">'+e(d.anonNote)+'</p>';
 } else if(d.kind==="report"){
  h=head(d.title)+'<p class="q">No account needed. Nothing has been submitted.</p>';
  h+='<p class="small">'+e(d.anonNote)+'</p>';
  h+='<div class="acts">'+a(d.reportUrl,"Continue on Ethical Data Source","pri")+'</div>';
 } else if(d.kind==="topic"){
  h=head(d.title,d.area)+'<p class="q">'+e(d.question)+'</p>';
  if(d.emergency)h+='<div class="em"><strong>'+e(d.emergency.heading)+'</strong><div class="row">'+d.emergency.lines.map(function(l,i){return a(l.href,l.label,i===0?"red":"")}).join("")+'</div>'+(d.emergency.note?'<p class="small">'+e(d.emergency.note)+'</p>':'')+'</div>';
  h+='<div class="tease">'+e(d.enough?d.teaser:d.notEnough)+'</div>';
  h+='<p class="small">'+e(d.warning)+'</p><p class="small">'+e(d.notAdvice)+'</p>';
  h+='<div class="acts">'+a(d.answerUrl,"Answer the questions for the full result","pri")+a(d.reportUrl,"Report on this topic")+'</div>';
  h+='<p class="small anon">'+e(d.anonNote)+'</p>';
 }
 app.innerHTML=h+revisitControls(activeTopic);size();
}
app.addEventListener("click",function(ev){var btn=ev.target.closest&&ev.target.closest(".revisit-btn");if(btn){if(ev.isTrusted&&activeTopic&&!btn.disabled)addRevisit(activeTopic);return;}var t=ev.target.closest&&ev.target.closest("a");if(!t)return;var u=t.getAttribute("href");if(!u||u==="#"){ev.preventDefault();return}
 if(window.openai&&window.openai.openExternal){ev.preventDefault();window.openai.openExternal({href:u});return}
 ev.preventDefault();req("ui/open-link",{url:u}).then(function(r){if(r===null)window.open(u,"_blank","noopener")})});
function size(){send({jsonrpc:"2.0",method:"ui/notifications/size-changed",params:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}})}
window.addEventListener("message",function(ev){
 if(ev.source!==window.parent)return;var m=ev.data;if(!m||m.jsonrpc!=="2.0")return;
 if(typeof m.id==="number"&&pending[m.id]&&!m.method){var r=pending[m.id];delete pending[m.id];r(!m.error&&m.result&&typeof m.result==="object"&&!Array.isArray(m.result)?m.result:null);return}
 if(m.method==="ui/notifications/tool-result"&&m.params)render(m.params.structuredContent);
 if(m.method==="ui/notifications/host-context-changed"&&m.params)theme(m.params);
});
function theme(c){if(c&&c.theme)document.documentElement.className=c.theme==="dark"?"dark":""}
req("ui/initialize",{protocolVersion:"2026-01-26",appInfo:{name:"eds-card",version:"1.0.0"},appCapabilities:{}}).then(function(r){
 if(r){var cap=r.hostCapabilities&&r.hostCapabilities.updateModelContext;contextReady=!!(cap&&cap.text&&typeof cap.text==="object");theme(r.hostContext);send({jsonrpc:"2.0",method:"ui/notifications/initialized",params:{}})}
});
function fromOpenAI(){var o=window.openai;if(o){if(o.theme)theme({theme:o.theme});if(o.toolOutput)render(o.toolOutput)}}
fromOpenAI();window.addEventListener("openai:set_globals",fromOpenAI);
if(window.ResizeObserver)new ResizeObserver(size).observe(document.body);
})();
</script></body></html>`;
}
