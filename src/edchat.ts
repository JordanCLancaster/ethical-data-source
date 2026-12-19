// Ed, the site's built-in assistant (side chat). Go from Jordan 19 Dec 2026.
// Runs on Workers AI inside Jordan's Cloudflare account (no outside AI company API). Chats are not stored.
// Ed can: search topics, pull up a topic (its survey), help someone report, and start a new topic.
// Links are built by the server from real search results, never written by the model, so Ed can't invent a page.

export type EdDeps = {
  searchTopics: (q: string, limit: number) => Promise<{ topic: string; title: string }[]>;
  topicInfo: (id: string) => { l: string; ti: string; q: string } | undefined;
  lanes: Record<string, string>;
  scrub: (s: string) => string;
};
type Msg = { role: "user" | "assistant"; content: string };

// Model order from Grokbot's research (status.json, 19 Dec): Gemma 4 26B primary (fits the free daily allowance),
// GLM 4.7 Flash as the fast backup; Llama 3.3 70B as a last try. If all fail, Ed still answers with the search results.
export const ED_MODELS = ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];
const MAX_TURNS = 8, MAX_CHARS = 600, PER_MIN = 12;
const hits = new Map<string, { m: number; n: number }>(); // per-isolate rate limit; nothing is stored

const EMERGENCY = /\b(not breathing|can'?t breathe|stopped breathing|unconscious|unresponsive|collapsed?|seizure|seizing|convuls|bleeding (a lot|heavily|badly)|choking|overdos|od'?d|suicid|kill (myself|me)|chest pain|swollen (face|throat|tongue)|anaphyla)/i;
const STOP = new Set("a an the my i me we our is was were be been am are it its this that what how why when do does did to of in on for with and or but if so can could should would will has have had just like after ate eaten eat swallowed got get now hes shes he she his her him they them their its im ive dont didnt not no yes very really some any took take taking took cant can couldnt wont this morning today yesterday last night week".split(" "));

function emergencyLine(lane: string | undefined): string {
  if (lane === "pets") return "If your animal is in trouble right now, call your vet or a 24-hour emergency vet first. ASPCA Animal Poison Control: (888) 426-4435. Pet Poison Helpline: (855) 764-7661.";
  return "If someone is in danger right now, call 911. For a possible poisoning, Poison Control is 1-800-222-1222. In a mental health crisis, call or text 988.";
}

function system(cards: string): string {
  return `You are Ed, the owl who helps people on Ed's Ethical Data Source (ethicaldatasource.com). The site collects reports from adults about things that ALREADY happened (pets that ate something, supplements, prescriptions, cars, appliances, DIY, other) and shows counts of how it turned out for others. It publishes counts only, never anyone's individual report.

What you do: help the person find the right topic, explain that the topic page asks a few quick questions about their own case and then shows what happened to cases like theirs, help them add a report, or suggest starting a new topic when nothing fits.

Rules:
- You are not a vet, doctor, mechanic or lawyer. Never give advice, doses, amounts, treatments, diagnoses or predictions. Never say whether something is safe or how it will turn out. Never make up numbers or study results.
- If anything sounds urgent, say first that they should call their vet, 911, or Poison Control now.
- Never ask for names, emails, phone numbers or addresses. Chats are not saved.
- Never tell people to test or try anything. The site only records what already happened.
- Plain, warm, short: at most 3 short sentences, no lists, no headings, no links, no web addresses. The page shows the topic buttons for you.
- Refer to the topics below by their title. If none fit, say so and suggest starting a new topic.
- Only talk about this site and its topics. Politely decline anything else.

Topics that matched what they typed:
${cards || "(none matched)"}`;
}

export async function edChat(req: Request, env: { AI?: Ai }, deps: EdDeps): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  const ip = req.headers.get("cf-connecting-ip") ?? "x", m = Math.floor(Date.now() / 60000);
  const h = hits.get(ip); if (h && h.m === m && h.n >= PER_MIN) return json({ reply: "I need a short breather. Try again in a minute.", topics: [] }, 429);
  hits.set(ip, h && h.m === m ? { m, n: h.n + 1 } : { m, n: 1 }); if (hits.size > 5000) hits.clear();

  let body: any; try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const msgs: Msg[] = (Array.isArray(body?.messages) ? body.messages : []).slice(-MAX_TURNS)
    .filter((x: any) => (x?.role === "user" || x?.role === "assistant") && typeof x.content === "string")
    .map((x: any) => ({ role: x.role, content: deps.scrub(String(x.content).slice(0, MAX_CHARS)) }));
  const last = [...msgs].reverse().find((x) => x.role === "user");
  if (!last || !last.content.trim()) return json({ error: "empty" }, 400);
  const pageTopic = typeof body?.topic === "string" ? deps.topicInfo(body.topic.slice(0, 120)) : undefined;

  // Search on the last message, plus the one before it so a follow-up like "a tube sock" still finds the topic.
  const prev = msgs.filter((x) => x.role === "user").slice(-2).map((x) => x.content).join(" ");
  const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  let found = await deps.searchTopics(words(last.content).join(" "), 4);
  if (found.length < 2) { const more = await deps.searchTopics(words(prev).join(" "), 4); for (const r of more) if (!found.some((f) => f.topic === r.topic)) found.push(r); }
  found = found.slice(0, 4);
  const topics = found.map((r) => { const t = deps.topicInfo(r.topic); return { id: r.topic, title: r.title, q: t?.q ?? "", lane: deps.lanes[t?.l ?? r.topic.split("/")[0]] ?? "" }; });
  const lane = (found[0]?.topic ?? pageTopic?.l ?? "").split("/")[0] || pageTopic?.l;
  const urgent = EMERGENCY.test(last.content);
  const newTopic = words(last.content).length ? last.content.slice(0, 120) : "";

  let reply = "";
  if (env.AI) {
    try {
      const cards = topics.map((t, i) => `${i + 1}. ${t.title}${t.q ? ` (${t.q})` : ""} [${t.lane}]`).join("\n") + (pageTopic ? `\nThey are currently on the topic page: ${pageTopic.ti}` : "");
      for (const model of ED_MODELS) {
        try {
          const out: any = await env.AI.run(model as any, { messages: [{ role: "system", content: system(cards) }, ...msgs], max_tokens: 220, temperature: 0.3 } as any);
          const text = typeof out?.response === "string" ? out.response : out?.choices?.[0]?.message?.content ?? "";
          reply = String(text).replace(/<think>[\s\S]*?<\/think>/g, "").replace(/https?:\/\/\S+/g, "").replace(/\*\*/g, "").trim().slice(0, 700);
          if (reply) break;
        } catch (e) { console.error("ed ai", model, e); }
      }
    } catch (e) { console.error("ed ai", e); }
  }
  if (!reply) reply = topics.length
    ? "Here's what I found. Pick the one that fits: it asks a few quick questions about your case, then shows what happened in cases like yours."
    : "I couldn't find a topic for that yet. You can start a new one and we'll add it, or try different words.";
  return json({ reply, topics, urgent, emergency: urgent ? emergencyLine(lane) : "", newTopic });
}
