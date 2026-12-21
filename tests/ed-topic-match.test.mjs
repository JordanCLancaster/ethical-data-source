import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
const load = async (entry) => {
  const {outputFiles:[f]} = await build({entryPoints:[entry], bundle:true, format:"esm",write:false});
  return import("data:text/javascript;base64," + Buffer.from(f.contents).toString("base64"));
};
const {isCloseTopic} = await load("src/topic-match.ts");
const {edChat} = await load("src/edchat.ts");
const records = JSON.parse(await readFile("src/topics.json","utf8"));
const asMatch = (id) => {
  const t = records.find(t => t.t === id); assert.ok(t,id);
  return {topic:t.t,title:t.ti,question:t.q};
};
const dogGrapes = asMatch("pets/dogs/single-grape");
const catGrapes = asMatch("pets/cats/grapes-or-raisins");
const sock = asMatch("pets/dogs/sock");
const bones = asMatch("pets/dogs/cooked-chicken-bone");
const washer = asMatch("appliances/washer/front-load-mold-smell");
test("related species, generic events and shared words do not make a substitute", () => {
  for (const [q,t] of [
    ["My dog swallowed a rubber duck",sock],
    ["My dog ate chocolate",dogGrapes],
    ["My cat ate one grape",dogGrapes],
    ["My dog ate one grape",catGrapes],
    ["I swallowed a sock",sock],
    ["My puppy just swallowed something",sock],
    ["How do I replace a washing machine motor capacitor?",washer],
    ["A dog ate a raw carrot",bones],
    ["Dog swallowed a shoebox",sock],
  ]) assert.equal(isCloseTopic(q,t),false,q+" / "+t.topic);
});
test("specific real matches survive; the duplicate check is stricter", () => {
  for(const [q,t] of [["My puppy ate a grape",dogGrapes],["My dog swallowed a tube sock",sock],["Can you find the topic about a musty front-load washing machine gasket?",washer]]) assert.ok(isCloseTopic(q,t),q);
  assert.ok(isCloseTopic(dogGrapes.title,dogGrapes,true));
  assert.equal(isCloseTopic("Dog ate one or two raisins",dogGrapes,true),false);
});
let ip=0;
async function ask(messages, found, topic) {
  const calls=[];
  const r=await edChat(new Request("https://test.invalid/api/ed",{method:"POST",headers:{"cf-connecting-ip":"fixture-"+(++ip)},body:JSON.stringify({messages,topic})}),{AI:{run:async(_m,details)=>{calls.push(details);return {response:"A relevant fixture reply"}}}},{
    searchTopics:async()=>found,topicInfo:(id)=>records.find(t=>t.t===id),lanes:{pets:"Pets",appliances:"Appliances"},scrub:s=>s});
  return {data:await r.json(),calls};
}
test("no-match response does not ask the model to invent a substitute or reuse old subject", async () => {
  const {data,calls}=await ask([{role:"user",content:"My dog ate one grape"},{role:"assistant",content:"I found grapes."},{role:"user",content:"My dishwasher door latch snapped"}],[dogGrapes,washer],dogGrapes.topic);
  assert.equal(calls.length,0); assert.deepEqual(data.topics,[]);assert.match(data.reply,/couldn’t find a close match/);assert.match(data.newTopic,/dishwasher/);
});
test("only verified close candidates are cards, with usual Cloudflare reply route", async () => {
  const {data,calls}=await ask([{role:"user",content:"My dog ate one grape"}],[catGrapes,bones,dogGrapes]);
  assert.equal(calls.length,1);assert.deepEqual(data.topics.map(t=>t.id),[dogGrapes.topic]);
  assert.equal(data.reply,"A relevant fixture reply");
});
test("urgent animal-specific help remains even when no candidate matches", async () => {
  const {data,calls}=await ask([{role:"user",content:"My puppy swallowed a toy and can't breathe"}],[dogGrapes]);
  assert.ok(data.urgent); assert.match(data.emergency,/ASPCA/); assert.deepEqual(data.topics,[]); assert.equal(calls.length,0);
});
