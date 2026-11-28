/**
 * The Watcher's reset turn: what to put back to undo a turn (pure; the page captures the state and applies the plan).
 *
 * Ingram, 28 November 2026: "We might also need a way to roll back the turn manually if I think we need to do that ...
 * you might need a way to remember the start of the turn, a sort of 'reset turn' function."
 *
 * A snapshot is plain data, taken at the start of each enemy turn:
 *   { at, combat: {id, round, turn}, tokens: { [tokenId]: { name, x, y, elevation, hidden,
 *       hp: {value, temp}, items: { [itemId]: <the item's full data> } } } }
 * Every combatant is in it, the PCs too: undoing a turn puts back the damage it did. `planRestore(snapshot, current)`
 * compares it with the same shape taken now and lists the operations that undo the difference: tokens moved back,
 * HP put back, items the turn created deleted, items it used up or removed recreated under their own ids, and on items
 * that stayed, only the fields a turn changes (TRACKED) put back. Chat messages are not its business: the page removes
 * the turn's own messages only when she says so.
 */

/** The item fields a turn changes: quantities, uses, frequencies, condition values, what is held, what is loaded. */
export const TRACKED = [
  "system.quantity",
  "system.uses",
  "system.frequency",
  "system.value",
  "system.equipped",
  "system.ammo"
];

const get = (obj, dotted) => dotted.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** The token fields a reset puts back. */
const TOKEN_FIELDS = ["x", "y", "elevation", "hidden"];

/**
 * The operations that turn `current` back into `snapshot`. Each is one of:
 *   {kind: "token", tokenId, update}             token fields (x, y, elevation, hidden)
 *   {kind: "hp", tokenId, update}                 {"system.attributes.hp.value": n, "system.attributes.hp.temp": n}
 *   {kind: "deleteItems", tokenId, ids}           items made during the turn (a condition, an effect, a dropped thing)
 *   {kind: "createItems", tokenId, items}         items the turn used up or removed, as they were (keep their ids)
 *   {kind: "updateItems", tokenId, updates}       [{_id, "system.quantity": n, ...}] for tracked fields that changed
 *   {kind: "combat", combatId, update}            {round, turn}
 *   {kind: "missing", tokenId, name}              a token in the snapshot that is gone now: reported, never recreated
 */
export function planRestore(snapshot, current) {
  if (!snapshot?.tokens) throw new Error("no snapshot to restore");
  const ops = [];
  for (const [tokenId, was] of Object.entries(snapshot.tokens)) {
    const now = current?.tokens?.[tokenId];
    if (!now) { ops.push({ kind: "missing", tokenId, name: was.name ?? null }); continue; }

    const update = {};
    for (const k of TOKEN_FIELDS) if (k in was && !same(was[k], now[k])) update[k] = was[k];
    if (Object.keys(update).length) ops.push({ kind: "token", tokenId, update });

    const hp = {};
    if (was.hp && !same(was.hp.value, now.hp?.value)) hp["system.attributes.hp.value"] = was.hp.value;
    if (was.hp && !same(was.hp.temp ?? 0, now.hp?.temp ?? 0)) hp["system.attributes.hp.temp"] = was.hp.temp ?? 0;
    if (Object.keys(hp).length) ops.push({ kind: "hp", tokenId, update: hp });

    const wasItems = was.items ?? {}, nowItems = now.items ?? {};
    const created = Object.keys(nowItems).filter((id) => !(id in wasItems));
    const removed = Object.keys(wasItems).filter((id) => !(id in nowItems));
    if (created.length) ops.push({ kind: "deleteItems", tokenId, ids: created });
    if (removed.length) ops.push({ kind: "createItems", tokenId, items: removed.map((id) => wasItems[id]) });

    const updates = [];
    for (const id of Object.keys(wasItems)) {
      if (!(id in nowItems)) continue;
      const u = {};
      for (const path of TRACKED) {
        const before = get(wasItems[id], path), after = get(nowItems[id], path);
        if (!same(before, after) && before !== undefined) u[path] = before;
      }
      if (Object.keys(u).length) updates.push({ _id: id, ...u });
    }
    if (updates.length) ops.push({ kind: "updateItems", tokenId, updates });
  }
  const c = snapshot.combat, n = current?.combat;
  if (c?.id && n?.id === c.id && (c.round !== n.round || c.turn !== n.turn)) {
    ops.push({ kind: "combat", combatId: c.id, update: { round: c.round, turn: c.turn } });
  }
  return ops;
}

/** A one-line account of a plan, for the GM channel: "Khefak moved back, Chk Chk HP 6 -> 12, 1 condition removed". */
export function describeRestore(ops, names = {}) {
  const who = (id) => names[id] ?? id;
  const parts = ops.map((op) => {
    switch (op.kind) {
      case "token": return `${who(op.tokenId)} back to its square`;
      case "hp": return `${who(op.tokenId)} HP put back`;
      case "deleteItems": return `${who(op.tokenId)}: ${op.ids.length} new item(s) removed`;
      case "createItems": return `${who(op.tokenId)}: ${op.items.length} item(s) restored`;
      case "updateItems": return `${who(op.tokenId)}: ${op.updates.length} item(s) reset`;
      case "combat": return `tracker to round ${op.update.round}, turn ${op.update.turn + 1}`;
      case "missing": return `${op.name ?? who(op.tokenId)} is gone: not recreated`;
      default: return op.kind;
    }
  });
  return parts.length ? parts.join("; ") : "nothing to undo";
}
