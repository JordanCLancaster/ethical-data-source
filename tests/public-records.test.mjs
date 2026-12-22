import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { build } from "esbuild";
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const records = json("src/public-records.json");
const topics = new Set(json("src/topics.json").map((t) => t.t));
const SOURCES = /^(FDA|EPA|CPSC|NHTSA|CFPB|CDC|FCC|Open Repair Alliance|Texas Department of Insurance|NYC (Department|Housing)|(Washington State Attorney General|Oregon Department of Justice|Connecticut Insurance Department|Pennsylvania Department of Environmental Protection|U\.S\. Census Bureau|U\.S\. Energy Information Administration))\b/;
test("every public record names a real topic, an official source, a date and a caveat", () => {
  const ids = new Set();
  for (const r of records) {
    assert.ok(!ids.has(r.id), `repeated id ${r.id}`); ids.add(r.id);
    assert.ok(r.topics.length, r.id);
    for (const t of r.topics) assert.ok(topics.has(t), `${r.id}: unknown topic ${t}`);
    if (r.kind === "study") {
      // A study links to its own DOI, names its PubMed number and says how much of it we read.
      assert.match(r.source_url, /^https:\/\/(doi\.org\/10\.\d{4,}\/\S+|pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/)$/, r.id);
      assert.match(r.source, /, (19|20)\d\d, PubMed \d+$/, r.id);
      assert.ok(r.read === "abstract" || r.read === "paper", r.id);
    } else if (r.kind === "report") {
      // A report names who published it and links to the publisher's own site, the report's DOI, or a public agency's copy of it.
      assert.ok(r.by, `${r.id}: needs the publisher's name`);
      assert.match(r.source_url, /^https:\/\/(doi\.org\/10\.\d{4,}\/\S+|([a-z0-9-]+\.)*(energy\.gov|epa\.gov|regulations\.gov|inl\.gov|usda\.gov|nist\.gov|ftc\.gov|ca\.gov|mn\.gov|caa\.ca|adac\.de|geotab\.com|p3-group\.com|arxiv\.org|escholarship\.org|aceee\.org|ntsb\.gov|fanniemae\.com|jdpower\.com|fcc\.gov|dailymed\.nlm\.nih\.gov|ct\.gov|jrc\.ec\.europa\.eu|prnewswire\.com|iifiir\.org|consumerreports\.org|yaleappliance\.com|classaction\.org|belfercenter\.org|osti\.gov|build-up\.ec\.europa\.eu|portseattle\.org|generational\.ac|aviloo\.com|epyx\.co\.uk|npr\.org|pirg\.org|gazelle\.com|thisoldhouse\.com|zillow\.com|squaretrade\.com|ucf\.edu|energy\.ca\.gov|houzz\.com|usfa\.fema\.gov|rtings\.com|greenbuildingadvisor\.com|topclassactions\.com|habitatmag\.com|suntimes\.com|ucanr\.edu|aspca\.org|aspcapro\.org|petpoisonhelpline\.com|merckvetmanual\.com|autoblog\.com|static\.nhtsa\.gov|aaa\.com|acs\.org|akc\.org|allgaragefloors\.com|aol\.com|bluecross\.org\.uk|bozmanfix\.com|buildingscience\.com|bvrla\.co\.uk|courts\.ns\.ca|csmonitor\.com|drugs\.com|dvm360\.com|eaton\.com|electrek\.co|familyhandyman\.com|fda\.gov|finehomebuilding\.com|fixr\.com|fleetnews\.co\.uk|ford\.com|homeguide\.com|insideevs\.com|jonesday\.com|kdvr\.com|ksl\.com|mapei\.com|mark4floors\.com|mayoclinic\.org|michigan\.gov|motor1\.com|nationwide\.com|ncsu\.edu|nissanusa\.com|petco\.com|petmd\.com|petsafe\.com|pge\.com|randrmagonline\.com|rheem\.com|deb-keith-ra80\.squarespace\.com|statefarm\.com|tecspecialty\.com|travelers\.com|utah\.edu|valisure\.com|woodgreen\.org\.uk|zoellerpumps\.com|carrier\.com|bryant\.com|umn\.edu|naic\.org|consumerfinance\.gov|illinois\.gov|insulationinstitute\.org|orst\.edu|cdc\.gov|poison\.org|psu\.edu|culligan\.com|aaha\.org|ma-eeac\.org|oregon\.gov|texas\.gov|farmers\.com|cbsnews\.com|asphaltroofing\.org|gaf\.com|flexmarpolyaspartics\.com|zintex\.com|nps\.gov|cpsc\.gov|vcahospitals\.com|wsu\.edu|ndsu\.edu|nachi\.org|mncee\.org|geappliances\.com|whirlpool\.com|nj\.gov|wa\.gov|tcnatile\.com|stoneworld\.com|rustoleum\.com|lowes\.com|angi\.com|google\.com|foodsafety\.gov|osu\.edu|ufl\.edu|pdsa\.org\.uk|rvc\.ac\.uk|lafeber\.com|nih\.gov)\/\S+)$/, r.id);
    } else assert.match(r.source, SOURCES, r.id);
    if (r.kind !== "study" && r.kind !== "report") assert.match(r.source_url, /^https:\/\/([a-z0-9-]+\.)*(fda\.gov|epa\.gov|saferproducts\.gov|cpsc\.gov|nhtsa\.gov|consumerfinance\.gov|cdc\.gov|fcc\.gov|data\.texas\.gov|data\.cityofnewyork\.us|data\.wa\.gov|data\.oregon\.gov|data\.ct\.gov|data\.pa\.gov|census\.gov|eia\.gov|openrepair\.org)\//, r.id);
    if (/^(CDC|FCC|Open Repair|Texas|NYC|Washington|Oregon|Connecticut|Pennsylvania|U\.S\. (Census|Energy))/.test(r.source)) assert.ok(r.by, `${r.id}: needs the publisher's name`);
    assert.match(r.counted, /^20\d\d-\d\d-\d\d$/, r.id);
    assert.ok(r.lines.length >= 2 && r.lines.length <= 8, `${r.id}: the page shows at most 8 lines`);
    assert.ok(r.lines.every((l) => l.length && !/undefined|NaN|\bnull\b|Infinity/.test(l)), r.id);
  }
});
test("records taken from official filings name their document numbers and never pose as counts", () => {
  const f = records.filter((r) => r.kind === "filing");
  assert.ok(f.length);
  for (const r of f) { assert.ok(!r.methods, r.id); assert.match(r.note, /numbers?: |^We searched/, r.id); assert.match(r.source, /downloaded from nhtsa\.gov$/, r.id); }
});
test("no topic holds more public records than its page can show", () => {
  const n = {};
  for (const r of records) for (const t of r.topics) n[t] = (n[t] ?? 0) + 1;
  for (const [t, c] of Object.entries(n)) assert.ok(c <= 5, `${t} has ${c}`);
});
test("each agency's records carry that agency's name, and downloaded files aren't called an exact search", async () => {
  const { outputFiles: [f] } = await build({ entryPoints: ["src/index.ts"], external: ["node:crypto"], bundle: true, format: "esm", loader: { ".md": "text" }, write: false });
  const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(f.contents).toString("base64"));
  const env = { CORE: { batch: async () => [], prepare() { return { bind() { return this; }, first: async () => null, all: async () => ({ results: [] }), run: async () => ({ success: true }) }; } }, VAULT: { get: async (k) => k.startsWith("mig:") ? "done" : null, put: async () => {} }, MIN_REPORTS_TO_PUBLISH: "10" };
  const get = async (p) => (await worker.fetch(new Request("https://ethicaldatasource.com" + p), env)).text();
  const oven = await get("/t/appliances/range/oven-door-glass-shattered");
  assert.match(oven, /CPSC SaferProducts\.gov/);
  assert.match(oven, /agency's public database, where anyone can download the same file/);
  assert.doesNotMatch(oven, /opens the exact search we ran/);
  assert.match(await get("/t/prescriptions/glp1/semaglutide-hair-loss"), /opens the exact search we ran/);
  const tundra = await get("/t/cars/engine/toyota-tundra-camshaft-recall");
  assert.match(tundra, /Official recall notice/);
  assert.match(tundra, /NHTSA recall notice/);
  assert.doesNotMatch(tundra, /U\.S\. CPSC/);
  const grape = await get("/t/pets/dogs/single-grape");
  assert.match(grape, /abstract, its published summary/);
  assert.match(grape, /haven't run our full fraud checks/);
  assert.doesNotMatch(grape, /straight from the source database/);
  const kitchen = await get("/t/diy/cost/kitchen-remodel-actual-vs-budget");
  assert.match(kitchen, /worked these out from the survey's own public file/);
  assert.doesNotMatch(kitchen, /yearly counts add up/);
  const tv = await get("/t/appliances/tv/repair-vs-replace");
  assert.match(tv, /Open Repair Alliance/);
  assert.match(tv, /opens the publisher's page/);
  assert.doesNotMatch(tv, /agency's public database|U\.S\. FDA/);
  const cold = await get("/t/cars/ev/cold-weather-range-loss");
  assert.match(cold, /come from the published report itself/);
  assert.match(cold, /opens the report or its publisher's page/);
  assert.doesNotMatch(cold, /isn't marked as retracted|opens the exact search we ran/);
});
test("a study earns the green mark only after its whole paper was checked, and its card names the model and the date", async () => {
  const checked = records.filter((r) => r.check);
  assert.ok(checked.length);
  for (const r of checked) {
    assert.equal(r.read, "paper", `${r.id}: a study read only as an abstract can't be green`);
    assert.match(r.check.by, /^Claude Opus \d/, r.id);
    assert.match(r.check.on, /^20\d\d-\d\d-\d\d$/, r.id);
    assert.ok(["ok", "open"].includes(r.check.result), r.id);
  }
  const { outputFiles: [f] } = await build({ entryPoints: ["src/index.ts"], external: ["node:crypto"], bundle: true, format: "esm", loader: { ".md": "text" }, write: false });
  const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(f.contents).toString("base64"));
  const env = { CORE: { batch: async () => [], prepare() { return { bind() { return this; }, first: async () => null, all: async () => ({ results: [] }), run: async () => ({ success: true }) }; } }, VAULT: { get: async (k) => k.startsWith("mig:") ? "done" : null, put: async () => {} }, MIN_REPORTS_TO_PUBLISH: "10" };
  const get = async (p) => (await worker.fetch(new Request("https://ethicaldatasource.com" + p), env)).text();
  const page = await get("/t/pets/dogs/ibuprofen");
  assert.match(page, /<details class="verif vok"><summary aria-label="Checked by Claude Opus \d[\d.]*, 12\/22\/2026\./);
  assert.match(page, /An AI did this check and can miss things/);
  const open = records.find((r) => r.check?.result === "open");
  const held = await get("/t/" + open.topics[0]);
  assert.match(held, /Our full check of it isn't finished/);
});
