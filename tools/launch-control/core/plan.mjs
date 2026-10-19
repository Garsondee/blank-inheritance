// The plan's scene rows (canon/plan/chapter-NN.md) read for what the panel needs: what kind of scene it is, where it leads,
// and whether the hand-offs between scenes hold. Pure: it takes the rows the canon snapshot lists.
export const TIMES = ["early morning", "morning", "late morning", "midday", "afternoon", "evening", "night"];

const KEYS = new Set(["arrive", "do", "choose", "learn", "next", "after", "branch", "group", "kind", "fight", "build", "plant", "any order", "only"]);

/** A plan row's note, split on its " // " fields: { lead, arrive, do, learn, next, after, branch, group, kind, fight, ... }. */
export function parsePlanNote(note) {
  const out = { lead: "" };
  const segments = String(note || "").split(/\s\/\/\s/);
  for (const seg of segments) {
    const m = seg.match(/^([A-Z][A-Za-z ]{1,14}):\s*([\s\S]*)$/);
    if (m && KEYS.has(m[1].toLowerCase())) out[m[1].toLowerCase().replace(/\s+/g, "")] = m[2].trim();
    else out.lead = out.lead ? `${out.lead} ${seg.trim()}` : seg.trim();
  }
  return out;
}

/** "c1e1--the-road-in" -> "episode-c1e1--the-road-in"; "group:ways-in" stays as it is. */
export function resolveAfter(raw) {
  const v = String(raw || "").trim();
  if (!v) return null;
  if (v.startsWith("group:")) return { group: v.slice("group:".length) };
  return { id: v.startsWith("episode-") ? v : `episode-${v}` };
}

const timeIndex = (t) => TIMES.indexOf(String(t || ""));

/** What kind of scene: plot, light, downtime, and whether it is a fight. */
export function kindOfScene(fields) {
  const kind = String(fields.kind || "").toLowerCase();
  return { kind: ["plot", "light", "downtime"].includes(kind) ? kind : "light", fight: /^yes/i.test(fields.fight || "") };
}

/**
 * The hand-offs of every scene in the plan. `problems` maps a scene id to the story-check findings that name it
 * ({ level, message }); `legs` maps a scene id to the travel leg that arrives at it ({ cutFires, legitimate, reason }).
 * Returns a Map of id -> { state: ok|warn|fail, why, ins: [...], outs: [...], notes: [...] }.
 */
export function seamsOf(rows, { problems = new Map(), legs = new Map() } = {}) {
  const parsed = rows.map((r) => ({ row: r, f: parsePlanNote(r.note) }));
  const byId = new Map(parsed.map((p) => [p.row.id, p]));
  const members = new Map();
  for (const p of parsed) if (p.f.group) members.set(p.f.group, [...(members.get(p.f.group) || []), p.row.id]);
  const out = new Map();

  parsed.forEach((p, i) => {
    const { row, f } = p;
    const ins = [];
    const outs = [];
    const notes = [];

    // Entrance
    const after = resolveAfter(f.after);
    let predecessor = null;
    if (after?.id) {
      if (byId.has(after.id)) {
        ins.push({ id: after.id, state: "ok", why: `follows ${byId.get(after.id).row.title}` });
        predecessor = byId.get(after.id).row;
      } else ins.push({ id: after.id, state: "fail", why: `After points at ${f.after}, which is not in the plan` });
    } else if (after?.group) {
      const ids = members.get(after.group) || [];
      if (ids.length) {
        ins.push({ id: `group:${after.group}`, state: "ok", why: `follows the ${after.group} scenes (${ids.length})` });
        predecessor = byId.get(ids[ids.length - 1]).row;
      } else ins.push({ id: `group:${after.group}`, state: "fail", why: `After points at group ${after.group}, which has no scenes` });
    } else {
      const prev = [...parsed.slice(0, i)].reverse().find((q) => !(f.group && q.f.group === f.group));
      if (prev) {
        ins.push({ id: prev.row.id, state: "ok", why: `follows ${prev.row.title}` });
        predecessor = prev.row;
      } else ins.push({ id: null, state: "ok", why: "it opens the plan" });
    }

    // Exit
    const followers = parsed.filter((q) => {
      const a = resolveAfter(q.f.after);
      return a && ((a.id && a.id === row.id) || (a.group && a.group === f.group));
    });
    if (followers.length) outs.push(...followers.map((q) => ({ id: q.row.id, state: "ok", why: `leads to ${q.row.title}` })));
    else {
      const next = parsed.slice(i + 1).find((q) => !(f.group && q.f.group === f.group) && !resolveAfter(q.f.after));
      if (next) outs.push({ id: next.row.id, state: "ok", why: `leads to ${next.row.title}` });
      else outs.push({ id: null, state: "ok", why: "the end of what is planned" });
    }
    if (!f.next && outs.some((o) => o.id) && /^episode-c\d+e\d+--/.test(row.id)) notes.push({ state: "warn", why: "the plan row does not say where it leads (Next:)" });

    // Time of day
    if (predecessor && predecessor.day !== null && row.day !== null && !after?.group) {
      const a = timeIndex(predecessor.time);
      const b = timeIndex(row.time);
      if (row.day < predecessor.day || (row.day === predecessor.day && a >= 0 && b >= 0 && b < a && !f.branch))
        notes.push({ state: "fail", why: `it runs at ${row.time} on day ${row.day}, before ${predecessor.title} (${predecessor.time}, day ${predecessor.day})` });
    }

    // Facts promised but not told, and anything canon's own check flags
    for (const p2 of problems.get(row.id) || [])
      notes.push({ state: p2.level === "error" ? "fail" : "warn", why: p2.message });

    // The map cut
    const leg = legs.get(row.id);
    if (leg && !leg.cutFires && !leg.legitimate) notes.push({ state: "fail", why: `silent hard cut into it: ${leg.reason}` });

    const all = [...ins, ...outs, ...notes];
    const bad = all.find((x) => x.state === "fail") || all.find((x) => x.state === "warn");
    out.set(row.id, { state: bad ? bad.state : "ok", why: bad ? bad.why : "enters and leaves cleanly", ins, outs, notes });
  });
  return out;
}

/**
 * Pick the findings of canon's own check that concern a scene. Two shapes name one: a finding on the scene's own file
 * (`scenes/<id>.json`), and a fact "scheduled to be told in <id>, which doesn't tell it yet".
 */
export function problemsByScene(problems) {
  const map = new Map();
  const add = (id, level, message) => map.set(id, [...(map.get(id) || []), { level, message }]);
  for (const p of problems) {
    const own = String(p.where).match(/^scenes\/(.+?)\.json/);
    const told = String(p.message).match(/told in ([a-z0-9-]+), which doesn't tell it yet/);
    if (told) add(told[1], "warn", `${String(p.where).replace(/^world\//, "").replace(/\.md/, "")}: promised here, not told yet`);
    else if (own && p.level === "error") add(own[1], "error", p.message);
  }
  return map;
}
