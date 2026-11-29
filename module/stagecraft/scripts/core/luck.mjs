/**
 * Luck Throws: the prize wheel a player spins when they ask for something outside the rules (design/stagecraft/luck.md).
 * Ingram, 2026-11-29: "Instead of rolling dice let's build one of those big wheels that you spin and which comes to rest on a
 * section of a wheel to reveal what you've 'won'"; "make it really fun. This is meant to be a gag for the players, it's
 * meant to liven the mood up." Pure: the outcomes, their order round the wheel, the spin, the curtain, and who may act.
 *
 * Angles are in turns (1 = all the way round), clockwise, as the screen's y runs down. The flapper stands at the wheel's left
 * (half a turn round from its right), pointing into it; wedge k of n covers [k/n, (k+1)/n) of the wheel's own turn, so with
 * the wheel turned by `turn`, the flapper is over the wheel at 0.5 - turn. Every number here is plain arithmetic, the same to
 * the last digit on every screen, so a spin sent from one screen lands on the same wedge on all of them.
 */

/** How good an outcome is, best first: each has a colour of its own on the wheel (render/luck-wheel.mjs). */
export const RATINGS = Object.freeze(["jackpot", "yes", "yes-but", "wild", "no-but", "no", "disaster"]);

/** What each rating is called on the result (the words above the outcome). */
export const RATING_WORDS = Object.freeze({
  jackpot: "Jackpot", yes: "Yes", "yes-but": "Yes, but…", wild: "Wild card", "no-but": "No, but…", no: "No", disaster: "Disaster"
});

/**
 * The outcomes on the wheel: `label` is what its wedge says (a word or two, as a game-show wheel has: a whole sentence did
 * not fit a wedge at a readable size), `text` what the result says, `detail` how it plays at the table. Two are hers,
 * word for word ("You can have it if you can sing it." and "Yes but it has to backfire on the group in a different way.");
 * the rest are in their spirit: some plain, some very silly, the silly ones played straight.
 */
export const OUTCOMES = Object.freeze([
  { id: "jackpot", label: "JACKPOT!", rating: "jackpot", text: "JACKPOT! Yes, and better than you dared.", detail: "It works, and something extra comes with it. The GM decides what." },
  { id: "slow-motion", label: "SLOW-MO YES", rating: "jackpot", text: "Yes, spectacularly. In slow motion.", detail: "It works. Describe it as if the whole table is watching it in slow motion." },
  { id: "yes", label: "YES", rating: "yes", text: "Yes.", detail: "It just works. Enjoy it." },
  { id: "dont-ask", label: "YES. DON'T ASK", rating: "yes", text: "Yes. Don't ask how.", detail: "It works, for reasons nobody will ever be able to explain." },
  { id: "seen", label: "YES, AND SEEN", rating: "yes", text: "Yes, and someone important saw it.", detail: "It works, and word of it gets around." },
  { id: "costs", label: "YES, BUT IT COSTS", rating: "yes-but", text: "Yes, but it costs you something you carry.", detail: "It works. Hand over something from your gear: the GM picks what." },
  { id: "twice-as-long", label: "YES, BUT SLOWLY", rating: "yes-but", text: "Yes, but it takes twice as long.", detail: "It works, slowly. The world moves on a little while you do it." },
  { id: "favour", label: "YES, BUT YOU OWE", rating: "yes-but", text: "Yes, but you owe someone a favour.", detail: "It works. Somebody helped, and they will come to collect." },
  { id: "backfire", label: "YES, BUT BACKFIRE", rating: "yes-but", text: "Yes but it has to backfire on the group in a different way.", detail: "It works for you, and goes wrong for the group somewhere else. The GM decides how." },
  { id: "one-minute", label: "YES, FOR A MINUTE", rating: "yes-but", text: "Yes, but only for one minute.", detail: "It works, briefly. Make the most of it." },
  { id: "sing", label: "SING IT!", rating: "wild", text: "You can have it if you can sing it.", detail: "Sing what you are trying to do. Commit to it, and it works." },
  { id: "mime", label: "MIME IT!", rating: "wild", text: "Mime it. If the table guesses, yes.", detail: "No words. Act it out: if anyone at the table guesses it, it works." },
  { id: "accent", label: "SAY IT IN AN ACCENT", rating: "wild", text: "Yes, if you say it in a dramatic accent.", detail: "Describe it again in an accent of your choosing. Commit, and it works." },
  { id: "cheer", label: "TABLE CHEERS?", rating: "wild", text: "Yes, if the whole table cheers for it.", detail: "Everyone cheers for you, now. If they all do, it works." },
  { id: "left", label: "PLAYER ON YOUR LEFT", rating: "wild", text: "The player on your left decides.", detail: "Whatever they say goes. Choose wisely, neighbour." },
  { id: "haiku", label: "HAIKU IT", rating: "wild", text: "Describe it as a haiku.", detail: "Five, seven, five. Manage it, and it works." },
  { id: "again", label: "SPIN AGAIN", rating: "wild", text: "Spin again. The second answer counts.", detail: "The wheel isn't done with you yet." },
  { id: "learn", label: "NO, BUT LEARN", rating: "no-but", text: "No, but you learn something useful.", detail: "It doesn't work, but trying teaches you something. Ask the GM what." },
  { id: "better-idea", label: "NO, BUT AN IDEA", rating: "no-but", text: "No, but it gives you a better idea.", detail: "It doesn't work, but you see another way. Try that instead." },
  { id: "someone-else", label: "NO, BUT PASS IT ON", rating: "no-but", text: "No, but someone else may try.", detail: "Not for you. Anyone else at the table may give it a go." },
  { id: "no", label: "NO", rating: "no", text: "No.", detail: "It just doesn't happen." },
  { id: "embarrassing", label: "NO. AWKWARD.", rating: "no", text: "No, and it's a little embarrassing.", detail: "It doesn't work, and somebody noticed." },
  { id: "funniest", label: "FUNNIEST FAIL", rating: "disaster", text: "No, and it goes wrong in the funniest way.", detail: "It doesn't work, and the GM describes the most entertaining way it fails." },
  { id: "also", label: "DOUBLE TROUBLE", rating: "disaster", text: "No, and something else goes wrong too.", detail: "It fails, and somewhere nearby something else goes wrong as well." }
]);

