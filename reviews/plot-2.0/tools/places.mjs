// Where each place of Plot 2.0 stands on the Campaign Map (C35, 22 November 2026).
//
// One record for each place the story uses, in ledger/places.md. Each is checked by Claude one at a time, as she
// asked: what DEPTH.md says the place is meant to be like, where it stands on the painted map, a better building if it
// is wrong, whatever else needs checking if it is right, and then valid. Nothing here changes the live map
// (PROTOCOL section 8): a place stands on a building of the map's own index, by its id, and the live map is built from
// these records only when 2.0 replaces the old plot.
//
//   node tools/plot.mjs places                          every place, by status, and the place cards with no record
//   node tools/plot.mjs places show <id>                one place: its record, what stands there, the sections that name it
//   node tools/plot.mjs places look <id> [--size 300]   draws it on the painted map with the 2.0 places round it: map/<id>.png
//   node tools/plot.mjs places set <id> [--title T] [--card c] [--stands "building <id>"] [--meant "..."] [--about "..."] [--status s]
//   node tools/plot.mjs places valid <id> --checked "what was checked"

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT, read, write, exists, parseRecords, depthSections, alternatives } from './lib.mjs';
import { decodeIndex } from '../../../module/blank-inheritance/scripts/core/buildings-index.mjs';

export const PLACES_FILE = 'ledger/places.md';
export const PICTURES = 'map';
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const STATUSES = ['valid', 'to check', 'to place', 'her call', 'off the map'];
const FIELDS = ['card', 'meant', 'about', 'stands', 'at', 'map', 'checked', 'status'];
const today = () => new Date().toISOString().slice(0, 10);

export const HEADER = `# Places

*Plot 2.0 · where each place of the story stands on the Campaign Map, and whether I have checked it (C35) · written with
\`node tools/plot.mjs places\`*

One record for each place the story uses. \`card\` is the place's card, when it has one. \`meant\` is what \`DEPTH.md\`
says the place is like, in short, with the sections that set something there, or, for a place of mine, what it is for.
\`about\` is its character, for the table: mine, unless it says otherwise. \`stands\` is where it is on the painted
map: a building of the map, by its id in the map's own index of buildings; a region of the map; an area, as a box or
an outline of points; a point; not placed yet; or off the map. \`at\` is its centre and the map region round it, and \`map\` a place the live map already has on
that building, both written by the tool. \`checked\` is what I looked at, and when. \`status\` is valid (checked, and
right), to check (placed, not yet checked), to place, her call (waiting on her), or off the map.

Each is checked one at a time, as she asked on 22 November: what the place is meant to be like; where it stands on the
map; a better building if it is wrong; whatever else needs checking if it is right; then valid. Nothing here changes the
live map. When 2.0 replaces the old plot, the map is built from these records.
`;

// ------------------------------------------------------------------------------------------------ the map, read only

const centreOf = (ring) => ({ x: ring.reduce((a, p) => a + p[0], 0) / ring.length, y: ring.reduce((a, p) => a + p[1], 0) / ring.length });

export function pointIn(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

let cached = null;
/** The map's buildings, regions and live places, read from the repo (never written). */
export function loadMap(repo = REPO) {
  if (cached && cached.repo === repo) return cached;
  const buildings = new Map();
  const indexFile = path.join(repo, 'data/map/buildings-index.json');
  if (fs.existsSync(indexFile)) {
    for (const b of decodeIndex(JSON.parse(fs.readFileSync(indexFile, 'utf8'))).buildings) buildings.set(b.id, { ...b, ...centreOf(b.ring) });
  }
  const regions = new Map();
  const sites = [];
  const dir = path.join(repo, 'data/locations');
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
      let d;
      try { d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
      const ring = d.derived?.imagePx?.[0];
      if (d.tier === 'region' && ring?.length >= 3) regions.set(d.id, { id: d.id, name: d.name, ring });
      else if (ring?.length >= 3) sites.push({ id: d.id, name: d.name, ring });
    }
  }
  cached = { repo, buildings, regions, sites, ok: buildings.size > 0 };
  return cached;
}

