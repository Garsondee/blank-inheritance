/*
 * Probes: functions the HUB evaluates inside a seat's page to read the state of the game itself, never exposed to an agent (an agent
 * has the screen a person has and no console; design/playtest-process.md, section 5). Each is a function expression, called with its
 * arguments by browser/scripts.mjs. They only READ.
 *
 *   peek      the shared state a table is supposed to agree on: the clock, the GM Book's place, the open check, The City, who is on stage.
 *             The convergence check compares one seat's peek with every other's; the reload-invariance check compares a seat with itself.
 *   windows   the ids of every open application and the module's HUD parts
 *   leak      searches the page, and the documents Foundry sent to this client, for strings that should be GM-only
 *   messages  the check results in chat, for the coverage ledger (the system writes the outcome on every check card)
 */

// peek: () => object
const peek = () => {
  const g = window.game;
  if (!g || !g.ready) return { ready: false };
  const get = (key) => {
    try {
      return g.settings.get("blank-inheritance", key);
    } catch {
      return undefined;
    }
  };
  const session = (get("checkConsole") || {}).session || null;
  const city = get("cityState");
  const prompt = get("choicePrompt");
  const book = get("bookState") || {};
  const count = (v) => (v && typeof v === "object" ? Object.keys(v).length : 0);
  return {
    ready: true,
    user: g.user ? g.user.name : null,
    gm: !!(g.user && g.user.isGM),
    scene: window.canvas && canvas.scene ? { id: canvas.scene.id, name: canvas.scene.name } : null,
    moment: get("campaignMoment"),
    book: { episode: book.episode || null, live: book.live || null, story: book.story || null, closed: Object.values(book.landings || {}).filter((l) => l && l.closed).length, results: count(book.results), picks: count(book.picks), flags: count(book.flags) },
    check: session ? { id: session.id, key: session.key, dc: session.dc, skills: session.skills, asked: session.asked, rolled: Object.keys(session.rolls || {}).length, blind: !!session.blind } : null,
    city: city ? { open: JSON.stringify(city).length } : null,
    prompt: prompt ? { open: JSON.stringify(prompt).length } : null,
    users: g.users.map((u) => ({ name: u.name, active: u.active, character: u.character ? u.character.name : null })),
    counts: { actors: g.actors.size, scenes: g.scenes.size, journals: g.journal.size, messages: g.messages.size, playlists: g.playlists.size }
  };
};

// windows: () => string[]
const windows = () => {
  const v2 = window.foundry && foundry.applications && foundry.applications.instances ? [...foundry.applications.instances.keys()] : [];
  // sf2e's sheets are still the older kind of window, which Foundry keeps in ui.windows.
  const v1 = window.ui && ui.windows ? Object.values(ui.windows).map((a) => String(a.id)) : [];
  const ids = [...new Set([...v2, ...v1])];
  const huds = [...document.querySelectorAll('[id^="bi-"]')].filter((e) => !e.closest(".application, .window-app") && e.getClientRects().length).map((e) => e.id);
  return { applications: ids, hud: [...new Set(huds)] };
};

// What the screen draws as text on the canvas, which innerText never sees (the QA Agent, bi-a67.17): Foundry's visible token
// nameplates, and the labels Stagecraft has drawn on its cards (its api's cards.visibleText, when it has one).
const canvasText = () => {
  const out = [];
  try {
    for (const t of window.canvas?.tokens?.placeables ?? []) if (t.visible && t.nameplate?.visible && t.nameplate.text) out.push(String(t.nameplate.text));
  } catch {}
  try {
    const labels = window.game?.modules?.get?.("stagecraft")?.api?.cards?.visibleText?.();
    if (Array.isArray(labels)) out.push(...labels.map(String));
  } catch {}
  return out.join("\n");
};

