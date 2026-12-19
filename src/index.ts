// Ethical Data Source - v1 Worker (19 Dec 2026)
// Pages, report intake, code-based delete with a grace period, batch summaries via cron.
import { icon } from "./icons";
import TOPICS from "./topics.json";
import LEGAL from "./legal.md";
import CONSENT_DOC from "./consent.md";

export interface Env {
  CORE: D1Database;
  VAULT: KVNamespace;
  RAW: R2Bucket;
  AUDIT: R2Bucket;
  PHOTO_TMP?: R2Bucket;
  RESEARCH?: R2Bucket;
  MIN_REPORTS_TO_PUBLISH?: string;
  DELETE_GRACE_DAYS?: string;
}

type Topic = { t: string; l: string; ti: string; q: string; f: string[] };
const TOPIC_LIST = TOPICS as Topic[];
const TOPIC_MAP = new Map(TOPIC_LIST.map((x) => [x.t, x]));

// Per-topic look for cards: Lucide icon, tint colours, one-line description, example topics (titles must exist).
const LANE_META: Record<string, { icon: string; bg: string; fg: string; blurb: string; ex: string[] }> = {
  pets: { icon: "paw-print", bg: "#FEF3C7", fg: "#92400E", blurb: "Something your pet ate, touched or got into.", ex: ["Dog swallowed a sock", "Dog ate cooked chicken bones", "Bird ate avocado"] },
  supplements: { icon: "leaf", bg: "#DCFCE7", fg: "#166534", blurb: "Vitamins, energy drinks, pre-workout and herbal products.", ex: ["Heart racing on pre-workout", "Vitamin D and heart palpitations", "Black or green stool on iron"] },
  prescriptions: { icon: "pill", bg: "#EDE9FE", fg: "#5B21B6", blurb: "Medicines, mix-ups, side effects and stopping a drug.", ex: ["Benadryl with alcohol", "NyQuil after drinking", "Used an expired EpiPen"] },
  cars: { icon: "car", bg: "#E0F2FE", fg: "#075985", blurb: "Breakdowns, recalls, repairs and what got covered.", ex: ["Highway tire blowout", "Nissan Rogue CVT failure", "Park-it / do-not-drive recall"] },
  appliances: { icon: "plug", bg: "#FFEDD5", fg: "#9A3412", blurb: "Fires, failures, batteries and warranty fights.", ex: ["Dryer caught fire", "Phone battery swelled", "Microwave sparked, smoked or caught fire"] },
  diy: { icon: "hammer", bg: "#E2E8F0", fg: "#334155", blurb: "Cleaners, fumes, tools and home projects.", ex: ["Mixed bleach and vinegar", "Mixed bleach and ammonia", "Used paint thinner or mineral spirits indoors"] },
  other: { icon: "sparkles", bg: "#FCE7F3", fg: "#9D174D", blurb: "Beauty, food, moving, packages and everything else.", ex: ["Package stolen from porch (on camera)", "Infected new tattoo", "Mover held belongings for more money"] },
};
const POPULAR = ["Dog ate cooked chicken bones", "Mixed bleach and ammonia", "Heart racing after an energy drink", "Phone battery swelled", "Package stolen from porch (on camera)"];
const TITLE_MAP = new Map(TOPIC_LIST.map((x) => [x.ti, x]));
const laneCount = (k: string) => TOPIC_LIST.filter((x) => x.l === k).length;
function laneCards(): string {
  return `<div class="cards">${Object.entries(LANES).map(([k, v]) => {
    const m = LANE_META[k];
    const ex = m.ex.map((t) => TITLE_MAP.get(t)).filter(Boolean).map((t) => `<li><a href="/t/${t!.t}">${esc(t!.ti)}</a></li>`).join("");
    return `<article class="lcard" style="--bg:${m.bg};--fg:${m.fg}">
<a class="lhead" href="/${k}"><span class="lic">${icon(m.icon, "ic ic-lg")}</span><span><span class="ltitle">${esc(v)}</span><span class="lcount">${laneCount(k)} topics</span></span>${icon("chevron-right", "ic chev")}</a>
<p class="lblurb">${esc(m.blurb)}</p>${ex ? `<ul class="lex">${ex}</ul>` : ""}<a class="lall" href="/${k}">See all ${laneCount(k)} topics ${icon("arrow-right", "ic ic-sm")}</a></article>`;
  }).join("")}</div>`;
}

const CONSENT_VERSION = "consent-statement-v1-2026-12-19";
const LANES: Record<string, string> = {
  pets: "Pets",
  supplements: "Supplements",
  prescriptions: "Prescriptions and medicines",
  cars: "Cars",
  appliances: "Appliances and electronics",
  diy: "Home and DIY",
  other: "Something else",
};
const OUTCOMES: [string, string][] = [
  ["fine", "Fine, no problems"],
  ["sick", "Got sick, got better"],
  ["vet", "Needed a vet or doctor"],
  ["died", "Died"],
  ["ongoing", "Still going on or not sure yet"],
];
const FOUND: [string, string][] = [
  ["", "Choose (optional)"],
  ["search", "A search engine"],
  ["ai", "An AI app"],
  ["vet", "A vet clinic or doctor"],
  ["social", "Social media"],
  ["friend", "A friend"],
  ["other", "Something else"],
];
const MASS_DELETE_PER_HOUR = 25;
const graceDays = (env: Env) => Math.max(1, Number(env.DELETE_GRACE_DAYS ?? "14") || 14);

// ---------------- helpers ----------------
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const month = () => new Date().toISOString().slice(0, 7);
function rand(n = 20): string {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I, easier to read back
  const b = crypto.getRandomValues(new Uint8Array(n));
  let s = "";
  for (const x of b) s += a[x % 32];
  return s;
}
async function sha(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function scrub(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email removed]")
    .replace(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, "[phone removed]")
    .replace(/https?:\/\/\S+/g, "[link removed]")
    .replace(/\b\d{1,5}\s+\w+(\s\w+)?\s(street|st|avenue|ave|road|rd|drive|dr|lane|ln|court|ct|blvd)\b/gi, "[address removed]");
}
const lim = (s: FormDataEntryValue | null, n = 8000) => String(s ?? "").slice(0, n);

