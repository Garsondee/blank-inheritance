/**
 * Foundry's rolls as dice to throw, and who may see them. Pure (dice.md §1, §3).
 *
 * `diceOf` reads a roll as Foundry serialises it (`Roll#toJSON()`, which is also what a chat message keeps in `rolls`):
 * every die term, however deeply nested (a pool, a parenthetical, a system's own damage instance), with its results. A
 * die term is anything with a number of `faces` and a list of `results`; a coin or a fate die is left for the plate. A
 * result Foundry dropped (kept the higher of two, rerolled) is thrown too, marked `kept: false`.
 *
 * `sightOf` answers, for one screen, how a roll's dice look there (dice.md §3, Ingram's answer 2): solid and read,
 * ethereal (sent to the GM) and read or not, or not at all. Its facts come from the message and the users; whether the
 * number may be read is Foundry's own `isContentVisible`, handed in.
 */

const THROWN = new Set([4, 6, 8, 10, 12, 20, 100]);

/** Every die term in a roll's JSON, depth first, in the order Foundry wrote them. */
export function dieTerms(roll, out = []) {
  if (!roll || typeof roll !== "object") return out;
  if (Array.isArray(roll)) { for (const r of roll) dieTerms(r, out); return out; }
  if (typeof roll === "string") return out;
  const cls = roll.class ?? "";
  if (Number.isFinite(roll.faces) && Array.isArray(roll.results) && !/Coin|Fate/i.test(cls)) { out.push(roll); return out; }
  for (const key of ["terms", "rolls", "operands", "term", "roll", "dice"]) if (key in roll) dieTerms(roll[key], out);
  return out;
}

/**
 * The dice of some rolls (each a Roll's JSON, or its JSON string, as `ChatMessage#rolls` serialises it), ready to throw:
 * `{ dice: [{ shape, label, faces, result, kept, show, roll }], other: [{ faces, result }] }`.
 * `label` is the number that must come up in solids.mjs's numbering; `show` is the text the face carries.
 * A d100 is two d10s, a tens die and a units die. A die with faces Stagecraft cannot throw goes to `other`.
 */
export function diceOf(rolls) {
  const dice = [];
  const other = [];
  (rolls ?? []).forEach((raw, roll) => {
    const json = typeof raw === "string" ? JSON.parse(raw) : raw;
    for (const term of dieTerms(json)) {
      const faces = term.faces;
      for (const r of term.results) {
        if (!Number.isFinite(r?.result)) continue;
        const kept = r.active !== false && !r.discarded;
        if (!THROWN.has(faces)) { other.push({ faces, result: r.result, kept }); continue; }
        if (faces === 100) {
          const v = r.result % 100;                         // 100 reads as 00 and 0
          const tens = Math.floor(v / 10);
          const units = v % 10;
          dice.push({ shape: "d10", face: "tens", label: tens + 1, faces, result: r.result, kept, show: tens === 0 ? "00" : `${tens}0`, roll });
          dice.push({ shape: "d10", face: "units", label: units + 1, faces, result: r.result, kept, show: String(units), roll });
          continue;
        }
        dice.push({ shape: `d${faces}`, face: "plain", label: r.result, faces, result: r.result, kept, show: String(r.result), roll });
      }
    }
  });
  return { dice, other };
}

/** The natural result of a roll's first d20, if it has one (for the glint, dice.md §7.2). */
export function naturalOf(rolls) {
  const json = rolls?.[0] ? (typeof rolls[0] === "string" ? JSON.parse(rolls[0]) : rolls[0]) : null;
  const d20 = dieTerms(json).find((t) => t.faces === 20);
  const kept = d20?.results?.find((r) => r.active !== false && !r.discarded);
  return kept?.result ?? null;
}

/**
 * How a roll looks on one screen.
 *
 * @param m   { author, authorIsGM, whisper: [userId], blind, gmIds: [userId], viewer, viewerIsGM, readable }
 *            `readable` is Foundry's own `message.isContentVisible` on that screen
 * @returns   { look: "solid" | "ethereal" | "none", read: boolean }
 */
export function sightOf({ author, authorIsGM, whisper = [], blind = false, gmIds = [], viewer, viewerIsGM, readable }) {
  if (!whisper.length && !blind) return { look: "solid", read: true };
  const party = viewer === author || whisper.includes(viewer) || (viewerIsGM && (blind || whisper.some((id) => gmIds.includes(id))));
  if (authorIsGM) return party ? { look: "solid", read: !!readable } : { look: "none", read: false };
  const toGM = blind || whisper.some((id) => gmIds.includes(id));
  if (toGM) return { look: "ethereal", read: !!readable };          // everyone sees a roll went to the GM
  return party ? { look: "solid", read: !!readable } : { look: "none", read: false };
}

/* ------------------------------------------------------------------ how the total was reached */

/** SF2E's (and PF2E's) degrees of success, worst first: the number `roll.options.degreeOfSuccess` gives. */
export const DEGREES = Object.freeze(["critical failure", "failure", "success", "critical success"]);
const OUTCOME = Object.freeze({ criticalFailure: 0, failure: 1, success: 2, criticalSuccess: 3 });

