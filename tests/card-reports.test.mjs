import assert from "node:assert/strict";
import { build } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { test } from "node:test";
// The admin page is behind Cloudflare Access; here its sign-in check is replaced so the page itself can be tested.
const desk={name:"desk",setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:"w",namespace:"cf"}));b.onLoad({filter:/.*/,namespace:"cf"},()=>({contents:"export class WorkerEntrypoint{constructor(ctx,env){this.ctx=ctx;this.env=env}}",loader:"js"}))}};
const source=async(entry)=>{const {outputFiles:[f]}=await build({plugins:[desk],entryPoints:[entry],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});return f.text;};
const run=(text)=>import("data:text/javascript;base64,"+Buffer.from(text).toString("base64"));
const site=await source("src/worker.ts"),card=await run(await source("src/card.ts"));let made=0;
const WORKERS=new WeakMap(),DESKS=new WeakMap();
const bucket=()=>{const m=new Map();return {m,put:async(k,v)=>{m.set(k,v)},get:async k=>m.has(k)?{text:async()=>m.get(k)}:null,delete:async k=>{m.delete(k)},list:async({prefix=""}={})=>({objects:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})}};
// The site sets its tables up once per copy, so every test world gets its own copy.
async function world(over={}){
  const {default:worker,AdminDesk}=await run(`${site}\n//${made++}`);
  const db=new DatabaseSync(":memory:"),kv=new Map();
  const stmt=(sql,b=[])=>({bind:(...x)=>stmt(sql,x),first:async()=>db.prepare(sql).get(...b)??null,all:async()=>({results:db.prepare(sql).all(...b)}),run:async()=>{const r=db.prepare(sql).run(...b);return {success:true,meta:{changes:Number(r.changes)}}}});
  const env={CORE:{prepare:s=>stmt(s),batch:async l=>{const o=[];for(const s of l)o.push(await s.run());return o}},VAULT:{list:async({prefix=""}={})=>({keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}),get:async (k,t)=>{const v=k.startsWith("mig:")?"done":kv.get(k)??null;return v!==null&&t==="json"?JSON.parse(v):v},put:async(k,v)=>{kv.set(k,v)},delete:async k=>{kv.delete(k)}},
    RAW:bucket(),AUDIT:bucket(),TURNSTILE_SECRET_KEY:"test-secret",CARD_REPORTS:"claude",PRIVATE:{evaluateRestrictedTopic:async i=>({restricted:/fentanyl/.test(`${i.title} ${i.text}`),publicSummary:true}),checkSubmissionIntegrity:async()=>{throw new Error("card reports must not use the shared address checks")}},...over};
  WORKERS.set(env,worker);DESKS.set(env,AdminDesk);return {db,env};
}
const post=(env,body,headers={},url="https://ethicaldatasource.com/mcp/claude")=>WORKERS.get(env).fetch(new Request(url,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)}),env,{waitUntil(){}});
const rpc=async(env,method,params,headers)=>(await (await post(env,{jsonrpc:"2.0",id:1,method,params},headers)).json()).result;
const tool=(env,name,args,headers)=>rpc(env,"tools/call",{name,arguments:args},headers);
const formOf=async(env,topic="pets/dogs/raisins")=>(await tool(env,"get_topic_result",{topic}))._meta["eds/form"];
const yes={age_ok:true,consent_ok:true};
const count=db=>db.prepare("SELECT COUNT(*) n FROM reports").get().n;

