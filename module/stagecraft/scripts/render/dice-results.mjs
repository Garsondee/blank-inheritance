/**
 * The result card round a risen roll (design/stagecraft/dice.md §7): how its total came together, what it was rolled against,
 * and whose roll it was. Ingram, 2026-11-29: "what would a sexy elegant UI look like instead?"
 *
 * HTML laid over the stage's picture, not painted into it: its words stay sharp at any size and never under the 14-pixel
 * floor, and the same card serves the 3D stage and the dice over the plain stage.
 *
 * The risen dice are the equation's first terms. Beside them come the modifiers, each a brass lozenge with SF2E's own name for
 * it, then "=" and the total on a medallion; under them all, a brass rule carrying a ribbon with the DC and the degree of
 * success, and the roller's name. Each degree has a look of its own, and a roll with no DC a plain one
 * (core/dice/reckoning.mjs TONES). The pieces come in one after another, left to right, so the order they arrive in tells how
 * the total came together.
 *
 * The dice layer (render/three/dice.mjs) asks how much room a card takes (`room`, in risen dice, so it can centre the whole
 * and keep it clear of other rolls), and says every frame where the roll's risen dice are on screen (`place`).
 */

const SVG = "http://www.w3.org/2000/svg";

/** The degrees of success as the ribbon says them, worst first (SF2E's numbering). */
export const DEGREE_WORDS = Object.freeze(["Critical Failure", "Failure", "Success", "Critical Success"]);

/** How long after its dice rise each piece of a card comes in, one after another (ms): mirrored by the stylesheet. */
export const STEP_MS = 85;

/** The card's two hands, as the stylesheet names them: the dice's numerals, and Foundry's own capitals. */
export const NUMERALS = '700 100px "Stagecraft Dice", "Shippori Mincho", "Zen Old Mincho", Georgia, serif';
export const CAPITALS = '700 100px "Modesto Condensed", "Antonio", "Arial Narrow", sans-serif';

/**
 * How far to move a line of text, in em (down is positive), so that its ink, not its em box, stands in the middle of its
 * line. Every font sets its digits and capitals off the middle of its own em box, by its own design, so a number centred by
 * its box sits a little high or low in what holds it (Ingram, 2026-11-29: "Check for the alignment of numbers to get them
 * centered properly"). Measured, never guessed: `baseline` is where the page lays the baseline, from the line's top, and
 * `inkAscent` and `inkDescent` how far the ink reaches above and below it, all in em of a line one em tall. (The font's own
 * ascent and descent, as a canvas reports them, put the baseline wrong by up to six pixels in a medallion: found in the
 * gallery, 2026-11-29.)
 */
export function inkOffset({ baseline, inkAscent, inkDescent } = {}) {
  if (![baseline, inkAscent, inkDescent].every(Number.isFinite) || baseline <= 0) return 0;
  return 0.5 - (baseline + (inkDescent - inkAscent) / 2);
}

/**
 * How far to move a word sideways, in em (right is positive), so that its ink, not its advance, stands in the middle: a
 * figure 1 has far more room on one side of it than the other. `left` and `right`: how far its ink reaches either side
 * of where it starts; `advance`: how far the next word would start. All in em.
 */
export function inkSideways({ left, right, advance } = {}) {
  if (![left, right, advance].every(Number.isFinite)) return 0;
  return advance / 2 - (right - left) / 2;
}

/** Where the page lays a font's baseline in a line one em tall, from its top, in em (0.8 if it cannot be read). */
function baselineOf(root, font) {
  try {
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font:${font};line-height:1;`;
    probe.textContent = "0";
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;";
    probe.append(mark);
    root.append(probe);
    const box = probe.getBoundingClientRect();
    const at = (mark.getBoundingClientRect().bottom - box.top) / box.height;
    probe.remove();
    return Number.isFinite(at) && at > 0 ? at : 0.8;
  } catch {
    return 0.8;
  }
}

/** A font's ink offset (inkOffset) for `sample`: the baseline as the page lays it out, the ink as a canvas finds it. */
function measuredOffset(root, font, sample) {
  try {
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font:${font};line-height:1;`;
    probe.textContent = sample;
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;";
    probe.append(mark);
    root.append(probe);
    const box = probe.getBoundingClientRect();
    const baseline = (mark.getBoundingClientRect().bottom - box.top) / box.height;
    probe.remove();
    const c = document.createElement("canvas").getContext("2d");
    c.font = font;
    const m = c.measureText(sample);
    return inkOffset({ baseline, inkAscent: m.actualBoundingBoxAscent / 100, inkDescent: m.actualBoundingBoxDescent / 100 });
  } catch {
    return 0;
  }
}

