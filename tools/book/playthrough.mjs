/**
 * A scripted session of the GM Book: six players' choices, rolls and landings through Episodes One and Two, played
 * with the Book's own pure state functions (core/book/state.mjs), so a screenshot or a test can stand at any point of
 * the story with exactly the state a real session would have produced.
 *
 *   playthrough(books, seats, { until: "c1e2-the-hearing" })  ->  a bookState, reading `until`, live on it
 *
 * `seats` is six { id, name } in seat order (P1 to P6). Every move below names the seat that made it; nothing here is
 * invented outside the Book's pages: an id that does not exist throws, so the script fails loudly when a page changes.
 */

import * as S from "../../module/blank-inheritance/scripts/core/book/state.mjs";

/** The session, in play order: [scene, move, ...]. Seats are 1-6. */
export const SESSION = [
  ["c1e1-from-up-here", { read: "all" }, { land: "heard" }],
  ["c1e1-the-road-in", { read: "all" }, { pick: "how-do-you-come-into-kurose", seats: { 1: "the-tram", 2: "the-ferry", 3: "the-tram", 4: "i-live-here", 5: "a-lorry", 6: "the-train" } }, { roll: "a-mark-at-head-height", seat: 1, degree: "success" }, { roll: "one-small-thing-goes-wrong", seat: 2, degree: "crit" }, { land: "all-told" }],
  ["c1e1-intake-medicals", { read: "all" }, { pick: "form-12-b", seats: { 1: "the-truth", 2: "something-untrue", 3: "the-truth", 4: "box-19-blank", 5: "the-truth", 6: "the-truth" } }, { roll: "listen-to-the-staff", seat: 5, degree: "success" }, { pick: "the-faint", seats: { 1: "hold-the-feet", 3: "look-at-the-desk", 2: "stay-in-line" } }, { roll: "the-desk", seat: 3, degree: "success" }, { land: "all-six" }],
  ["c1e1-assembly", { read: "all" }, { pick: "the-anthem", seats: { 1: "sing", 2: "stand-silent", 3: "stand-silent", 4: "sing", 5: "stand-silent", 6: "stay-seated" } }, { pick: "whose-face-do-you-watch", seats: { 1: "the-woman-in-the-headset", 2: "the-woman-with-horns", 3: "the-doctor", 4: "the-one-at-the-far-end", 5: "the-officer-with-the-book", 6: "the-doctor" } }, { mark: "a-question-from-the-floor", seat: 4 }, { roll: "the-charter", seat: 5, degree: "success" }, { land: "in-the-book" }],
  ["c1e1-first-period", { roll: "name-the-four-founders", seat: 4, degree: "success" }, { roll: "learn-the-city-on-the-wall-map", seat: 1, degree: "crit" }, { roll: "learn-the-city-on-the-wall-map", seat: 6, degree: "fail" }, { land: "kept-back" }],
  ["c1e1-kit-issue", { roll: "ask-nobu-for-something-extra", seat: 2, degree: "success" }, { pick: "vetchs-inspection", seats: { 1: "swap-tunics", 2: "fix-it-first", 3: "let-him-find-it", 4: "let-him-find-it", 5: "swap-tunics", 6: "fix-it-first" } }, { land: "grudge" }],
  ["c1e1-second-period", { pick: "where-do-you-go", seats: { 1: "the-workshop", 2: "the-workshop", 3: "natural-history", 4: "the-range", 5: "the-range", 6: "natural-history" } }, { roll: "the-workshop-induction", seat: 1, degree: "success" }, { roll: "the-workshop-induction", seat: 2, degree: "crit" }, { roll: "what-lives-down-there", seat: 3, degree: "success" }, { roll: "what-lives-down-there", seat: 6, degree: "fail" }, { roll: "range-qualification", seat: 4, degree: "success" }, { roll: "range-qualification", seat: 5, degree: "fail" }, { land: "rooms" }],
  ["c1e1-the-errand", { roll: "the-instrument-maker", seat: 1, degree: "success" }, { roll: "the-mark-at-the-tram-stop", seat: 1, degree: "crit" }, { mark: "the-plan", seat: 3 }, { pick: "do-you-take-his-plan", seats: { 1: "take-it", 2: "take-it", 3: "take-it", 4: "take-it", 5: "go-back-empty-handed", 6: "take-it" } }, { mark: "what-he-says-about-your-employer", seat: 1 }, { land: "with-a-plan" }],
  ["c1e1-the-train-back", { pick: "how-do-you-hand-it-in", seats: { 1: "so-people-see", 2: "so-people-see", 3: "quietly", 4: "so-people-see", 5: "so-people-see", 6: "quietly" } }, { land: "in-time" }],
  ["c1e1-canteen", { roll: "the-radio", seat: 3, degree: "success" }, { pick: "the-pilot-track-lad-gloats", seats: { 1: "rise-to-it", 2: "rise-to-it", 4: "let-taka-answer" } }, { pick: "the-order", seats: { 1: "take-it", 2: "take-it", 3: "take-it", 4: "take-it", 5: "take-it", 6: "take-it" } }, { land: "takas-table" }],
  ["c1e1-flood-tunnel", { read: "all" }, { pick: "where-do-you-work", seats: { 1: "the-panels", 2: "the-panels", 3: "the-feed", 4: "the-ladder", 5: "the-feed", 6: "the-ladder" } }, { roll: "power-the-line", seat: 1, degree: "success" }, { roll: "clear-the-jam", seat: 5, degree: "success" }, { pick: "the-nest", seats: { 1: "use-the-room", 2: "use-the-room", 3: "kill-the-nest", 4: "use-the-room" } }, { land: "line-runs" }],
  ["c1e2-as-discussed", { read: "all" }, { pick: "is-there-a-question", seats: { 1: "push-back", 2: "enjoy-it-privately", 3: "enjoy-it-privately", 4: "push-back" } }, { roll: "push-back-on-the-credit", seat: 4, degree: "success" }, { land: "conceded" }],
  ["c1e2-the-lesson", { pick: "which-room", seats: { 1: "civil-defence", 2: "field-medicine", 3: "civics", 4: "history", 5: "civil-defence", 6: "field-medicine" } }, { roll: "civics", seat: 3, degree: "crit" }, { land: "stay-behind" }],
  ["c1e2-slack-water", { roll: "beat-the-tide", seat: 2, degree: "success" }, { roll: "the-stencil", seat: 1, degree: "success" }, { roll: "the-crate", seat: 5, degree: "crit" }, { pick: "what-goes-in-the-report", seats: { 1: "everything", 2: "everything", 3: "everything", 4: "just-the-stencil" } }, { land: "reported" }],
  ["c1e2-the-night-off", { pick: "how-do-you-spend-the-night", seats: { 1: "the-side-door", 2: "the-paper-lantern", 3: "the-paper-lantern", 4: "an-early-night", 5: "the-side-door", 6: "the-paper-lantern" } }, { pick: "shige-at-the-paper-lantern", seats: { 2: "step-in", 3: "step-in", 6: "pay-it-for-her" } }, { land: "nights" }],
  ["c1e2-hangar-two", { mark: "takas-one-true-thing", seat: 1 }, { pick: "meet-your-crew-chief", seats: { 1: "ask-their-name", 2: "ask-their-name", 3: "ask-what-it-does", 4: "ask-their-name", 5: "climb-straight-in", 6: "ask-their-name" } }, { land: "pilots" }],
  ["c1e2-the-range", { pick: "tomoes-book", seats: { 1: "bet-on-yourself", 2: "no-bet", 3: "bet-on-someone-else", 4: "bet-on-yourself" } }, { roll: "the-walk", seat: 1, degree: "success" }, { roll: "the-walk", seat: 5, degree: "critfail" }, { roll: "the-gulls", seat: 3, degree: "success" }, { land: "float" }],
  ["c1e2-first-contact", { read: "all" }, { pick: "what-do-you-do", seats: { 1: "hold-the-range", 2: "go-for-the-ferry", 3: "go-for-the-ferry", 4: "go-for-the-city", 5: "hold-the-range", 6: "withdraw" } }, { pick: "the-fight", seats: { 1: "turn-them", 2: "turn-them", 3: "people-first", 4: "turn-them" } }, { mark: "the-range-is-hit", seat: 1 }, { land: "range-hurt" }],
  ["c1e2-the-apron", { roll: "treat-the-hurt", seat: 2, degree: "success" }, { pick: "the-dressing-down", seats: { 1: "answer-back", 2: "say-who-you-saved", 3: "stand-and-take-it", 4: "say-who-you-saved", 5: "stand-and-take-it", 6: "stand-and-take-it" } }, { roll: "answer-back-on-procedure", seat: 1, degree: "success" }, { land: "lost-the-apron" }],
  ["c1e2-the-hearing", { read: "all" }, { roll: "talk-to-sumida", seat: 2, degree: "crit" }, { roll: "make-your-case", seat: 3, degree: "crit" }, { land: "on-report" }],
  ["c1e2-the-names", { land: "names" }]
];