test("switched off, the connector is the read-only one that was listed", async()=>{
  for(const over of [{CARD_REPORTS:undefined},{CARD_REPORTS:"chatgpt"},{CARD_REPORTS:"on"},{PRIVATE:undefined},{TURNSTILE_SECRET_KEY:undefined}]){
    const {db,env}=await world(over);
    const {tools}=await rpc(env,"tools/list",{});assert.deepEqual(tools.map(t=>t.name),["search_topics","get_topic_result","start_report"]);assert.ok(tools.every(t=>t.annotations.readOnlyHint));
    assert.equal((await tool(env,"get_topic_result",{topic:"pets/dogs/raisins"}))._meta,undefined);
    const r=await (await post(env,{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"submit_report",arguments:{}}})).json();assert.match(r.error.message,/Unknown tool/);
    const html=(await rpc(env,"resources/read",{uri:"ui://widget/eds-card-v11.html"})).contents[0].text;assert.doesNotMatch(html,/submit_report|id="rf"|<textarea|localStorage/);assert.doesNotMatch((await rpc(env,"resources/read",{uri:"ui://widget/eds-card-v12.html"})).contents[0].text,/submit_report/);
    assert.equal(count(db),0);
  }
});
test("only the card can see the send tool, it is marked as a write, and the ticket never reaches the model", async()=>{
  const {db,env}=await world(),{tools}=await rpc(env,"tools/list",{}),s=tools.find(t=>t.name==="submit_report");
  assert.deepEqual(s._meta.ui.visibility,["app"]);assert.equal(s._meta["openai/visibility"],"private");assert.equal(s.annotations.readOnlyHint,false);assert.equal(s.annotations.destructiveHint,false);
  const r=await tool(env,"get_topic_result",{topic:"pets/dogs/raisins"}),f=r._meta["eds/form"];
  assert.ok(!JSON.stringify([r.content,r.structuredContent]).includes(f.ticket));assert.ok(f.questions.length<=2);assert.equal(f.outcomes.length,5);
  assert.match(JSON.stringify(f.consent),/The company that runs Claude can see it too/);
  assert.equal(count(db),0,"looking something up saves nothing");
});
test("a first report is saved for review with its consent, app and private code, and the code stays out of the model's text", async()=>{
  const {db,env}=await world(),f=await formOf(env),q=f.questions[0];
  const r=await tool(env,"submit_report",{ticket:f.ticket,outcome:"vet",answers:{[q.id]:q.opts[0][0]},text:"Call me at 555-123-4567, he ate six",...yes});
  assert.ok(!r.isError,r.content[0].text);const {code,receipt}=r._meta["eds/sent"];assert.match(code,/^[A-Z2-9]{20}$/);
  assert.ok(!JSON.stringify([r.content,r.structuredContent]).includes(code));
  const row=db.prepare("SELECT * FROM reports").get();
  assert.equal(row.status,"held");assert.equal(row.source,"card");assert.equal(row.outcome,"vet");assert.equal(row.topic,"pets/dogs/raisins");assert.equal(JSON.parse(row.extra_json).via,"claude");assert.match(row.free_text_scrub,/phone removed/);
  const audit=JSON.parse([...env.AUDIT.m.values()][0]);assert.equal(audit.consent_text_version,card.CARD_CONSENT_VERSION);assert.equal(audit.given,"with this report");
  assert.equal(JSON.parse(env.RAW.m.get(row.raw_key)).report_id,row.report_id);
  // the next report only needs the receipt, and its consent record points back to the first yes
  const f2=await formOf(env,"pets/dogs/sock"),r2=await tool(env,"submit_report",{ticket:f2.ticket,outcome:"fine",receipt});
  assert.ok(!r2.isError,r2.content[0].text);const a2=[...env.AUDIT.m.values()].map(JSON.parse)[1];assert.equal(a2.given,"on an earlier card report");assert.equal(a2.consent_id,audit.consent_id);
});
test("no report without both yeses, a real answer and a real ticket", async()=>{
  const {db,env}=await world(),f=await formOf(env),base={ticket:f.ticket,outcome:"fine"};
  const bad=[{...base},{...base,age_ok:true},{...base,consent_ok:true},{...base,age_ok:"true",consent_ok:"true"},{...base,receipt:"card-consent-v2-short.2026-12."+"0".repeat(32)+"."+"0".repeat(64)},{...base,...yes,outcome:"made-up"},{...base,...yes,outcome:"__proto__"},
    {...base,...yes,answers:{[f.questions[0].id]:"nonsense"}},{...base,...yes,ticket:f.ticket.replace("raisins","chocolate")},{...base,...yes,ticket:f.ticket.replace("|claude|","|chatgpt|")},{...base,...yes,ticket:""},{...base,...yes,ticket:{toString:1}},{...base,receipt:{toString:1}},{...yes}];
  for(const b of bad){const r=await tool(env,"submit_report",b);assert.equal(r.isError,true,JSON.stringify(b));assert.match(r.content[0].text,/Nothing was saved/);}
  assert.equal(count(db),0);assert.equal(env.RAW.m.size,0);
  const key=await card.cardKey("test-secret"),old=await card.makeTicket(key,"pets/dogs/raisins","claude",Date.now()-25*3600e3);
  assert.match((await tool(env,"submit_report",{...base,...yes,ticket:old})).content[0].text,/expired/);
  assert.equal(await card.readReceipt(key,(await card.makeReceipt(key,"2026-12")).replace("card-consent-v2-short","card-consent-v1")),null,"old wording needs a new yes");
});
test("pressing Submit twice makes one report and leaves the first one alone", async()=>{
  const {db,env}=await world(),f=await formOf(env);
  const one=await tool(env,"submit_report",{ticket:f.ticket,outcome:"vet",text:"first",...yes});
  const r=await tool(env,"submit_report",{ticket:f.ticket,outcome:"fine",text:"second",...yes});
  assert.equal(r.structuredContent.repeat,true);assert.equal(r._meta["eds/sent"].code,one._meta["eds/sent"].code);assert.equal(count(db),1);assert.equal(JSON.parse([...env.RAW.m.values()][0]).story,"first");
});
test("if saving fails partway nothing is left behind and trying again works", async()=>{
  const {db,env}=await world(),f=await formOf(env),put=env.RAW.put;env.RAW.put=async()=>{throw new Error("down")};
  assert.equal((await tool(env,"submit_report",{ticket:f.ticket,outcome:"vet",text:"private words",...yes})).isError,true);assert.equal(count(db),0);assert.equal(env.AUDIT.m.size,0);assert.equal(db.prepare("SELECT COUNT(*) n FROM tokens").get().n,0);
  env.RAW.put=put;assert.ok(!(await tool(env,"submit_report",{ticket:f.ticket,outcome:"vet",...yes})).isError);assert.equal(count(db),1);
});
test("web pages, batches and floods can't send card reports", async()=>{
  const {db,env}=await world(),f=await formOf(env),args={ticket:f.ticket,outcome:"vet",...yes};
  assert.equal((await tool(env,"submit_report",args,{origin:"https://evil.example"})).isError,true);
  const b=await (await post(env,[{jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"submit_report",arguments:args}}])).json();assert.match(b[0].error.message,/Unknown tool/);assert.equal(count(db),0);
  const ins=db.prepare("INSERT INTO reports (report_id,raw_key,lane,topic,template_id,template_ver,source,age_ok,status,created_at) VALUES (?,'k','pets','x','t',1,'card',1,'held',?)");for(let i=0;i<300;i++)ins.run("x"+i,Date.now());
  assert.match((await tool(env,"submit_report",args)).content[0].text,/can't take more reports here today/);assert.equal(count(db),300);
});
test("restricted subjects and package theft get no card form, and a failed check means no form", async()=>{
  const {env}=await world({PRIVATE:{evaluateRestrictedTopic:async()=>({restricted:true})}});assert.equal((await tool(env,"get_topic_result",{topic:"pets/dogs/raisins"}))._meta,undefined);
  const {env:e2}=await world({PRIVATE:{evaluateRestrictedTopic:async()=>{throw new Error("down")}}});assert.equal((await tool(e2,"get_topic_result",{topic:"pets/dogs/raisins"}))._meta,undefined);
  const {env:e3}=await world();assert.equal((await tool(e3,"start_report",{topic:"other/delivery/porch-theft-camera-evidence"}))._meta,undefined);
  const {db,env:e4}=await world(),f=await formOf(e4);await tool(e4,"submit_report",{ticket:f.ticket,outcome:"vet",text:"fentanyl",...yes});assert.equal(JSON.parse(db.prepare("SELECT extra_json x FROM reports").get().x).flag,"restricted");
});
test("every topic that offers a form offers one that can be sent", async()=>{
  const {env}=await world();let n=0;
  for(const t of JSON.parse(readFileSync("src/topics.json","utf8"))){const m=(await tool(env,"start_report",{topic:t.t}))._meta;if(!m)continue;n++;const f=m["eds/form"];assert.ok(f.outcomes.length>=4&&f.questions.length<=2,t.t);for(const q of f.questions)assert.ok(q.opts.length>=2&&q.opts.length<=7,t.t);}
  assert.ok(n>100,String(n));
});
const door=(env)=>new (DESKS.get(env))({},{...env,ADMIN_EMAILS:"tester@example.com"}),view=(env)=>door(env).view("tester@example.com"),act=(env,f)=>door(env).act("tester@example.com",f);
const page=async(env,path,fields)=>WORKERS.get(env).fetch(new Request(`https://ethicaldatasource.com${path}`,fields?{method:"POST",body:new URLSearchParams(fields)}:{}),env,{waitUntil(){}});
const sendOne=async(env,args={})=>{const f=await formOf(env);return tool(env,"submit_report",{ticket:f.ticket,outcome:"vet",...yes,...args});};
test("the private code deletes a card report, and it is erased for good after the waiting time", async()=>{
  const {db,env}=await world(),code=(await sendOne(env,{text:"my words"}))._meta["eds/sent"].code;
  assert.match(await (await page(env,"/my",{code,action:"status"})).text(),/Waiting for review/);
  assert.match(await (await page(env,"/my",{code,action:"delete"})).text(),/Your report is deleted/);assert.equal(db.prepare("SELECT status s FROM reports").get().s,"withdrawn_pending");
  const id=db.prepare("SELECT report_id i FROM reports").get().i,d=JSON.parse(await env.VAULT.get(`del:${id}`));await env.VAULT.put(`del:${id}`,JSON.stringify({...d,at:Date.now()-15*86400e3}));
  let work=Promise.resolve();await WORKERS.get(env).scheduled({cron:"17 */6 * * *"},env,{waitUntil(p){work=p}});await work;
  assert.equal(count(db),0);assert.equal(env.RAW.m.size,0);
});
test("a save that stopped partway is finished by pressing Submit again, with a code that works", async()=>{
  const {db,env}=await world(),f=await formOf(env),args={ticket:f.ticket,outcome:"vet",...yes},one=await tool(env,"submit_report",args);
  env.AUDIT.m.clear();env.RAW.m.clear();db.exec("DELETE FROM tokens; UPDATE reports SET created_at=created_at-120000");
  const two=await tool(env,"submit_report",args);assert.equal(two._meta["eds/sent"].code,one._meta["eds/sent"].code);assert.equal(count(db),1);assert.equal(env.AUDIT.m.size,1);assert.equal(env.RAW.m.size,1);
  assert.match(await (await page(env,"/my",{code:two._meta["eds/sent"].code,action:"status"})).text(),/Waiting for review/);
});
test("the review page lists card reports apart from website ones, shows what they say, and warns before a risky one", async()=>{
  const {db,env}=await world();for(let i=0;i<26;i++)await sendOne(env,{text:i?"ok "+i:"<img src=x onerror=1> fentanyl"});
  db.exec("INSERT INTO reports (report_id,raw_key,lane,topic,template_id,template_ver,source,age_ok,status) VALUES ('WEB1','k','pets','pets/dogs/sock','t',1,'web',1,'held')");
  let v=await view(env);assert.deepEqual(v.held.map(r=>r.id),["WEB1"],"25 card reports can't hide a website one");assert.equal(v.cards.length,25);assert.equal(v.cards[0].from,"Claude");assert.equal(v.cards[0].outcome,"Needed a vet or doctor");
  db.exec("DELETE FROM reports WHERE free_text_scrub='ok 25' OR free_text_scrub='ok 24'");v=await view(env);
  const flagged=db.prepare("SELECT report_id i FROM reports WHERE json_extract(extra_json,'$.flag')='restricted'").get().i;assert.equal(v.cards.find(r=>r.id===flagged).flag,"restricted");
  assert.equal((await act(env,{action:"cards_live",id:v.cards.filter(r=>!r.flag).map(r=>r.id).join(",")+",WEB1"})).msg,"23 card reports counted.");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM reports WHERE status='live'").get().n,23);assert.equal(db.prepare("SELECT status s FROM reports WHERE report_id='WEB1'").get().s,"held");
});
test("approving a new topic counts its website reports but not card reports", async()=>{
  const {db,env}=await world();await rpc(env,"tools/list",{});
  db.exec("INSERT INTO topic_candidates (candidate_id,proposed_topic,lane,source,draft_json,status,created_at) VALUES ('c1','pets/new/thing','pets','user_new','{\"title\":\"A thing\"}','queued',1)");
  for(const [id,src] of [["W","web"],["S","survey"],["K","card"]])db.prepare("INSERT INTO reports (report_id,raw_key,lane,topic,template_id,template_ver,source,age_ok,status) VALUES (?,'k','pets','pets/new/thing','t',1,?,1,'held')").run(id,src);
  assert.equal((await act(env,{action:"cand_approve",id:"c1"})).ok,true);assert.equal((await act(env,{action:"cand_approve",id:"c1"})).ok,false,"a second press changes nothing");assert.deepEqual(db.prepare("SELECT report_id i,status s FROM reports ORDER BY i").all().map(r=>r.i+r.s),["Kheld","Slive","Wlive"]);
});
test("the connector address works with www and capital letters, and other www pages still redirect", async()=>{
  const {env}=await world();
  for(const u of ["https://www.ethicaldatasource.com/mcp/claude","https://www.ethicaldatasource.com/MCP/Claude","https://ethicaldatasource.com/MCP/Claude/"]){const r=await post(env,{jsonrpc:"2.0",id:1,method:"tools/list"},{},u);assert.equal(r.status,200,u);}
  assert.equal((await WORKERS.get(env).fetch(new Request("https://www.ethicaldatasource.com/connect"),env)).status,301);
});
test("each app is switched on by itself, and Claude gets the card address it expects", async()=>{
  const {env}=await world(),names=async(p)=>(await (await post(env,{jsonrpc:"2.0",id:1,method:"tools/list"},{},`https://ethicaldatasource.com${p}`)).json()).result.tools.length;
  assert.equal(await names("/mcp/claude"),4);for(const p of ["/mcp","/mcp/chatgpt","/mcp/grok"])assert.equal(await names(p),3,p);
  const {createHash}=await import("node:crypto"),want=createHash("sha256").update("https://ethicaldatasource.com/mcp/claude").digest("hex").slice(0,32)+".claudemcpcontent.com";
  assert.equal((await rpc(env,"resources/read",{uri:"ui://widget/eds-card-v12.html"})).contents[0]._meta.ui.domain,want);
  const odd=await (await post(env,{jsonrpc:"2.0",id:1,method:"resources/read",params:{uri:"ui://widget/eds-card-v12.html"}},{},"https://ethicaldatasource.com/mcp/claude/")).json();assert.equal(odd.result.contents[0]._meta.ui.domain,undefined);
});
test("the card's script is valid with the form on and off", async()=>{
  for(const [on,uri] of [["claude","ui://widget/eds-card-v12.html"],["","ui://widget/eds-card-v11.html"]]){
    const {env}=await world({CARD_REPORTS:on}),html=(await rpc(env,"resources/read",{uri})).contents[0].text;
    assert.doesNotThrow(()=>new Function(html.slice(html.indexOf("<script>")+8,html.lastIndexOf("</script>"))));assert.equal(/submit_report/.test(html),!!on);
  }
});
test("every study page has a Submit a report button, with the form on and off", async()=>{
  for(const [on,uri] of [["claude","ui://widget/eds-card-v12.html"],["","ui://widget/eds-card-v11.html"]]){
    const {env}=await world({CARD_REPORTS:on}),html=(await rpc(env,"resources/read",{uri})).contents[0].text;
    assert.match(html,/btn\("page","Next"\):""\)\+report\(d\)/);assert.match(html,/F\?btn\("report","Submit a report","b pri"\):a\(d\.reportUrl,"Submit a report","pri"\)/);assert.match(html,/\.rep\{margin-left:auto\}/);
  }
});
