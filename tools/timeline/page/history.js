// History (Ingram, 2026-10-31, D107 to D109): the lore before Episode 0 on one line. Public knowledge flies off above the line,
// what few or nobody know below it; every event has its year. The line keeps order, not scale: places stand evenly apart, and
// where many years pass between two of them the line breaks, labelled with how long. History fits the window's height (the
// notes spread sideways if they must), each note is as tall as its words, and the header and the two side labels never scroll
// away. Zoom into a section (a click on its band, its button, or the wheel over the line) to see it alone, spread wider. A
// crowded moment folds into one note that opens on a click. Nothing here can be changed by the players: the Timeline view holds
// Episode 0 onwards. All the arithmetic is core/timeline-history.mjs.
import {
  historyEvents, layoutHistory, bundleHistory, orderScale, placeHistory, yearsWords, spanWords, yearAt,
  HISTORY_SECTIONS, sectionOf, sectionEvents, historyReach,
} from "./core/timeline-history.mjs";
import { UNIT_DAYS, PRESENT_YEAR } from "./core/timeline-when.mjs";

const NOTE_W = 240;
const MAX_H = 320; // a note grows with its words up to this, then its text is cut short (the whole of it is on hover)
const AXIS_UP = 30; // room above the line for spans
const AXIS_DOWN = 64; // room below it for the years and the sections
const GAP = 12;
const LABEL_H = 24; // the strip at the top and bottom of the stage where the sides' labels stand
const PAD = 60;
const MAX_ZOOM = 8;
const LEAD = 14; // a note hangs from its line this far in from its left edge
const STEP = 28; // the least spacing between two places on the line (notes in the way push a place further)

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const statusClass = (it) => (it.kind === "bundle" ? "bundle" : it.ink ? "ink" : it.status === "open" ? "open" : "pencil");
/** "4879 AR", "4879 to 4882 AR", or the year and the words for a date inside the last year. */
const yearLabel = (it) => (it.when && / AR$/i.test(it.when) ? it.when : `${yearAt(it.at)} AR`);
/** How long a span of time runs, in whole years. */
const spanLength = (it) => { const n = yearAt(it.to - 1) - yearAt(it.from) + 1; return `${n} years`; };
const agoLabel = (it) => it.after || (it.when && !/ AR$/i.test(it.when) ? it.when : it.to - it.from > UNIT_DAYS.year * 1.5 ? spanWords(it.from, it.to) : yearsWords(it.years));
const sectionRange = (s) => `${Number.isFinite(s.from) ? `${s.from} AR` : "The deep past"} to ${s.to >= PRESENT_YEAR ? "Episode 0" : `${s.to} AR`}`;

