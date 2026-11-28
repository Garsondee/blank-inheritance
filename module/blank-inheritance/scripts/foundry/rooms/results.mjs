/**
 * One secret check's result in the GM's words, for the page's rooms (foundry/book.mjs) and for the rooms desk: whose
 * check, what it came to, each find with its Reveal, what to tell, and how many hidden things were missed. GM only.
 * The same reading as foundry/rooms/desk.mjs's, so the page and the desk say one thing.
 */

const t = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));
const DEGREE_KEYS = ["BLANKINHERITANCE.Rooms.Degree.criticalFailure", "BLANKINHERITANCE.Rooms.Degree.failure", "BLANKINHERITANCE.Rooms.Degree.success", "BLANKINHERITANCE.Rooms.Degree.criticalSuccess"];
const degreeName = (d) => t(DEGREE_KEYS[d] ?? DEGREE_KEYS[1]);
const KIND_KEYS = Object.freeze({
  search: "BLANKINHERITANCE.Rooms.Kind.search",
  hazard: "BLANKINHERITANCE.Rooms.Kind.hazard",
  seek: "BLANKINHERITANCE.Rooms.Kind.seek",
  investigate: "BLANKINHERITANCE.Rooms.Kind.investigate",
  "avoid-notice": "BLANKINHERITANCE.Rooms.Kind.avoidNotice",
  knows: "BLANKINHERITANCE.Rooms.Kind.knows",
  magic: "BLANKINHERITANCE.Rooms.Kind.magic",
  environment: "BLANKINHERITANCE.Rooms.Kind.environment",
  "found-in-time": "BLANKINHERITANCE.Rooms.Kind.foundInTime"
});

/** A desk result (foundry/rooms/table.mjs) made into what a page shows. */
export function resultView(r) {
  const revealed = r.revealed ?? [];
  const finds = (r.out?.found ?? []).map((f) => ({ id: f.id, name: f.name, degree: degreeName(f.degree), tell: f.tell ?? null, revealed: revealed.includes(f.id) }));
  if (r.fact?.kind === "knows") finds.push({ id: r.fact.thing, name: r.fact.name, degree: t("BLANKINHERITANCE.Rooms.Knows"), tell: r.fact.tell ?? null, revealed: revealed.includes(r.fact.thing) });
  let line = null;
  if (r.fact?.kind === "magic") line = r.fact.here ? t("BLANKINHERITANCE.Rooms.MagicHere", { rank: r.fact.rank ?? "?", source: r.fact.source ?? "?" }) : t("BLANKINHERITANCE.Rooms.NoMagic", { why: r.fact.why ?? "" });
  else if (r.fact?.kind === "environment") line = r.fact.reading;
  else if (r.out?.kind === "investigate") line = `${degreeName(r.out.degree)}${r.out.said ? `: ${r.out.said}` : ""}`;
  else if (r.out?.kind === "avoid-notice") line = r.out.noticedBy.length ? t("BLANKINHERITANCE.Rooms.NoticedBy", { n: r.out.noticedBy.length }) : t("BLANKINHERITANCE.Rooms.Unnoticed");
  else if (r.out && !finds.length) line = t("BLANKINHERITANCE.Rooms.FoundNothing");
  else if (!r.out && !r.fact) line = t("BLANKINHERITANCE.Rooms.NoRoll");
  return {
    id: r.id,
    who: r.name,
    what: KIND_KEYS[r.kind] ? t(KIND_KEYS[r.kind]) : r.kind,
    roll: r.total != null ? t("BLANKINHERITANCE.Rooms.Rolled", { total: r.total, die: r.die ?? "?" }) : null,
    line,
    finds,
    missed: r.out?.missed?.length ?? 0
  };
}

/** Which results a room shows now: this round's, and any find or knowing not yet revealed. */
export const showsNow = (r, round) =>
  r.round === round || r.out?.found?.some((f) => !(r.revealed ?? []).includes(f.id)) || (r.fact?.kind === "knows" && !(r.revealed ?? []).includes(r.fact.thing));
