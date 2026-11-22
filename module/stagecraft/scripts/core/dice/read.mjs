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