export function createHistory(ctx) {
  const open = new Set(); // crowded moments opened on the line
  let section = null; // null: the whole of history
  let zoom = 1;
  let first = true;
  let lastScroll = null;
  let focusNow = false; // fade the lore nothing up to Episode Two leans on (D114: the rest is ethereal)

  const setSection = (id, scroll) => { section = id; zoom = 1; first = true; draw(scroll); };

  /** Draw into the main pane. ctx: snap(), tl(), select(id), query() */
  function draw(scroll) {
    lastScroll = scroll;
    const all = historyEvents(ctx.snap(), ctx.tl());
    const sec = section ? HISTORY_SECTIONS.find((s) => s.id === section) : null;
    const events = sec ? sectionEvents(all, sec) : all;
    const keepLeft = first ? null : scroll.querySelector(".hist-scroll")?.scrollLeft ?? null;
    scroll.innerHTML = "";
    // The header and the stage don't scroll: only the line inside the stage scrolls sideways.
    const root = el("div", "hist");
    scroll.append(root);
    root.append(header(all, events, sec, scroll));
    const stage = el("div", "hist-stage");
    const pane = el("div", "hist-scroll");
    stage.append(pane);
    root.append(stage);
    if (!all.length) { pane.append(el("p", "muted", "Nothing in canon is dated before Episode 0 yet.")); return; }

    const q = (ctx.query() || "").trim().toLowerCase();
    const byId = new Map(all.map((e) => [e.id, e]));
    // How far each event reaches into play, up to the end of Episode Two (D114): thin, firm, or later (ethereal).
    const reach = historyReach(ctx.snap(), all);
    const reachOf = (id) => reach.get(id)?.reach || "later";
    if (focusNow) root.classList.add("focus-now");
    const editor = ctx.editing?.() || null;

    // Each note is as tall as its words need (up to a limit): measured once, off screen, at the width it is drawn at.
    const measureBox = el("div", "hist-measure");
    root.append(measureBox);
    const heights = new Map();
    const heightOf = (it) => {
      if (!heights.has(it.id)) { const n = makeNote(it); measureBox.append(n); heights.set(it.id, Math.min(MAX_H, Math.ceil(n.offsetHeight))); n.remove(); }
      return heights.get(it.id);
    };

    // History fits the stage's height: the notes hang above and below the line within it, and the places stand only as far
    // apart as the notes need (placeHistory).
    // The room is the scroller's own height (its scrollbar takes some), less a strip at the top and the bottom for the side labels.
    const room = Math.max(160, pane.clientHeight - AXIS_UP - AXIS_DOWN - 20 - 2 * LABEL_H);
    // A note may grow with its words, but never past what its side can hold (the rest of its words are on hover).
    const cap = Math.max(76, Math.floor(room / 2));
    const fitted = (it) => Math.min(cap, heightOf(it));
    // Which moments fold is decided on an evenly spaced line; then the line and the notes are placed together, the places
    // standing as far apart as the notes need. The height is shared between the sides in the way that keeps the line shortest.
    const base = orderScale(events, { step: 48 });
    const items = bundleHistory(events, { width: base.width, xOf: (d) => base.px(d) / base.width, open });
    const tallest = (side) => Math.max(0, ...items.filter((it) => it.side === side).map(fitted));
    let scale = null;
    for (const share of [0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]) {
      const pub = Math.max(tallest("public"), Math.round(room * share)), sec = room - pub;
      if (sec < tallest("secret")) continue;
      const s = placeHistory(items, { room: { public: pub, secret: sec }, noteWidth: NOTE_W, gap: GAP, lead: LEAD, heightOf: fitted, step: STEP * zoom });
      if (!scale || s.width < scale.width) scale = s;
    }
    scale ??= placeHistory(items, { room: { public: room / 2, secret: room / 2 }, noteWidth: NOTE_W, gap: GAP, lead: LEAD, heightOf: fitted, step: STEP * zoom });
    const { rows, extent } = scale;
    measureBox.remove();
    const width = Math.max(scale.width, 1);
    const xOf = (d) => PAD + scale.px(d);
    const spare = Math.max(0, room - extent.public - extent.secret);
    const lineY = LABEL_H + extent.public + AXIS_UP + 10 + spare / 2;
    const height = lineY + AXIS_DOWN + extent.secret + 10 + LABEL_H;

    const canvas = el("div", "hist-canvas");
    canvas.style.width = `${Math.max(width + 2 * PAD + NOTE_W, pane.clientWidth)}px`;
    canvas.style.height = `${height}px`;
    const back = el("div", "hist-back"); // lines, bands and dots, always under the notes
    const front = el("div", "hist-front");
    canvas.append(back, front);
    pane.append(canvas);

    // The two sides' labels stand at the stage's left edge, clear of the line, and never scroll away.
    const label = (cls, text, top) => { const s = el("div", `hist-side ${cls}`, text); s.style.top = `${top}px`; stage.append(s); };
    label("pub", "↑ Public: what the world knows", 6);
    label("sec", "↓ Secret: what few or nobody know", height - 26);

    const line = el("div", "hist-line");
    line.style.top = `${lineY}px`; line.style.left = `${PAD - 20}px`; line.style.width = `${width + 40}px`;
    back.append(line);

    // A break in the line where many years pass between two places on it, labelled with how long.
    for (const b of scale.breaks) {
      const brk = el("div", "hist-break");
      brk.style.left = `${PAD + b.x1}px`; brk.style.width = `${b.x2 - b.x1}px`; brk.style.top = `${lineY - 11}px`;
      brk.innerHTML = "<span></span>";
      brk.querySelector("span").textContent = `${b.years.toLocaleString("en-GB")} years`;
      brk.title = `${b.years.toLocaleString("en-GB")} years pass between ${b.from} AR and ${b.to} AR with nothing on the line`;
      back.append(brk);
    }
    // The year at each place, where there is room to write it.
    let lastTick = -Infinity, lastYear = null;
    for (const k of scale.knots) {
      const x = xOf(k.days);
      if (x - lastTick < 64 || k.year === lastYear) continue;
      lastTick = x; lastYear = k.year;
      const tick = el("div", "hist-tick", `${k.year} AR`);
      tick.style.left = `${x}px`; tick.style.top = `${lineY + 10}px`;
      back.append(tick);
    }
    // The sections as bands under the line: on the whole of history, a click zooms into one.
    if (!sec) {
      let lastBand = -Infinity;
      for (const s of HISTORY_SECTIONS) {
        const mine = all.filter((e) => sectionOf(e) === s);
        if (!mine.length) continue;
        // Bands stand side by side: one begins where the last ended, even where a span reaches back into the one before.
        const x1 = Math.max(lastBand + 4, xOf(Math.min(...mine.map((e) => e.anchor ?? e.at))) - 16);
        const x2 = Math.max(x1 + 40, xOf(Math.max(...mine.map((e) => e.anchor ?? e.at))) + 16);
        lastBand = x2;
        const band = el("button", "hist-band", s.label);
        band.style.left = `${x1}px`; band.style.width = `${Math.max(40, x2 - x1)}px`; band.style.top = `${lineY + 32}px`;
        band.title = `Zoom into ${s.label} (${sectionRange(s)})`;
        band.addEventListener("click", () => setSection(s.id, scroll));
        back.append(band);
      }
    }
    if (!sec || sec.to >= PRESENT_YEAR) {
      const end = el("div", "hist-end", "Episode 0 · 4921 AR");
      end.style.left = `${PAD + width + 26}px`; end.style.top = `${lineY - 9}px`;
      end.title = "Induction: the Timeline view starts here";
      back.append(end);
    }

    for (const it of items) {
      const { d, h } = rows.get(it.id);
      const at = xOf(it.anchor ?? it.at);
      const up = it.side === "public";
      const top = up ? lineY - AXIS_UP - d - h : lineY + AXIS_DOWN + d;
      const parts = []; // what lights up with the note
      // A region of time is a bracket along the line, from its start to its end, and its note hangs from the start;
      // a moment is a dot on the line.
      if (it.region) {
        const a = xOf(it.from), b = xOf(it.to);
        const br = el("div", `hist-bracket ${it.side}`);
        br.style.left = `${a}px`; br.style.width = `${Math.max(6, b - a)}px`; br.style.top = `${up ? lineY - 14 : lineY + 6}px`;
        br.title = `${yearLabel(it)}: a span of ${spanLength(it)}`;
        back.append(br); parts.push(br);
      } else {
        const dot = el("div", `hist-dot ${it.side} ${statusClass(it)}`);
        dot.style.left = `${at}px`; dot.style.top = `${lineY}px`;
        back.append(dot); parts.push(dot);
      }
      const stem = el("div", `hist-stem ${it.side}${it.region ? " region" : ""}`);
      const stemTop = up ? top + h : (it.region ? lineY + 14 : lineY);
      const stemEnd = up ? (it.region ? lineY - 14 : lineY) : top;
      stem.style.left = `${at}px`; stem.style.top = `${stemTop}px`; stem.style.height = `${Math.max(0, stemEnd - stemTop)}px`;
      back.append(stem); parts.push(stem);

      const note = makeNote(it);
      note.style.left = `${at - LEAD}px`; note.style.top = `${top}px`; note.style.height = `${h}px`;
      if (it.kind === "bundle") {
        if (q && !it.members.some((m) => `${byId.get(m)?.text} ${byId.get(m)?.entityTitle}`.toLowerCase().includes(q))) note.classList.add("dim");
        note.addEventListener("click", () => { open.add(it.id); draw(scroll); });
      } else {
        if (q && !`${it.text} ${it.entityTitle}`.toLowerCase().includes(q)) note.classList.add("dim");
        note.addEventListener("click", () => ctx.select(it.id));
      }
      // Pointing at a note lights its line and its place on the timeline, and quietens the rest.
      note.addEventListener("mouseenter", () => { canvas.classList.add("focus"); for (const p of parts) p.classList.add("hot"); });
      note.addEventListener("mouseleave", () => { canvas.classList.remove("focus"); for (const p of parts) p.classList.remove("hot"); });
      front.append(note);
    }

    /** A note as drawn and as measured: its year (a dot for a moment, an arrow for a span), who it is about, and its words. */
    function makeNote(it) {
      // A crowded moment reaches as far as its furthest-reaching entry: thin if any is thin.
      const r = it.kind === "bundle" ? (["thin", "firm"].find((k) => it.members.some((m) => reachOf(m) === k)) || "later") : reachOf(it.id);
      const note = el("button", `hist-note ${it.side} ${statusClass(it)}${it.region ? " region" : " moment"} reach-${r}`);
      note.dataset.id = it.kind === "bundle" ? `cluster:${it.members.map((m) => m.slice(6)).join(",")}` : it.id;
      note.style.width = `${NOTE_W}px`;
      note.innerHTML = `<span class="hn-when"><em></em><b></b> <i></i></span><span class="hn-who"></span><span class="hn-text"></span>`;
      note.querySelector(".hn-when em").textContent = it.region ? "⟷" : "●";
      note.querySelector(".hn-when em").title = it.region ? "A span of time" : "A moment";
      note.querySelector(".hn-when b").textContent = it.region ? yearLabel(it).replace(" to ", "–") : yearLabel(it);
      note.querySelector(".hn-when i").textContent = it.region ? `${spanLength(it)}, ${agoLabel(it)}` : agoLabel(it);
      if (it.kind === "bundle") {
        // Each entry in its own words, under whom it is about (said once for a run of entries about the same one).
        note.querySelector(".hn-who").textContent = `${it.members.length} events here · click to spread out`;
        const text = note.querySelector(".hn-text");
        let lastWho = null;
        for (const en of it.entries) {
          const row = el("span", `hn-entry reach-${reachOf(en.id)}`);
          if (en.who !== lastWho) row.append(el("b", null, en.who));
          lastWho = en.who;
          const words = el("span", null, en.text + (en.ink ? "" : en.status === "open" ? " (open)" : " (pencil)"));
          row.append(words);
          editKey(row, en.ref, en.text, words);
          text.append(row);
        }
        note.title = it.entries.map((en) => `${en.who}: ${en.text}\n(${reach.get(en.id)?.why || ""})`).join("\n\n");
      } else {
        const who = note.querySelector(".hn-who");
        who.textContent = it.entityTitle + (it.ink ? "" : it.status === "open" ? " · open" : " · pencil") + (r === "thin" ? " · thin" : "");
        note.querySelector(".hn-text").textContent = it.text;
        editKey(who, it.ref, it.text, note.querySelector(".hn-text"));
        note.title = `${it.text}\n\n${reach.get(it.id)?.why || ""}`;
      }
      return note;
    }

    /**
     * The ✎ key that fixes an entry's words where it stands (only on the live page served from this PC, which can save).
     * It is a span, not a button, because the note itself is a button; it opens a box over the words.
     */
    function editKey(host, ref, text, words) {
      if (!editor || !editor.items().get(ref)) return;
      const key = el("span", "hn-edit", "✎");
      key.setAttribute("role", "button");
      key.tabIndex = 0;
      key.title = "Fix these words here";
      const go = (e) => { e.preventDefault(); e.stopPropagation(); openEditor(ref, words); };
      key.addEventListener("click", go);
      key.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(e); });
      host.append(key);
    }

    /** A small box over the note: the words in a text area, Save (or Ctrl+Enter) and Cancel (or Escape). */
    function openEditor(ref, words) {
      root.querySelector(".hist-edit")?.remove();
      const entry = editor.items().get(ref);
      if (!entry) return;
      const noteEl = words.closest(".hist-note");
      const box = editor.watch(el("div", "hist-edit"));
      const r0 = noteEl.getBoundingClientRect(), base = root.getBoundingClientRect();
      box.style.left = `${Math.max(8, Math.min(r0.left - base.left, base.width - 420))}px`;
      box.style.top = `${Math.max(8, r0.top - base.top)}px`;
      const area = el("textarea");
      area.value = entry.item.text;
      area.rows = Math.min(14, Math.max(4, Math.ceil(entry.item.text.length / 52)));
      const ink = editor.isInk(entry.item.status);
      box.append(el("div", "he-head", `${ref}${ink ? " · ink: these are settled words" : ""}`), area);
      const row = el("div", "he-row");
      const save = el("button", "btn primary", "Save");
      const cancel = el("button", "btn", "Cancel");
      row.append(save, cancel);
      box.append(row, el("div", "ed-msg"));
      box.querySelector(".ed-msg").hidden = true;
      const close = () => { editor.forget(); box.remove(); };
      const commit = async () => {
        const ops = editor.editOps(entry, { text: area.value });
        if (!ops.length) { close(); return; }
        save.disabled = true;
        const out = await editor.run(box, ops, `edited ${ref} on History`);
        save.disabled = false;
        if (out.ok) close();
      };
      save.addEventListener("click", commit);
      cancel.addEventListener("click", close);
      area.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.stopPropagation(); close(); }
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commit(); }
      });
      root.append(box);
      area.focus();
    }

    // Zoom: the wheel over the line (or anywhere with Ctrl, or a trackpad pinch). On the whole of history it zooms into the
    // section under the pointer; inside a section it spreads the places further apart, and zooming out past 1 goes back out.
    canvas.addEventListener("wheel", (e) => {
      const r = canvas.getBoundingClientRect();
      const nearLine = Math.abs(e.clientY - r.top - lineY) < 90;
      if (!(e.ctrlKey || nearLine)) return;
      e.preventDefault();
      e.stopPropagation();
      const inward = e.deltaY < 0;
      if (!sec) {
        if (!inward) return;
        const px = e.clientX - r.left;
        const nearest = all.reduce((best, ev) => (Math.abs(xOf(ev.anchor ?? ev.at) - px) < Math.abs(xOf(best.anchor ?? best.at) - px) ? ev : best), all[0]);
        setSection(sectionOf(nearest).id, scroll);
        return;
      }
      const next = inward ? Math.min(MAX_ZOOM, zoom * 1.25) : zoom / 1.25;
      if (next < 1) { if (zoom <= 1) setSection(null, scroll); else { zoom = 1; draw(scroll); } return; }
      zoom = next;
      draw(scroll);
    }, { passive: false });

    if (keepLeft !== null) pane.scrollLeft = keepLeft;
    if (first) {
      first = false;
      requestAnimationFrame(() => { pane.scrollLeft = sec ? 0 : pane.scrollWidth; });
    }
  }

  function header(all, events, sec, scroll) {
    const head = el("div", "hist-head");
    const pub = events.filter((e) => e.side === "public").length;
    head.innerHTML = `<h2></h2><p></p>`;
    head.querySelector("h2").textContent = sec ? `History · ${sec.label}` : "History";
    head.querySelector("p").innerHTML = `The lore before Episode 0, which the players cannot change: <b>above the line</b> what the world knows (${pub}), `
      + `<b>below</b> what few or nobody know (${events.length - pub}). ● a moment, ⟷ a span of time; the line keeps order, not scale, and breaks where long years pass; `
      + `a note with a count opens on a click. ${sec ? "Turn the wheel over the line to spread it; out past the start goes back." : "Click a section, or turn the wheel over the line, to zoom in."}`;
    head.querySelector("p").title = head.querySelector("p").textContent;
    const bar = el("div", "hist-bar");
    const btn = (text, title, fn, on = false) => { const b = el("button", `chipbtn${on ? " on" : ""}`, text); b.title = title; b.addEventListener("click", fn); bar.append(b); return b; };
    // What Episodes 0 to Two lean on (D114): thin spots first, then the rest of what they use; the remainder is ethereal.
    const reach = historyReach(ctx.snap(), events);
    const count = (k) => [...reach.values()].filter((v) => v.reach === k).length;
    const thin = count("thin"), firm = count("firm");
    btn(`Up to Episode Two · ${thin} thin, ${firm} firm`, `Fade the lore nothing up to the end of Episode Two leans on (everything after Episode Two is ethereal, D114).\nThin (amber ring): Episodes 0 to Two tell it, or it stands behind someone or somewhere on stage, and it is still pencil.\nFirm: the same, and ink.`, () => { focusNow = !focusNow; draw(scroll); }, focusNow);
    btn("All history", "The whole of history, in order", () => setSection(null, scroll), !sec);
    for (const s of HISTORY_SECTIONS) {
      const n = all.filter((e) => sectionOf(e) === s).length;
      if (n) btn(`${s.label} · ${n}`, sectionRange(s), () => setSection(s.id, scroll), sec?.id === s.id);
    }
    if (sec) {
      btn("−", "Closer together", () => { if (zoom <= 1) setSection(null, scroll); else { zoom = Math.max(1, zoom / 1.5); draw(scroll); } });
      btn("+", "Further apart", () => { zoom = Math.min(MAX_ZOOM, zoom * 1.5); draw(scroll); });
    }
    if (open.size) btn("Fold the opened moments", "Fold crowded moments back into one note", () => { open.clear(); draw(scroll); });
    head.append(bar);
    return head;
  }

  return { draw, redraw: () => lastScroll && draw(lastScroll) };
}