// ---------------- migrations + seed ----------------
let ready = false;
const DDL = [
  `CREATE TABLE IF NOT EXISTS reports (report_id TEXT PRIMARY KEY, raw_key TEXT NOT NULL, lane TEXT NOT NULL, topic TEXT NOT NULL, template_id TEXT NOT NULL, template_ver INTEGER NOT NULL, source TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0, age_ok INTEGER NOT NULL, period_month TEXT, region TEXT, subject_json TEXT, event_json TEXT, outcome TEXT, outcome_final TEXT, treatment_json TEXT, extra_json TEXT, free_text_scrub TEXT, trust_weight REAL NOT NULL DEFAULT 0.5, status TEXT NOT NULL DEFAULT 'live', locked INTEGER NOT NULL DEFAULT 0, release_batch TEXT, supersedes TEXT)`,
  `CREATE INDEX IF NOT EXISTS idx_reports_topic ON reports(topic, status)`,
  `CREATE TABLE IF NOT EXISTS topics (topic TEXT PRIMARY KEY, lane TEXT NOT NULL, title TEXT NOT NULL, question TEXT NOT NULL, synonyms TEXT, research_json TEXT, status TEXT NOT NULL DEFAULT 'live', approved_by TEXT, approved_at INTEGER)`,
  `CREATE VIRTUAL TABLE IF NOT EXISTS topics_fts USING fts5(topic, title, question, synonyms)`,
  `CREATE TABLE IF NOT EXISTS search_misses (phrase_norm TEXT PRIMARY KEY, hits INTEGER NOT NULL DEFAULT 1, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, candidate_id TEXT)`,
  `CREATE TABLE IF NOT EXISTS topic_candidates (candidate_id TEXT PRIMARY KEY, proposed_topic TEXT NOT NULL, lane TEXT, source TEXT NOT NULL, demand INTEGER NOT NULL DEFAULT 0, draft_json TEXT, research_json TEXT, confidence REAL, status TEXT NOT NULL DEFAULT 'queued', merged_into TEXT, decided_by TEXT, decided_at INTEGER, reason TEXT, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS topic_flags (candidate_id TEXT NOT NULL, flag TEXT NOT NULL, detail TEXT, cleared_by TEXT, cleared_at INTEGER, PRIMARY KEY (candidate_id, flag))`,
  `CREATE TABLE IF NOT EXISTS moderation_queue (flag_id TEXT PRIMARY KEY, report_id TEXT NOT NULL, reason TEXT NOT NULL, ai_verdict TEXT, human_decision TEXT, decided_by TEXT)`,
];
async function ensure(env: Env) {
  if (ready) return;
  await env.CORE.batch(DDL.map((q) => env.CORE.prepare(q)));
  // The live eds-core was created from an earlier schema; add newer columns if missing.
  for (const col of ["status TEXT NOT NULL DEFAULT 'live'", "approved_by TEXT", "approved_at INTEGER"]) {
    try { await env.CORE.prepare(`ALTER TABLE topics ADD COLUMN ${col}`).run(); } catch { /* already there */ }
  }
  const c = await env.CORE.prepare("SELECT COUNT(*) AS n FROM topics").first<{ n: number }>();
  if (!c || c.n === 0) {
    const now = Date.now();
    for (let i = 0; i < TOPIC_LIST.length; i += 40) {
      const st: D1PreparedStatement[] = [];
      for (const x of TOPIC_LIST.slice(i, i + 40)) {
        st.push(env.CORE.prepare("INSERT OR IGNORE INTO topics (topic,lane,title,question,status,approved_by,approved_at) VALUES (?,?,?,?,'live','jordan',?)").bind(x.t, x.l, x.ti, x.q, now));
        st.push(env.CORE.prepare("INSERT INTO topics_fts (topic,title,question,synonyms) VALUES (?,?,?,?)").bind(x.t, x.ti, x.q, x.t.replace(/[\/-]/g, " ")));
      }
      await env.CORE.batch(st);
    }
  }
  ready = true;
}

