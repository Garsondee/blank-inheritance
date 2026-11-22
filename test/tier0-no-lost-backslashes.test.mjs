// A regex written through a shell loses its backslashes on the way to disk: /\s+/ arrives as /s+/ and still runs, quietly
// blanking every letter "s" (found 2026-10-31 in the Timeline's quoted words, twice). Nothing fails when that happens, so
// this fails it: no source file may call a pattern method with a regex that opens on a bare class letter, and no source
// file may hold a backspace character (what a lost \b becomes).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SELF = fileURLToPath(import.meta.url);
const DIRS = ["tools", "module/blank-inheritance/scripts", "test"];
const SKIP = new Set(["node_modules", "out", "foundry-data", "dist", "third-party", "runs", "snapshots", "assets", ".autosync"]);

function* sources(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP.has(e.name)) yield* sources(f); continue; }
    if (/\.(mjs|js|cjs)$/.test(e.name) && f !== SELF) yield f;
  }
}

// `.replace(/s+/`, `.split(/d{2}/`, `.test(/w*/`: a pattern method whose regex starts with a class letter and a quantifier.
const LOST = /\.(?:replace|replaceAll|split|match|matchAll|search|test)\(\/[sdwSDW][+*?{]/;
const BACKSPACE = String.fromCharCode(8);

test("no source file lost the backslash of a regex class on its way to disk", () => {
  const found = [];
  let scanned = 0;
  for (const d of DIRS) for (const f of sources(path.join(ROOT, d))) {
    scanned++;
    const text = fs.readFileSync(f, "utf8");
    text.split("\n").forEach((line, i) => { if (LOST.test(line)) found.push(`${path.relative(ROOT, f)}:${i + 1}: ${line.trim().slice(0, 100)}`); });
    if (text.includes(BACKSPACE)) found.push(`${path.relative(ROOT, f)}: holds a backspace character (a lost \\b)`);
  }
  assert.ok(scanned > 200, `${scanned} source files scanned`);
  assert.deepEqual(found, [], "a regex lost its backslash: write the file with the Write tool, or build the backslash with String.fromCharCode(92)");
});

test("the guard itself catches what it is for", () => {
  assert.ok(LOST.test('const t = x.replace(/s+/g, " ")'));
  assert.ok(LOST.test("parts = line.split(/d{2}/)"));
  assert.ok(!LOST.test(String.raw`const t = x.replace(/\s+/g, " ")`));
  assert.ok(!LOST.test("const m = x.match(/snapshot/)"), "a word that merely starts with s is a real pattern");
});