/** "building <16 hex>", "region <id>", "point <x>, <y>" or "off the map". Null when it cannot be read. */
export function parseStands(value) {
  const v = String(value ?? '').trim();
  let m;
  if ((m = /^building ([0-9a-f]{16})$/.exec(v))) return { kind: 'building', id: m[1] };
  if ((m = /^region ([a-z0-9][a-z0-9-]*)$/.exec(v))) return { kind: 'region', id: m[1] };
  if ((m = /^point (\d+(?:\.\d+)?), ?(\d+(?:\.\d+)?)$/.exec(v))) return { kind: 'point', x: Number(m[1]), y: Number(m[2]) };
  if ((m = /^area (\d+, ?\d+(?:; ?\d+, ?\d+){2,})$/.exec(v))) {
    return { kind: 'area', points: m[1].split(';').map((p) => p.split(',').map((n) => Number(n.trim()))) };
  }
  if ((m = /^box (\d+), ?(\d+), ?(\d+), ?(\d+)$/.exec(v))) {
    const [x0, y0, x1, y1] = m.slice(1).map(Number);
    return x1 > x0 && y1 > y0 ? { kind: 'box', x0, y0, x1, y1 } : null;
  }
  if (v === 'off the map') return { kind: 'off' };
  if (v === 'not placed') return { kind: 'none' };
  return null;
}

/** Where a `stands` value is: its centre, its outline, its size, the map region round it, and a live place on it. */
export function whereIs(stands, map = loadMap()) {
  const st = typeof stands === 'string' ? parseStands(stands) : stands;
  if (!st || st.kind === 'off' || st.kind === 'none') return null;
  let ring = null;
  let x;
  let y;
  let area = null;
  let building = null;
  if (st.kind === 'building') {
    building = map.buildings.get(st.id);
    if (!building) return null;
    ({ ring, x, y, area } = building);
  } else if (st.kind === 'region') {
    const r = map.regions.get(st.id);
    if (!r) return null;
    ring = r.ring;
    ({ x, y } = centreOf(ring));
  } else if (st.kind === 'box' || st.kind === 'area') {
    ring = st.kind === 'box' ? [[st.x0, st.y0], [st.x1, st.y0], [st.x1, st.y1], [st.x0, st.y1]] : st.points;
    ({ x, y } = centreOf(ring));
    area = Math.abs(ring.reduce((a, [x1, y1], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return a + x1 * y2 - x2 * y1; }, 0)) / 2;
  } else ({ x, y } = st);
  const region = [...map.regions.values()].find((r) => pointIn(r.ring, x, y)) ?? null;
  const live = ['region', 'box', 'area'].includes(st.kind) ? null : map.sites.find((s) => pointIn(s.ring, x, y)) ?? null;
  return { kind: st.kind, x, y, ring, area, building, region, live };
}

export const atLine = (w) => `${Math.round(w.x)}, ${Math.round(w.y)}${w.region ? ` · in the map region ${w.region.id} (${w.region.name})` : ' · in no map region'}`;

// ------------------------------------------------------------------------------------------------ the store

export function readPlaces(root = ROOT) {
  return exists(root, PLACES_FILE) ? parseRecords(read(root, PLACES_FILE), PLACES_FILE) : [];
}

export function renderRecord(id, title, fields) {
  const keys = [...FIELDS.filter((k) => fields[k]), ...Object.keys(fields).filter((k) => !FIELDS.includes(k) && fields[k])];
  return [`## ${id} · ${title}`, ...keys.map((k) => `${k}: ${fields[k]}`)].join('\n') + '\n';
}