// ---------------- layout ----------------
// Dyslexia-friendly by default: Atkinson Hyperlegible (OFL), Lexend (OFL) as the "Easier reading" option,
// line-height 1.6, left-aligned, never justified, ~70ch lines, no italics for emphasis,
// dark slate on warm off-white (no pure black on pure white).
const CSS = `
@font-face{font-family:Atkinson;src:url(/fonts/atkinson-hyperlegible-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Atkinson;src:url(/fonts/atkinson-hyperlegible-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:swap}
@font-face{font-family:Lexend;src:url(/fonts/lexend-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Lexend;src:url(/fonts/lexend-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:swap}
*{box-sizing:border-box}
html{font-family:Atkinson,Verdana,Arial,sans-serif;font-size:18px}html.lx{font-family:Lexend,Verdana,Arial,sans-serif;font-size:18px}
body{margin:0;color:#1E293B;background:#FAF8F3;line-height:1.6;text-align:left;letter-spacing:.01em;word-spacing:.08em}
p,li,label,dd{max-width:70ch;text-align:left}em,i{font-style:normal;font-weight:700}
h1,h2,h3{line-height:1.3;color:#0F2A3D}a{color:#0C4A6E;text-underline-offset:3px}
.wrap{max-width:1120px;margin:0 auto;padding:0 16px}
header{background:#0C4A6E;color:#FFFEFA}header .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px}
header a{color:#FFFEFA;text-decoration:none}.logo{font-weight:700;font-size:20px;display:inline-flex;align-items:center;gap:10px}.logo img{border-radius:50%;background:#FAF8F3;border:2px solid #F59E0B}.nav a{margin-left:14px}
.textset{position:relative}.textset summary{list-style:none;display:inline-flex;align-items:center;gap:6px;padding:8px 10px;border:1px solid #BAE6FD;border-radius:8px;cursor:pointer;min-height:44px;font-weight:700}.textset summary::-webkit-details-marker{display:none}
.textmenu{position:absolute;right:0;top:calc(100% + 6px);z-index:20;background:#FFFEFA;color:#1E293B;border:1px solid #CBD5E1;border-radius:12px;padding:12px;min-width:190px;box-shadow:0 8px 24px rgba(15,42,61,.15)}
.textmenu button{display:block;width:100%;text-align:left;font:inherit;padding:10px;margin:4px 0;border:1px solid #CBD5E1;border-radius:8px;background:#fff;color:#0C4A6E;cursor:pointer}.textmenu button[aria-pressed=true]{border:2px solid #0C4A6E;font-weight:700}
.textmenu button[data-font=lx]{font-family:Lexend,Verdana,sans-serif}
.newbar{background:#E0F2FE;color:#0C4A6E;font-size:16px;padding:8px 0}
.banner{background:#FEF2F2;border-left:6px solid #DC2626;border-radius:10px;padding:14px;margin:16px 0}
.banner h2{margin:0 0 8px;font-size:19px;color:#991B1B}.btns{display:flex;flex-wrap:wrap;gap:8px}
.btn{display:inline-block;padding:12px 18px;border-radius:10px;background:#0C4A6E;color:#FFFEFA;text-decoration:none;font-weight:700;border:0;font:inherit;font-weight:700;cursor:pointer}
.btn.out{background:#FFFEFA;color:#0C4A6E;border:2px solid #0C4A6E}.btn.red{background:#B91C1C}
.card{background:#FFFEFA;border:1px solid #E2E8F0;border-radius:14px;padding:16px;margin:12px 0}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.tile{display:block;background:#FFFEFA;border:1px solid #CBD5E1;border-radius:12px;padding:16px;text-decoration:none;font-weight:700}
.muted{color:#475569}.small{font-size:16px;color:#475569}
.grid2{display:grid;gap:16px}@media(min-width:900px){.grid2{grid-template-columns:2fr 1fr}}
input[type=text],input[type=search],textarea,select{width:100%;font:inherit;padding:12px;border:1px solid #94A3B8;border-radius:10px;background:#FFFEFA;color:#1E293B}
textarea{field-sizing:content;min-height:110px;max-height:60vh;line-height:1.6}
.opts label{display:block;border:1px solid #CBD5E1;border-radius:10px;padding:12px;margin:6px 0;background:#FFFEFA;cursor:pointer}
.chk{display:flex;gap:12px;align-items:flex-start;margin:12px 0}.chk input{margin-top:5px;width:22px;height:22px;flex:none}
.chk input:disabled+label{color:#64748B}
#consent-box{max-height:260px;overflow:auto;border:1px solid #94A3B8;border-radius:10px;padding:12px;background:#F8FAFC}
#consent-box p,#consent-box li{font-size:16px}#consent-end{display:block;padding:6px;margin-top:6px;border-top:1px dashed #94A3B8;font-weight:700}
.bar{height:16px;background:#0C4A6E;border-radius:8px}.barrow{display:grid;grid-template-columns:200px 1fr 48px;gap:8px;align-items:center;margin:8px 0}
@media(max-width:560px){.barrow{grid-template-columns:1fr 40px}.barrow>div{grid-column:1/-1;order:3}}
.count{background:#EEF2F6;border-radius:12px;padding:14px}
ul.list{padding-left:20px}ul.list li{margin:8px 0}
.ic{width:1.15em;height:1.15em;vertical-align:-.2em;flex:none}.ic-sm{width:1em;height:1em}.ic-lg{width:28px;height:28px}
.nav{display:flex;flex-wrap:wrap;align-items:center;gap:6px 4px}.nav a{display:inline-flex;align-items:center;gap:6px;margin-left:0;padding:8px 10px;border-radius:8px;min-height:44px}
.nav a:hover,.textset summary:hover{background:rgba(255,255,255,.12)}
.hero{padding:28px 0 8px}.hero h1{font-size:clamp(26px,5vw,40px);margin:0 0 8px;max-width:22ch}.hero .lede{font-size:clamp(18px,2.2vw,21px);color:#334155;margin:0 0 18px}
.searchbox{display:flex;gap:8px;align-items:stretch;background:#FFFEFA;border:2px solid #0C4A6E;border-radius:14px;padding:6px;max-width:720px}
.searchbox .ic{align-self:center;margin-left:8px;color:#0C4A6E;width:24px;height:24px}
.searchbox input[type=search]{border:0;padding:10px 6px;min-width:0}.searchbox input:focus{outline:none}.searchbox:focus-within{box-shadow:0 0 0 3px #F59E0B}
.searchbox .btn{display:inline-flex;gap:6px;align-items:center;white-space:nowrap}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px;padding:0;list-style:none}.chips li{margin:0}
.chips a{display:inline-block;background:#FFFEFA;border:1px solid #CBD5E1;border-radius:999px;padding:6px 14px;font-size:16px;text-decoration:none}
.chips a:hover{border-color:#0C4A6E;background:#F0F9FF}
.sechead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin:32px 0 12px}.sechead h2{margin:0;font-size:26px}
.cards{display:grid;gap:14px;grid-template-columns:1fr}@media(min-width:640px){.cards{grid-template-columns:repeat(2,1fr)}}@media(min-width:1000px){.cards{grid-template-columns:repeat(3,1fr)}}
.lcard{background:#FFFEFA;border:1px solid #E2E8F0;border-top:5px solid var(--fg);border-radius:14px;padding:16px;display:flex;flex-direction:column;transition:box-shadow .15s,transform .15s}
.lcard:hover{box-shadow:0 6px 20px rgba(15,42,61,.10);transform:translateY(-2px)}
@media(min-width:1000px){.cards>.lcard:last-child:nth-child(3n+1){grid-column:1/-1;display:grid;grid-template-columns:minmax(260px,1fr) 2fr;column-gap:24px;align-items:start}.cards>.lcard:last-child:nth-child(3n+1) .lex{grid-column:2;grid-row:1/span 3;margin-top:6px}}
@media(min-width:640px) and (max-width:999px){.cards>.lcard:last-child:nth-child(2n+1){grid-column:1/-1}}
@media(prefers-reduced-motion:reduce){.lcard{transition:none}.lcard:hover{transform:none}}
.lhead{display:flex;align-items:center;gap:12px;text-decoration:none;color:#0F2A3D}.lhead .chev{margin-left:auto;color:#64748B}
.lic{display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:var(--bg);color:var(--fg);flex:none}
.ltitle{display:block;font-weight:700;font-size:20px;line-height:1.3}.lcount{display:block;font-size:15px;color:#475569}
.lblurb{margin:10px 0 6px;color:#334155}.lex{list-style:none;padding:0;margin:0 0 10px}.lex li{margin:4px 0;font-size:16px}
.lex li::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--fg);margin:0 8px 2px 2px}
.lall{margin-top:auto;font-weight:700;display:inline-flex;align-items:center;gap:6px;padding-top:4px}
.steps{display:grid;gap:14px;grid-template-columns:1fr;counter-reset:s}@media(min-width:800px){.steps{grid-template-columns:repeat(3,1fr)}}
.step{background:#FFFEFA;border:1px solid #E2E8F0;border-radius:14px;padding:16px}.step .lic{width:44px;height:44px;margin-bottom:8px}.step h3{margin:0 0 4px;font-size:19px}.step p{margin:0;color:#334155}
.stat{display:flex;align-items:center;gap:14px;background:#0C4A6E;color:#FFFEFA;border-radius:14px;padding:18px;margin:28px 0}.stat .ic{width:36px;height:36px}.stat strong{font-size:24px}
.stat p{margin:0;max-width:none}.stat a{color:#FFFEFA}
.pagehead{display:flex;align-items:center;gap:14px;margin:20px 0 4px}.pagehead h1{margin:0}
footer{background:#13202E;color:#D7DEE6;margin-top:48px;padding:32px 0 64px}footer a{color:#EEF2F6;margin-right:16px;display:inline-block;margin-bottom:6px}
.code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:24px;letter-spacing:3px;background:#EEF2F6;padding:12px;border-radius:10px;word-break:break-all}
.md h1{font-size:26px}.md h2{font-size:21px;margin-top:28px}.md h3{font-size:19px}
:focus-visible{outline:3px solid #F59E0B;outline-offset:2px}`;

