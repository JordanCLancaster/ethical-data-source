// Search retrieves candidates broadly; suggestions have a separate, conservative gate.
// Only require overlap in the current query, not a previous subject or a topic page's words.
const SUBJECTS: Record<string, string> = {
  dog: "dog", puppy: "dog", canine: "dog", cat: "cat", kitten: "cat", feline: "cat",
  rabbit: "rabbit", bunny: "rabbit", bird: "bird", parrot: "bird", horse: "horse",
  hamster: "hamster", ferret: "ferret", turtle: "turtle", lizard: "lizard",
  toddler: "human", child: "human", son: "human", daughter: "human", baby: "human", adult: "human", people: "human", person: "human",
  phone: "phone", iphone: "phone", android: "phone", smartphone: "phone", laptop: "laptop", macbook: "laptop",
  washer: "washer", washingmachine: "washer", dryer: "dryer", dishwasher: "dishwasher",
  labelmaker: "labelmaker", icemaker: "icemaker", coffeemaker: "coffeemaker", breadmaker: "breadmaker",
};
const WORDS: Record<string, string> = {
  puppies: "puppy", kitties: "kitten", children: "child", washed: "wash", washing: "wash",
  freezing: "freeze", freezes: "freeze", froze: "freeze", frozen: "freeze",
  swelling: "swell", swollen: "swell", swelled: "swell", moldy: "mold", mould: "mold", mouldy: "mold",
  smells: "smell", smelled: "smell", smelling: "smell", odor: "smell", odour: "smell", musty: "smell",
  ate: "eat", eating: "eat", eaten: "eat", swallowed: "swallow", swallowing: "swallow",
  threw: "vomit", vomiting: "vomit", vomited: "vomit",
};
const GENERIC = new Set((
  "a about actually after again all already always am an and any anything are as at away back bad be because been before being best both but by can case cases cause change check could day days did do does doing done down during each early eat either else enough even ever experienced feels feel find first for from get gets getting give go goes going good got had happen happened happening happens has have having he help here her hers him his how i if in into is it its just keep kind know last later let like little look looking lot maker many may me might more most much my near need never new next no none not now number of off often okay old on once one only or other others our out over own part people please problem problems probably put question questions really report reports results right same say said see seems she should since so some someone something start still stop stopped sure take took taken taking tell than that the their them then there these they thing things think this those time times to today together too topic topics tried try two under up us use used using very want was way we well were what whatever when where which while who why will with without work worked working would yesterday you your swallowing swallow got hurt sick illness symptoms urgent emergency vomiting vomit pet animal dose amount product name aint cant couldnt didnot didnt doesnot doesnt dont hadnt hasnt havent isnt mightnt mustnt shant shouldnt wasnt werent wont wouldnt im ive id ill hes shes its thats whos whats youre"
).split(" "));
function tokens(text: string): string[] {
  const clean = text.toLowerCase().replace(/['’]/g, "").replace(/tube[ -]+socks?/g, "sock").replace(/washing[ -]+machines?/g, "washingmachine")
    .replace(/\blabel[ -]+(?:makers?|printers?)\b/g, "labelmaker")
    .replace(/\b(ice|coffee|bread)[ -]+makers?\b/g, "$1maker");
  return [...new Set((clean.match(/[a-z][a-z0-9]*/g) ?? []).map(w =>
    WORDS[w] ?? (w.length >= 4 && !w.endsWith("ss") && w.endsWith("s") ? w.slice(0, -1) : w)
  ))];
}
function subjects(words: string[]): string[] {
  return [...new Set(words.map(w => SUBJECTS[w]).filter(Boolean))];
}
function distinct(words: string[]): string[] {
  return words.filter(w => w.length > 2 && !GENERIC.has(w) && !SUBJECTS[w]);
}
export function isCloseTopic(query: string, item: { topic: string; title: string; question?: string }, strict = false): boolean {
  const q = tokens(query), essence = distinct(q);
  if (!essence.length) return false;
  const core = tokens(item.topic + " " + item.title);
  const exactQuery = q.filter(w => !GENERIC.has(w)).join(" ");
  const exactTitle = tokens(item.title).filter(w => !GENERIC.has(w)).join(" ");
  if (exactQuery === exactTitle) return true;
  if (strict) {
    // The new-report form offers duplicates, not broadly related reading. Trust the title,
    // not incidental story text or a keyword that appears only in a topic's survey.
    const topicEssence = distinct(tokens(item.title));
    const qSubject = subjects(q);
    return essence.length >= 2 && topicEssence.length >= 2 &&
      essence.every(w => topicEssence.includes(w)) && topicEssence.every(w => essence.includes(w)) &&
      qSubject.length === subjects(core).length && qSubject.every(w => subjects(core).includes(w));
  }
  const qSubject = subjects(q), cSubject = subjects(core);
  if (qSubject.some(w => !cSubject.includes(w)) || (questionKind(query) === "human" && item.topic.startsWith("pets/"))) return false;
  // Don't infer which animal or device someone meant from just the object involved.
  if (!qSubject.length && cSubject.some(w => w !== "human")) return false;
  const full = new Set([...core, ...tokens(item.question ?? "")]);
  const overlap = essence.filter(w => full.has(w));
  const nearTitle = essence.filter(w => core.includes(w)).length;
  if (essence.length === 1) return overlap.length === 1 && nearTitle === 1 &&
    (qSubject.length > 0 || distinct(core).length === 1);
  return nearTitle > 0 && overlap.length >= Math.max(2, Math.ceil(essence.length / 2));
}

export function questionKind(query: string): "pets" | "human" | undefined {
  const s = subjects(tokens(query));
  if (s.some(x => ["dog","cat","rabbit","bird","horse","hamster","ferret","turtle","lizard"].includes(x))) return "pets";
  if (s.includes("human") || /\bi\s+(?:ate|swallowed|took|ingested|choked)\b/i.test(query)) return "human";
}