/**
 * How a roll's total was reached, and what it was rolled against, for one screen (Ingram, 2026-11-29: "the more information
 * about how we reached the end result of the roll the better it will make sense to players … the degrees of success when
 * rolling against a DC too"). Returns `{ parts: [{ label, value }], dc, degree }`:
 *   - parts: the die's own number first, then each modifier that counts, by its name (an SF2E check: its enabled, non-zero
 *     modifiers, as its own chat card lists them; any other roll: its dice and numbers, from its terms);
 *   - dc: the number it was rolled against, or null; degree: 0 to 3 (DEGREES), or null.
 * What a player sees follows SF2E's own table settings (`metagame`): the breakdown when the roll's own `showBreakdown`
 * allows it, the DC when the table shows check DCs, the degree when it shows check outcomes. The GM sees everything.
 */
export function storyOf({ roll, flags = {}, viewerIsGM = false, metagame = {} } = {}) {
  const r = typeof roll === "string" ? JSON.parse(roll) : roll;
  const empty = { parts: [], dc: null, degree: null };
  if (!r || typeof r !== "object") return empty;
  const system = flags?.sf2e ?? flags?.pf2e ?? null;
  const context = system?.context ?? {};
  const dieSum = (d) => (d.results ?? []).filter((x) => x.active !== false && !x.discarded).reduce((n, x) => n + (Number(x.result) || 0), 0);
  let parts = [];
  if (Array.isArray(system?.modifiers) && /Check/.test(r.class ?? "")) {
    const die = dieTerms(r)[0];
    if (die) parts.push({ label: `d${die.faces}`, value: dieSum(die) });
    for (const m of system.modifiers) if (m && m.enabled !== false && Number(m.modifier)) parts.push({ label: String(m.label ?? ""), value: Number(m.modifier) });
    const named = parts.slice(1).reduce((n, p) => n + p.value, 0);
    const rest = Number(r.options?.totalModifier ?? named) - named;
    if (rest) parts.push({ label: "", value: rest });
  } else {
    // any other roll, nested as SF2E nests it: a chat "/roll 2d6 + 3" becomes a damage roll, its dice and numbers inside an
    // instance pool, its instances, their groupings and arithmetic expressions (found in the rig, 2026-11-29)
    const walk = (t, sign) => {
      if (!t || typeof t !== "object") return;
      if (Array.isArray(t)) {
        let s = sign;
        for (const x of t) {
          if (x?.class === "OperatorTerm") { s = x.operator === "-" ? -sign : sign; continue; }
          walk(x, s);
          s = sign;
        }
        return;
      }
      if (Number.isFinite(t.faces) && Array.isArray(t.results)) return void parts.push({ label: `${t.number ?? 1}d${t.faces}`, value: sign * dieSum(t), die: true });
      if (t.class === "NumericTerm" && Number.isFinite(t.number)) return void parts.push({ label: "", value: sign * t.number });
      if (t.class === "ArithmeticExpression" && Array.isArray(t.operands)) {
        walk(t.operands[0], sign);
        walk(t.operands[1], t.operator === "-" ? -sign : sign);
        return;
      }
      if (t.class === "Grouping") return walk(t.term, sign);
      if (Array.isArray(t.rolls)) return walk(t.rolls, sign);
      if (Array.isArray(t.terms)) return walk(t.terms, sign);
    };
    walk(r.terms ?? [], 1);
  }
  const showParts = viewerIsGM || r.options?.showBreakdown !== false;
  const dcValue = Number(context?.dc?.value);
  const dc = Number.isFinite(dcValue) && (viewerIsGM || metagame.dcs === true) ? dcValue : null;
  const raw = Number.isInteger(r.options?.degreeOfSuccess) ? r.options.degreeOfSuccess : OUTCOME[context?.outcome];
  const degree = Number.isInteger(raw) && raw >= 0 && raw <= 3 && (viewerIsGM || metagame.results === true) ? raw : null;
  // `hidden`: there was a breakdown, and the table keeps it from this screen (the card then shows one "?" for all of it)
  return { parts: showParts && parts.length > 1 ? parts : [], dc, degree, hidden: !showParts && parts.length > 1 };
}

/**
 * The plate's lines under its total: `{ sum, against }`. `sum` is how the total was reached ("13 + 7 Athletics − 2
 * Frightened"), `against` the DC and the degree ("vs DC 18 · Success"); either is null when there is nothing to show.
 */
export function storyLines(story = {}) {
  const parts = story.parts ?? [];
  const num = (v) => String(Math.abs(v));
  const sum = parts.length > 1
    ? parts.map((p, i) => `${i === 0 ? (p.value < 0 ? "−" : "") : p.value < 0 ? "− " : "+ "}${num(p.value)}${p.label && !(i === 0 && p.die !== false && /^\d*d\d+$/.test(p.label)) ? ` ${p.label}` : ""}`).join(" ")
    : null;
  const bits = [];
  if (Number.isFinite(story.dc)) bits.push(`vs DC ${story.dc}`);
  if (Number.isInteger(story.degree)) bits.push(DEGREES[story.degree].replace(/\b\w/g, (c) => c.toUpperCase()));
  return { sum, against: bits.length ? bits.join(" · ") : null };
}