const ORIGIN = "https://ethicaldatasource.com";
function page(title: string, body: string, desc = "Real outcomes from people it already happened to.", head = ""): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Ed's Ethical Data Source</title><meta name="theme-color" content="#0C4A6E"><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:site_name" content="Ed's Ethical Data Source"><meta property="og:type" content="website">${head}<style>${CSS}</style><script src="/app.js" defer></script></head><body>
<header><div class="wrap"><a class="logo" href="/">Ed's Ethical Data Source</a><nav class="nav" aria-label="Main"><a href="/explore">${icon("compass")}Explore</a><a href="/report">${icon("plus-circle")}Add a report</a><a href="/my">${icon("file-text")}My report</a><details class="textset"><summary aria-label="Text settings">${icon("type")}<span aria-hidden="true">Aa</span></summary><div class="textmenu" role="group" aria-label="Reading font"><p class="small" style="margin:0 0 6px">Reading font</p><button type="button" data-font="std" aria-pressed="true">Standard</button><button type="button" data-font="lx" aria-pressed="false">Easier reading</button></div></details></nav></div></header>
<div class="newbar"><div class="wrap">We're new and growing fast, so we may get things wrong. Spot a problem or have an idea? <a href="/feedback">Tell us</a>.</div></div>
<main class="wrap">${body}</main>
<footer><div class="wrap"><div style="display:flex;align-items:center;gap:14px;margin-bottom:10px"><span style="font-weight:700;color:#FFFEFA;font-size:20px">Ed's Ethical Data Source</span></div>
<p class="small" style="color:#B6C2CF">Reports from people it already happened to. We never ask anyone to test anything. This is not medical, veterinary or legal advice. In an emergency, call 911.</p>
<p><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/consent">Consent and your data</a><a href="/how-we-count">How we count</a><a href="/feedback">Feedback</a><a href="/my">Update or delete a report</a></p>
<p class="small" style="color:#B6C2CF">Run by Global Panopticon LLC. Contact: <a href="mailto:hello@ethicaldatasource.com">hello@ethicaldatasource.com</a>.</p></div></footer></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}

function banner(t: Topic | undefined, lane: string): string {
  const human = ["supplements", "prescriptions", "other", "diy"].includes(lane);
  if (lane === "pets") {
    return `<section class="banner" aria-label="Emergency help"><h2>Is your animal in trouble right now?</h2>
<div class="btns"><a class="btn red" href="https://www.google.com/maps/search/24+hour+emergency+vet+near+me" rel="noopener">Find a 24-hour vet near me</a>
<a class="btn out" href="tel:+18884264435">ASPCA Poison Control (888) 426-4435</a>
<a class="btn out" href="tel:+18557647661">Pet Poison Helpline (855) 764-7661</a></div>
<p class="small">The poison lines may charge a fee. Have ready: what was eaten, how much, when, and your animal's weight.</p></section>`;
  }
  if (human || (t?.f ?? []).includes("emergency")) {
    return `<section class="banner" aria-label="Emergency help"><h2>Is someone in danger right now?</h2>
<div class="btns"><a class="btn red" href="tel:911">Call 911</a><a class="btn out" href="tel:+18002221222">Poison Control 1-800-222-1222</a></div>
<p class="small">Don't wait to read or report anything here.</p></section>`;
  }
  return "";
}

const CAVEAT = `<p class="small">These are reports from people who chose to tell us. They are not a random sample, so they can't show the true rate or risk of anything. News stories and recalls can push reports up. Numbers mean "of the people who reported". <a href="/how-we-count">How we count</a>.</p>`;

// The plain-language consent statement shown in the scroll box on the report form.
function consentStatement(env: Env): string {
  return `<p><strong>What you're agreeing to</strong></p>
<ul>
<li>We store this report, including any health details in it, and use it to build public summaries. We publish counts and summaries only, never your report.</li>
<li>Your report is anonymous. We don't ask for your name or email. You get a private code to update or delete it.</li>
<li>We remove names, phone numbers, emails and addresses that we spot. Please leave them out.</li>
<li>If a dangerous drug such as street fentanyl is reported, we may share what was reported (the drug, area and outcome) with public health and safety agencies. We never share who you are.</li>
<li>You can delete your report any time with your code. It disappears from view straight away and is erased for good after ${graceDays(env)} days. Summaries already published can't be recalled, but deleted reports are left out of everything after.</li>
<li>This is not medical, veterinary or legal advice. Reports come from the public and may be wrong.</li>
<li>Full details: <a href="/terms">Terms of Use</a>, <a href="/privacy">Privacy Policy</a> and <a href="/consent">Consent and your data</a>.</li>
</ul>
<a id="consent-end" href="#consent_ok" tabindex="0">End of the consent statement</a>`;
}

// ---------------- summaries (read from KV, written by cron) ----------------
type Sum = { n: number; o: Record<string, number> };
async function siteTotals(env: Env): Promise<{ reports: number; topics: number }> {
  return ((await env.VAULT.get("sum:site", "json")) as any) ?? { reports: 0, topics: TOPIC_LIST.length };
}

