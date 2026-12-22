// Draws the link-preview picture for every topic: public/og/t/<topic>.png (1200 x 630).
// Run after adding or renaming a topic:  node scripts/share-cards.mjs
// Needs the Atkinson Hyperlegible font installed on the computer that runs it. Only changed topics are redrawn (--all redraws everything).
// tests/share.test.mjs fails if a topic is missing its picture or was renamed since it was drawn.
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
const V = 1, LIST = "scripts/share-cards.json", all = process.argv.includes("--all"), only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const topics = JSON.parse(readFileSync("src/topics.json", "utf8"));
const done = existsSync(LIST) ? JSON.parse(readFileSync(LIST, "utf8")) : {};
const ed = readFileSync("public/brand/ed-story.svg", "utf8").replace("<svg ", '<svg x="56" y="120" ').replace('width="260" height="280"', 'width="316" height="340"');
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const W = 700; // width the title can use
const width = async (t, size) => (await sharp({ text: { text: `<span font_weight="bold">${esc(t)}</span>`, font: `Atkinson Hyperlegible ${size}`, dpi: 72, rgba: true } }).metadata()).width;
async function layout(title) {
  for (let size = 72; ; size -= 4) {
    const words = title.split(/\s+/), lines = []; let line = "";
    for (const w of words) { const next = line ? `${line} ${w}` : w; if (line && (await width(next, size)) > W) { lines.push(line); line = w; } else line = next; }
    lines.push(line);
    if (size <= 36 || (lines.length * size * 1.14 <= 300 && (await Promise.all(lines.map((l) => width(l, size)))).every((n) => n <= W))) return { size, lines };
  }
}
async function draw(title) {
  const { size, lines } = await layout(title.trim().replace(/[.?!]+$/, ""));
  const step = size * 1.14, top = 332 - ((lines.length - 1) * step) / 2 + size * 0.34;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F6F0E2"/><rect width="1200" height="18" fill="#0C4A6E"/><rect y="18" width="1200" height="8" fill="#E0A63E"/>
<circle cx="214" cy="290" r="196" fill="#FFFCF4" stroke="#E0A63E" stroke-width="9"/>${ed}
<g font-family="Atkinson Hyperlegible"><text x="450" y="132" font-size="36" font-weight="700" fill="#8F261B">Has this happened to you?</text>
${lines.map((l, i) => `<text x="450" y="${top + i * step}" font-size="${size}" font-weight="700" fill="#142723">${esc(l)}</text>`).join("")}
<rect y="536" width="1200" height="94" fill="#0C4A6E"/><text x="60" y="595" font-size="33" fill="#FFFCF4">Answer a few quick questions</text><text x="1140" y="595" font-size="30" font-weight="700" text-anchor="end" fill="#F3C872">ethicaldatasource.com</text></g></svg>`;
  return sharp(Buffer.from(svg)).png({ palette: true, colours: 16, dither: 0, compressionLevel: 9, effort: 10 }).toBuffer();
}
let n = 0, bytes = 0;
for (const t of topics) {
  const file = `public/og/t/${t.t}.png`, key = `${V}|${t.ti}`;
  if (only && t.t !== only && !only.split(",").includes(t.t)) continue;
  if (!all && !only && done[t.t] === key && existsSync(file)) continue;
  const png = await draw(t.ti); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, png); done[t.t] = key; n++; bytes += png.length;
}
const live = new Set(topics.map((t) => t.t));
for (const k of Object.keys(done)) if (!live.has(k)) { delete done[k]; rmSync(`public/og/t/${k}.png`, { force: true }); }
writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(done).sort()), null, 1) + "\n");
console.log(n, "drawn,", Math.round(bytes / Math.max(n, 1) / 1024), "KB each");
