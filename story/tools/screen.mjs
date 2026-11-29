#!/usr/bin/env node
/**
 * What is on the screen: one sheet of a Book page's stage pictures, for the agent who writes a prose writer's job to
 * look at and describe under **What is on the screen** (story/WRITER.md, step 1; story/WRITING-GUIDE.md, 1.7).
 * Ingram, 29 November 2026: the writer should know what is on the screen "so that it knows what is on the screen and can
 * more accurately write to fit the mood and the positioning", and "send your descriptions of images please if you can
 * make that part of the process".
 *
 * The sheet shows the page's backdrop with each person's card standing where the stage places it (stages.json
 * `places`: x across and y down, as fractions of the painting, with the card's feet on the point), so that the
 * describer sees the positions as well as the faces; and below it, each card at a readable size with its name. A card
 * the stage does not place is shown in the row only. The cards on the backdrop are scaled by a rough perspective (lower
 * on the painting, larger), which is a guide to the staging and not the stage's own projection.
 *
 *   node story/tools/screen.mjs <page id> [--out <png>]     e.g. b1c1e1s1-afternoon
 *
 * The default sheet is reviews/writer/screens/<page id>.png. The command prints its path, then each card and where it
 * stands, in words. Nothing is sent anywhere: the agent looks at the sheet and writes the descriptions itself, and the
 * writer never receives the picture.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..");
export const STAGES = "module/blank-inheritance/stagecraft/stages.json";
export const CARDS_DIR = "module/blank-inheritance/assets/stage";
// Chrome draws the sheet on the CPU: her GPU is for her games, and a still sheet needs none of it (29 Nov 2026).
export const SHEET_ARGS = ["--allow-file-access-from-files", "--disable-gpu"];

/** A page's id, backdrop and people (each with the portrait its card uses), from the page's own text. */
export function parsePage(text) {
  const t = text.replace(/\r\n/g, "\n");
  const front = t.match(/^---\n([\s\S]*?)\n---/);
  const field = (name) => front?.[1].match(new RegExp(`^${name}:\\s*(.+)$`, "m"))?.[1].trim() ?? null;
  const people = [];
  const at = t.search(/^## People\s*$/m);
  if (at >= 0) {
    const rest = t.slice(at).split("\n").slice(1);
    const end = rest.findIndex((l) => /^## /.test(l));
    let person = null;
    for (const line of end >= 0 ? rest.slice(0, end) : rest) {
      const head = line.match(/^### (.+?)\s*\{#([\w-]+)\}\s*$/);
      if (head) {
        person = { id: head[2], name: head[1], portrait: null };
        people.push(person);
        continue;
      }
      const portrait = line.match(/^portrait:\s*(\S+)/);
      if (portrait && person) person.portrait = portrait[1];
    }
  }
  return { id: field("id"), backdrop: field("backdrop"), people: people.filter((p) => p.portrait) };
}

/** The repository path of a painting named in stages.json ("modules/blank-inheritance/..." is the module's folder). */
export const paintingPath = (src) => (src ? src.replace(/^modules\/blank-inheritance\//, "module/blank-inheritance/") : null);

/** What is on the screen for a page: its painting, and each card with its file and where the stage places it. */
export function screenOf(page, stages) {
  const stage = stages?.stages?.[page.backdrop ?? page.id] ?? stages?.stages?.[page.id] ?? null;
  const places = stage?.places ?? {};
  return {
    id: page.id,
    painting: paintingPath(stage?.description?.painting?.src ?? null),
    cards: page.people.map((p) => ({
      id: p.id,
      name: p.name,
      file: `${CARDS_DIR}/${p.portrait}.webp`,
      at: Array.isArray(places[p.id]) ? places[p.id] : null,
      yaw: stage?.yaws?.[p.id] ?? null
    }))
  };
}

/** Where a card stands, in words: left, centre or right; at the front, in the middle or at the back. */
export function where(at) {
  if (!at) return "not placed on the stage";
  const [x, y] = at;
  const across = x < 1 / 3 ? "on the left" : x < 2 / 3 ? "in the centre" : "on the right";
  const depth = y >= 0.86 ? "at the front" : y >= 0.72 ? "in the middle" : "at the back";
  return `${across}, ${depth} (x ${x.toFixed(2)}, y ${y.toFixed(2)})`;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pct = (n) => `${(n * 100).toFixed(1)}%`;

/**
 * The sheet as one HTML page. `url(file)` turns a repository path into something the browser can load. The painting is
 * shown 1600 pixels wide; a card on it is (42% of the painting's height) x y tall, its feet on its point.
 */
export function sheetHtml(screen, url = (f) => f) {
  const onStage = screen.cards.filter((c) => c.at);
  const cards = onStage
    .map((c) => `<figure class="placed" style="left:${pct(c.at[0])};top:${pct(c.at[1])};height:${pct(0.42 * c.at[1])}"><img src="${esc(url(c.file))}" alt=""><figcaption>${esc(c.name)}</figcaption></figure>`)
    .join("\n");
  const row = screen.cards
    .map((c) => `<figure class="card"><img src="${esc(url(c.file))}" alt=""><figcaption>${esc(c.name)}<br><small>${esc(where(c.at))}</small></figcaption></figure>`)
    .join("\n");
  const painting = screen.painting
    ? `<div class="stage"><img class="painting" src="${esc(url(screen.painting))}" alt="">${cards}</div>`
    : `<p class="none">This page has no painting of its own.</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:16px;background:#fff;font:15px/1.3 sans-serif;width:1600px}
h1{font-size:18px;margin:0 0 10px}
.stage{position:relative;width:1600px}
.stage .painting{width:100%;display:block}
.placed{position:absolute;margin:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center}
.placed img{height:100%;width:auto;filter:drop-shadow(0 0 3px #000)}
.placed figcaption{position:absolute;bottom:-20px;white-space:nowrap;background:#000c;color:#fff;padding:1px 6px;font-size:13px}
.row{display:flex;flex-wrap:wrap;gap:14px;margin-top:34px}
.card{margin:0;width:220px}
.card img{width:220px;height:330px;object-fit:contain;background:#eee}
.card figcaption{font-weight:bold}
.card small{font-weight:normal;color:#444}
.none{color:#a00}
</style></head><body><h1>What is on the screen: ${esc(screen.id)}</h1>
${painting}
<div class="row">${row}</div>
</body></html>`;
}

/** Every Book page under gm-book/, by id. */
export function findPage(id, root = path.join(REPO, "gm-book")) {
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      const found = findPage(id, full);
      if (found) return found;
    } else if (entry.name.endsWith(".md")) {
      const head = fs.readFileSync(full, "utf8").slice(0, 400);
      if (new RegExp(`^id:\\s*${id}\\s*$`, "m").test(head)) return full;
    }
  }
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  const id = args[0];
  if (!id) {
    console.log("usage: node story/tools/screen.mjs <page id> [--out <png>]");
    process.exit(1);
  }
  const outAt = args.indexOf("--out");
  const out = path.resolve(REPO, outAt >= 0 ? args[outAt + 1] : `reviews/writer/screens/${id}.png`);
  const file = findPage(id);
  if (!file) throw new Error(`no Book page with id ${id} under gm-book/`);
  const stages = JSON.parse(fs.readFileSync(path.join(REPO, STAGES), "utf8"));
  const screen = screenOf(parsePage(fs.readFileSync(file, "utf8")), stages);
  const missing = [screen.painting, ...screen.cards.map((c) => c.file)].filter((f) => f && !fs.existsSync(path.join(REPO, f)));
  if (missing.length) console.log(`missing on disk: ${missing.join(", ")}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const html = path.join(path.dirname(out), `${id}.html`);
  fs.writeFileSync(html, sheetHtml(screen, (f) => pathToFileURL(path.join(REPO, f)).href));
  const { puppeteer } = await import("../../tools/playtest/browser/chrome.mjs");
  const { CHROME } = await import("../../tools/playtest/paths.mjs");
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: SHEET_ARGS });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1632, height: 900 });
    await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
    await page.screenshot({ path: out, fullPage: true });
  } finally {
    await browser.close();
    fs.rmSync(html, { force: true });
  }
  console.log(`${path.relative(REPO, out)}`);
  console.log(`painting: ${screen.painting ?? "none"}`);
  for (const c of screen.cards) console.log(`- ${c.name}: ${where(c.at)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