// A held-back name, { name } (bi-a67.17): a whole word, in any case (labels are often drawn upper-case: innerText applies
// CSS text-transform), on what the screen shows only. Names are short, so a substring would match inside other words; and
// documents carry names by design (a token's own name), so only the screen counts.
const nameHits = (canaries, places) => {
  const hits = [];
  for (const c of canaries) {
    if (!c || typeof c !== "object" || !c.name) continue;
    const escaped = String(c.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=[^\\p{L}\\p{N}]|$)`, "iu");
    // The person's own caption says the word by design (M2): take each of its `except` phrases out, so the name still counts
    // anywhere else on the screen.
    const strip = (text) => (c.except ?? []).reduce((t, phrase) => t.split(String(phrase).toLowerCase()).join(" "), String(text).toLowerCase());
    const where = places.find((p) => re.test(c.except ? strip(p.text) : p.text));
    if (where) hits.push({ canary: `name: ${c.name}`, where: where.where });
  }
  return hits;
};

// The images a player's browser has loaded, by path (the Boss, H11): a file named for a held-back person gives them away to
// anyone who opens the browser's tools, so the name scan reads paths too. From the resource timings, the page's <img>s, and
// Foundry's texture cache (what the canvas and Stagecraft drew). Each path is decoded, with - _ . / read as spaces, so
// "assets/stage/shucks-mordant.webp" holds the whole word "shucks".
const IMAGE_PATH = /\.(webp|png|jpe?g|gif|svg|avif)(\?|#|$)/i;
const imagePaths = () => {
  const urls = new Set();
  try {
    for (const e of window.performance?.getEntriesByType?.("resource") ?? []) if (IMAGE_PATH.test(e.name)) urls.add(e.name);
  } catch {}
  try {
    for (const img of document.images ?? []) if (img.src) urls.add(img.src);
  } catch {}
  try {
    for (const key of window.foundry?.canvas?.TextureLoader?.loader?.cache?.keys?.() ?? []) if (IMAGE_PATH.test(String(key))) urls.add(String(key));
  } catch {}
  return [...urls].map((url) => {
    let path = url;
    try {
      path = decodeURIComponent(url);
    } catch {}
    return { where: `an image the browser loaded: ${url.slice(0, 160)}`, text: path.replace(/[-_./]+/g, " ") };
  });
};

// What a player's screen shows: the page's visible text, and the canvas's drawn text; and, for names only, the paths of the
// images the browser loaded.
const shown = () => [
  { where: "visible page text", text: document.body.innerText },
  { where: "drawn on the canvas", text: canvasText() }
];

// leak: (canaries: (string | {name})[]) => { ui: [...], documents: [...] }
const leak = (canaries) => {
  const places = shown();
  const raw = places.map((p) => p.text).join("\n");
  const text = raw.toLowerCase();
  const ui = nameHits(canaries, [...places, ...imagePaths()]);
  const docs = [];
  const lower = canaries.filter((c) => typeof c === "string").map((c) => ({ canary: c, needle: String(c).toLowerCase() })).filter((c) => c.needle.length >= 12);
  for (const { canary, needle } of lower) if (text.includes(needle)) ui.push({ canary: canary.slice(0, 80), where: "visible page text" });
  const g = window.game;
  if (g && g.ready) {
    const collections = { actors: g.actors, journal: g.journal, scenes: g.scenes, messages: g.messages, items: g.items };
    for (const [name, collection] of Object.entries(collections)) {
      for (const doc of collection) {
        let json = "";
        try {
          json = JSON.stringify(doc.toObject ? doc.toObject() : doc).toLowerCase();
        } catch {
          continue;
        }
        for (const { canary, needle } of lower) if (json.includes(needle)) docs.push({ canary: canary.slice(0, 80), collection: name, document: doc.name || doc.id });
      }
    }
  }
  return { ui, documents: docs.slice(0, 200) };
};

// leakUi: (canaries) => { ui: [{ canary, where }] }   what the screen shows (page text and canvas text): cheap, so the hub runs it every few seconds on every player seat
const leakUi = (canaries) => {
  const places = shown();
  const ui = nameHits(canaries, [...places, ...imagePaths()]);
  for (const canary of canaries.filter((c) => typeof c === "string")) {
    const needle = String(canary).toLowerCase();
    if (needle.length < 12) continue;
    const where = places.find((p) => p.text.toLowerCase().includes(needle));
    if (where) ui.push({ canary: String(canary).slice(0, 80), where: where.where });
  }
  return { ui };
};

// messages: () => [{ id, user, flavor, outcome, total, dc, rollTag }]
const messages = () => {
  const g = window.game;
  if (!g || !g.ready) return [];
  return g.messages.contents.slice(-400).map((m) => {
    const ctx = (m.flags && m.flags.pf2e && m.flags.pf2e.context) || null;
    return {
      id: m.id,
      time: m.timestamp,
      user: m.author ? m.author.name : null,
      speaker: m.speaker ? m.speaker.alias : null,
      isRoll: !!m.isRoll,
      total: m.isRoll && m.rolls && m.rolls[0] ? m.rolls[0].total : null,
      type: ctx ? ctx.type : null,
      outcome: ctx ? ctx.outcome : null,
      dc: ctx && ctx.dc ? ctx.dc.value : null,
      options: ctx && Array.isArray(ctx.options) ? ctx.options.filter((o) => /^bi-/.test(o)).slice(0, 6) : [],
      whisper: m.whisper ? m.whisper.length : 0,
      excerpt: String(m.content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140)
    };
  });
};

// characters: () => [{ name, id, ... }]   every player character, as sf2e built it, for the chargen oracle (core/oracle.mjs)
const characters = () => {
  const g = window.game;
  if (!g || !g.ready) return [];
  const slots = (obj) => Object.values(obj || {}).map((b) => ({ value: b.value || [], selected: b.selected || null }));
  return g.actors
    .filter((a) => a.type === "character")
    .map((a) => ({
      id: a.id,
      name: a.name,
      level: a.system.details.level.value,
      hp: a.system.attributes.hp.max,
      ac: a.system.attributes.ac.value,
      mods: Object.fromEntries(Object.entries(a.system.abilities || {}).map(([k, v]) => [k, v.mod])),
      free: (a.system.build && a.system.build.attributes && a.system.build.attributes.boosts && a.system.build.attributes.boosts["1"]) || [],
      ancestry: a.ancestry ? { slug: a.ancestry.slug, hp: a.ancestry.system.hp, boosts: slots(a.ancestry.system.boosts), flaws: slots(a.ancestry.system.flaws) } : null,
      background: a.background ? { slug: a.background.slug, boosts: slots(a.background.system.boosts) } : null,
      class: a.class ? { slug: a.class.slug, hp: a.class.system.hp, key: { value: a.class.system.keyAbility.value || [], selected: a.class.system.keyAbility.selected || null } } : null,
      // The questions a background or class asks (ChoiceSet rules), as stored on the item, and which skills are trained on the sheet.
      choices: Object.fromEntries(["background", "class"].filter((k) => a[k]).map((k) => [k, ((a[k]._source && a[k]._source.system && a[k]._source.system.rules) || a[k].system.rules || []).filter((r) => r.key === "ChoiceSet").map((r) => ({ flag: r.flag || null, selection: r.selection === undefined ? null : r.selection }))])),
      skillRanks: Object.fromEntries(Object.entries(a.system.skills || {}).map(([k, v]) => [k, v && v.rank])),
      owners: Object.entries(a.ownership || {}).filter(([id, level]) => id !== "default" && level >= 3).map(([id]) => (g.users.get(id) ? g.users.get(id).name : id)),
      assignedTo: g.users.filter((u) => u.character && u.character.id === a.id).map((u) => u.name),
      tokens: g.scenes.map((s) => ({ scene: s.name, n: s.tokens.filter((t) => t.actorId === a.id).length })).filter((x) => x.n),
      hasAnswers: (() => { const intake = (a.flags && a.flags["blank-inheritance"] && a.flags["blank-inheritance"].intake) || {}; return Object.values(intake.questions || {}).some((v) => String(v || "").trim()) || String(intake.freeform || "").trim().length > 0; })(),
      agreement: (a.flags && a.flags["blank-inheritance"] && a.flags["blank-inheritance"].agreement) || null,
      intakeWhispers: g.messages.filter((m) => m.whisper && m.whisper.length && String(m.content || "").includes(a.name)).length,
      portrait: a.img
    }));
};

const probes = { peek, windows, leak, leakUi, messages, characters };
