import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const desk={name:"desk",setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:"w",namespace:"cf"}));b.onLoad({filter:/.*/,namespace:"cf"},()=>({contents:"export class WorkerEntrypoint{constructor(ctx,env){this.ctx=ctx;this.env=env}}",loader:"js"}))}};
const {outputFiles:[f]}=await build({plugins:[desk],entryPoints:["src/worker.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker,AdminDesk}=await import("data:text/javascript;base64,"+Buffer.from(f.text).toString("base64"));
const touched=new Proxy({},{get(){throw new Error("storage was touched")}}),env={CORE:touched,VAULT:touched,RAW:touched,AUDIT:touched,ADMIN_EMAILS:"owner@example.test",ACCESS_TEAM_DOMAIN:"t.example.test",ACCESS_AUD:"aud"};
const empty={bind:()=>empty,first:async()=>null,all:async()=>({results:[]}),run:async()=>({success:true,meta:{changes:0}})},pages={...env,CORE:{prepare:()=>empty,batch:async()=>[]},VAULT:{get:async()=>null,put:async()=>{},list:async()=>({keys:[],list_complete:true})}};
const get=(p,o)=>worker.fetch(new Request("https://ethicaldatasource.com"+p,o),pages,{waitUntil(){}});
test("the site has no admin page any more, and says nothing about where it went", async()=>{
  for(const p of ["/admin","/admin/","/admin?x=1","/admin/anything"])for(const o of [{},{method:"POST",body:new URLSearchParams({action:"report_live",id:"A"})},{headers:{"cf-access-jwt-assertion":"a.b.c"}}]){
    const r=await get(p,o),t=await r.text();assert.equal(r.status,404,p);assert.doesNotMatch(t,/propertymgmtbot|Held reports|review desk/i);}
  assert.doesNotMatch(await (await get("/robots.txt")).text(),/admin/);
});
test("the import addresses take only a request signed by Cloudflare Access", async()=>{
  for(const p of ["/admin/api/records","/admin/api/verifications"]){assert.equal((await get(p)).status,404);assert.equal((await get(p,{method:"POST",headers:{"content-type":"application/json","cf-access-jwt-assertion":"a.b.c"},body:"[]"})).status,404);}
});
test("the private door opens for the listed email only, and reads nothing for anyone else", async()=>{
  for(const who of [undefined,"","someone@example.test","owner@example.test.evil",{toString:()=>"owner@example.test"}]){const d=new AdminDesk({},env);assert.equal((await d.view(who)).ok,false);assert.equal((await d.act(who,{action:"report_live",id:"A"})).ok,false);}
  await assert.rejects(new AdminDesk({},env).view("Owner@Example.test"),/storage was touched/);
  for(const e of [{...env,ADMIN_EMAILS:""},{...env,ADMIN_EMAILS:undefined}])assert.equal((await new AdminDesk({},e).view("")).ok,false);
});
test("the deployed settings use the file with the door in it", ()=>assert.match(readFileSync("wrangler.toml","utf8"),/^main = "src\/worker\.ts"/m));