/**
 * The outcomes in their order round the wheel: no two neighbours the same rating (the last beside the first too), and each
 * rating spread round evenly, as a game-show wheel is. Always the same order for the same list.
 */
export function arrange(outcomes = OUTCOMES) {
  const groups = new Map();
  for (const o of outcomes) { if (!groups.has(o.rating)) groups.set(o.rating, []); groups.get(o.rating).push(o); }
  // each outcome a place round the wheel by how far through its own rating it comes: a rating of four sits at a quarter,
  // a half and three quarters; ties go to the rating with more left, so the biggest groups are spread first
  const placed = [];
  for (const [rating, list] of groups) list.forEach((o, i) => placed.push({ o, at: (i + 0.5) / list.length, size: list.length, rating }));
  placed.sort((a, b) => a.at - b.at || b.size - a.size || RATINGS.indexOf(a.rating) - RATINGS.indexOf(b.rating));
  const order = placed.map((p) => p.o);
  // then any two neighbours alike are parted by swapping one with the nearest that fits
  const same = (i) => order[i].rating === order[(i + 1) % order.length].rating;
  for (let pass = 0; pass < order.length * 2; pass++) {
    const i = order.findIndex((_, k) => same(k));
    if (i < 0) break;
    const j = (i + 1) % order.length;
    let moved = false;
    for (let d = 2; d < order.length && !moved; d++) {
      const k = (j + d) % order.length;
      const fits = (x, at) => order[(at - 1 + order.length) % order.length].rating !== x.rating && order[(at + 1) % order.length].rating !== x.rating;
      if (order[k].rating !== order[j].rating && fits(order[k], j) && fits(order[j], k)) { [order[j], order[k]] = [order[k], order[j]]; moved = true; }
    }
    if (!moved) break;
  }
  return order;
}

const frac = (x) => x - Math.floor(x);

/** The wedge the flapper is over, with the wheel turned by `turn` (of n wedges). */
export function wedgeAt(turn, n) {
  return Math.min(n - 1, Math.floor(frac(0.5 - turn) * n));
}