/**
 * How far one number must move, in em, to stand centred by its own ink: { x, y }. Each number by its own glyphs, since a
 * lone 3 or a "?" reaches up and down differently from the digits all together (found in the gallery, 2026-11-29: two pixels
 * high in a chip). `baseline`: where the page lays the numerals' baseline (baselineOf).
 */
function inkOfNumber(text, baseline) {
  try {
    const c = document.createElement("canvas").getContext("2d");
    c.font = NUMERALS;
    c.textAlign = "left";
    const m = c.measureText(text);
    return {
      x: inkSideways({ left: m.actualBoundingBoxLeft / 100, right: m.actualBoundingBoxRight / 100, advance: m.width / 100 }),
      y: inkOffset({ baseline, inkAscent: m.actualBoundingBoxAscent / 100, inkDescent: m.actualBoundingBoxDescent / 100 })
    };
  } catch {
    return { x: 0, y: 0 };
  }
}

export class DiceResults {
  /** `element`: the stage's own element, which the picture fills. */
  constructor(element) {
    this.root = document.createElement("div");
    this.root.className = "stagecraft-dice-results";
    element.append(this.root);
    this.rolls = new Map();
    this.w = 1;
    this.h = 1;
  }

  /** Read the layer's size, once a frame and before any card is placed (a read after a write lays the page out again). */
  begin() {
    this.w = this.root.clientWidth || this.w;
    this.h = this.root.clientHeight || this.h;
  }

  /** A card for roll `id`, from core/dice/reckoning.mjs#reckoningOf. Hidden until it is first placed. */
  add(id, model) {
    this.remove(id);
    // the fonts are in by the first card (foundry/dice.mjs loads them before any throw): their ink is measured once
    if (!this.centred) {
      this.centred = true;
      this.numBase = baselineOf(this.root, NUMERALS);
      this.root.style.setProperty("--sc-num-shift", `${measuredOffset(this.root, NUMERALS, "0123456789").toFixed(4)}em`);
      this.root.style.setProperty("--sc-cap-shift", `${measuredOffset(this.root, CAPITALS, "HXEMNOSZ0123456789").toFixed(4)}em`);
    }
    const el = cardOf(model, { ink: (text) => inkOfNumber(text, this.numBase) });
    el.style.setProperty("--die", "100px");
    el.style.visibility = "hidden";
    this.root.append(el);
    // its room, in risen dice: measured once with a die of 100 px, since every size in the card follows the die's
    const beside = el.querySelector(".sc-eq")?.offsetWidth ?? 0;
    const ribbon = el.querySelector(".sc-ribbon, .sc-stud")?.offsetWidth ?? 0;
    const who = el.querySelector(".sc-who")?.offsetWidth ?? 0;
    // under: the ribbon (or the stud) with the rule's ends and their room either side, or the name, whichever is wider
    const room = { beside: beside / 100, under: Math.max(ribbon + 136, who) / 100 };
    el.style.setProperty("--beside", room.beside.toFixed(3));
    this.rolls.set(id, { el, model, room, die: 0, up: false });
  }

  has(id) { return this.rolls.has(id); }

  /** How much room roll `id`'s card takes, in risen dice: `beside` its dice, and `under` them (the ribbon and the name). */
  room(id) { return this.rolls.get(id)?.room ?? null; }

  /**
   * Put roll `id`'s card round its risen dice. `x0..x1`, `y0..y1`: where the dice are, in the picture's own -1..1 (x to the
   * right, y up); `die`: how tall one risen die stands, in the same units; `up`: they have risen, so the card comes in;
   * `fade`: 1, then down to 0 as the roll goes.
   */
  place(id, { x0, x1, y0, y1, die, up = true, fade = 1 }) {
    const r = this.rolls.get(id);
    if (!r) return;
    const left = ((x0 + 1) / 2) * this.w;
    const right = ((x1 + 1) / 2) * this.w;
    const top = ((1 - y1) / 2) * this.h;
    const bottom = ((1 - y0) / 2) * this.h;
    const px = Math.max(24, (die / 2) * this.h);
    const s = r.el.style;
    if (Math.abs(px - r.die) > 0.5) { r.die = px; s.setProperty("--die", `${px.toFixed(1)}px`); }
    s.setProperty("--bw", `${Math.max(0, right - left).toFixed(1)}px`);
    s.setProperty("--bh", `${Math.max(0, bottom - top).toFixed(1)}px`);
    s.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    s.opacity = String(Math.max(0, Math.min(1, fade)));
    if (s.visibility) s.visibility = "";
    if (up && !r.up) { r.up = true; r.el.classList.add("is-up"); }
  }