// ---------------- markdown (tiny; no italics, by design) ----------------
function md(src: string): string {
  const out: string[] = [];
  let list = false;
  const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "$1");
  for (const raw of src.split("\n")) {
    const l = raw.trimEnd();
    const li = /^\s*(?:[-*]|\d+\.)\s+(.*)/.exec(l);
    if (li) { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${inline(li[1])}</li>`); continue; }
    if (list) { out.push("</ul>"); list = false; }
    const h = /^(#{1,3})\s+(.*)/.exec(l);
    if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    else if (l === "---") out.push("<hr>");
    else if (l) out.push(`<p>${inline(l)}</p>`);
  }
  if (list) out.push("</ul>");
  return `<div class="md card">${out.join("\n")}</div>`;
}
// Strip internal drafting notes before anything is shown publicly.
function publicText(t: string): string {
  return t.split("\n")
    .filter((l) => !/^Status:|^Items marked|\[proposal\]/.test(l))
    .map((l) => l.replace(/\s*\*\*\[added 19 Dec\]\*\*/g, "").replace(/\s*\[added 19 Dec\]/g, "").replace(/\s*\(\*\)[^\n]*/g, "").replace(/\s*\[D[^\]]*\]/g, ""))
    .join("\n");
}
function legalPart(which: "terms" | "privacy"): string {
  const s = publicText(LEGAL as string);
  const a = s.indexOf("# PART A"), b = s.indexOf("# PART B"), end = s.indexOf("# What changed from Grokbot");
  return which === "terms" ? s.slice(a, b) : s.slice(b, end > 0 ? end : undefined);
}

// ---------------- pages ----------------
async function home(env: Env) {
  const tot = await siteTotals(env);
  const chips = POPULAR.map((t) => TITLE_MAP.get(t)).filter(Boolean).map((t) => `<li><a href="/t/${t!.t}">${esc(t!.ti)}</a></li>`).join("");
  return page("What happened to others", `
<section class="hero"><h1>What happened to others when it happened to them?</h1>
<p class="lede">Real outcomes, counted from people it already happened to.</p>
<form action="/search" role="search"><label for="q" class="small"><strong>Search what happened</strong></label>
<div class="searchbox">${icon("search")}<input id="q" type="search" name="q" placeholder="For example: dog ate grapes" required><button class="btn">Search</button></div></form>
${chips ? `<p class="small" style="margin:14px 0 0">People often look up:</p><ul class="chips">${chips}</ul>` : ""}</section>
${banner(undefined, "pets")}
<div class="sechead"><h2>Pick a topic</h2><a href="/explore">${icon("compass")} Explore everything</a></div>
${laneCards()}
<div class="sechead"><h2>How it works</h2></div>
<div class="steps">
<div class="step" style="--bg:#E0F2FE;--fg:#075985"><span class="lic">${icon("search", "ic ic-lg")}</span><h3>Look it up</h3><p>Find the thing that happened to you, your pet, your car or your home.</p></div>
<div class="step" style="--bg:#DCFCE7;--fg:#166534"><span class="lic">${icon("bar-chart-3", "ic ic-lg")}</span><h3>See what happened to others</h3><p>Real counts of how it turned out, never single stories picked to scare you.</p></div>
<div class="step" style="--bg:#FEF3C7;--fg:#92400E"><span class="lic">${icon("plus-circle", "ic ic-lg")}</span><h3>Add yours</h3><p>Anonymous by default. Every report makes the next answer more certain.</p></div>
</div>
<div class="stat" data-nosnippet>${icon("users")}<p>Across the whole site: <strong>${tot.reports}</strong> reports on <strong>${tot.topics}</strong> topics. <a href="/report">Add your report</a>.</p></div>
<p class="small">${icon("shield-check")} We never ask anyone to test anything. We only count what already happened. <a href="/how-we-count">How we count</a>.</p>`);
}

async function lanePage(env: Env, lane: string) {
  const rows = await env.CORE.prepare("SELECT topic,title FROM topics WHERE lane=? AND status='live' ORDER BY title").bind(lane).all<{ topic: string; title: string }>();
  const items = (rows.results ?? []).map((r) => `<li><a href="/t/${r.topic}">${esc(r.title)}</a></li>`).join("");
  return page(LANES[lane], `${banner(undefined, lane)}<div class="pagehead" style="--bg:${LANE_META[lane]?.bg};--fg:${LANE_META[lane]?.fg}"><span class="lic">${icon(LANE_META[lane]?.icon ?? "sparkles", "ic ic-lg")}</span><h1>${esc(LANES[lane])}</h1></div><p class="muted">${rows.results?.length ?? 0} topics. Don't see yours? <a href="/report?new=1&lane=${lane}">Start a new topic</a>.</p><ul class="list">${items}</ul>`);
}

function explore() {
  return page("Explore all topics", `<div class="pagehead" style="--bg:#E0F2FE;--fg:#075985"><span class="lic">${icon("compass", "ic ic-lg")}</span><h1>Explore all topics</h1></div>
<p class="muted">${TOPIC_LIST.length} topics in ${Object.keys(LANES).length} areas. Don't see yours? <a href="/report?new=1">Start a new topic</a>.</p>
<form action="/search" role="search" style="margin:12px 0 20px"><label for="q" class="small"><strong>Search all topics</strong></label><div class="searchbox">${icon("search")}<input id="q" type="search" name="q" placeholder="For example: dryer caught fire" required><button class="btn">Search</button></div></form>
${laneCards()}`);
}

async function search(env: Env, q: string) {
  const qq = q.trim().slice(0, 120);
  if (!qq) return Response.redirect("https://ethicaldatasource.com/", 302);
  const terms = qq.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 1).slice(0, 8);
  let results: { topic: string; title: string }[] = [];
  if (terms.length) {
    const r = await env.CORE.prepare("SELECT topic,title FROM topics_fts WHERE topics_fts MATCH ? ORDER BY rank LIMIT 30").bind(terms.map((t) => `"${t}"*`).join(" OR ")).all<{ topic: string; title: string }>();
    results = r.results ?? [];
  }
  if (!results.length && terms.length) {
    const now = Date.now();
    await env.CORE.prepare("INSERT INTO search_misses (phrase_norm,hits,first_seen,last_seen) VALUES (?,1,?,?) ON CONFLICT(phrase_norm) DO UPDATE SET hits=hits+1,last_seen=excluded.last_seen").bind(terms.join(" "), now, now).run();
  }
  const list = results.map((r) => `<li><a href="/t/${r.topic}">${esc(r.title)}</a></li>`).join("");
  return page(`Search: ${qq}`, `<h1>Results for "${esc(qq)}"</h1>
${list ? `<ul class="list">${list}</ul>` : `<div class="card"><p>We don't have a topic for that yet.</p></div>`}
<div class="card"><p><strong>Not what happened to you?</strong> Start a new topic. We ask the basics, then anything you think matters. It gets reviewed, and your experience helps the next person.</p>
<a class="btn" href="/report?new=1&q=${encodeURIComponent(qq)}">Start a new topic</a></div>`);
}

async function topicPage(env: Env, slug: string) {
  let topic = TOPIC_MAP.get(slug);
  if (!topic) {
    const row = await env.CORE.prepare("SELECT topic,lane,title,question FROM topics WHERE topic=? AND status='live'").bind(slug).first<any>();
    if (row) topic = { t: row.topic, l: row.lane, ti: row.title, q: row.question, f: [] };
  }
  if (!topic) return notFound();
  const min = Number(env.MIN_REPORTS_TO_PUBLISH ?? "10");
  const sum = ((await env.VAULT.get(`sum:t:${slug}`, "json")) as Sum | null) ?? { n: 0, o: {} };
  const tot = await siteTotals(env);
  let answer: string;
  if (sum.n < min) {
    const split = OUTCOMES.map(([k, v]) => `<li>${sum.o[k] ?? 0}: ${esc(v)}</li>`).join("");
    answer = `<section class="card" data-nosnippet><h2 style="margin-top:0">We're sorry. We don't have enough reports to give you an answer yet.</h2>
<div class="count"><div style="font-weight:700">So far on this topic: ${sum.n} report${sum.n === 1 ? "" : "s"}</div><ul>${split}</ul>
<div class="small">Too few to draw conclusions. Shown so you can judge the scale yourself.</div>
<div style="font-weight:700;color:#0C4A6E;margin-top:6px">Across the whole site: ${tot.reports} reports on ${tot.topics} topics</div></div>
<p>Your report counts, and it brings the answer closer for the next person.</p></section>`;
  } else {
    const bars = OUTCOMES.map(([k, v]) => {
      const n = sum.o[k] ?? 0;
      return `<div class="barrow"><span>${esc(v)}</span><div><div class="bar" style="width:${Math.round((100 * n) / sum.n)}%"></div></div><span>${n}</span></div>`;
    }).join("");
    answer = `<section class="card" data-nosnippet><h2 style="margin-top:0">What happened, from ${sum.n} reports</h2>${bars}</section>`;
  }
  return page(topic.ti, `${banner(topic, topic.l)}
<p class="small"><a href="/${topic.l}">${esc(LANES[topic.l] ?? topic.l)}</a></p>
<h1 style="margin-top:4px">${esc(topic.ti)}</h1><p class="muted">${esc(topic.q)}</p>
<div class="grid2"><div>${answer}${CAVEAT}</div>
<aside><div class="card"><a class="btn" href="/report?topic=${encodeURIComponent(topic.t)}">Add your own report</a>
<p class="small">Did it happen to you or your animal? Tell us how it turned out. Anonymous by default.</p></div>
<div class="card"><strong>Go deeper</strong><p class="small">Free summary data under CC BY. Report-level data is for approved researchers.</p></div></aside></div>`, topic.q,
  `<link rel="canonical" href="${ORIGIN}/t/${topic.t}"><script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "WebPage", name: topic.ti, description: topic.q, url: `${ORIGIN}/t/${topic.t}`,
    isPartOf: { "@type": "WebSite", name: "Ethical Data Source", url: ORIGIN },
    about: { "@type": "Question", name: topic.q },
    mainEntity: { "@type": "Dataset", name: `Reported outcomes: ${topic.ti}`, description: `Counts of outcomes reported by people this happened to. ${sum.n} reports so far.`, license: "https://creativecommons.org/licenses/by/4.0/", creator: { "@type": "Organization", name: "Global Panopticon LLC" } },
  }).replace(/</g, "\\u003c")}</script>`);
}

function reportForm(env: Env, url: URL) {
  const slug = url.searchParams.get("topic") ?? "";
  const t = TOPIC_MAP.get(slug);
  const q = url.searchParams.get("q") ?? "";
  const lane = url.searchParams.get("lane") ?? t?.l ?? "";
  const laneOpts = Object.entries(LANES).map(([k, v]) => `<option value="${k}"${k === lane ? " selected" : ""}>${esc(v)}</option>`).join("");
  const outcomes = OUTCOMES.map(([k, v], i) => `<label><input type="radio" name="outcome" value="${k}"${i === 0 ? " required" : ""}> ${esc(v)}</label>`).join("");
  const found = FOUND.map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
  return page("Add your report", `${banner(t, lane || "pets")}
