// The three views that read the story as a web (design/linked-story.md, D098):
//
//   Web        who and what is linked to whom: pick anything and see its neighbours, how strongly, and the facts that say so
//   Episodes   an episode at a glance: its pages, who stands on them, what the table learns and what it sets up for later
//   Together   how Ingram and Claude hold the story between them: who wrote what, whose move it is, what changed since she looked
//
// Everything is drawn from the snapshot; nothing here writes. The read-only copy on claude.ai loads this file too.
import { briefEpisode, episodesOf } from "./core/timeline-brief.mjs";
import { togetherOf } from "./core/timeline-together.mjs";
import { KIND_ORDER, KIND_TITLE, bucketOf } from "./core/timeline-views.mjs";
import { linkedHtml, wireNames } from "./links.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const STATUS_VAR = { decided: "--s-decided", accepted: "--s-accepted", provisional: "--s-pending", proposal: "--s-pending", sketch: "--s-sketch", open: "--s-open", cut: "--s-cut" };
const dot = (status) => `<span class="sdot" style="--sc:var(${STATUS_VAR[status] || "--s-sketch"})"></span>`;
const KIND_LETTER = { person: "P", group: "G", place: "L", thing: "T", event: "E", concept: "C" };

const remembered = (key, dflt = null) => { try { return localStorage.getItem(`tl-${key}`) ?? dflt; } catch { return dflt; } };
const remember = (key, value) => { try { localStorage.setItem(`tl-${key}`, String(value)); } catch { /* a private window has no storage; the page works without it */ } };

/**
 * @param {{ getSnap: () => object, select: (target: string) => void, setView: (view: string) => void, onGo?: (target: string) => void }} ctx
 */
