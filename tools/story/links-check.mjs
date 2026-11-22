// The rules for the story's web (design/linked-story.md, D098) that are cheap enough to run every time canon is read.
// `loadModel` adds these to the model's problems, so `story check`, the Timeline server and every test see them.
// The rules that need the whole graph (a thing nothing points at, a Book cast person no entity stands for) are in
// context.mjs's health report, because building the graph is the one costly step.
import { buildNameIndex, defaultNames, entityNames } from "../../module/blank-inheritance/scripts/core/story-links.mjs";

/** { level, where, message } for each broken rule. Works on any model with `world`, so tests can hand it small ones. */
export function checkNames(model) {
  const problems = [];
  const err = (where, message) => problems.push({ level: "error", where, message });
  const warn = (where, message) => problems.push({ level: "warn", where, message });
  const world = model.world || [];
  const ids = new Set(world.map((e) => e.id));

  // Rule 1: a name belongs to one thing. Two things sharing a name would make every sentence using it a guess.
  for (const c of buildNameIndex(world).clashes) {
    err(`world → names`, `"${c.name}" is a name of ${c.entities.join(" and ")}; a name belongs to one thing (give each its full name, or take it off one with a leading minus: names: -${c.name})`);
  }
  for (const e of world) {
    const at = `world/${e.id}.md`;
    // Rule 2: nothing in a names line is empty or listed twice, and a dropped name must be one the entity had.
    const listed = new Set();
    for (const n of e.names || []) {
      if (listed.has(n)) warn(at, `names: "${n}" is listed twice`);
      listed.add(n);
      if (defaultNames(e.title).includes(n)) warn(at, `names: "${n}" is the title, which is a name already`);
    }
    const had = new Set(entityNames({ title: e.title, names: e.names }));
    for (const d of e.dropNames || []) if (!had.has(d)) warn(at, `names: -${d} takes away a name this entity does not have`);
    // Rule 3: a fact that says what it is about points at things that exist.
    for (const f of e.facts || []) for (const a of f.about || []) if (!ids.has(a)) err(`${at} → ${f.id}`, `about: ${a} is not an entity in canon/world`);
  }
  return problems;
}