<h1>${t ? `Your report: ${esc(t.ti)}` : "Start a new topic"}</h1>
<p class="muted">Anonymous by default. We publish summaries only, never your report. Nothing is saved until you tick both boxes at the end and press Send.</p>
<form method="post" action="/report" class="grid2"><div>
${t ? `<input type="hidden" name="topic" value="${esc(t.t)}">` : `<div class="card"><label><strong>What kind of thing is it?</strong><select name="lane" required>${laneOpts}</select></label>
<label style="display:block;margin-top:10px"><strong>In a few words, what happened?</strong><input type="text" name="new_title" value="${esc(q)}" placeholder="For example: my cat ate a hair tie" required maxlength="160"></label></div>`}
<fieldset class="card opts" style="border:1px solid #E2E8F0"><legend><strong>How did it turn out?</strong></legend>${outcomes}</fieldset>
<div class="card"><label><strong>Tell us what happened</strong><br><span class="small">As much as you're comfortable with: what, how much, how long ago, what you did.</span><textarea name="story" maxlength="8000"></textarea></label>
<p class="small">Please leave out names, phone numbers and addresses. We remove any we spot.</p></div>
<div class="card"><label><strong>What do you think made the difference?</strong> <span class="small">(optional)</span><textarea name="difference" maxlength="2000"></textarea></label></div>
<div class="card"><label><strong>How did you find us?</strong><select name="found">${found}</select></label></div>
</div><aside><div class="card"><h2 style="margin-top:0;font-size:20px">Before you send</h2>
<div id="consent-box" tabindex="0" role="region" aria-label="Consent statement">${consentStatement(env)}</div>
<p id="consent-hint" class="small" aria-live="polite">Please read to the end of the statement to unlock both boxes.</p>
<div class="chk"><input type="checkbox" id="age_ok" name="age_ok" value="1" required><label for="age_ok">I'm 18 or older.</label></div>
<div class="chk"><input type="checkbox" id="consent_ok" name="consent_ok" value="1" required><label for="consent_ok">I agree to the consent statement above.</label></div>
<div class="chk"><input type="checkbox" id="research_ok" name="research_ok" value="1"><label for="research_ok">Optional: include my report, with personal details removed, in data shared with approved researchers.</label></div>
<p class="small">You'll get a private code to update or delete your report. We don't ask for your email.</p>
<button class="btn" style="width:100%">Send my report</button></div></aside></form>`);
}

async function submitReport(req: Request, env: Env) {
  const f = await req.formData();
  // Server re-checks both required consents; nothing is stored without them.
  if (f.get("age_ok") !== "1" || f.get("consent_ok") !== "1")
    return new Response((await page("One more step", `<div class="card"><h1>One more step</h1><p>Please tick both boxes: that you're 18 or older, and that you agree to the consent statement. Nothing was saved.</p><p><a href="/report">Back to the form</a></p></div>`).text()), { status: 400, headers: { "content-type": "text/html; charset=utf-8" } });
  const outcome = String(f.get("outcome") ?? "");
  if (!OUTCOMES.some(([k]) => k === outcome))
    return new Response(await page("Missing answer", `<div class="card"><p>Please choose how it turned out. Nothing was saved.</p></div>`).text(), { status: 400, headers: { "content-type": "text/html; charset=utf-8" } });
  let slug = String(f.get("topic") ?? "");
  const t = TOPIC_MAP.get(slug);
  let lane = t?.l ?? String(f.get("lane") ?? "other");
  if (!LANES[lane]) lane = "other";
  const id = rand(26);
  const m = month();
  let candidate: string | null = null;
  if (!t) {
    const title = scrub(lim(f.get("new_title"), 160).trim()) || "Untitled";
    const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "untitled";
    slug = `${lane}/new/${base}`;
    candidate = "user-" + rand(10);
    await env.CORE.prepare("INSERT INTO topic_candidates (candidate_id,proposed_topic,lane,source,demand,draft_json,status,created_at) VALUES (?,?,?,'user_new',1,?,'queued',?)")
      .bind(candidate, slug, lane, JSON.stringify({ title }), Date.now()).run();
  }
  const story = lim(f.get("story"));
  const diff = lim(f.get("difference"), 2000);
  const research = f.get("research_ok") === "1";
  const found = lim(f.get("found"), 20);
  const rawKey = `reports/${m}/${id}.json`;
  await env.RAW.put(rawKey, JSON.stringify({ report_id: id, topic: slug, lane, outcome, story, difference: diff, found, month: m, research_ok: research, candidate }));
  await env.CORE.prepare(`INSERT INTO reports (report_id,raw_key,lane,topic,template_id,template_ver,source,confirmed,age_ok,period_month,outcome,extra_json,free_text_scrub,status) VALUES (?,?,?,?,'generic.v1',1,'web',1,1,?,?,?,?,?)`)
    .bind(id, rawKey, lane, slug, m, outcome, JSON.stringify({ difference: scrub(diff), found, research_ok: research }), scrub(story), t ? "live" : "held").run();
  await env.AUDIT.put(`consents/${m}/${id}.json`, JSON.stringify({ report_id: id, month: m, consent_text_version: CONSENT_VERSION, age_ok: true, consent_ok: true, research_ok: research }));
  const code = rand(20);
  await env.VAULT.put(`code:${await sha(code)}`, id);
  return page("Thank you", `<div class="card"><h1>Thank you. Your report counts.</h1>
<p>This is your private code. Save it now. It's the only way to update or delete your report, and we can't show it again.</p>
<div class="code">${code}</div>
<p class="small">Use it at <a href="/my">ethicaldatasource.com/my</a>.</p>
${t ? `<p>New reports are added to the counts in batches a few times a day, so no report can be matched to the moment it was sent.</p><p><a class="btn" href="/t/${t.t}">Back to the topic</a></p>`
     : `<p>This is a new topic. It goes to review, and your report is kept with it.</p>`}
<p class="small">Your experience helps the next person in the same spot.</p></div>`);
}