export function playthrough(books, seats, { until = null, at = Date.parse("2027-02-05T19:00:00Z") } = {}) {
  const scenes = books.flatMap((b) => b.scenes.map((s) => ({ scene: s, episode: b.episode.id })));
  const cast = Object.fromEntries(books.flatMap((b) => b.cast).map((p) => [p.id, p]));
  const seat = (n) => seats[n - 1];
  let state = S.emptyBookState();
  let t = at;
  for (const [sceneId, ...moves] of SESSION) {
    const found = scenes.find((x) => x.scene.id === sceneId);
    if (!found) throw new Error(`playthrough: no scene ${sceneId}`);
    const { scene, episode } = found;
    state = S.goLive(S.setReading(S.setEpisode(state, episode), scene.id), scene.id, (t += 60_000));
    if (sceneId === until) return state;
    for (const move of moves) {
      t += 30_000;
      const lever = (id) => {
        const l = scene.levers.find((x) => x.id === id);
        if (!l) throw new Error(`playthrough: no lever ${id} in ${sceneId}`);
        return l;
      };
      if (move.read) for (const r of scene.open.read) state = S.markRead(state, scene.id, r.id, true);
      if (move.pick) {
        const l = lever(move.pick);
        const picks = {};
        for (const [n, option] of Object.entries(move.seats)) {
          if (!l.options.some((o) => o.id === option)) throw new Error(`playthrough: no option ${option} on ${sceneId}/${move.pick}`);
          picks[seat(Number(n)).id] = option;
        }
        state = S.recordPicks(state, scene, l, picks, { names: Object.fromEntries(seats.map((s) => [s.id, s.name])), at: t, cast });
      }
      if (move.roll) state = S.recordResult(state, scene, lever(move.roll), { who: seat(move.seat).name, degree: move.degree, at: t, cast });
      if (move.mark) state = S.recordResult(state, scene, lever(move.mark), { who: seat(move.seat).name, degree: "mark", at: t, cast });
      if (move.land) {
        const landing = scene.landings.find((l) => l.id === move.land);
        if (!landing) throw new Error(`playthrough: no landing ${move.land} in ${sceneId}`);
        state = S.closeScene(S.stampLanding(state, scene, landing, { at: t }), scene, { at: t, cast });
      }
    }
  }
  return state;
}
