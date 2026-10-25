// The Sign-Off board (tools/scene-signoff), read through its own corpus and board code: the mechanical checks per scene, and
// the travel cut into each scene.
import { loadCorpus } from "../../scene-signoff/corpus.mjs";
import { buildBoard } from "../../scene-signoff/board.mjs";
import { travelLegs } from "../../scene-signoff/travel.mjs";

export function readSignoff() {
  const corpus = loadCorpus();
  const board = buildBoard(corpus);
  const rows = new Map();
  for (const r of board.rows) {
    if (!r.briefRef) continue;
    rows.set(r.briefRef, {
      id: r.briefRef,
      requiredFail: r.checks.requiredFail,
      recommendedFail: r.checks.recommendedFail ?? 0,
      sited: r.sited,
      offMap: r.offMap,
      live: r.live,
      inReview: r.inReview,
      blocked: r.blocked,
      stale: r.stale,
      status: r.status,
      passes: r.passes,
      locationRef: r.locationRef ?? null,
      // The required checks that fail, with what is wrong in the check's own words, so the panel can say what to fix.
      failing: (r.results || [])
        .filter((x) => x.severity === "required" && x.state === "fail")
        .map((x) => ({ id: x.id, pass: x.pass, question: x.question, detail: String(x.detail || "") })),
    });
  }
  const legs = new Map();
  for (const leg of travelLegs(corpus)) if (leg.toBrief) legs.set(leg.toBrief, { cutFires: leg.cutFires, legitimate: leg.legitimate, reason: leg.reason, from: leg.fromBrief });
  return { rows, legs, totals: board.totals, checklistVersion: board.checklistVersion };
}