/** The file with one record replaced, or added at the end. Every other record is left exactly as it was. */
export function upsertPlace(text, id, title, fields) {
  const parts = (text || HEADER).split(/^(?=## )/m);
  const block = renderRecord(id, title, fields);
  const i = parts.findIndex((p) => p.startsWith(`## ${id} · `));
  if (i >= 0) parts[i] = block + (i === parts.length - 1 ? '' : '\n');
  else {
    parts[parts.length - 1] = parts[parts.length - 1].replace(/\n*$/, '\n\n');
    parts.push(block);
  }
  return parts.join('').replace(/\n{3,}/g, '\n\n').replace(/\n*$/, '\n');
}

// ------------------------------------------------------------------------------------------------ the check

/** Errors and warnings for ledger/places.md (run by `plot.mjs check`). `map` can be a stand-in, for the tests. */
export function placesChecks(root = ROOT, cards = [], map = loadMap()) {
  const errors = [];
  const warnings = [];
  const recs = readPlaces(root);
  const cardIds = new Set(cards.map((c) => c.id));
  const ids = new Map();
  const onBuilding = new Map();
  for (const r of recs) {
    const where = `${PLACES_FILE}:${r.line}`;
    if (ids.has(r.id)) errors.push({ code: 'dup-id', msg: `${r.id} is in ${PLACES_FILE} twice (${where})` });
    ids.set(r.id, r);
    for (const f of r.dups) errors.push({ code: 'dup-field', msg: `${r.id} has "${f}" twice (${where})` });
    if (!r.fields.meant) errors.push({ code: 'required', msg: `${r.id} has no "meant": what DEPTH.md says the place is like (${where})` });
    const st = parseStands(r.fields.stands);
    if (!st) errors.push({ code: 'place-stands', msg: `${r.id}: "stands" must be "building <id>", "region <id>", "point <x>, <y>", "box <x0>, <y0>, <x1>, <y1>", "area <x>,<y>; <x>,<y>; <x>,<y>...", "not placed" or "off the map" (${where})` });
    else if (st.kind === 'building' && map.ok && !map.buildings.has(st.id)) errors.push({ code: 'place-stands', msg: `${r.id} stands on building ${st.id}, which the map does not have (${where})` });
    else if (st.kind === 'region' && map.regions.size && !map.regions.has(st.id)) errors.push({ code: 'place-stands', msg: `${r.id} stands on region ${st.id}, which the map does not have (${where})` });
    if (st?.kind === 'building') {
      const other = onBuilding.get(st.id);
      if (other) errors.push({ code: 'place-twice', msg: `${r.id} and ${other} stand on the same building, ${st.id} (${where})` });
      else onBuilding.set(st.id, r.id);
    }
    if (r.fields.card && !cardIds.has(r.fields.card)) errors.push({ code: 'place-card', msg: `${r.id}: "card" names ${r.fields.card}, which is not a card (${where})` });
    const status = r.fields.status ?? '';
    if (!STATUSES.includes(status)) errors.push({ code: 'place-status', msg: `${r.id}: "status" is ${JSON.stringify(status)}; it must be ${STATUSES.join(', ')} (${where})` });
    if (status === 'valid' && !r.fields.checked) errors.push({ code: 'place-checked', msg: `${r.id} is valid, and does not say what was checked (${where})` });
    if (status === 'valid' && st?.kind === 'off') errors.push({ code: 'place-status', msg: `${r.id} is off the map, so its status is "off the map", not valid (${where})` });
    if (st?.kind === 'none' && status !== 'to place' && status !== 'her call') errors.push({ code: 'place-status', msg: `${r.id} is not placed, so it is "to place" or "her call", not ${status} (${where})` });
    if (status === 'to place' && st && st.kind !== 'none') errors.push({ code: 'place-status', msg: `${r.id} stands somewhere, so it is not "to place" (${where})` });
  }
  const covered = new Set(recs.map((r) => r.fields.card).filter(Boolean));
  const missing = cards.filter((c) => c.fields.kind === 'place' && !covered.has(c.id));
  if (missing.length) warnings.push({ code: 'place-missing', msg: `${missing.length} place cards have no record in ${PLACES_FILE}: ${missing.map((c) => c.id).join(', ')}` });
  const unchecked = recs.filter((r) => ['to check', 'to place', 'her call'].includes(r.fields.status));
  if (unchecked.length) warnings.push({ code: 'place-unchecked', msg: `${unchecked.length} places are not checked yet: ${unchecked.map((r) => r.id).join(', ')}` });
  return { errors, warnings, recs };
}

// ------------------------------------------------------------------------------------------------ the commands

function namesFor(rec, cards) {
  const card = cards.find((c) => c.id === rec.fields.card);
  const names = card ? alternatives(card.fields.names) : [];
  names.push(rec.title.replace(/^The /, ''));
  return [...new Set(names.filter((n) => n.length >= 4))];
}

const escapeRe = (s) => s.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');

/** The sections of DEPTH.md that name a place. */
export function sectionsNaming(names, root = ROOT) {
  if (!exists(root, 'DEPTH.md') || !names.length) return [];
  const alts = names.map(escapeRe).join('|');
  const re = new RegExp('(?<![\\w])(?:' + alts + ')(?![\\w])', 'i');
  return depthSections(read(root, 'DEPTH.md')).filter((s) => re.test(s.text.replace(/\s+/g, ' ')));
}

export function setPlace(root, id, opts, { cards = [], map = loadMap() } = {}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id ?? '')) throw new Error('a place id is lowercase-kebab, like at-the-day-board');
  const recs = readPlaces(root);
  const old = recs.find((r) => r.id === id);
  const title = opts.title ?? old?.title;
  if (!title) throw new Error(`${id} is new: give it a --title`);
  const fields = { ...(old?.fields ?? {}) };
  for (const k of ['card', 'meant', 'about', 'stands', 'checked', 'status', 'map']) if (opts[k] != null) fields[k] = opts[k];
  if (opts.card && !cards.some((c) => c.id === opts.card) && cards.length) throw new Error(`there is no card ${opts.card}`);
  if (opts.stands != null) {
    const st = parseStands(opts.stands);
    if (!st) throw new Error('--stands must be "building <id>", "region <id>", "point <x>, <y>" or "off the map"');
    const w = whereIs(st, map);
    if (st.kind !== 'off' && st.kind !== 'none' && !w) throw new Error(`the map has no ${st.kind} ${st.id ?? ''}`.trim());
    fields.at = w ? atLine(w) : '';
    if (opts.map == null) fields.map = w?.live ? `${w.live.id} (${w.live.name}), the live map's place there` : '';
    if (opts.status == null && (!old || old.fields.stands !== opts.stands)) fields.status = st.kind === 'off' ? 'off the map' : st.kind === 'none' ? 'to place' : 'to check';
    if (opts.checked == null && old && old.fields.stands !== opts.stands) fields.checked = '';
  }
  if (!fields.status) fields.status = 'to check';
  const text = upsertPlace(exists(root, PLACES_FILE) ? read(root, PLACES_FILE) : '', id, title, fields);
  write(root, PLACES_FILE, text);
  return { id, title, fields };
}