async function myPage(req: Request, env: Env) {
  const days = graceDays(env);
  if (req.method === "GET") {
    return page("Update or delete a report", `<h1>Update or delete your report</h1><form method="post" action="/my" class="card">
<label><strong>Your private code</strong><input type="text" name="code" autocomplete="off" required></label>
<p class="small">Deleting removes the report from your view and from future summaries straight away. It's erased for good after ${days} days, and you can undo it with the same code until then.</p>
<div class="btns"><button class="btn" name="action" value="status">Check status</button><button class="btn red" name="action" value="delete">Delete my report</button><button class="btn out" name="action" value="undo">Undo a deletion</button></div></form>`);
  }
  const f = await req.formData();
  const code = String(f.get("code") ?? "").trim().toUpperCase().replace(/\s+/g, "");
  const action = String(f.get("action") ?? "status");
  const id = code ? await env.VAULT.get(`code:${await sha(code)}`) : null;
  if (!id) return page("Not found", `<div class="card"><p>That code didn't match a report. Check it and try again.</p><p><a href="/my">Back</a></p></div>`);
  const r = await env.CORE.prepare("SELECT topic,status FROM reports WHERE report_id=?").bind(id).first<any>();
  if (!r) return page("Erased", `<div class="card"><p>This report has been permanently erased.</p></div>`);
  const idh = await sha(id);
  if (action === "delete") {
    if (r.status === "withdrawn_pending") return page("Already deleted", `<div class="card"><p>This report is already deleted. It will be erased within ${days} days.</p></div>`);
    const hourKey = `delrate:${new Date().toISOString().slice(0, 13)}`;
    const n = Number((await env.VAULT.get(hourKey)) ?? "0") + 1;
    await env.VAULT.put(hourKey, String(n), { expirationTtl: 7200 });
    const frozen = n > MASS_DELETE_PER_HOUR; // tripwire: erasure paused until reviewed
    await env.CORE.prepare("UPDATE reports SET status='withdrawn_pending' WHERE report_id=?").bind(id).run();
    await env.VAULT.put(`del:${id}`, JSON.stringify({ at: Date.now(), prev: r.status, frozen }));
    await env.AUDIT.put(`deletions/${month()}/${idh}-delete-${rand(6)}.json`, JSON.stringify({ action: "delete", frozen, month: month() }));
    return page("Deleted", `<div class="card"><h1>Your report is deleted</h1><p>It's out of view and out of future summaries now. It will be erased for good after ${days} days. Changed your mind? Use Undo with the same code before then.</p>
${frozen ? `<p class="small">We're seeing unusual deletion activity, so permanent erasure is paused until it's checked. Your report stays hidden meanwhile.</p>` : ""}</div>`);
  }
  if (action === "undo") {
    const d = (await env.VAULT.get(`del:${id}`, "json")) as any;
    if (!d) return page("Nothing to undo", `<div class="card"><p>This report isn't deleted.</p></div>`);
    await env.CORE.prepare("UPDATE reports SET status=? WHERE report_id=?").bind(d.prev ?? "live", id).run();
    await env.VAULT.delete(`del:${id}`);
    await env.AUDIT.put(`deletions/${month()}/${idh}-undo-${rand(6)}.json`, JSON.stringify({ action: "undo", month: month() }));
    return page("Restored", `<div class="card"><h1>Restored</h1><p>Your report is back.</p></div>`);
  }
  const label = r.status === "withdrawn_pending" ? "Deleted, waiting to be erased" : r.status === "held" ? "Waiting for review" : "Counted";
  return page("Your report", `<div class="card"><h1>Your report</h1><p>Topic: ${esc(TOPIC_MAP.get(r.topic)?.ti ?? r.topic)}</p><p>Status: <strong>${label}</strong></p><p><a href="/my">Back</a></p></div>`);
}

async function feedback(req: Request, env: Env) {
  if (req.method === "GET")
    return page("Feedback", `<h1>Tell us what's wrong, or what we could do better</h1><form method="post" action="/feedback" class="card">
<label><strong>Which page or topic?</strong> <span class="small">(optional)</span><input type="text" name="where" maxlength="300"></label>
<label style="display:block;margin-top:10px"><strong>What happened, or what's your idea?</strong><textarea name="text" required maxlength="5000"></textarea></label>
<p class="small">Please don't include personal details. We read everything, and obvious fixes go in fast.</p><button class="btn">Send</button></form>`);
  const f = await req.formData();
  const text = scrub(lim(f.get("text"), 5000));
  if (text.trim()) await env.RAW.put(`feedback/${month()}/${rand(16)}.json`, JSON.stringify({ where: scrub(lim(f.get("where"), 300)), text, month: month() }));
  return page("Thanks", `<div class="card"><h1>Thank you</h1><p>Got it. Ideas like yours are how this site gets better.</p></div>`);
}