  remove(id) {
    const r = this.rolls.get(id);
    if (!r) return;
    r.el.remove();
    this.rolls.delete(id);
  }

  clear() { for (const id of [...this.rolls.keys()]) this.remove(id); }

  dispose() {
    this.clear();
    this.root.remove();
  }
}

/* ------------------------------------------------------------------ the card */

function el(tag, cls, text = null, i = null) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== null) e.textContent = text;
  if (i !== null) e.style.setProperty("--i", String(i));
  return e;
}

function svg(cls, viewBox) {
  const s = document.createElementNS(SVG, "svg");
  s.setAttribute("class", cls);
  s.setAttribute("viewBox", viewBox);
  s.setAttribute("aria-hidden", "true");
  return s;
}

function shape(tag, attrs) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/**
 * The card's elements, from a reckoning (core/dice/reckoning.mjs). `ink(text)` says how far a number must move, in em, to
 * stand centred by its own ink ({ x, y }: inkOfNumber); without it, numbers stand by the numerals' shared shift.
 */
export function cardOf(m, { ink = null } = {}) {
  const number = (cls, text) => {
    const n = el("span", cls, text);
    const at = ink?.(String(text));
    if (at) { n.style.setProperty("--ink-x", `${at.x.toFixed(4)}em`); n.style.setProperty("--ink-y", `${at.y.toFixed(4)}em`); }
    return n;
  };
  // a natural 20 or 1 has a look of its own on top of its degree's (sc-nat-20, sc-nat-1)
  const card = el("div", `sc-roll sc-tone-${m.tone ?? "neutral"}${m.natural === 20 || m.natural === 1 ? ` sc-nat-${m.natural}` : ""}`);
  if (m.who?.colour) card.style.setProperty("--who", m.who.colour);
  let i = 0;
  // beside the dice: + 7 ATHLETICS − 2 FRIGHTENED = (18)
  const eq = el("div", "sc-eq");
  for (const t of m.terms ?? []) {
    eq.append(sign(t.sign === "−" ? "minus" : "plus", i++));
    const piece = el("span", "sc-piece", null, i++);
    const chip = el("span", "sc-chip");
    chip.append(number("sc-chip-v", t.value));
    if (t.label) chip.append(el("span", "sc-chip-l", t.label));
    piece.append(chip);
    eq.append(piece);
  }
  if (m.total !== null && m.total !== undefined) {
    eq.append(sign("is", i++));
    eq.append(medalOf(m, i++, number));
  }
  card.append(eq);
  // under them all: the rule with the DC and the degree on its ribbon, then whose roll it was
  const under = el("div", "sc-under");
  const verdict = el("div", "sc-verdict", null, i++);
  verdict.append(el("span", "sc-rule sc-rule-l"));
  if (m.dc !== null && m.dc !== undefined || m.degree !== null && m.degree !== undefined) {
    const ribbon = el("span", "sc-ribbon");
    if (m.dc !== null && m.dc !== undefined) ribbon.append(el("span", "sc-dc", `DC ${m.dc}`));
    if (m.degree !== null && m.degree !== undefined) ribbon.append(el("span", "sc-degree", DEGREE_WORDS[m.degree] ?? ""));
    verdict.append(ribbon);
  } else verdict.append(el("span", "sc-stud"));
  verdict.append(el("span", "sc-rule sc-rule-r"));
  under.append(verdict);
  if (m.who?.name) {
    const who = el("div", "sc-who", null, i++);
    who.append(el("span", "sc-who-name", m.who.name));
    under.append(who);
  }
  card.append(under);
  card.style.setProperty("--n", String(i));
  return card;
}

/** A sign between the pieces: brass bars, so a plus, a minus and an equals all weigh the same (a font's minus was a thin dash). */
function sign(kind, i) {
  const s = el("span", `sc-op sc-op-${kind}`, null, i);
  s.setAttribute("aria-label", kind === "minus" ? "minus" : kind === "plus" ? "plus" : "equals");
  return s;
}

