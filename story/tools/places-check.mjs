// Where each 2.0 scene is sited, checked against the plot's own record of its places (the Map Agent, 26 November 2026).
//
// A scene of DEPTH.md is sited on the live map by its entries in data/campaign/scene-set.json: the entry's id begins with
// the scene's section (b1c1e1s2-ferry is a part of B1.C1.E1.S2), and its locationRef is a place of the live map
// (data/locations/<id>.json). That place must be one this plot has checked: a record of ledger/places.md (PROTOCOL
// section 14) whose map: line names it, which cites the scene's section, and is valid or off the map. A scene can then
// never stand at a place nobody checked, or at a place checked for some other scene.
//
// The rule began on 23 November in the canon-era story check (tools/story/places.mjs), when The Road In became the first
// 2.0 scene sited at real places; that check leaves with canon (D189), and this is its 2.0 home, run by `plot.mjs check`.
//
// Also checked: every map: line names a place the live map has (the Atlas and the Location Editor read those lines).
// An entry sited off the map (offMap) names no place, so it is left to the card's check (card.mjs), which counts a scene
// as placed only when a record cites it and is valid or off the map.

import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
import { readPlaces, PLACES_FILE } from './places.mjs';

export const SCENE_SET = 'data/campaign/scene-set.json';
const PLACED = new Set(['valid', 'off the map']);

/** The DEPTH.md section a scene-set entry belongs to ("b1c1e1s2-ferry" -> "B1.C1.E1.S2"), or null for an entry of no 2.0 scene. */
export function sectionOfEntry(id) {
  const m = /^b(\d+)c(\d+)e(\d+)s(\d+)(?:-|$)/i.exec(id || '');
  return m ? `B${m[1]}.C${m[2]}.E${m[3]}.S${m[4]}` : null;
}

/** Whether a record's text cites a section: B1.C1.E1.S2 is cited by "(B1.C1.E1.S2, ...)" and not by "B1.C1.E1.S21". */
export function cites(text, section) {
  return new RegExp(`(^|[^A-Za-z0-9.])${section.replace(/\./g, '\\.')}(?![0-9])`).test(text || '');
}

/** The live map's place a record's map: line names (its first word), or null. */
export const mapIdOf = (rec) => (rec.fields.map || '').trim().split(/\s/)[0] || null;

function readSceneSet(repo) {
  const file = path.join(repo, SCENE_SET);
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf8')).scenes || []; } catch { return null; }
}

/**
 * Errors and warnings, in the check's own shape ({ code, msg }). `root` is the plot's folder (story/); the scene set and
 * the live map's places are read from the repository round it (`repo`, by default its parent).
 */
export function sitingChecks(root = ROOT, { repo = path.resolve(root, '..'), recs = readPlaces(root) } = {}) {
  const errors = [];
  const warnings = [];
  const hasLocation = (id) => fs.existsSync(path.join(repo, 'data', 'locations', `${id}.json`));

  for (const r of recs) {
    const id = mapIdOf(r);
    if (id && !hasLocation(id)) errors.push({ code: 'place-map', msg: `${r.id}: its map: line names ${id}, which the live map does not have (data/locations/${id}.json) (${PLACES_FILE}:${r.line})` });
  }

  const entries = readSceneSet(repo);
  if (entries === null) { errors.push({ code: 'siting', msg: `${SCENE_SET} cannot be read as JSON` }); return { errors, warnings }; }
  for (const e of entries) {
    const section = sectionOfEntry(e.id);
    if (!section) continue;
    if (!e.locationRef) {
      if (!e.offMap) warnings.push({ code: 'siting-none', msg: `${e.id} (${section}) is in ${SCENE_SET} with neither a locationRef nor offMap: it is sited nowhere yet` });
      continue;
    }
    const at = e.locationRef;
    const where = `${e.id} (${section}) is sited at ${at}`;
    if (!hasLocation(at)) { errors.push({ code: 'siting', msg: `${where}, which the live map does not have (data/locations/${at}.json)` }); continue; }
    const here = recs.filter((r) => mapIdOf(r) === at);
    if (here.some((r) => cites(r.fields.meant, section) && PLACED.has(r.fields.status))) continue;
    const why = !here.length ? `but no record of ${PLACES_FILE} names ${at} on its map: line`
      : !here.some((r) => cites(r.fields.meant, section)) ? `but ${here.map((r) => r.id).join(', ')} does not cite ${section} in its meant: line`
      : `but ${here.map((r) => `${r.id} is "${r.fields.status || 'no status'}"`).join(', ')}, not valid or off the map`;
    errors.push({ code: 'siting', msg: `${where}, ${why}: the Map Agent checks the place for this scene (plot.mjs places set / valid)` });
  }
  return { errors, warnings };
}