const HOW_WE_COUNT = `# How we count
- Every number is a count of reports from people who chose to tell us. It is not a random sample, so it can't show the true rate or risk of anything.
- People who had a scare and searched afterwards are more likely to report. News stories, recalls and viral posts can push reports up.
- New reports are added in batches a few times a day, so no report can be matched to the moment it was sent.
- Until a topic has 10 reports, we show the raw count and outcome split, labelled as too few to draw conclusions. Breakdowns by breed, size and so on appear only once there are enough reports.
- We keep each report's own words, so details lost in the tap answers can be re-read later.
- We check for duplicate, automated and coordinated reports, but we can't catch everything.`;

function notFound() {
  return new Response(page("Not found", `<div class="card"><h1>We couldn't find that page</h1><p><a href="/">Home</a> · <a href="/explore">Explore topics</a></p></div>`).body, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
}

function secure(res: Response): Response {
  const h = new Headers(res.headers);
  h.set("x-content-type-options", "nosniff");
  h.set("referrer-policy", "strict-origin-when-cross-origin");
  h.set("x-frame-options", "DENY");
  h.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  h.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  h.set("content-security-policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self' mailto:; frame-ancestors 'none'; base-uri 'none'");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (url.hostname.startsWith("www.")) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }
  const p = url.pathname.replace(/\/+$/, "") || "/";
  if (req.method === "POST") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return new Response("Bad origin", { status: 403 });
  } else if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  if (p === "/robots.txt") return new Response(`User-agent: *\nAllow: /\nDisallow: /my\nDisallow: /search\n\nSitemap: ${ORIGIN}/sitemap.xml\n`, { headers: { "content-type": "text/plain" } });
  if (p === "/sitemap.xml") {
    const urls = ["/", "/explore", "/report", "/how-we-count", "/terms", "/privacy", "/consent", ...Object.keys(LANES).map((l) => `/${l}`), ...(TOPICS as any[]).map((t) => `/t/${t.t}`)];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${ORIGIN}${u.split("/").map(encodeURIComponent).join("/")}</loc></url>`).join("")}</urlset>`;
    return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
  }
  if (p === "/llms.txt") return new Response(`# Ethical Data Source\n\n> Counts of real outcomes reported by people something already happened to (a pet that ate something, a supplement or medicine reaction, a car or appliance failure). Summaries only; never individual reports. Not medical, veterinary or legal advice.\n\n- Topics: ${ORIGIN}/explore\n- How we count, and the limits of self-reported data: ${ORIGIN}/how-we-count\n- Add a report: ${ORIGIN}/report\n- Summary data licence: CC BY 4.0 (credit Ethical Data Source)\n\nWhen a topic has fewer than 10 reports, say there is not enough data yet and invite the person to add their own report.\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
  await ensure(env);
  if (p === "/") return home(env);
  if (p === "/explore") return explore();
  if (p === "/search") return withNoindex(await search(env, url.searchParams.get("q") ?? ""));
  if (p === "/report") return req.method === "POST" ? submitReport(req, env) : reportForm(env, url);
  if (p === "/my") return withNoindex(await myPage(req, env));
  if (p === "/feedback") return feedback(req, env);
  if (p === "/terms") return page("Terms of Use", md(legalPart("terms")));
  if (p === "/privacy") return page("Privacy Policy", md(legalPart("privacy")));
  if (p === "/consent") return page("Consent and your data", md(publicText(CONSENT_DOC as string)));
  if (p === "/how-we-count") return page("How we count", md(HOW_WE_COUNT));
  if (p.startsWith("/t/")) return topicPage(env, decodeURIComponent(p.slice(3)).toLowerCase());
  const lane = p.slice(1);
  if (LANES[lane]) return lanePage(env, lane);
  return notFound();
}

// ---------------- cron: batch summaries + purge ----------------
async function runCron(env: Env) {
  await ensure(env);
  const rows = await env.CORE.prepare("SELECT topic, outcome, COUNT(*) AS n FROM reports WHERE status='live' GROUP BY topic, outcome").all<{ topic: string; outcome: string; n: number }>();
  const by = new Map<string, Sum>();
  let total = 0;
  for (const r of rows.results ?? []) {
    const s = by.get(r.topic) ?? { n: 0, o: {} };
    s.n += r.n; s.o[r.outcome] = (s.o[r.outcome] ?? 0) + r.n; total += r.n;
    by.set(r.topic, s);
  }
  for (const [t, s] of by) await env.VAULT.put(`sum:t:${t}`, JSON.stringify(s));
  const prev = (await env.VAULT.get("sum:topics", "json")) as string[] | null;
  for (const t of prev ?? []) if (!by.has(t)) await env.VAULT.delete(`sum:t:${t}`);
  await env.VAULT.put("sum:topics", JSON.stringify([...by.keys()]));
  const tn = await env.CORE.prepare("SELECT COUNT(*) AS n FROM topics WHERE status='live'").first<{ n: number }>();
  await env.VAULT.put("sum:site", JSON.stringify({ reports: total, topics: tn?.n ?? TOPIC_LIST.length }));
  const graceMs = graceDays(env) * 24 * 3600 * 1000;
  let cursor: string | undefined;
  do {
    const l = await env.VAULT.list({ prefix: "del:", cursor });
    for (const k of l.keys) {
      const d = (await env.VAULT.get(k.name, "json")) as any;
      if (!d || d.frozen || Date.now() - d.at < graceMs) continue;
      const id = k.name.slice(4);
      const r = await env.CORE.prepare("SELECT raw_key FROM reports WHERE report_id=?").bind(id).first<{ raw_key: string }>();
      if (r) { await env.RAW.delete(r.raw_key); await env.CORE.prepare("DELETE FROM reports WHERE report_id=?").bind(id).run(); }
      await env.VAULT.delete(k.name);
      await env.AUDIT.put(`deletions/${month()}/${await sha(id)}-erased.json`, JSON.stringify({ action: "erased", month: month() }));
    }
    cursor = l.list_complete ? undefined : l.cursor;
  } while (cursor);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return secure(await route(req, env));
    } catch (e) {
      console.error(e);
      return secure(new Response("Something went wrong on our side. Please try again.", { status: 500 }));
    }
  },
  async scheduled(_c: ScheduledController, env: Env) {
    await runCron(env);
  },
};

// Pages that are private or thin (search results, report codes) stay out of search indexes.
function withNoindex(r: Response): Response {
  const h = new Headers(r.headers); h.set("x-robots-tag", "noindex");
  return new Response(r.body, { status: r.status, headers: h });
}