/** How long the GM's turn of the wheel to a neighbouring wedge takes, in seconds: a short, deliberate push. */
export const NUDGE_SECONDS = 0.7;

/**
 * The GM moves a landed wheel to change its result (her word, 2026-11-29: "move the wheel to modify the result after a
 * spin"): a short spin from where it rests (`from`) to the middle of the wedge `dir` away, +1 the next wedge round the
 * wheel's list, -1 the one before. The wedge under the flapper is wedgeAt's; its middle is where the flapper stands.
 */
export function nudgeOf({ from = 0, n, dir = 1 } = {}) {
  const now = wedgeAt(from, n);
  const wedge = (((now + Math.sign(dir || 1)) % n) + n) % n;
  const middle = 0.5 - (wedge + 0.5) / n;
  let distance = frac(middle - from);
  if (distance >= 0.5) distance -= 1;
  return { from, distance, duration: NUDGE_SECONDS, wedge };
}

/**
 * How a throw spins. A wheel let go at `omega` turns a second slows as it would against friction, an ease that ends at rest:
 * turn(t) = from + distance × (1 − (1 − t/duration)³), so it leaves the hand at exactly `omega`. A harder throw spins longer.
 */
export const SPIN = Object.freeze({
  least: 1.1,        // turns a second: the gentlest throw still spins round twice and more
  most: 3.6,         // and the hardest is kept from spinning a minute
  base: 3.4,         // seconds a spin lasts, plus
  perTurn: 1.4,      // this much more for each turn a second it was thrown at
  margin: 0.14       // it never comes to rest this near a wedge's edge (a share of the wedge): never a "was it that one?"
});

/** How fast, and which way, a throw should be taken to go: never less than SPIN.least, never more than SPIN.most. */
export function throwSpeed(omega) {
  const sign = omega < 0 ? -1 : 1;
  return sign * Math.min(SPIN.most, Math.max(SPIN.least, Math.abs(omega) || 0));
}

/**
 * The spin of a throw: `from` the wheel's turn when let go, `omega` its speed (turns a second, clockwise positive), `n` the
 * wedges. `nudge` (−0.5 to 0.5, the thrower's own chance) varies its strength a little, so the same flick never makes the
 * same spin. Returns { from, distance, duration, wedge }: every screen plays these same numbers.
 */
export function spinOf({ from = 0, omega = SPIN.least, n, nudge = 0 }) {
  const w = throwSpeed(omega) * (1 + 0.2 * Math.max(-0.5, Math.min(0.5, nudge)));
  const duration = SPIN.base + SPIN.perTurn * Math.abs(w);
  let distance = (w * duration) / 3;
  // where it would stop, within its wedge (0 at one edge, 1 at the other); moved in off either edge if it is too near
  const at = frac(0.5 - (from + distance)) * n;
  const u = at - Math.floor(at);
  const within = Math.min(1 - SPIN.margin, Math.max(SPIN.margin, u));
  distance -= (within - u) / n;
  return { from, distance, duration, wedge: wedgeAt(from + distance, n) };
}

/** The wheel's turn `t` seconds into a spin. */
export function turnAt(spin, t) {
  if (t <= 0) return spin.from;
  if (t >= spin.duration) return spin.from + spin.distance;
  const left = 1 - t / spin.duration;
  return spin.from + spin.distance * (1 - left * left * left);
}

/** How many wedge edges (each with its pin) pass the flapper as the wheel goes from turn a to turn b: a tick each. */
export function pinsPassed(a, b, n) {
  return Math.abs(Math.floor((0.5 - b) * n) - Math.floor((0.5 - a) * n));
}

/**
 * The speed of a throw, in turns a second, from where the pointer went in its last moments: [{ x, y, t }], x and y from the
 * wheel's middle (y down), t in seconds. Forgiving about direction (her word: "we'll be forgiving about direction"): a flick
 * round the wheel spins it that way; a flick any other way still spins it, as hard as the flick was fast, the way it went
 * round if it went round at all, clockwise if not.
 */