export function validPlace(root, id, checked, { date = today() } = {}) {
  if (!checked) throw new Error('say what was checked: --checked "..."');
  const old = readPlaces(root).find((r) => r.id === id);
  if (!old) throw new Error(`there is no place ${id}`);
  const st = parseStands(old.fields.stands);
  if (!st) throw new Error(`${id} has no "stands" that can be read: set it first`);
  if (st.kind === 'none') throw new Error(`${id} is not placed yet: give it a building first`);
  const fields = { ...old.fields, checked: `${date} · ${checked}`, status: st.kind === 'off' ? 'off the map' : 'valid' };
  write(root, PLACES_FILE, upsertPlace(read(root, PLACES_FILE), id, old.title, fields));
  return { id, title: old.title, fields };
}

function printRecord(r) {
  console.log(`## ${r.id} · ${r.title}`);
  for (const k of [...FIELDS, ...Object.keys(r.fields).filter((k) => !FIELDS.includes(k))]) if (r.fields[k]) console.log(`${k}: ${r.fields[k]}`);
}

export function lookPlace(root, id, { size = null, map = loadMap() } = {}) {
  const recs = readPlaces(root);
  const rec = recs.find((r) => r.id === id);
  if (!rec) throw new Error(`there is no place ${id}`);
  const w = whereIs(rec.fields.stands, map);
  if (!w) throw new Error(`${id} is not on the map`);
  const half = size ?? (['region', 'box', 'area'].includes(w.kind) ? null : Math.max(240, Math.sqrt(w.area ?? 0) * 2.4));
  let box;
  if (half) box = [w.x - half, w.y - half, w.x + half, w.y + half];
  else {
    const xs = w.ring.map((p) => p[0]);
    const ys = w.ring.map((p) => p[1]);
    const pad = 120;
    box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  }
  const inBox = (x, y) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
  const others = recs.filter((r) => r.id !== id).map((r) => ({ r, w: whereIs(r.fields.stands, map) })).filter((o) => o.w && !['region', 'box', 'area'].includes(o.w.kind) && inBox(o.w.x, o.w.y));
  const spec = {
    box, width: 900, title: `${rec.title} (${rec.fields.status})`,
    candidates: w.ring && ['building', 'box', 'area'].includes(w.kind) ? [{ n: 1, ring: w.ring }] : [],
    places: [
      { name: rec.title, ring: w.ring, point: w.ring ? null : [w.x, w.y] },
      ...others.map((o) => ({ name: o.r.title, ring: o.w.ring, point: o.w.ring ? null : [o.w.x, o.w.y] })),
    ],
    marker: w.kind === 'point' ? { x: w.x, y: w.y, label: rec.title } : null,
  };
  fs.mkdirSync(path.join(root, PICTURES), { recursive: true });
  if (!exists(root, `${PICTURES}/.gitignore`)) write(root, `${PICTURES}/.gitignore`, '# Pictures of the places on the painted map, drawn by `node tools/plot.mjs places look`. Large, and remade at will.\n*.png\n*.json\n');
  const out = path.join(root, PICTURES, `${id}.png`);
  const specFile = path.join(root, PICTURES, `${id}.spec.json`);
  fs.writeFileSync(specFile, JSON.stringify({ ...spec, out }));
  const r = spawnSync(process.env.PYTHON ?? 'python', [path.join(REPO, 'tools/map-finder/render.py'), specFile], { encoding: 'utf8' });
  fs.rmSync(specFile, { force: true });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || 'the picture failed').trim());
  return out;
}

