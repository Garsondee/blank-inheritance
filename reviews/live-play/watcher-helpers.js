// The Watcher's turn helpers (Blank Inheritance - The Watcher Live Play Agent, 2026-11-28).
// Loaded into a Foundry page after each load, from the doorbell (tools/live-play/doorbell.mjs):
//   await eval(await (await fetch("http://127.0.0.1:30031/helper.js")).text())
// It defines window.W and starts the idle hand.
// Reads the board as text and takes an NPC's turn through Foundry's and sf2e's own API, never by clicking pixels.
// Acts only on the combat: its NPC tokens, the dice, chat, the turn order, and The Watcher's own user flag.
// Ingram's asks after the first live test (2026-11-28): narration private to the GMs except roll requests, an organic
// cursor over the tokens being picked, pauses between actions, a lamp and a line or two of thought on her screen.
(async () => {
  window.W?.idle?.(false); // a reload of this helper stops the old hand first
  const BELL_URL = "http://127.0.0.1:30031";
  const g = () => canvas.grid;
  let sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const gms = () => game.users.filter((u) => u.isGM).map((u) => u.id);
  const tok = (ref) => {
    if (!ref) return null;
    if (ref.document) return ref;
    return canvas.tokens.get(ref) ?? canvas.tokens.placeables.find((t) => t.name === ref) ?? null;
  };
  const conds = (a) => (a?.conditions?.active ?? a?.itemTypes?.condition ?? [])
    .map((c) => c.system?.value?.value ? `${c.slug} ${c.system.value.value}` : c.slug);
  const sq = (t) => g().getOffset({ x: t.document.x, y: t.document.y }); // top-left square {i: row, j: col}
  // Sides by actor type: on her live map every token was disposition Hostile and alliance "opposition".
  const side = (t) => (tok(t)?.actor?.type === "character" ? "PC" : "enemy");
  // sf2e's eventToRollParams: shift inverts the user's dialog setting (so this always skips the dialog), and ctrl
  // makes the roll GM-only.
  const ev = (type) => {
    const key = type === "damage" ? "showDamageDialogs" : "showCheckDialogs";
    return { shiftKey: !!game.user.settings[key], ctrlKey: true, metaKey: true, altKey: false };
  };

  // ---- Pace and the hand (tools/live-play/cursor.mjs, served by the doorbell) ----------------------------------------
  // Ingram: "it needs life and a bit more randomness". The motion is the pure module's; here it is only played out:
  // each point broadcast with User#broadcastActivity({cursor}), timed by a worker clock (a hidden page's own timers
  // can be slowed to once a minute by Chrome; a worker's are not).
  let C = null, Cam = null, Chat = null, TS = null, Doors = null, Senses = null, React = null, Reading = null, CommsRules = null;
  try { C = await import(`${BELL_URL}/lib/cursor.mjs`); } catch (err) { console.warn("Watcher | cursor module not loaded; plain glides", err); }
  try { Cam = await import(`${BELL_URL}/lib/camera.mjs`); } catch (err) { console.warn("Watcher | camera module not loaded; no pulls", err); }
  try { Chat = await import(`${BELL_URL}/lib/chat.mjs`); } catch (err) { console.warn("Watcher | chat module not loaded; plain whispers", err); }
  try { TS = await import(`${BELL_URL}/lib/turn-snapshot.mjs`); } catch (err) { console.warn("Watcher | snapshot module not loaded; no reset turn", err); }
  try { Doors = await import(`${BELL_URL}/lib/doors.mjs`); Senses = await import(`${BELL_URL}/lib/senses.mjs`); } catch (err) { console.warn("Watcher | doors/senses modules not loaded", err); }
  try { React = await import(`${BELL_URL}/lib/reactions.mjs`); Reading = await import(`${BELL_URL}/lib/pc-reading.mjs`); } catch (err) { console.warn("Watcher | reactions/reading modules not loaded", err); }
  try { CommsRules = await import(`${BELL_URL}/lib/comms.mjs`); } catch (err) { console.warn("Watcher | comms rules not loaded", err); }
  const clock = (() => {
    try {
      const w = new Worker(URL.createObjectURL(new Blob(["onmessage=(e)=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"], { type: "text/javascript" })));
      const waiting = new Map(); let n = 0;
      w.onmessage = (e) => { waiting.get(e.data)?.(); waiting.delete(e.data); };
      return (ms) => new Promise((r) => { const id = ++n; waiting.set(id, r); w.postMessage({ id, ms }); });
    } catch { return null; }
  })();
  sleep = clock ?? sleep;
  /** A pause between actions, so a person can follow the turn. */
  const beat = (ms = 1500) => sleep(ms + Math.random() * 500);
  let mouse = null, busy = 0, motion = 0;
  const bounds = () => ({ width: canvas.dimensions.width, height: canvas.dimensions.height });
  const home = () => (mouse ??= { x: canvas.dimensions.width / 2, y: canvas.dimensions.height / 2 });
  /** Play a list of {x, y, t} points; a newer motion cuts an older one short. */
  async function play(points) {
    const mine = ++motion, t0 = performance.now();
    for (const p of points) {
      if (mine !== motion) return false;
      const wait = p.t - (performance.now() - t0);
      if (wait > 4) await sleep(wait);
      game.user.broadcastActivity({ cursor: { x: Math.round(p.x), y: Math.round(p.y) } });
      mouse = { x: p.x, y: p.y };
    }
    return true;
  }
  /** Move the hand to a point, as a person would (curved, eased, sometimes overshooting). */
  async function glide(to, { jitter = 0 } = {}) {
    const from = home();
    if (!C) { await play([{ ...to, t: 0 }]); return; }
    await play(C.gesturePath(from, to, { jitter, bounds: bounds() }));
  }
  async function point(ref) { const t = tok(ref); await glide(t.center, { jitter: Math.min(30, (t.w ?? 100) * 0.25) }); }
  async function target(ref) {
    await point(ref);
    await sleep(250 + Math.random() * 300);
    tok(ref).setTarget(true, { releaseOthers: true, groupSelection: false });
  }
  function untarget() { for (const t of [...game.user.targets]) t.setTarget(false, { releaseOthers: false, groupSelection: false }); }

  // ---- The camera (tools/live-play/camera.mjs): Ingram, "so that the cameras of all the players are positioned to
  // see the action". The hand goes there first, then Foundry's pull ping pans every screen (canvas.ping, pull: true).
  let lastPull = null;
  async function pull(point, reason = "turn") {
    if (!Cam || !point || !canvas.dimensions.rect.contains(point.x, point.y)) return "no pull";
    const d = Cam.shouldPull(lastPull, { point, reason }, Date.now());
    if (!d.pull) return d.why;
    await glide(point);
    await sleep(150 + Math.random() * 200);
    canvas.ping(point, { pull: true, style: CONFIG.Canvas.pings.types.PULL, zoom: Cam.pullZoom(canvas.scene?.initial?.scale) });
    lastPull = { x: point.x, y: point.y, at: Date.now() };
    mouse = { x: point.x, y: point.y };
    await sleep(CONFIG.Canvas.pings.pullSpeed + 300);
    return "pulled: " + reason;
  }
  // ---- Reset turn (tools/live-play/turn-snapshot.mjs; Ingram: "a sort of 'reset turn' function") ------------------
  // A snapshot of every combatant (square, HP, every item) and the tracker, taken at the start of each enemy turn and
  // kept in this browser's storage, so a reload doesn't lose it. W.resetTurn() puts the board back to it.
  const SNAP_KEY = () => `watcher-turn-snapshot:${canvas.scene?.id}`;
  const TURN_MSGS_KEY = () => `watcher-turn-messages:${canvas.scene?.id}`;
  function capture() {
    const c = game.combat;
    const tokensNow = (c?.combatants?.size ? c.combatants.map((cb) => cb.token?.object) : canvas.tokens.placeables).filter((t) => t?.actor);
    const hpOf = (a) => ({ value: a.system.attributes.hp?.value ?? null, temp: a.system.attributes.hp?.temp ?? 0 });
    return {
      at: Date.now(),
      combat: c ? { id: c.id, round: c.round, turn: c.turn } : null,
      tokens: Object.fromEntries(tokensNow.map((t) => [t.id, {
        name: t.name, x: t.document.x, y: t.document.y, elevation: t.document.elevation, hidden: t.document.hidden,
        hp: hpOf(t.actor), items: Object.fromEntries(t.actor.items.map((i) => [i.id, i.toObject()]))
      }]))
    };
  }
  function snap() {
    const data = capture();
    try { localStorage.setItem(SNAP_KEY(), JSON.stringify(data)); } catch (err) { console.warn("Watcher | snapshot not stored", err); }
    window.__watcherSnapshot = data;
    turnMessages = [];
    try { localStorage.setItem(TURN_MSGS_KEY(), "[]"); } catch { /* the page keeps them */ }
    return { at: new Date(data.at).toISOString(), combatants: Object.keys(data.tokens).length, round: data.combat?.round ?? null };
  }
  function lastSnap() {
    return window.__watcherSnapshot ?? JSON.parse(localStorage.getItem(SNAP_KEY()) ?? "null");
  }
  /** What a reset would do, without doing it. */
  function previewReset() {
    const was = lastSnap();
    if (!was || !TS) return "no snapshot";
    const ops = TS.planRestore(was, capture());
    return TS.describeRestore(ops, Object.fromEntries(Object.entries(was.tokens).map(([id, t]) => [id, t.name])));
  }
  /** Put the board back to the start of the turn. Her call only. chat: true also removes the turn's own messages. */
  async function resetTurn({ chat = false } = {}) {
    const was = lastSnap();
    if (!was || !TS) return "no snapshot to reset to";
    const ops = TS.planRestore(was, capture());
    const tokenOf = (id) => canvas.tokens.get(id);
    for (const op of ops) {
      const t = op.tokenId ? tokenOf(op.tokenId) : null;
      if (op.kind === "token") await t.document.update(op.update, { animate: false });
      else if (op.kind === "hp") await t.actor.update(op.update);
      else if (op.kind === "deleteItems") await t.actor.deleteEmbeddedDocuments("Item", op.ids);
      else if (op.kind === "createItems") await t.actor.createEmbeddedDocuments("Item", op.items, { keepId: true });
      else if (op.kind === "updateItems") await t.actor.updateEmbeddedDocuments("Item", op.updates);
      else if (op.kind === "combat") await game.combats.get(op.combatId)?.update(op.update);
    }
    let removed = 0;
    if (chat) {
      // By id, as this page recorded them since the snapshot: a message's timestamp is the server's clock, not mine.
      const ids = turnMessages.length ? turnMessages : JSON.parse(localStorage.getItem(TURN_MSGS_KEY()) ?? "[]");
      const mine = ids.map((id) => game.messages.get(id)).filter((m) => m && m.author?.id === game.user.id);
      await ChatMessage.deleteDocuments(mine.map((m) => m.id));
      removed = mine.length;
    }
    const text = TS.describeRestore(ops, Object.fromEntries(Object.entries(was.tokens).map(([id, t]) => [id, t.name])));
    await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ user: game.user }), whisper: gms(),
      content: `<p><strong>Watcher · turn reset</strong> to ${new Date(was.at).toLocaleTimeString()}: ${text}${chat ? `; ${removed} of my messages removed` : ""}.</p>` });
    return { undone: text, ops: ops.length, messagesRemoved: removed };
  }

  /** An enemy's turn begins: claim it (no doorbell for it), snapshot the board, pull every camera to it. */
  async function beginTurn(ref) {
    const t = tok(ref);
    claim();
    snap();
    turnStartedAt.set(t.id, Date.now());
    return act(async () => { const why = await pull({ x: t.center.x, y: t.center.y }, "turn"); await beat(600); return why; });
  }

  /** What the idle hand may look at: whoever acts, who acts next, who last moved, any visible token. */
  let recent = null;
  function idleContext() {
    const c = game.combat, centre = (t) => (t?.center ? { x: t.center.x, y: t.center.y } : null);
    const turns = c?.turns ?? [], i = c?.turn ?? -1;
    return {
      current: centre(c?.combatant?.token?.object),
      next: turns.length ? centre(turns[(i + 1) % turns.length]?.token?.object) : null,
      recent: centre(recent ? tok(recent) : null),
      tokens: canvas.tokens.placeables.filter((t) => !t.document.hidden).map(centre)
    };
  }
  /** Idle life: rest, fidget, wander, glance; on by default, held off while acting. */
  let idleOn = false;
  async function idleLoop() {
    while (idleOn) {
      if (busy || !canvas.ready || !C) { await sleep(800); continue; }
      const choice = C.chooseIdle(idleContext());
      if (choice.kind === "fidget") await play(C.fidgetPath(home(), { bounds: bounds() }));
      else if (choice.kind === "wander") await play(C.gesturePath(home(), C.wanderTarget(home(), { bounds: bounds() }), { bounds: bounds() }));
      else if (choice.target) await play(C.gesturePath(home(), choice.target, { jitter: 35, bounds: bounds() }));
      await sleep(choice.waitMs);
    }
  }
  function idle(on = true) {
    if (on && !idleOn) { idleOn = true; idleLoop(); }
    if (!on) { idleOn = false; motion++; }
    return on ? "idle on" : "idle off";
  }
  /** Run an action with the idle hand held off (and its current motion cut short). */
  async function act(fn) { busy++; motion++; try { return await fn(); } finally { busy--; } }

  // ---- The lamp (module part foundry/watcher-lamp.mjs draws it on GM screens) -----------------------------------
  // The lamp's "still here" refresh is the doorbell heartbeat below: only while I'm acting or the bell is armed.
  // The lines go to the connected GMs only, by the module's socket (api.watcherSay, CSS / Style Agent, 2026-11-28:
  // "the players should not be allowed to see this, only GMs"). Until that is in her world, the flag gets only
  // { active, at }: no line ever sits on the User, which every player's browser holds.
  let lastLines = [];
  async function status(lines = lastLines, active = true) {
    const list = (Array.isArray(lines) ? lines : [lines]).map((l) => String(l ?? "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 2);
    lastLines = list;
    const api = game.modules.get("blank-inheritance")?.api;
    if (api?.watcherSay) return api.watcherSay({ active: !!active, lines: list });
    await game.user.update({ "flags.blank-inheritance.watcher.active": !!active, "flags.blank-inheritance.watcher.at": game.time.serverTime, "flags.blank-inheritance.watcher.-=lines": null });
    return { recipients: 0, lines: [], note: "watcherSay not in this world yet: lines withheld" };
  }

  // ---- Reading -----------------------------------------------------------------------------------------------------
  const line = (t, cur) => {
    const a = t.actor;
    if (!a) return `${t.name} [${t.id}] no actor`;
    const hp = a.system.attributes.hp, o = sq(t);
    const d = cur && cur !== t ? ` ${cur.distanceTo(t)} ft` : "";
    const owner = game.users.filter((u) => !u.isGM && a.testUserPermission(u, "OWNER")).map((u) => u.name).join(",");
    return `${t.name} [${t.id}] ${side(t)} lvl ${a.level}${owner ? " (" + owner + ")" : ""} HP ${hp?.value}/${hp?.max}${hp?.temp ? "+" + hp.temp : ""}` +
      ` AC ${a.system.attributes.ac?.value} at c${o.j}r${o.i}${d}${t.document.hidden ? " HIDDEN" : ""} ${conds(a).join(", ")}`;
  };
  function tokens() { return canvas.tokens.placeables.map((t) => "  " + line(t)).join("\n"); }
  /** One line per combatant: who acts, where, HP, AC, conditions, distance from the actor in turn. */
  function board() {
    const c = game.combat;
    if (!c) return "No combat.\n" + tokens();
    const cur = c.combatant?.token?.object;
    const lines = [`Round ${c.round}, turn ${c.turn + 1}/${c.turns.length}: ${c.combatant?.name ?? "-"}${c.started ? "" : " (not started)"}`];
    for (const cb of c.turns) {
      const t = cb.token?.object;
      if (!t) { lines.push(`  ${cb.name}: no token on this scene`); continue; }
      lines.push(`  ${cb === c.combatant ? ">" : " "}${cb.initiative ?? "?"} ${line(t, cur)}${cb.defeated ? " DEFEATED" : ""}`);
    }
    return lines.join("\n");
  }
  /** An actor's options: speeds, reach, strikes with their variants (the MAP), its actions and reactions. */
  function sheet(ref) {
    const t = tok(ref), a = t.actor;
    // This sf2e build keeps speeds at system.movement.speeds.<type>.value (not attributes.speed).
    const speeds = Object.values(a.system.movement?.speeds ?? {}).filter((s) => s && s.type !== "travel" && s.value).map((s) => `${s.type} ${s.value}`);
    const strikes = (a.system.actions ?? []).map((s, i) =>
      `  [${i}] ${s.label} (${s.type ?? "strike"}${s.item?.isRanged ? `, range ${s.item.range?.increment ?? s.item.range?.max}` : ", melee"}): ` +
      s.variants.map((v, k) => `${k}=${v.label}`).join(" | ") +
      ` dmg ${s.item?.system?.damageRolls ? Object.values(s.item.system.damageRolls).map((d) => d.damage + " " + d.damageType).join(" + ") : ""}` +
      ` traits ${(s.item?.system?.traits?.value ?? []).join(",")}`);
    const acts = a.itemTypes.action.map((i) => `  ${i.name} (${i.system.actionType.value}${i.system.actions?.value ? " " + i.system.actions.value : ""})`);
    return [`${t.name}: level ${a.level}, HP ${a.system.attributes.hp.value}/${a.system.attributes.hp.max}, AC ${a.system.attributes.ac.value}, ` +
      `speeds ${speeds.join(", ")}, reach ${a.getReach?.({ action: "attack" })} ft, perception ${a.system.perception?.mod ?? a.perception?.mod}`, ...strikes, ...acts].join("\n");
  }
  const speed = (ref) => tok(ref).actor.system.movement?.speeds?.land?.value ?? 0;
  /** Walls between two tokens' centres (move or sight), for cover and line of sight. */
  function between(aRef, bRef) {
    const a = tok(aRef), b = tok(bRef), B = CONFIG.Canvas.polygonBackends;
    return {
      distance: a.distanceTo(b),
      wallBlocksMove: B.move.testCollision(a.center, b.center, { type: "move", mode: "any" }),
      wallBlocksSight: B.sight.testCollision(a.center, b.center, { type: "sight", mode: "any" })
    };
  }

  // ---- Moving ------------------------------------------------------------------------------------------------------
  /**
   * The cheapest path for a token to a square from which `target` is within `reach` feet, routed around walls by
   * Foundry's own collision test, never ending on another token, never passing through the other side's. Diagonals
   * cost 5 then 10 (the alternating rule; core gridDiagonals). Returns {cost, squares:[{i,j}], end} or null.
   */
  /** The movement walls a step crosses, as Foundry's own collision test finds them, classified for this creature. */
  function stepCrossing(a, b, { knowsSecrets = false } = {}) {
    const hits = CONFIG.Canvas.polygonBackends.move.testCollision(a, b, { type: "move", mode: "all" }) ?? [];
    const walls = [];
    for (const v of hits) for (const e of v.edges ?? []) {
      // Foundry 14: a wall edge's object is the WallDocument itself (older: the Wall placeable). Seen 2026-11-28.
      const w = e.object?.documentName === "Wall" ? e.object : e.object?.document;
      if (!w || w.documentName !== "Wall") return { kind: "blocked", why: "the edge of the map" };
      walls.push({ id: w.id, door: w.door, ds: w.ds });
    }
    if (!Doors) return walls.length ? { kind: "blocked", why: "a wall" } : { kind: "clear" };
    return Doors.classifyCrossing(walls, { knowsSecrets });
  }
  function path(ref, targetRef, reach = null, maxCost = 400, { knowsSecrets = false } = {}) {
    const t = tok(ref), tgt = tok(targetRef), gr = g(), step = gr.distance;
    reach ??= t.actor.getReach({ action: "attack" });
    const w = t.document.width, h = t.document.height, occupied = new Map();
    for (const o of canvas.tokens.placeables) {
      if (o === t || o.document.hidden) continue;
      const s = sq(o), hostile = side(o) !== side(t);
      for (let di = 0; di < o.document.height; di++) for (let dj = 0; dj < o.document.width; dj++) occupied.set(`${s.i + di},${s.j + dj}`, hostile);
    }
    const blockedEnd = (i, j) => { for (let di = 0; di < h; di++) for (let dj = 0; dj < w; dj++) if (occupied.has(`${i + di},${j + dj}`)) return true; return false; };
    const blockedPass = (i, j) => { for (let di = 0; di < h; di++) for (let dj = 0; dj < w; dj++) if (occupied.get(`${i + di},${j + dj}`) === true) return true; return false; };
    const centre = (i, j) => { const p = gr.getTopLeftPoint({ i, j }); return { x: p.x + (w * gr.size) / 2, y: p.y + (h * gr.size) / 2 }; };
    const coll = (a, b) => CONFIG.Canvas.polygonBackends.move.testCollision(a, b, { type: "move", mode: "any" });
    const reachFrom = (i, j) => {
      const p = gr.getTopLeftPoint({ i, j }), r = new PIXI.Rectangle(p.x, p.y, w * gr.size, h * gr.size), tb = tgt.mechanicalBounds;
      const dx = Math.max(0, Math.max(tb.left - r.right, r.left - tb.right)) / gr.size;
      const dy = Math.max(0, Math.max(tb.top - r.bottom, r.top - tb.bottom)) / gr.size;
      const diag = Math.min(dx, dy), str = Math.max(dx, dy) - diag;
      const feet = (str + diag + Math.floor(diag / 2) + 1) * step;
      return feet <= Math.max(reach, step) && !coll(centre(i, j), tgt.center);
    };
    const start = sq(t), key = (i, j, p) => `${i},${j},${p}`;
    const dist = new Map([[key(start.i, start.j, 0), 0]]), prev = new Map(), doorAt = new Map(), open = [[0, start.i, start.j, 0]];
    const doorCost = Math.max(step, speed(t)); // a door costs an action: about a Stride's worth, so open routes win
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [c, i, j, par] = open.shift();
      if (c > (dist.get(key(i, j, par)) ?? Infinity)) continue;
      if ((!blockedEnd(i, j) || (i === start.i && j === start.j)) && reachFrom(i, j)) {
        const squares = []; let k = key(i, j, par);
        while (k) { const [a, b] = k.split(",").map(Number); const d = doorAt.get(k); squares.unshift(d ? { i: a, j: b, doorIds: d } : { i: a, j: b }); k = prev.get(k); }
        return { cost: c, squares, end: { i, j }, doors: squares.filter((q) => q.doorIds).flatMap((q) => q.doorIds) };
      }
      for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const ni = i + di, nj = j + dj, diag = di && dj;
        const sc = diag ? (par ? 2 * step : step) : step, np = diag ? 1 - par : par;
        if (blockedPass(ni, nj)) continue;
        let nc = c + sc, doors = null;
        if (coll(centre(i, j), centre(ni, nj))) {
          const cross = stepCrossing(centre(i, j), centre(ni, nj), { knowsSecrets });
          if (cross.kind === "blocked" || diag) continue; // through a door square-on only, never diagonally
          if (cross.kind === "door") { doors = cross.ids; nc += doorCost; }
        }
        if (nc > maxCost) continue;
        const nk = key(ni, nj, np);
        if (nc < (dist.get(nk) ?? Infinity)) { dist.set(nk, nc); prev.set(nk, key(i, j, par)); if (doors) doorAt.set(nk, doors); else doorAt.delete(nk); open.push([nc, ni, nj, np]); }
      }
    }
    return null;
  }
  /** One Stride along squares (from path()), at most `feet`, with the hand on the token first and a beat after. */
  async function move(ref, squares, feet, { isStep = false } = {}) {
    return act(async () => {
      const t = tok(ref), gr = g(), step = gr.distance;
      let cost = 0, par = 0; const out = [], walked = [squares[0]];
      for (let k = 1; k < squares.length; k++) {
        const a = squares[k - 1], b = squares[k], diag = a.i !== b.i && a.j !== b.j;
        const sc = diag ? (par ? 2 * step : step) : step;
        if (cost + sc > feet) break;
        cost += sc; if (diag) par = 1 - par;
        const p = gr.getTopLeftPoint(b); out.push({ x: p.x, y: p.y }); walked.push(b);
      }
      if (!out.length) return { moved: 0, completed: true };
      // A player may react to this Stride (Ingram: the pause is also "when a player could get a reaction"): stop on the
      // last square before it leaves one in a PC's reach, offer the reaction, go on once she unpauses. A Step provokes
      // nothing (Player Core pg. 410).
      if (!isStep) {
        const leave = firstLeave(t, walked);
        if (leave) {
          const before = out.slice(0, leave.k - 1);
          if (before.length) await t.document.move(before, { showRuler: true });
          const lastB = before.at(-1);
          for (let k = 0; lastB && k < 50 && (t.document.x !== lastB.x || t.document.y !== lastB.y); k++) await sleep(100);
          if (lastB) await t.movementAnimationPromise;
          await offer(leave.list, t, "is about to move out of your reach");
          out.splice(0, leave.k - 1);
        }
      }
      // A long move (over three squares): frame where it starts and ends before it goes.
      const endP = out[out.length - 1];
      if (cost > 3 * step) await pull(Cam ? Cam.framePoint(t.center, { x: endP.x + t.w / 2, y: endP.y + t.h / 2 }) : null, "move");
      await point(t); await sleep(400);
      const completed = await t.document.move(out, { showRuler: true });
      // move() can resolve before the new position lands (seen locally, 2026-11-28): wait for it and the animation,
      // or the next Stride is planned from the old square.
      const last = out[out.length - 1];
      for (let k = 0; k < 50 && (t.document.x !== last.x || t.document.y !== last.y); k++) await sleep(100);
      await t.movementAnimationPromise;
      mouse = { ...t.center }; game.user.broadcastActivity({ cursor: mouse });
      await beat();
      const s = sq(t);
      return { moved: cost, completed, now: `c${s.j}r${s.i}` };
    });
  }

  // ---- Acting ------------------------------------------------------------------------------------------------------
  /**
   * Strike: strikes[strike].variants[variant] (0 = first attack, 1 = second (MAP), 2 = third), then damage on a hit.
   * `reaction: true` for a Reactive Strike resolved after its trigger (variant 0: it ignores the MAP); sf2e checks
   * range only for ranged Strikes, so the reach check for an ordinary melee Strike is ours. Rolls are GM-only.
   */
  async function strike(ref, targetRef, strikeIdx = 0, variant = 0, { damage = true, reaction = false } = {}) {
    return act(async () => {
      const t = tok(ref), tgt = tok(targetRef), s = t.actor.system.actions[strikeIdx];
      if (!s.item?.isRanged && !reaction) {
        const reach = t.actor.getReach({ action: "attack", weapon: s.item }) ?? 5;
        if (t.distanceTo(tgt, { reach }) > reach) return { error: `${tgt.name} is ${t.distanceTo(tgt)} ft away, beyond ${reach} ft reach` };
      }
      await pull(Cam ? Cam.framePoint(t.center, tgt.center) : null, "attack");
      if (s.item?.isRanged && !reaction) {
        const list = pcReactionsTo(t, { kind: "action", traits: [], attack: true, ranged: true });
        if (list.length) await offer(list, t, `is about to fire ${s.label} from inside your reach`);
      }
      await target(tgt); await sleep(700);
      const roll = await s.variants[variant].roll({ event: ev("check"), target: tgt });
      if (!roll) return { error: "no roll (out of range, or cancelled)" };
      const dos = roll.degreeOfSuccess; // 0 crit fail, 1 fail, 2 success, 3 crit
      const out = { strike: s.label, variant: s.variants[variant].label, total: roll.total, d20: roll.dice[0]?.total, degree: ["critical failure", "failure", "success", "critical success"][dos] };
      if (damage && dos >= 2) {
        await sleep(600);
        const dmg = await (dos === 3 ? s.critical : s.damage)({ event: ev("damage"), target: tgt });
        out.damageRoll = dmg;
        out.damage = dmg?.total;
      }
      // The cards' rider notes (Pile On, Grab, Knockdown...): a GM must read them and act on them.
      const strip = (x) => (x ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const notes = game.messages.contents.slice(-3).map((m) => strip(m.flavor)).join(" | ");
      if (/Note|When |Effect:/.test(notes)) out.notes = notes.slice(0, 600);
      await beat(900);
      return out;
    });
  }
  /** Apply damage through sf2e's own applyDamage (IWR applied; the message can be reverted). A number skips IWR. */
  async function apply(targetRef, dmg, multiplier = 1) {
    const t = tok(targetRef), before = t.actor.system.attributes.hp.value;
    const damage = typeof dmg === "number" ? Math.floor(dmg * multiplier) : multiplier === 1 ? dmg : dmg.alter(multiplier, 0);
    await t.actor.applyDamage({ damage, token: t.document });
    return { before, after: t.actor.system.attributes.hp.value };
  }
  // ---- Doors and a turn's movement (tools/live-play/doors.mjs; Interact opens a door, Player Core pg. 408) ----------
  /** Open doors as an Interact: the hand goes to the door, the door opens, a beat. Narrated by the caller. */
  async function open(doorIds, openerId = null) {
    return act(async () => {
      for (const id of doorIds) {
        const w = canvas.walls.get(id);
        if (!w) continue;
        const [x1, y1, x2, y2] = w.document.c;
        const opener = canvas.tokens.placeables.find((x) => x.id === openerId);
        if (opener) {
          const list = pcReactionsTo(opener, { kind: "action", traits: ["manipulate"] });
          if (list.length) await offer(list, opener, "is about to open a door (Interact, manipulate) inside your reach");
        }
        await glide({ x: (x1 + x2) / 2, y: (y1 + y2) / 2 });
        await sleep(300 + Math.random() * 250);
        if (w.document.ds === CONST.WALL_DOOR_STATES.CLOSED) await w.document.update({ ds: CONST.WALL_DOOR_STATES.OPEN });
      }
      await beat(700);
      return doorIds.length;
    });
  }
  /**
   * Spend up to `actions` moving toward `targetRef` (into reach), opening closed doors on the way. Returns what it did
   * and how many actions are left for the rest of the turn.
   */
  async function go(ref, targetRef, { actions = 3, reach = null, knowsSecrets = false } = {}) {
    const t = tok(ref), p = path(t, targetRef, reach, 600, { knowsSecrets });
    if (!p) return { error: "no way there", actionsLeft: actions };
    if (p.squares.length < 2) return { done: [], actionsLeft: actions, inReach: true };
    const plan = Doors.planTurn(p.squares.slice(1), { speed: speed(t), actions, from: p.squares[0] });
    const done = [];
    for (const a of plan.actions) {
      if (a.type === "interact") { await open(a.doorIds, t.id); done.push(`opened ${a.doorIds.length} door(s)`); continue; }
      const from = sq(t);
      const r = await move(t, [{ i: from.i, j: from.j }, ...a.squares], a.feet);
      done.push(`stride ${r.moved} ft to ${r.now}`);
    }
    const left = actions - plan.actionsUsed;
    return { done, actionsLeft: left, inReach: plan.reached >= p.squares.length - 1 };
  }

  // ---- What an enemy senses (tools/live-play/senses.mjs): it acts only on what it perceives -----------------------
  // A PC "moved" if it changed square since this enemy's own last turn began; burrowed enemies are kept in W.burrowed.
  const movedAt = new Map(), turnStartedAt = new Map(), burrowed = new Set();
  // Where each enemy last sensed each PC, kept in this browser's storage so a reload doesn't wipe it.
  const MEMORY_KEY = () => `watcher-senses:${canvas.scene?.id}`;
  let memory = (() => { try { return JSON.parse(localStorage.getItem(MEMORY_KEY()) ?? "{}"); } catch { return {}; } })();
  const conditionSlugs = (a) => new Set((a?.itemTypes?.condition ?? []).map((c) => c.slug));
  function senses(ref) {
    const e = tok(ref), a = e.actor, since = turnStartedAt.get(e.id) ?? 0, round = game.combat?.round ?? 0;
    const observer = {
      senses: (a.system.perception?.senses ?? []).map((x) => ({ type: x.type, acuity: x.acuity, range: Number.isFinite(x.range) ? x.range : Infinity })),
      blinded: conditionSlugs(a).has("blinded"), burrowed: burrowed.has(e.id), flying: (e.document.elevation ?? 0) > 0
    };
    const out = [];
    for (const pc of canvas.tokens.placeables.filter((x) => side(x) === "PC" && x.actor)) {
      const c = conditionSlugs(pc.actor);
      const subject = {
        distance: e.distanceTo(pc),
        sightBlocked: CONFIG.Canvas.polygonBackends.sight.testCollision(e.center, pc.center, { type: "sight", mode: "any" }),
        invisible: c.has("invisible"), hidden: c.has("hidden") || pc.document.hidden, undetected: c.has("undetected") || c.has("unnoticed"),
        onGround: (pc.document.elevation ?? 0) <= 0, moved: (movedAt.get(pc.id) ?? 0) > since
      };
      const p = Senses ? Senses.perceive(observer, subject) : { level: subject.sightBlocked ? null : "precise", by: "sight" };
      if (p.level && Senses) {
        memory = Senses.remember(memory, e.id, pc.id, { square: sq(pc), round, level: p.level });
        try { localStorage.setItem(MEMORY_KEY(), JSON.stringify(memory)); } catch { /* storage full: memory stays in the page */ }
      }
      const known = Senses?.lastKnown(memory, e.id, pc.id);
      out.push({ pc: pc.name, id: pc.id, distance: subject.distance, level: p.level, by: p.by, lastKnown: p.level ? null : known && `c${known.square.j}r${known.square.i} (round ${known.round})` });
    }
    return out;
  }

  // ---- Reading the PCs' turns, and pausing for enemy reactions (tools/live-play/pc-reading.mjs, reactions.mjs) -------
  // Ingram: "Are you reading my character turns also", and a pause so a creature can react ("I don't mind allowing that
  // built in pause"). The page watches every PC move and card. When one triggers an enemy's reaction it pauses the game
  // at once, says so in the Action channel, and rings the doorbell; the agent decides, resolves it, and W.resume()s.
  const pcLog = new Map();          // pcId -> [{round, ...event}]
  const reactionUsedRound = new Map(); // enemyId -> round its reaction was used
  const reactionTable = new Map();  // actorId -> [{name, kind}]
  let pending = [];
  const strip = (h) => String(h ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  async function prepareReactions() {
    for (const t of canvas.tokens.placeables.filter((x) => x.actor)) {
      const list = [];
      for (const i of t.actor.items.filter((i) => i.system?.actionType?.value === "reaction")) {
        const text = strip(await foundry.applications.ux.TextEditor.implementation.enrichHTML(i.system.description?.value ?? "", { rollData: t.actor.getRollData() }));
        list.push({ name: i.name, kind: React ? React.classifyReaction(text) : "manual" });
      }
      reactionTable.set(t.id, list);
    }
    return Object.fromEntries([...reactionTable.entries()].map(([id, l]) => [tok(id)?.name ?? id, l.map((r) => `${r.name} (${r.kind})`)]));
  }
  const round = () => game.combat?.round ?? 0;
  /** Edge-to-edge distance in feet from an enemy to a rectangle (a PC where it stood), the alternating rule. */
  function feetTo(enemy, rect) {
    const gr = g(), tb = enemy.mechanicalBounds;
    const dx = Math.max(0, Math.max(tb.left - (rect.x + rect.width), rect.x - tb.right)) / gr.size;
    const dy = Math.max(0, Math.max(tb.top - (rect.y + rect.height), rect.y - tb.bottom)) / gr.size;
    const diag = Math.min(dx, dy), str = Math.max(dx, dy) - diag;
    return (str + diag + Math.floor(diag / 2) + 1) * gr.distance;
  }
  function enemiesFor() {
    return canvas.tokens.placeables.filter((x) => x.actor && side(x) !== "PC" && !x.document.hidden).map((e) => ({
      id: e.id, name: e.name, token: e, reach: e.actor.getReach?.({ action: "attack" }) ?? 5,
      reactions: reactionTable.get(e.id) ?? [], used: reactionUsedRound.get(e.id) === round(),
      canAct: !(e.actor.system.attributes.hp?.value <= 0) && !["unconscious", "paralyzed", "stunned"].some((c) => e.actor.itemTypes.condition.some((x) => x.slug === c))
    }));
  }
  const pcTurnNow = () => { const c = game.combat; return !!(c?.started && c.combatant?.actor?.type === "character"); };
  function logPc(pcId, event) { const l = pcLog.get(pcId) ?? []; l.push({ round: round(), ...event }); pcLog.set(pcId, l); }
  async function triggered(list, pcName, what) {
    if (!list.length) return;
    pending.push(...list.map((x) => ({ ...x, pc: pcName, what, at: Date.now() })));
    if (!game.paused) game.togglePause(true, { broadcast: true });
    for (const x of list) {
      const step = x.askStep ? " If that was a Step, say so: a Step triggers no reactions." : "";
      if (Chat) await send(Chat.actionMessage({ who: `${pcName}, wait`, what: `${x.name} may react: ${x.reaction}, because ${x.why}.${step}`, why: "game paused" }), x.enemyId);
    }
    ring(`reaction: ${list.map((x) => `${x.name} (${x.reaction}) to ${pcName}, ${x.why}`).join("; ")}`);
  }
  async function onPcMove(doc) {
    if (!pcTurnNow() || !React) return;
    const m = doc.movement, gr = g();
    const o = m?.origin, dest = m?.destination;
    if (!o || !dest) return;
    // In updateToken the document's own x/y still read the origin (seen locally, 2026-11-28): where it went is the
    // movement's destination, and passed.spaces how many squares it crossed.
    const fromSq = gr.getOffset({ x: o.x, y: o.y }), toSq = gr.getOffset({ x: dest.x, y: dest.y });
    const squares = m?.passed?.spaces || Math.max(Math.abs(toSq.i - fromSq.i), Math.abs(toSq.j - fromSq.j));
    if (!squares) return;
    const destRect = { x: dest.x, y: dest.y, width: (dest.width ?? 1) * gr.size, height: (dest.height ?? 1) * gr.size };
    const rect = { x: o.x, y: o.y, width: (o.width ?? 1) * gr.size, height: (o.height ?? 1) * gr.size };
    const enemies = enemiesFor();
    const wasInReach = Object.fromEntries(enemies.map((e) => [e.id, feetTo(e.token, rect) <= e.reach]));
    const nearestBefore = enemies.map((e) => [e, feetTo(e.token, rect)]), nearestAfter = enemies.map((e) => [e, feetTo(e.token, destRect)]);
    const closer = nearestAfter.map(([e, d], k) => [e, nearestBefore[k][1] - d]).sort((a, b) => b[1] - a[1])[0];
    logPc(doc.id, { kind: "move", from: fromSq, to: toSq, toward: closer && closer[1] > 0 ? closer[0].name : null });
    await triggered(React.reactionTriggers({ kind: "move", pcId: doc.id, squares, wasInReach }, enemies), doc.name, "moved");
  }
  const received = [];   // {actorId, at: performance.now()} for every chat message this page receives
  let turnMessages = [];  // ids of my own messages since the last snapshot (what a reset may remove)
  async function onPcCard(m) {
    received.push({ actorId: m.speaker?.actor ?? null, at: performance.now() });
    if (received.length > 400) received.splice(0, received.length - 400);
    if (m.author?.id === game.user.id) { turnMessages.push(m.id); try { localStorage.setItem(TURN_MSGS_KEY(), JSON.stringify(turnMessages)); } catch { /* the page keeps them */ } }
    const actor = m.speaker?.actor ? game.actors.get(m.speaker.actor) : null;
    if (actor?.type !== "character" || !pcTurnNow()) return;
    const pc = (m.speaker.token && canvas.tokens.get(m.speaker.token)) || canvas.tokens.placeables.find((t) => t.actor?.id === actor.id);
    const ctx = m.flags?.sf2e?.context ?? m.flags?.pf2e?.context ?? null;
    const item = m.item ?? null;
    const traits = new Set([...(item?.system?.traits?.value ?? []), ...((ctx?.traits ?? []).map((t) => (typeof t === "string" ? t : t?.name)).filter(Boolean)),
      ...((ctx?.options ?? []).filter((o) => String(o).startsWith("trait:")).map((o) => String(o).slice(6)))]);
    if (/\bManipulate\b/.test(strip(m.flavor) + " " + strip(m.content))) traits.add("manipulate");
    const attack = ctx?.type === "attack-roll";
    const ranged = attack && ((ctx?.options ?? []).includes("ranged") || !!item?.isRanged);
    const targetUuid = ctx?.target?.token ?? null;
    const targetId = targetUuid ? String(targetUuid).split(".").pop() : null;
    const targetName = targetId ? canvas.tokens.get(targetId)?.name ?? null : null;
    if (attack) logPc(pc?.id ?? actor.id, { kind: "attack", item: item?.name ?? strip(m.flavor).slice(0, 40), target: targetName, outcome: ctx?.outcome ?? null });
    else if (ctx?.type === "saving-throw") logPc(pc?.id ?? actor.id, { kind: "save", save: ctx?.statistic ?? "save", dc: ctx?.dc?.value ?? null, outcome: ctx?.outcome ?? null });
    else if (item?.type === "spell") logPc(pc?.id ?? actor.id, { kind: "spell", name: item.name, target: targetName });
    else if (item) logPc(pc?.id ?? actor.id, { kind: "action", name: item.name });
    if (!React || !pc) return;
    const enemies = enemiesFor();
    const inReach = Object.fromEntries(enemies.map((e) => [e.id, e.token.distanceTo(pc) <= e.reach]));
    await triggered(React.reactionTriggers({ kind: "action", pcId: pc.id, traits: [...traits], attack, ranged, targetIds: targetId ? [targetId] : [], inReach }, enemies), pc.name, attack ? "attacked" : "acted");
  }
  // The PC side (Ingram: "OR when a player could get a reaction"): before an enemy's move, shot or manipulate action,
  // the PCs whose reactions it would trigger are offered the chance; the game pauses until she unpauses.
  function pcsFor() {
    return canvas.tokens.placeables.filter((x) => x.actor && side(x) === "PC" && !x.document.hidden).map((p) => ({
      id: p.id, name: p.name, token: p, reach: p.actor.getReach?.({ action: "attack" }) ?? 5,
      reactions: reactionTable.get(p.id) ?? [], used: reactionUsedRound.get(p.id) === round(),
      canAct: !(p.actor.system.attributes.hp?.value <= 0) && !["unconscious", "paralyzed", "stunned", "dying"].some((c) => p.actor.itemTypes.condition.some((x) => x.slug === c))
    }));
  }
  const rectOf = (t, square) => { const p = g().getTopLeftPoint(square); return { x: p.x, y: p.y, width: t.document.width * g().size, height: t.document.height * g().size }; };
  /** PC reactions an enemy action (at the enemy's current square) would trigger. */
  function pcReactionsTo(enemy, event) {
    if (!React) return [];
    const pcs = pcsFor();
    const inReach = Object.fromEntries(pcs.map((p) => [p.id, feetTo(p.token, rectOf(enemy, sq(enemy))) <= p.reach]));
    return React.reactionTriggers({ ...event, inReach, targetIds: event.targetIds ?? [] }, pcs);
  }
  /** Where a Stride along `walked` (start first) first leaves a square in a PC's reach, and whose: {k, list} or null. */
  function firstLeave(enemy, walked) {
    if (!React) return null;
    let best = null;
    for (const p of pcsFor()) {
      if (p.used || p.canAct === false) continue;
      const r = (p.reactions ?? []).find((x) => x.kind === "reactive-strike");
      if (!r) continue;
      const k = React.firstSquareLeftInReach(walked, (sq0) => feetTo(p.token, rectOf(enemy, sq0)) <= p.reach);
      if (k > 0 && (!best || k < best.k)) best = { k, list: [{ enemyId: p.id, name: p.name, reaction: r.name, why: "it is leaving a square in your reach" }] };
      else if (k > 0 && best && k === best.k) best.list.push({ enemyId: p.id, name: p.name, reaction: r.name, why: "it is leaving a square in your reach" });
    }
    return best;
  }
  /** Pause, tell each PC what it may react to, and wait until she unpauses; a card from that PC meanwhile uses it. */
  /** Did a card from this actor reach this page since `since` (performance.now())? */
  const cardSince = (actorId, since) => received.some((r) => r.actorId === actorId && r.at >= since);
  async function offer(list, enemy, what) {
    const since = performance.now();
    if (!game.paused) game.togglePause(true, { broadcast: true });
    const api = game.modules.get("blank-inheritance")?.api;
    if (api?.watcherOffer) {
      // The React or Pass window (foundry/reaction-window.mjs) for each PC's owner and the GMs, all at once.
      await status([`Waiting: ${list.map((x) => x.name).join(", ")} may react.`, `${enemy.name} ${what}.`]).catch(() => {});
      const answers = await Promise.all(list.map((x) => api.watcherOffer({ tokenId: x.enemyId, reaction: x.reaction, enemyName: enemy.name, what })));
      if (answers.every((a) => a !== null)) {
        const reacting = list.filter((x, k) => answers[k]?.answer === "react");
        // A React: wait for that PC's card (her reaction roll), or for a GM to unpause by hand.
        for (const x of reacting) {
          const p = canvas.tokens.get(x.enemyId);
          while (game.paused && !cardSince(p?.actor?.id, since)) await sleep(500);
          reactionUsedRound.set(x.enemyId, round());
        }
        await sleep(reacting.length ? 1200 : 300);
        if (game.paused) game.togglePause(false, { broadcast: true });
        return list.map((x, k) => `${x.name}: ${answers[k].answer}${answers[k].by ? ` (by ${answers[k].by})` : ""}`);
      }
      // Nobody connected could be asked: fall through to the chat prompt and the GM's unpause.
    }
    for (const x of list) {
      if (Chat) await send(Chat.actionMessage({ who: x.name, what: `${enemy.name} ${what}. You may react: ${x.reaction}. React or pass, then unpause the game.`, why: "game paused" }), enemy);
    }
    await status([`Waiting: ${list.map((x) => x.name).join(", ")} may react (${list.map((x) => x.reaction).join(", ")}).`, `${enemy.name} ${what}.`]).catch(() => {});
    while (game.paused) await sleep(500);
    for (const x of list) {
      const p = canvas.tokens.get(x.enemyId);
      const acted = cardSince(p?.actor?.id, since);
      if (acted) reactionUsedRound.set(x.enemyId, round());
    }
    return list.map((x) => `${x.name}: ${reactionUsedRound.get(x.enemyId) === round() ? "reacted" : "passed"}`);
  }
  /** A Step: one square, land Speed, provokes nothing (Player Core pg. 410). */
  async function stepTo(ref, square) {
    const t = tok(ref), here = sq(t);
    if (Math.max(Math.abs(square.i - here.i), Math.abs(square.j - here.j)) !== 1) return { error: "a Step is one square" };
    return move(t, [here, square], g().distance * 2, { isStep: true });
  }

  /** Mark an enemy's reaction used this round (the agent does, when it takes one). */
  function useReaction(ref, { flash = true, reaction = null } = {}) {
    const t = tok(ref);
    const name = reaction ?? pending.find((p) => p.enemyId === t.id)?.reaction ?? (reactionTable.get(t.id) ?? [])[0]?.name ?? "reaction";
    reactionUsedRound.set(t.id, round());
    pending = pending.filter((p) => p.enemyId !== t.id);
    const api = game.modules.get("blank-inheritance")?.api;
    if (flash && api?.watcherFlash) api.watcherFlash({ kind: "alert", text: `Reaction · ${t.name}: ${name}` });
    return name;
  }
  /** Reactions the page paused for and the agent hasn't settled. */
  const pendingReactions = () => pending.map((p) => ({ ...p }));
  /** Settle: forget the pending list and unpause. */
  async function resume() {
    pending = [];
    clearTimeout(retry); // a reaction ring still retrying would wake the agent again for nothing
    if (game.paused) game.togglePause(false, { broadcast: true });
    return "resumed";
  }
  /** This round's (or a given round's) reading of each PC: a line each, and what it seems to be after. */
  function pcTurns(r = round()) {
    const out = [];
    for (const [id, log] of pcLog) {
      const ev = log.filter((e) => e.round === r);
      if (!ev.length) continue;
      const name = canvas.tokens.get(id)?.name ?? game.actors.get(id)?.name ?? id;
      out.push({ pc: name, line: Reading ? Reading.summarizeTurn(name, ev) : JSON.stringify(ev), intent: Reading ? Reading.readIntent(log) : null });
    }
    return out;
  }

  // ---- The three chat channels (tools/live-play/chat.mjs; Ingram, 2026-11-28) -----------------------------------------
  //   W.plan(token, now, next)   GMs only: what this creature is doing and means to do, carried across turns
  //   W.ic(token, text, "emote"|"say")   everyone: its noises and actions, or its words if it can speak
  //   W.need({who, what, why, check: {type, dc, basic}}, token)   everyone: what a player must do, with the button
  function send(m, ref) {
    const speaker = ref ? ChatMessage.getSpeaker({ token: tok(ref).document }) : ChatMessage.getSpeaker({ user: game.user });
    return ChatMessage.create({ speaker, content: m.content, style: m.style, flags: m.flags, whisper: m.whisperToGMs ? gms() : [] });
  }
  const plans = new Map();
  async function plan(ref, now, next = null) {
    const t = tok(ref), round = game.combat?.round ?? null, held = plans.get(t.id);
    const since = held && held.now === now ? held.since : round;
    plans.set(t.id, { now, next, since });
    const api = game.modules.get("blank-inheritance")?.api;
    if (api?.watcherPlan) return api.watcherPlan({ creature: t.name, round, now, next, since }); // GMs only, never a player's browser
    if (!Chat) return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ token: t.document }), content: `<p>${now}</p>`, whisper: gms() });
    return send(Chat.planMessage({ creature: t.name, round, now, next, since }), t);
  }
  async function ic(ref, text, kind = "emote") {
    if (!Chat) return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ token: tok(ref).document }), content: text, style: kind === "say" ? 2 : 3 });
    return send(Chat.icMessage({ kind, text }), ref);
  }
  async function need(request, ref = null) {
    if (!Chat) throw new Error("chat module not loaded: no action request sent");
    return send(Chat.actionMessage(request), ref);
  }
  // Older names, kept so older notes still work: say is the plan channel, ask posts raw to everyone.
  const say = (ref, text) => plan(ref, text);
  async function ask(ref, html) {
    return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ token: tok(ref).document }), content: `<p>${html}</p>` });
  }
  /** End the turn: only when it is still this NPC's turn, so a double call never skips her PC. */
  async function endTurn(ref) {
    const c = game.combat, t = tok(ref);
    if (!c || c.combatant?.tokenId !== t.id) return `not ${t?.name}'s turn: nothing done`;
    untarget();
    await c.nextTurn();
    return `turn now: ${c.combatant?.name}`;
  }

  // ---- Waiting -----------------------------------------------------------------------------------------------------
  // Events the PCs make (moves, chat cards), kept so reaction triggers can be checked after each of her actions.
  const events = [];
  if (!window.__watcherHooked) {
    window.__watcherHooked = true;
    const stamp = () => new Date().toISOString().slice(11, 19);
    Hooks.on("updateToken", (doc, ch) => {
      if (("x" in ch || "y" in ch) && doc.actor?.type === "character") { const d = doc.movement?.destination ?? doc, o = g().getOffset({ x: d.x, y: d.y }); /* x/y still read the origin here */ window.W?.events.push(`${stamp()} ${doc.name} moved to c${o.j}r${o.i}`); window.W?.noteRecent?.(doc.id); window.W?.noteMoved?.(doc.id); }
    });
    Hooks.on("createChatMessage", (m) => {
      if (m.speaker?.actor && game.actors.get(m.speaker.actor)?.type === "character") window.W?.noteRecent?.(m.speaker.token), window.W?.events.push(`${stamp()} ${m.speaker.alias}: ${(m.flavor || m.content).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 140)}`);
    });
  }
  const enemyTurn = () => { const c = game.combat; return !!(c?.started && c.combatant && c.combatant.actor?.type !== "character" && !c.combatant.defeated); };
  /** Wait (under the tool's 45 s limit) for an enemy's turn; returns the PCs' events since the last call and the board. */
  async function wait(ms = 40000) {
    const end = Date.now() + ms;
    while (Date.now() < end && !enemyTurn()) await sleep(1000);
    if (!game.combat) return "no combat yet";
    return { enemyTurn: enemyTurn(), events: events.splice(0), board: board() };
  }

  // ---- The doorbell (tools/live-play/doorbell.mjs): how I sleep between turns and still wake for each one ---------
  // The bell runs on this PC; this page rings it the moment an enemy's turn starts, or when a GM types the wake word.
  // Ringing makes the bell exit, and Claude Code wakes me when a background command exits.
  const BELL = BELL_URL;
  const WAKE_WORD = /^\s*!watcher\b/i;
  const turnKey = () => { const c = game.combat; return c ? `${c.id}:${c.round}:${c.turn}` : null; };
  let handled = null, rungFor = null, retry = null, lastArmed = 0;
  /** I am taking this turn: no ring for it (call at the start of each enemy turn). */
  function claim() { handled = turnKey(); return handled; }
  async function ring(reason, key = null) {
    clearTimeout(retry);
    try {
      await fetch(`${BELL}/ring`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: reason });
      if (key) rungFor = key;
      return true;
    } catch {
      // Not armed (I am mid-turn, or asleep without a bell): try again shortly, if the reason still holds.
      retry = setTimeout(() => (key ? ringForTurn() : ring(reason)), 5000);
      return false;
    }
  }
  function ringForTurn() {
    const key = turnKey();
    if (!enemyTurn() || key === handled || key === rungFor) return;
    const c = game.combat;
    ring(`enemy turn: ${c.combatant.name}, round ${c.round}, turn ${c.turn + 1}`, key);
  }
  async function armed() {
    try { const r = await fetch(`${BELL}/health`); return (await r.json()).armed === true; } catch { return false; }
  }
  if (!window.__watcherReactHooked) {
    window.__watcherReactHooked = true;
    Hooks.on("updateToken", (doc, ch) => { if (("x" in ch || "y" in ch) && doc.actor?.type === "character") window.W?.onPcMove?.(doc); });
    Hooks.on("createChatMessage", (m) => window.W?.onPcCard?.(m));
  }
  // ---- Comms (design §10, agreed with the CSS / Style Agent): a player's message to a world character rings the bell.
  // One ring per message (its key); a retry rings only while the thread still waits in api.commsQueue(), so a message
  // she or I already answered, or one she is typing in, never wakes me again. Enemy turns come first when I wake.
  const commsApi = () => game.modules.get("blank-inheritance")?.api;
  const commsRung = new Set();
  let commsRetry = null;
  async function ringComms(reason, key, threadId) {
    clearTimeout(commsRetry);
    if (commsRung.has(key)) return false;
    const queue = commsApi()?.commsQueue?.() ?? [];
    if (CommsRules && !CommsRules.stillWaiting(queue, threadId)) return false;
    try {
      await fetch(`${BELL}/ring`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: reason });
      commsRung.add(key);
      return true;
    } catch {
      commsRetry = setTimeout(() => ringComms(reason, key, threadId), 5000);
      return false;
    }
  }
  function onCommsMessage({ message, thread } = {}) {
    if (!CommsRules || !CommsRules.wantsAnswer(message, thread)) return;
    const { reason, key } = CommsRules.commsRing(message, thread);
    window.W?.events?.push(`${new Date().toISOString().slice(11, 19)} comms: ${thread?.contact?.name ?? "?"} has a message`);
    ringComms(reason, key, thread?.id);
  }
  /** What waits for me: the world threads waiting or replying, oldest first (the module's own copy on my screen). */
  const commsQueue = () => commsApi()?.commsQueue?.() ?? [];
  const commsThread = (id, limit = 50) => commsApi()?.commsThread?.(id, { limit }) ?? null;
  // Drafting: the typing mark runs out 90 s of server time after it is set, so it is renewed while I write.
  const typingTimers = new Map();
  async function startReply(threadId) {
    const api = commsApi();
    if (!api?.commsTyping) return { ok: false, reason: "no comms api" };
    const r = await api.commsTyping({ thread: threadId, on: true });
    clearInterval(typingTimers.get(threadId));
    typingTimers.set(threadId, setInterval(() => api.commsTyping({ thread: threadId, on: true }), CommsRules?.TYPING_RENEW_MS ?? 45000));
    return r;
  }
  const draft = (threadId, text) => commsApi()?.commsDraft?.({ thread: threadId, text });
  /** Send, in the contact's voice. A refusal (gm-replying, answered ...) means she has it: leave the thread. */
  async function reply(threadId, text, replyTo = null) {
    clearInterval(typingTimers.get(threadId)); typingTimers.delete(threadId);
    const api = commsApi();
    if (!api?.commsReply) return { ok: false, reason: "no comms api" };
    const r = await api.commsReply({ thread: threadId, text, ...(replyTo ? { replyTo } : {}) });
    if (!r?.ok) await api.commsTyping?.({ thread: threadId, on: false }).catch?.(() => {});
    return r;
  }
  async function stopReply(threadId) {
    clearInterval(typingTimers.get(threadId)); typingTimers.delete(threadId);
    await commsApi()?.commsDraft?.({ thread: threadId, text: "" });
    return commsApi()?.commsTyping?.({ thread: threadId, on: false });
  }
  if (!window.__watcherCommsHooked) {
    window.__watcherCommsHooked = true;
    Hooks.on("blank-inheritance.commsMessage", (payload) => window.W?.onCommsMessage?.(payload));
  }

  if (!window.__watcherBellHooked) {
    window.__watcherBellHooked = true;
    Hooks.on("updateCombat", () => window.W?.ringForTurn());
    Hooks.on("combatStart", () => window.W?.ringForTurn());
    Hooks.on("createChatMessage", (m) => {
      const text = (m.content ?? "").replace(/<[^>]+>/g, " ");
      if (m.author?.isGM && !m.isAuthor && WAKE_WORD.test(text)) window.W?.ring(`wake word from ${m.author.name}: ${text.trim().slice(0, 300)}`);
    });
  }
  // The lamp's heartbeat tells the truth: refreshed only while I'm acting or the bell is armed (core/watcher-lamp.mjs
  // turns it amber after 3 minutes without one).
  clearInterval(window.__watcherHeartbeat);
  window.__watcherHeartbeat = setInterval(async () => {
    if (busy || await armed()) { lastArmed = Date.now(); if (game.user.getFlag("blank-inheritance", "watcher")?.active) game.user.setFlag("blank-inheritance", "watcher.at", game.time.serverTime); }
  }, 60 * 1000);

  window.W = { tok, side, sq, tokens, board, sheet, speed, between, path, move, strike, apply, say, ask, plan, ic, need, plans, endTurn,
    beat, glide, point, target, untarget, idle, act, status, events, wait, enemyTurn,
    claim, ring, ringForTurn, armed, turnKey, pull, beginTurn, snap, previewReset, resetTurn, go, open, stepCrossing, senses, burrowed,
    noteMoved: (id) => movedAt.set(id, Date.now()), memory: () => memory,
    prepareReactions, onPcMove, onPcCard, useReaction, pendingReactions, resume, pcTurns, pcLog: () => pcLog,
    pcReactionsTo, firstLeave, offer, step: stepTo,
    onCommsMessage, commsQueue, commsThread, startReply, draft, reply, stopReply, noteRecent: (id) => { if (id) recent = id; } };
  prepareReactions().catch((err) => console.warn("Watcher | reactions not read", err));
  idle(true); // the hand is alive from the moment the helper loads (forgetting this left it still in the first test)
  return "W ready: " + Object.keys(window.W).join(", ");
})();