export function throwOf(samples = [], { radius = 400, window = 0.12 } = {}) {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1].t;
  const recent = samples.filter((s) => last - s.t <= window);
  const pts = recent.length >= 2 ? recent : samples.slice(-2);
  const dt = pts[pts.length - 1].t - pts[0].t;
  if (!(dt > 0)) return 0;
  let turned = 0;
  let moved = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = Math.atan2(pts[i - 1].y, pts[i - 1].x);
    const b = Math.atan2(pts[i].y, pts[i].x);
    let d = b - a;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    turned += d;
    moved += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  const round = turned / (2 * Math.PI) / dt;                         // turns a second, the way it went round
  const r = Math.max(radius * 0.45, Math.hypot(pts[pts.length - 1].x, pts[pts.length - 1].y));
  const flung = moved / dt / (2 * Math.PI * r);                       // as fast, had it all gone round
  const sign = Math.abs(round) > 0.05 ? Math.sign(round) : 1;
  return sign * Math.max(Math.abs(round), flung * 0.8);
}

/**
 * The curtain, in seconds (her word: "The UI and screen would fade to black for everyone including the GM and we'd pause for
 * a moment then fade in from black a wheel"): down to black, a held beat, the wheel up; and at the close the same backwards.
 */
export const CURTAIN = Object.freeze({ down: 0.8, hold: 0.7, up: 1.0 });

/**
 * The music under the wheel (foundry/luck-music.mjs), her word of 2026-11-29: "fade down the music playing in the scene during the Fade to black and slowly fade in quietly the music I've downloaded". `level` is a share of the cues' own
 * level (CUE_LEVEL), so the effects stay on top; the scene fades down over the curtain's fall, and comes back over `back`
 * seconds as it lifts.
 */
export const CUE_LEVEL = 0.8;
// level 1 since 2026-11-29 (her word: "the music is too quiet currently"): the track is mixed 6 to 8 dB under the cues, so at
// the cues' own setting it still sits under them
export const MUSIC = Object.freeze({ level: 1, fadeIn: 4, fadeOut: 1.2, back: 2.5 });

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/**
 * How dark the screen is and how far the wheel is up, at `now` (the shared clock's seconds): { black, wheel, gone }.
 * `start` and `close` are when the curtain began and when it began to close (null while open).
 */
export function curtainAt(now, { start, close = null }) {
  const t = now - start;
  if (t < 0) return { black: 0, wheel: 0, gone: false };
  let black = ease(t / CURTAIN.down);
  let wheel = ease((t - CURTAIN.down - CURTAIN.hold) / CURTAIN.up);
  if (close === null || now < close) return { black, wheel, gone: false };
  const c = now - close;
  wheel *= 1 - ease(c / CURTAIN.up);
  black = Math.min(black, 1 - ease((c - CURTAIN.up - CURTAIN.hold) / CURTAIN.down));
  return { black, wheel, gone: c >= CURTAIN.up + CURTAIN.hold + CURTAIN.down };
}

/**
 * Whether a message about the wheel is honoured, by who sent it (Foundry's server vouches for the sender): only a GM starts
 * and closes it; only the chosen player holds, points at and throws it, or a GM throwing for a player who cannot (the Boss, 2026-11-29:
 * "Only her chosen player can grab and spin the wheel").
 */
export function mayAct(op, { sender, player, senderIsGM = false } = {}) {
  // the GM has the last word on a landed wheel: spin it again, turn it a wedge, or accept it (her word, 2026-11-29)
  if (op === "start" || op === "close" || op === "again" || op === "nudge" || op === "accept") return !!senderIsGM;
  if (op === "hold" || op === "hand" || op === "spin") return !!sender && (sender === player || !!senderIsGM);
  return false;
}

/**
 * Whether this screen makes the "Luck Throw" macro: a full Gamemaster's, and the one Foundry designates (so two never both
 * do). An Assistant GM's never: Foundry's acting GM is the active GM of the highest role, so an Assistant's login (a helper
 * a table runs, say) is the acting GM whenever it is in the world alone, and a helper's login must never write the world
 * (2026-11-29). `role` is the user's (Foundry's CONST.USER_ROLES), `gamemaster` that table's full GM.
 */
export function makesMacro({ role, designated = false, gamemaster = 4 } = {}) {
  return role === gamemaster && !!designated;
}