/**
 * The total on its medallion, dressed for its degree, and for a natural 20 or 1 on top of that (Ingram, 2026-11-29: "give
 * the natural 1 and the natural 20 roll some special love ... NAT 1 and NAT 20 are special in addition to being crit success
 * or fail"). A natural 20: a burst of gold behind the medallion, a ring of light thrown out as it lands, more glints, and a
 * plaque over it. A natural 1: brass chips break from the rim and fall, a puff of dust, the medallion sags askew, and its
 * plaque hangs crooked. A critical failure is no longer cracked ("The cracked result circle doesn't look great"): its ring
 * goes to tarnished iron and it lands heavily.
 */
function medalOf(m, i, number) {
  const medal = el("span", "sc-medal", null, i);
  const nat = m.natural === 20 || m.natural === 1 ? m.natural : null;
  if (nat === 20) medal.append(el("span", "sc-burst"), el("span", "sc-shock"));
  if (m.tone === "critical-success" || nat === 20) medal.append(el("span", "sc-rays"));
  if (m.tone === "critical-success") medal.append(laurel("sc-laurel sc-laurel-l"), laurel("sc-laurel sc-laurel-r"));
  if (m.tone === "critical-success" || nat === 20) for (let k = 0; k < (nat === 20 ? 5 : 3); k++) medal.append(sparkle(k));
  if (nat === 1) {
    medal.append(el("span", "sc-dust"));
    for (let k = 0; k < 4; k++) medal.append(shard(k));
  }
  const face = el("span", "sc-medal-face");
  const disc = el("span", "sc-medal-disc");
  disc.append(number("sc-medal-v", m.total));
  face.append(disc);
  medal.append(face);
  if (nat) {
    const plaque = el("span", "sc-nat");
    plaque.append(el("span", "sc-nat-word", "Natural"), el("span", "sc-nat-n", String(nat)));
    medal.append(plaque);
  }
  return medal;
}

/** A chip of brass broken from a natural 1's rim, falling: four, each its own shape, place and fall. */
function shard(k) {
  const s = svg(`sc-shard sc-shard-${k}`, "0 0 20 20");
  const d = ["M2 3 L17 1 L13 12 L5 15 Z", "M1 6 L12 2 L18 9 L8 17 Z", "M4 1 L16 6 L11 18 L2 11 Z", "M3 4 L19 5 L14 15 Z"][k % 4];
  s.append(shape("path", { d }));
  return s;
}

/** A sprig of laurel curling up one side of the medallion: leaves along a curve, each turned along it. */
function laurel(cls) {
  const s = svg(cls, "0 0 40 100");
  const p0 = [31, 97];
  const p1 = [3, 62];
  const p2 = [24, 5];
  const at = (t) => [0, 1].map((k) => (1 - t) ** 2 * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k]);
  const dir = (t) => [0, 1].map((k) => 2 * (1 - t) * (p1[k] - p0[k]) + 2 * t * (p2[k] - p1[k]));
  s.append(shape("path", { d: `M${p0} Q${p1} ${p2}`, class: "sc-laurel-stem" }));
  for (let n = 0; n < 7; n++) {
    const t = 0.12 + n * 0.125;
    const [x, y] = at(t);
    const [dx, dy] = dir(t);
    const a = (Math.atan2(dy, dx) * 180) / Math.PI;
    const size = 1 - n * 0.06;
    // a leaf each side of the stem, the outer a little larger, both leaning up the stem
    s.append(shape("ellipse", { cx: 0, cy: -7.6 * size, rx: 3.7 * size, ry: 8.2 * size, class: "sc-leaf", transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(a + 90 - 38).toFixed(1)})` }));
    if (n < 6) s.append(shape("ellipse", { cx: 0, cy: -6 * size, rx: 3.1 * size, ry: 6.9 * size, class: "sc-leaf sc-leaf-in", transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(a + 90 + 40).toFixed(1)})` }));
  }
  s.append(shape("circle", { cx: p2[0], cy: p2[1] - 1, r: 2.4, class: "sc-leaf" }));
  return s;
}

/** A four-pointed glint, for a critical success. */
function sparkle(k) {
  const s = svg(`sc-spark sc-spark-${k}`, "-10 -10 20 20");
  s.append(shape("path", { d: "M0,-10 C0.9,-2.2 2.2,-0.9 10,0 C2.2,0.9 0.9,2.2 0,10 C-0.9,2.2 -2.2,0.9 -10,0 C-2.2,-0.9 -0.9,-2.2 0,-10Z" }));
  return s;
}