export function createWeb(ctx) {
  const state = { centre: remembered("web-centre"), episode: remembered("episode"), filter: remembered("together-filter", "all"), kinds: new Set(KIND_ORDER) };
  const entityOf = (snap) => new Map((snap.entities || []).map((e) => [e.id, e]));
  const open = (target) => ctx.select(target);

  /** How connected an entity is: the strength of all its links. */
  const degreeOf = (snap) => new Map(Object.entries(snap.web || {}).map(([id, w]) => [id, (w.related || []).reduce((n, r) => n + r.strength, 0)]));

  // ======================================================================================================== Web

  function layoutRadial(centre, related, W, H) {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 56;
    const items = related.slice(0, 16).map((r, rank) => ({ ...r, rank }));
    const order = (r) => { const i = KIND_ORDER.indexOf(r.kind); return i < 0 ? 99 : i; };
    const sorted = [...items].sort((a, b) => order(a) - order(b) || b.strength - a.strength);
    const pos = new Map([[centre, { x: cx, y: cy }]]);
    const n = sorted.length || 1;
    sorted.forEach((r, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const rad = r.rank < 6 ? R * 0.58 : R * 0.96;
      pos.set(r.entity, { x: cx + Math.cos(a) * rad * 1.28, y: cy + Math.sin(a) * rad, angle: a });
    });
    return pos;
  }

  /** A small deterministic force layout for the whole-story overview (the same picture every time). */
  function layoutForce(ids, links, W, H) {
    const pos = new Map(ids.map((id, i) => { const a = (i / ids.length) * Math.PI * 2; return [id, { x: W / 2 + Math.cos(a) * W * 0.34, y: H / 2 + Math.sin(a) * H * 0.34, vx: 0, vy: 0 }]; }));
    const k = Math.sqrt((W * H) / Math.max(1, ids.length)) * 0.86;
    for (let it = 0; it < 260; it++) {
      const cool = 1 - it / 260;
      for (const a of ids) for (const b of ids) {
        if (a >= b) continue;
        const p = pos.get(a), q = pos.get(b);
        let dx = p.x - q.x, dy = p.y - q.y;
        const d = Math.max(0.5, Math.hypot(dx, dy));
        const f = (k * k) / d;
        dx /= d; dy /= d;
        p.vx += dx * f * 0.1; p.vy += dy * f * 0.1; q.vx -= dx * f * 0.1; q.vy -= dy * f * 0.1;
      }
      for (const l of links) {
        const p = pos.get(l.a), q = pos.get(l.b);
        if (!p || !q) continue;
        const dx = q.x - p.x, dy = q.y - p.y;
        const d = Math.max(0.5, Math.hypot(dx, dy));
        const f = ((d * d) / k) * Math.min(0.45, 0.04 + Math.log1p(l.weight) / 18);
        p.vx += (dx / d) * f * 0.05; p.vy += (dy / d) * f * 0.05; q.vx -= (dx / d) * f * 0.05; q.vy -= (dy / d) * f * 0.05;
      }
      for (const p of pos.values()) {
        p.vx += (W / 2 - p.x) * 0.005; p.vy += (H / 2 - p.y) * 0.005;
        const s = Math.hypot(p.vx, p.vy) || 1, cap = 18 * cool + 1;
        p.x += (p.vx / s) * Math.min(s, cap); p.y += (p.vy / s) * Math.min(s, cap);
        p.vx *= 0.5; p.vy *= 0.5;
        p.x = Math.max(60, Math.min(W - 60, p.x)); p.y = Math.max(30, Math.min(H - 30, p.y));
      }
    }
    for (let pass = 0; pass < 40; pass++) {
      for (const a of ids) for (const b of ids) {
        if (a >= b) continue;
        const p = pos.get(a), q = pos.get(b);
        const dx = (p.x - q.x) * 0.55, dy = p.y - q.y;
        const d = Math.hypot(dx, dy) || 0.1;
        if (d < 62) { const push = (62 - d) / 2; p.x += (dx / d) * push / 0.55; p.y += (dy / d) * push; q.x -= (dx / d) * push / 0.55; q.y -= (dy / d) * push; }
      }
      for (const p of pos.values()) { p.x = Math.max(60, Math.min(W - 60, p.x)); p.y = Math.max(30, Math.min(H - 34, p.y)); }
    }
    return pos;
  }

  function nodeG(e, p, { r, centre = false, count = 0, label = true, anchor = "middle" }) {
    return `<g class="gn k-${esc(e.kind)}${centre ? " centre" : ""}" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="${esc(e.title)}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">
      <circle r="${r.toFixed(1)}"></circle>${centre ? '<circle class="halo" r="' + (r + 6).toFixed(1) + '"></circle>' : ""}
      ${label ? `<text y="${(r + 14).toFixed(1)}" text-anchor="${anchor}">${esc(clip(e.title.replace(/^The /, ""), 26))}</text>` : ""}
      <title>${esc(e.title)} · ${esc(KIND_TITLE[e.kind] || e.kind)} · ${count} facts</title></g>`;
  }

  function renderWeb(root) {
    const snap = ctx.getSnap();
    const by = entityOf(snap);
    const degree = degreeOf(snap);
    const counts = new Map();
    for (const f of snap.facts || []) if (f.status !== "cut") counts.set(f.entity, (counts.get(f.entity) || 0) + 1);
    if (state.centre && !by.has(state.centre)) state.centre = null;
    const hubs = [...degree].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([id]) => by.get(id)).filter(Boolean);

    root.innerHTML = "";
    root.classList.add("webview");
    const head = el("div", "wv-head");
    const pick = el("input");
    pick.type = "search"; pick.placeholder = "Start from a person, place, group or thing…"; pick.setAttribute("aria-label", "Start the web from"); pick.setAttribute("list", "wv-list");
    const list = el("datalist"); list.id = "wv-list";
    list.innerHTML = [...by.values()].sort((a, b) => a.title.localeCompare(b.title)).map((e) => `<option value="${esc(e.title)}"></option>`).join("");
    pick.addEventListener("change", () => { const hit = [...by.values()].find((e) => e.title.toLowerCase() === pick.value.trim().toLowerCase()); if (hit) go(hit.id); });
    head.append(pick, list);
    const kinds = el("div", "lv-kinds");
    for (const k of KIND_ORDER) {
      const b = el("button", `chipbtn kc k-${k}`, KIND_TITLE[k]);
      b.setAttribute("aria-pressed", String(state.kinds.has(k)));
      b.addEventListener("click", () => { if (state.kinds.has(k)) state.kinds.delete(k); else state.kinds.add(k); renderWeb(root); });
      kinds.append(b);
    }
    head.append(kinds);
    if (state.centre) { const all = el("button", "chipbtn", "The whole story"); all.addEventListener("click", () => go(null)); head.append(all); }
    root.append(head);

    const hubRow = el("div", "wv-hubs");
    hubRow.append(el("span", "muted", state.centre ? "Most connected:" : "Start with the most connected:"));
    for (const e of hubs) { const b = el("button", `hub k-${e.kind}`, e.title.replace(/^The /, "")); b.addEventListener("click", () => go(e.id)); hubRow.append(b); }
    root.append(hubRow);

    const stage = el("div", "wv-stage");
    const W = 760, H = 520;
    let svg = "", sideHtml = "";
    if (state.centre) {
      const w = snap.web[state.centre] || { related: [], links: [], pages: [], words: [] };
      const centreE = by.get(state.centre);
      const related = w.related.map((r) => ({ ...r, kind: by.get(r.entity)?.kind || "thing" })).filter((r) => state.kinds.has(r.kind));
      const pos = layoutRadial(state.centre, related, W, H);
      const shown = new Set(related.slice(0, 16).map((r) => r.entity));
      const lines = [];
      for (const l of w.links || []) {
        const [a, b, weight] = l;
        if (a === state.centre || b === state.centre) continue;
        if (!shown.has(a) || !shown.has(b)) continue;
        const p = pos.get(a), q = pos.get(b);
        lines.push(`<path class="ge weak" d="M${p.x.toFixed(1)} ${p.y.toFixed(1)} Q${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}" style="stroke-width:${Math.min(3, 0.6 + weight / 6).toFixed(1)}"></path>`);
      }
      for (const r of related.slice(0, 16)) {
        const p = pos.get(r.entity), c = pos.get(state.centre);
        lines.push(`<line class="ge" x1="${c.x}" y1="${c.y}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" style="stroke-width:${Math.min(7, 1 + r.strength / 3).toFixed(1)}" data-to="${esc(r.entity)}"></line>`);
      }
      const nodes = related.slice(0, 16).map((r) => {
        const e = by.get(r.entity);
        const p = pos.get(r.entity);
        return nodeG(e, p, { r: 6 + Math.sqrt(counts.get(r.entity) || 1) * 1.3, count: counts.get(r.entity) || 0, anchor: p.x < W / 2 - 40 ? "end" : p.x > W / 2 + 40 ? "start" : "middle" });
      });
      nodes.push(nodeG(centreE, pos.get(state.centre), { r: 14 + Math.sqrt(counts.get(state.centre) || 1) * 1.6, centre: true, count: counts.get(state.centre) || 0 }));
      svg = `<svg class="wv-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Who ${esc(centreE.title)} is linked to">${lines.join("")}${nodes.join("")}</svg>`;
      sideHtml = sideFor(snap, by, state.centre, related);
    } else {
      const ids = hubs.concat([...degree].sort((a, b) => b[1] - a[1]).slice(14, 30).map(([id]) => by.get(id)).filter(Boolean)).filter((e) => state.kinds.has(e.kind)).map((e) => e.id);
      const set = new Set(ids);
      const seen = new Map();
      for (const id of ids) for (const r of snap.web[id]?.related || []) if (set.has(r.entity) && r.entity !== id) { const key = id < r.entity ? `${id}|${r.entity}` : `${r.entity}|${id}`; seen.set(key, Math.max(seen.get(key) || 0, r.strength)); }
      const links = [...seen].map(([k, weight]) => ({ a: k.split("|")[0], b: k.split("|")[1], weight })).filter((l) => l.weight >= 3);
      const pos = layoutForce(ids, links, W, H);
      const lines = links.map((l) => { const p = pos.get(l.a), q = pos.get(l.b); return `<line class="ge" x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" style="stroke-width:${Math.min(6, 0.6 + l.weight / 6).toFixed(1)}"></line>`; });
      const nodes = ids.map((id) => nodeG(by.get(id), pos.get(id), { r: 5 + Math.sqrt(counts.get(id) || 1) * 1.5, count: counts.get(id) || 0 }));
      svg = `<svg class="wv-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="The most connected things in the story">${lines.join("")}${nodes.join("")}</svg>`;
      sideHtml = `<h3>The whole story</h3><p class="muted">The ${ids.length} most connected people, places, groups and things. A line means the facts of one name the other, or they share a thread or a question; thicker is stronger. Pick one to see what it is linked to and why.</p>`;
    }
    const map = el("div", "wv-map");
    map.innerHTML = svg;
    const side = el("aside", "wv-side");
    side.innerHTML = sideHtml;
    stage.append(map, side);
    root.append(stage);
    for (const g of map.querySelectorAll(".gn")) {
      const id = g.dataset.id;
      g.addEventListener("click", () => go(id));
      g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go(id); } });
      g.addEventListener("mouseenter", () => { for (const l of map.querySelectorAll(".ge")) l.classList.toggle("on", l.dataset.to === id); });
      g.addEventListener("mouseleave", () => { for (const l of map.querySelectorAll(".ge.on")) l.classList.remove("on"); });
    }
    wireSide(side, root);
  }

  function go(id) {
    state.centre = id;
    remember("web-centre", id || "");
    const root = document.querySelector(".webview");
    if (root) renderWeb(root);
    // The list beside the picture says what the inspector would, so the picture keeps the whole width; Its page opens it.
    ctx.close?.();
  }

  /** The list beside the picture: every neighbour with why it is a neighbour, then where the entity stands and what she has said. */
  function sideFor(snap, by, id, related) {
    const e = by.get(id);
    const w = snap.web[id];
    const pageBy = new Map((snap.pages || []).map((p) => [p.id, p]));
    const rows = related.map((r) => {
      const o = by.get(r.entity);
      const why = [];
      if (r.out?.length) why.push(`<span class="why">${esc(e.title)} names it in ${r.out.slice(0, 3).map((f) => `<a data-go="${esc(f)}">${esc(f.split(".")[1])}</a>`).join(", ")}${r.outN > 3 ? ` +${r.outN - 3}` : ""}</span>`);
      if (r.in?.length) why.push(`<span class="why">it names ${esc(e.title)} in ${r.in.slice(0, 3).map((f) => `<a data-go="${esc(f)}">${esc(f.split(".")[1])}</a>`).join(", ")}${r.inN > 3 ? ` +${r.inN - 3}` : ""}</span>`);
      if (r.threads?.length) why.push(`<span class="why">thread ${r.threads.slice(0, 2).map((t) => `<a data-go="thread:${esc(t)}">${esc(((snap.threads || []).find((x) => x.id === t) || {}).title || t)}</a>`).join(", ")}</span>`);
      if (r.questions?.length) why.push(`<span class="why">question ${r.questions.slice(0, 2).map((q) => `<a data-go="question:${esc(q)}">${esc(((snap.questions || []).find((x) => x.id === q) || {}).title || q)}</a>`).join(", ")}</span>`);
      if (r.pagesN) why.push(`<span class="why">together on ${plural(r.pagesN, "page")}</span>`);
      return `<li class="wv-row"><a class="nm k-${esc(o?.kind || "thing")}" data-ent="${esc(r.entity)}">${esc(o?.title || r.entity)}</a> <span class="muted">${esc(KIND_TITLE[o?.kind] || "")} · ${r.strength.toFixed(0)}</span><div class="whys">${why.join("")}</div></li>`;
    }).join("");
    const pages = (w.pages || []).map((p) => { const pg = pageBy.get(p.page); return `<li>${({ stands: "stands on", set: "where it is set:", named: "named on" })[p.how]} <b>${esc(pg?.title || p.page)}</b> <span class="muted">${esc(pg?.episode || "")}${pg?.status ? ` · ${esc(pg.status)}` : ""}</span></li>`; }).join("");
    const ideas = (w.ideas || []).slice(0, 6).map((i) => `<li><a data-go="idea:${esc(i.id)}">${esc(clip(i.text, 140))}</a> <span class="muted">${esc(i.state)}${i.by ? ` · by ${esc(i.by)}` : ""}</span></li>`).join("");
    const words = (w.words || []).slice(0, 4).map((x) => `<blockquote><div class="muted">${esc(x.id)} · ${esc(x.date)} · ${esc(x.title)}${x.kind === "rant" ? " (her rants)" : ""}</div>${linkedHtml(snap, clip(x.paras[0] || "", 360), { exclude: id })}</blockquote>`).join("");
    return `<h3>${esc(e.title)} <button class="chipbtn open-ent" data-ent="${esc(id)}">Open its page</button></h3>
      <h4>Linked to <span class="n">${related.length}</span></h4><ol class="wv-rows">${rows || '<li class="muted">Nothing else is linked to it yet.</li>'}</ol>
      ${pages ? `<h4>On the page <span class="n">${(w.pages || []).length}</span></h4><ul class="wv-pages">${pages}</ul>` : ""}
      ${ideas ? `<h4>Ideas that name it <span class="n">${w.ideasTotal || (w.ideas || []).length}</span></h4><ul class="wv-pages">${ideas}</ul>` : ""}
      ${words ? `<h4>What she has said about it <span class="n">${w.wordsTotal}</span></h4>${words}` : ""}`;
  }

  function wireSide(side, root) {
    for (const a of side.querySelectorAll("[data-ent]")) a.addEventListener("click", () => (a.classList.contains("open-ent") ? ctx.select(`entity:${a.dataset.ent}`) : go(a.dataset.ent)));
    for (const a of side.querySelectorAll("a[data-go]")) a.addEventListener("click", () => ctx.onGo ? ctx.onGo(a.dataset.go) : ctx.select(a.dataset.go));
    wireNames(side, open);
    void root;
  }

  // ================================================================================================= Episodes

  function renderEpisodes(root) {
    const snap = ctx.getSnap();
    const episodes = episodesOf(snap);
    if (!episodes.length) { root.innerHTML = '<div class="empty-state">The GM Book has no episodes in this copy.</div>'; return; }
    if (!episodes.some((e) => e.key === state.episode)) state.episode = episodes[0].key;
    const b = briefEpisode(snap, state.episode);
    const by = entityOf(snap);
    root.innerHTML = "";
    root.classList.add("briefview");
    const tabs = el("div", "bv-tabs");
    for (const e of episodes) {
      const t = el("button", "chipbtn", e.key === "haunts" ? "The haunts" : `${e.title}`);
      t.setAttribute("aria-pressed", String(e.key === state.episode));
      t.title = e.point || "";
      t.addEventListener("click", () => { state.episode = e.key; remember("episode", e.key); renderEpisodes(root); });
      tabs.append(t);
    }
    root.append(tabs);

    const name = (id, text) => `<a class="nm k-${esc(by.get(id)?.kind || "thing")}" data-go="entity:${esc(id)}">${esc(text || by.get(id)?.title || id)}</a>`;
    const html = [];
    html.push(`<section class="bv-hero"><h2>${esc(b.title)}</h2><p class="bv-point">${linkedHtml(snap, b.point || "")}</p>
      <div class="bv-stats"><span><b>${b.pages.length}</b> pages</span><span><b>${b.minutes}</b> minutes</span>${b.days ? `<span>${esc(b.days)}</span>` : ""}${b.level ? `<span>level ${esc(b.level)}</span>` : ""}<span><b>${b.cast.length}</b> on stage</span><span><b>${b.told.length}</b> facts told</span><span><b>${b.raised.length}</b> questions raised</span><span class="${b.health.open ? "warnc" : ""}"><b>${b.health.open}</b> open for her</span></div></section>`);

    // Play order.
    html.push('<h3 class="bv-h">In play order</h3><ol class="bv-pages">');
    b.pages.forEach((p, i) => {
      const cast = (p.castEntities || []).map((e) => name(e)).join(" ");
      const place = p.place && by.has(p.place) ? name(p.place) : esc(p.where || "");
      html.push(`<li class="bv-page"><div class="bv-n">${i + 1}</div><div class="bv-body">
        <div class="bv-ttl"><b>${esc(p.title)}</b> <span class="muted">${esc([p.minutes ? `${p.minutes} min` : "", p.when || ""].filter(Boolean).join(" · "))}</span> <span class="tag st ${p.status === "live" ? "live" : ""}">${esc(p.status || "drafted")}</span></div>
        <div class="bv-where">${place}</div><div class="bv-ptxt">${linkedHtml(snap, clip(p.point, 280))}</div>
        <div class="bv-cast">${cast || '<span class="muted">no one named on stage</span>'}</div>
        ${(p.threads || []).length ? `<div class="bv-th">${p.threads.map((t) => `<span class="tag">${esc(((b.threads || []).find((x) => x.id === t) || {}).title || t)}</span>`).join("")}</div>` : ""}</div></li>`);
    });
    html.push("</ol>");

    // On stage and what the table learns.
    html.push('<h3 class="bv-h">Who is on stage</h3><div class="bv-grid">');
    for (const c of b.cast.slice(0, 18)) {
      const told = c.told.slice(0, 2).map((id) => (snap.facts || []).find((f) => f.id === id)).filter(Boolean);
      html.push(`<div class="bv-card k-${esc(c.kind)}"><div class="bv-ct">${name(c.entity, c.title)} <span class="muted">${plural(c.pages.length, "page")}</span></div>
        <div class="bv-nums"><span class="c-ink">${c.ink} ink</span><span class="c-pen">${c.pencil} pencil</span>${c.open ? `<span class="c-opn">${c.open} open</span>` : ""}</div>
        <div class="bv-told">${told.length ? told.map((f) => `<div>${dot(f.status)} ${linkedHtml(snap, clip(f.text, 120), { exclude: c.entity })}</div>`).join("") : '<div class="muted">nothing of theirs is told here</div>'}</div>
        <div class="muted bv-later">${c.laterN ? `${plural(c.laterN, "more fact")} told later` : c.held ? `${plural(c.held, "fact")} not scheduled` : ""}</div></div>`);
    }
    html.push("</div>");
    if (b.mentioned.length) html.push(`<p class="bv-ment"><b>Only named:</b> ${b.mentioned.slice(0, 24).map((m) => name(m.entity, m.title)).join(" · ")}</p>`);
    if (b.places.length) html.push(`<h3 class="bv-h">Where it happens</h3><div class="bv-places">${b.places.map((p) => `<span class="bv-place">${name(p.entity, p.title)} <span class="muted">${plural(p.pages.length, "page")}</span></span>`).join("")}</div>`);

    // Questions.
    html.push('<h3 class="bv-h">The questions it raises</h3>');
    if (!b.raised.length) html.push('<p class="muted">No question is raised in this episode’s scenes.</p>');
    html.push('<div class="bv-qs">');
    for (const q of b.raised) {
      const when = q.answeredChapter ? `answered in chapter ${q.answeredChapter}` : q.answeredIn ? `answered in ${q.answeredIn}` : "not answered yet";
      html.push(`<div class="bv-q"><a data-go="question:${esc(q.id)}"><b>${esc(q.title)}</b></a><div class="muted">${esc(when)} · ${plural(q.roads, "road")}${q.roads < 3 ? ' <span class="warnc">(the rule is three)</span>' : ""}</div></div>`);
    }
    html.push("</div>");

    // What it sets up.
    html.push('<h3 class="bv-h">What it sets up for the rest of the campaign</h3>');
    if (!b.setsUp.length) html.push('<p class="muted">Nothing later is written about these people yet.</p>');
    html.push('<div class="bv-ahead">');
    for (const c of b.setsUp) {
      const facts = c.facts.slice(0, 5).map((f) => `<li>${dot(f.status)} <a data-go="${esc(f.id)}">${linkedHtml(snap, clip(f.text, 130), { exclude: f.entity, as: "span" })}</a></li>`).join("");
      const beats = c.beats.slice(0, 4).map((x) => `<li class="beat">◆ <a data-go="beat:${esc(x.id)}">${linkedHtml(snap, clip(x.text, 130), { as: "span" })}</a></li>`).join("");
      html.push(`<div class="bv-ch"><div class="bv-cht">Chapter ${c.n}${c.title ? ` · ${esc(c.title)}` : ""} <span class="muted">${plural(c.facts.length, "fact")}${c.beats.length ? `, ${plural(c.beats.length, "beat")}` : ""}</span></div><ul>${facts}${beats}</ul></div>`);
    }
    html.push("</div>");
    html.push(`<p class="muted bv-foot">${plural(b.heldBack.length, "fact")} about these people are known in the world and not yet told to the table; ${plural(b.secrets.length, "secret")} nobody in the world knows yet. ${b.health.pagesDrafted} of ${b.pages.length} pages are drafted and not yet sealed by you.</p>`);

    // IMPROVISED proposals.
    const mine = b.improvised;
    if (mine.length) {
      html.push('<h3 class="bv-h">Improvised proposals <span class="tag improvised">IMPROVISED</span></h3><p class="muted">Claude’s pencil, written to make this briefing more complete. Ideas, never facts: keep, change or reject each.</p><ul class="bv-imp">');
      for (const i of mine) html.push(`<li><a data-go="idea:${esc(i.id)}">${linkedHtml(snap, clip(i.text.replace(/^IMPROVISED[,:.]?\s*/i, "").replace(/^./, (c) => c.toUpperCase()), 460), { as: "span" })}</a> <span class="muted">${esc(i.state || "")}</span></li>`);
      html.push("</ul>");
    }
    const body = el("div", "bv-body-wrap");
    body.innerHTML = html.join("");
    root.append(body);
    for (const a of body.querySelectorAll("a[data-go]")) a.addEventListener("click", (ev) => { ev.preventDefault(); const g = a.dataset.go; ctx.onGo ? ctx.onGo(g) : ctx.select(g); });
    wireNames(body, open);
  }

  // ================================================================================================= Together

  const WHO = { you: "You", claude: "Claude" };

  function renderTogether(root) {
    const snap = ctx.getSnap();
    const lastSeen = remembered("together-seen", null);
    const t = togetherOf(snap, { lastSeen });
    root.innerHTML = "";
    root.classList.add("togetherview");
    const a = t.authorship;
    const share = (n) => `${((n / Math.max(1, a.total - a.cut)) * 100).toFixed(1)}%`;
    const bar = [["yourInk", "your ink", a.yourInk, "--s-decided"], ["joint", "ink you approved", a.joint, "--s-accepted"], ["claudeDraft", "Claude’s drafts in scenes", a.claudeDraft, "--s-pending"], ["yourPencil", "your pencil", a.yourPencil, "--you"], ["claudePencil", "Claude’s pencil", a.claudePencil, "--s-sketch"], ["open", "open for you", a.open, "--s-open"]];
    const html = [];
    html.push(`<section class="tg-hero"><h2>You and Claude, on one story</h2><p class="bv-point">Everything in canon is held by one of you. <b>Ink</b> is yours: only your words make it so. <b>Pencil</b> is waiting to be gone through, by you if it is Claude’s. This page shows who holds what, whose move it is, and what has changed since you last looked.</p>
      <div class="tg-bar" role="img" aria-label="How the facts of canon are held">${bar.map(([, label, n, v]) => `<i style="flex:${Math.max(n, 0.4)};background:var(${v})" title="${esc(label)}: ${n} (${share(n)})"></i>`).join("")}</div>
      <div class="tg-legend">${bar.map(([, label, n, v]) => `<span><i style="background:var(${v})"></i>${esc(label)} <b>${n}</b></span>`).join("")}</div></section>`);
    html.push(`<details class="tg-how"><summary>How we work on this together</summary><ol class="tg-steps">
      <li><b>You say it.</b> In chat, or on this page: edit a line, ink it, cut it, answer a decision. What you say in chat is filed the same turn, word for word, under <span class="mono">canon/sources</span>; what you do on this page is quoted in a day record in your words.</li>
      <li><b>Claude writes in pencil.</b> Anything Claude adds is pencil, marked <i>by claude</i>, and never changes your ink. Every change is a record you can read below, with what it did and why.</li>
      <li><b>You go through it.</b> Ink what is right, cut what is not, answer what is open. Nothing becomes ink without you, and a Book page is sealed only by you.</li>
      <li><b>Claude looks before it changes.</b> It reads the web first (the Web and Episodes views draw the same links) and checks afterwards what leans on a change, so an edit here does not quietly break a page there.</li>
      <li><b>The checks keep us both honest.</b> Canon is checked on every build, generated files are never edited by hand, and a mistake that happened once becomes a test.</li>
    </ol><p class="muted">Where to put what: a decision you owe goes under Decisions; a note on one item goes on that item, and Claude answers it here under Claude’s move; everything else, say in chat.</p></details>`);
    html.push('<div class="tg-cols"><section><h3 class="bv-h">Your move</h3><ul class="tg-wait">');
    for (const w of t.waiting.onYou) html.push(`<li><button class="tg-go" data-go-view="${esc(w.go)}"><b>${w.n}</b> ${esc(w.text)}</button></li>`);
    if (!t.waiting.onYou.length) html.push('<li class="muted">Nothing is waiting on you.</li>');
    html.push('</ul></section><section><h3 class="bv-h">Claude’s move</h3><ul class="tg-wait">');
    for (const w of t.waiting.onClaude) {
      html.push(`<li><b>${w.n}</b> ${esc(w.text)}${(w.items || []).slice(0, 3).map((n) => `<div class="tg-note"><span class="mono">${esc(n.id)}</span> ${esc(clip(n.text, 140))}${n.reply ? `<div class="tg-reply">Claude: ${esc(clip(n.reply, 160))}</div>` : ""}</div>`).join("")}</li>`);
    }
    if (!t.waiting.onClaude.length) html.push('<li class="muted">Nothing you have asked of Claude is unanswered.</li>');
    html.push("</ul></section></div>");

    const filters = [["all", "All"], ["you", "Yours"], ["claude", "Claude’s"], ["new", `New since you looked${t.newSince ? ` · ${t.newSince}` : ""}`]];
    html.push(`<h3 class="bv-h">Every change, newest first</h3><div class="tg-filters">${filters.map(([k, label]) => `<button class="chipbtn" data-f="${k}" aria-pressed="${state.filter === k}">${esc(label)}</button>`).join("")}<button class="chipbtn" id="tg-seen">Mark all seen</button></div><ol class="tg-ledger">`);
    const days = new Map(t.days.map((d) => [d.date, d]));
    let lastDate = null;
    for (const l of t.ledger) {
      if (state.filter === "you" && l.who !== "you") continue;
      if (state.filter === "claude" && l.who !== "claude") continue;
      if (state.filter === "new" && !l.isNew) continue;
      if (l.date !== lastDate) { const d = days.get(l.date); html.push(`<li class="tg-day">${esc(l.date)}${d ? ` <span class="muted">${d.you ? `${plural(d.you, "record")} of yours` : ""}${d.you && d.claude ? " · " : ""}${d.claude ? `${plural(d.claude, "record")} of Claude’s` : ""}</span>` : ""}</li>`); lastDate = l.date; }
      const verbs = Object.entries(l.verbs).map(([v, n]) => `${n} ${v}`).join(" · ");
      html.push(`<li class="tg-row who-${l.who}${l.isNew ? " fresh" : ""}"><button data-rec="${esc(l.id)}"><span class="tg-who">${WHO[l.who]}</span><span class="tg-id mono">${esc(l.id)}</span><span class="tg-title">${esc(clip(l.title, 150))}</span><span class="tg-meta muted">${esc(l.kind === "decision" ? "your words" : l.kind === "timeline" ? "your edits on the page" : l.kind === "import" ? "Claude brought old material in as pencil" : l.kind === "merge" ? "Claude merged pencil" : l.kind)}${verbs ? ` · ${esc(verbs)}` : ""}${l.words ? ` · ${plural(l.words, "paragraph")} of your words` : ""}</span></button></li>`);
    }
    html.push("</ol>");
    const wrap = el("div", "tg-wrap");
    wrap.innerHTML = html.join("");
    root.append(wrap);
    for (const b of wrap.querySelectorAll("[data-f]")) b.addEventListener("click", () => { state.filter = b.dataset.f; remember("together-filter", state.filter); renderTogether(root); });
    for (const b of wrap.querySelectorAll("[data-rec]")) b.addEventListener("click", () => ctx.select(`record:${b.dataset.rec}`));
    for (const b of wrap.querySelectorAll("[data-go-view]")) b.addEventListener("click", () => { const g = b.dataset.goView; if (g === "decisions" || g === "play") ctx.setView(g); else ctx.select(g); });
    wrap.querySelector("#tg-seen")?.addEventListener("click", () => { remember("together-seen", `D${String(t.newest).padStart(3, "0")}`); renderTogether(root); ctx.refreshBar?.(); });
  }

  return { renderWeb, renderEpisodes, renderTogether, state };
}

export { bucketOf };
