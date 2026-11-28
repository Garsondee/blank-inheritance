// The test house's rooms as a GM Book page's ## Rooms lines would give them (design/stagecraft/rooms.md §8.3), for the
// tests of core/rooms/. A test fixture, never shipped, in the shape the Place piece's five parts take (rooms-rules.md §2):
// Hidden, Investigate, Magic, Environment and Notice. The house itself is module/stagecraft/test/rooms-fixture.mjs.

export const ROOMS = {
  kiosk: { notice: [{ who: "seller", name: "the seller", dc: 14 }], crowd: true },
  front: { hidden: [{ id: "loose-board", name: "a loose board", stealthDc: 16, hazard: {}, tell: "A board gives underfoot." }] },
  stair: {},
  ledger: {
    hidden: [{ id: "glyph", name: "an alarm glyph", stealthDc: 20, hazard: { minRank: 2 }, tell: "A glyph under the window." }],
    magic: { here: true, rank: 3, source: "the alarm glyph" }
  },
  attic: { notice: [{ who: "host", name: "the host", dc: 19 }, { who: "clerk", name: "the clerk", dc: 15 }], magic: { here: true, hidden: true } },
  store: {
    hidden: [
      { id: "coal-door", name: "the coal door", dc: 18, knows: ["tug-yard-hand"], reveals: { way: "w-coal" }, tell: "A coal door behind the press, to the quay." },
      { id: "slip", name: "the slip", dc: 15, thorough: true, tell: "A slip pasted inside the press's cover." }
    ],
    investigate: {
      id: "press", name: "the press", skills: ["crafting", "society"], dc: 16,
      degrees: {
        criticalSuccess: "Made for the island, condemned, and the slip inside is initialled.",
        success: "Made for the island.",
        failure: "A press, and nothing more.",
        criticalFailure: "A false lead: a forger's press, made in the town."
      }
    },
    environment: { heat: "rising", air: "thin" }
  },
  quay: {},
  wall: {}
};

/** A recruit, as the Foundry half reads them from their sheet: activities, feats, what their background knows, ranks. */
export const recruit = (over = {}) => ({
  activities: [], feats: [], knows: [], perceptionRank: 1, detectMagicRank: 1, canAnalyze: false,
  skills: { crafting: 5, society: 7, stealth: 6, medicine: 3 }, ...over
});