export function cmdPlaces(root, argv, { cards = [] } = {}) {
  const [sub, id] = argv;
  const opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : null; };
  if (!sub || sub === 'list') {
    const { errors, warnings, recs } = placesChecks(root, cards);
    for (const status of STATUSES) {
      const these = recs.filter((r) => r.fields.status === status);
      if (!these.length) continue;
      console.log(`\n${status} (${these.length})`);
      for (const r of these) console.log(`  ${r.id.padEnd(30)} ${r.title}${r.fields.at ? `  ·  ${r.fields.at.split(' · ')[0]}` : ''}`);
    }
    for (const w of warnings.filter((x) => x.code === 'place-missing')) console.log(`\n${w.msg}`);
    for (const e of errors) console.log(`ERROR ${e.code}: ${e.msg}`);
    console.log(`\n${recs.filter((r) => r.fields.status === 'valid').length} of ${recs.length} places checked and valid.`);
    return;
  }
  if (sub === 'show') {
    const rec = readPlaces(root).find((r) => r.id === id);
    if (!rec) throw new Error(`there is no place ${id}`);
    printRecord(rec);
    const w = whereIs(rec.fields.stands);
    if (w?.building) console.log(`\nthe building: ${w.building.kind ?? 'a building'}, ${Math.round(w.area)} m²${w.building.use ? `, used as ${w.building.use}` : ''}${w.building.levels ? `, ${w.building.levels} storeys` : ''}`);
    if (w) console.log(`where: ${atLine(w)}${w.live ? `; the live map has ${w.live.id} (${w.live.name}) there` : ''}`);
    const card = cards.find((c) => c.id === rec.fields.card);
    if (card) console.log(`\nthe card: ${card.fields.is}`);
    const secs = sectionsNaming(namesFor(rec, cards), root);
    console.log(`\nsections of DEPTH.md that name it (${secs.length}):`);
    for (const s of secs) console.log(`  - ${s.id} · ${s.title} (line ${s.line})`);
    return;
  }
  if (sub === 'look') { console.log(lookPlace(root, id, { size: Number(opt('size')) || null })); return; }
  if (sub === 'set') {
    const done = setPlace(root, id, { title: opt('title'), card: opt('card'), stands: opt('stands'), meant: opt('meant'), about: opt('about'), status: opt('status'), checked: opt('checked'), map: opt('map') }, { cards });
    printRecord({ id: done.id, title: done.title, fields: done.fields });
    return;
  }
  if (sub === 'valid') { const done = validPlace(root, id, opt('checked')); printRecord({ id: done.id, title: done.title, fields: done.fields }); return; }
  throw new Error(`places: unknown command "${sub}" (show, look, set, valid)`);
}
