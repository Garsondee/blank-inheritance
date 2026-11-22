// core/look.mjs: where a screen looks at the stage, and how close (Ingram, 2026-10-04: free pan and zoom, and with the
// GM's drawer open the whole stage fitted into the width that is left).

import { test } from "node:test";
import assert from "node:assert/strict";
import { homeLook, viewOf, zoomLimits, clampLook, zoomAt, panBy, wheelFactor, tweenLook, sameLook, cleanMargins, breathingRoom, marginsMoved } from "../scripts/core/look.mjs";
import { viewFor, REF } from "../scripts/core/rigspace.mjs";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

/** Where the page lands in the window at a look: its edges, in window pixels. */
const pageBox = (w, h, look) => {
  const v = viewOf(w, h, look);
  return { left: (0 - v.ox) * v.s, right: (REF.W - v.ox) * v.s, top: (0 - v.oy) * v.s, bottom: (REF.H - v.oy) * v.s };
};

test("home shows the whole page inside what the interface leaves, with breathing room on every side (Ingram, 2026-11-21)", () => {
  // her window, the Book open down the left, Foundry's sidebar down the right, a rail across the top and the deck below
  const cases = [
    [2560, 1271, { left: 1080, right: 310, top: 70, bottom: 250 }],
    [2560, 1271, { left: 600, right: 48, top: 70, bottom: 250 }],
    [1920, 1080, { left: 830 }],
    [1920, 1080, {}],
    [800, 1200, { top: 40 }]
  ];
  for (const [w, h, m] of cases) {
    const box = pageBox(w, h, homeLook(w, h, m));
    const band = { left: m.left ?? 0, right: w - (m.right ?? 0), top: m.top ?? 0, bottom: h - (m.bottom ?? 0) };
    const gap = breathingRoom(band.right - band.left, band.bottom - band.top);
    const tol = 1e-6;
    assert.ok(box.left >= band.left + gap - tol && box.right <= band.right - gap + tol, `${w}x${h} ${JSON.stringify(m)}: across, inside with room`);
    assert.ok(box.top >= band.top + gap - tol && box.bottom <= band.bottom - gap + tol, `${w}x${h} ${JSON.stringify(m)}: up and down, inside with room`);
    // as big as it can be: it touches the room on one pair of sides
    const touches = Math.abs(box.left - (band.left + gap)) < 1e-6 || Math.abs(box.top - (band.top + gap)) < 1e-6;
    assert.ok(touches, `${w}x${h} ${JSON.stringify(m)}: as big as the room allows`);
    near((box.left + box.right) / 2, (band.left + band.right) / 2, 1e-6);
    near((box.top + box.bottom) / 2, (band.top + band.bottom) / 2, 1e-6);
  }
});

test("pulling the interface in makes the stage at home bigger, and widening it smaller", () => {
  const w = 2560, h = 1271;
  const wide = homeLook(w, h, { left: 1080, right: 310, top: 70, bottom: 250 }).s;
  const narrow = homeLook(w, h, { left: 600, right: 48, top: 70, bottom: 250 }).s;
  assert.ok(narrow > wide, "the Book drawn narrower and the sidebar folded: the stage grows");
  assert.ok(homeLook(w, h, {}).s <= viewFor(w, h).s, "never bigger than covering the bare window");
});

test("a change of margins is noticed once it is more than a few pixels", () => {
  assert.equal(marginsMoved({ left: 100 }, { left: 104 }), false);
  assert.equal(marginsMoved({ left: 100 }, { left: 140 }), true);
  assert.equal(marginsMoved({ left: 100, right: 0 }, { left: 100, right: 300 }), true);
  assert.equal(marginsMoved(null, { left: 0 }), true);
});

test("margins are cleaned: nonsense counts as nothing and they never take the whole window", () => {
  assert.deepEqual(cleanMargins({ left: -5, right: NaN, top: "x" }, 1000, 800), { left: 0, right: 0, top: 0, bottom: 0 });
  const m = cleanMargins({ left: 5000, right: 5000 }, 1000, 800);
  assert.ok(m.left + m.right < 1000);
  assert.ok(homeLook(1000, 800, { left: 5000 }).s > 0);
});

test("zooming keeps the point under the pointer where it is, within the limits", () => {
  const w = 1600, h = 900;
  const look = homeLook(w, h);
  const at = { x: 400, y: 300 };
  const before = viewOf(w, h, look);
  const page = { x: before.ox + at.x / before.s, y: before.oy + at.y / before.s };
  const zoomed = zoomAt(look, w, h, at.x, at.y, 1.5);
  const after = viewOf(w, h, zoomed);
  near(after.s, before.s * 1.5);
  near(after.ox + at.x / after.s, page.x, 1e-6);
  near(after.oy + at.y / after.s, page.y, 1e-6);
  const { min, max } = zoomLimits(w, h);
  near(zoomAt(look, w, h, 800, 450, 1000).s, max);
  near(zoomAt(look, w, h, 800, 450, 0.0001).s, min);
});

test("the home look is always within the limits, however much a margin takes", () => {
  const { min } = zoomLimits(1920, 1080, { left: 1700 });
  assert.ok(homeLook(1920, 1080, { left: 1700 }).s >= min);
});

test("panning follows the hand, and never loses the stage off the screen", () => {
  const w = 1920, h = 1080;
  const look = zoomAt(homeLook(w, h), w, h, 960, 540, 2);
  const moved = panBy(look, 100, -50, w, h);
  near(moved.cx, look.cx - 100 / look.s);
  near(moved.cy, look.cy + 50 / look.s);
  const flung = viewOf(w, h, panBy(look, 1e6, 1e6, w, h));
  const overlapX = Math.min(flung.ox + flung.visW, REF.W) - Math.max(flung.ox, 0);
  const overlapY = Math.min(flung.oy + flung.visH, REF.H) - Math.max(flung.oy, 0);
  assert.ok(overlapX > 0 && overlapY > 0, "some of the page is still on the screen");
});

test("clamping leaves a reasonable look alone", () => {
  const look = homeLook(1920, 1080, { left: 800 });
  assert.ok(sameLook(clampLook(look, 1920, 1080, { left: 800 }), look));
});

test("the wheel zooms in when rolled forward and out when rolled back, the same for lines and pixels", () => {
  assert.ok(wheelFactor(-100) > 1);
  assert.ok(wheelFactor(100) < 1);
  near(wheelFactor(100) * wheelFactor(-100), 1);
  near(wheelFactor(3, 1), wheelFactor(48, 0));
  assert.ok(wheelFactor(1e9) > 0, "a huge flick is still a sane step");
});

test("a glide starts where it was, ends where it goes, and changes scale by ratio", () => {
  const a = { s: 0.5, cx: 100, cy: 200 };
  const b = { s: 2, cx: 300, cy: 400 };
  assert.ok(sameLook(tweenLook(a, b, 0), a));
  assert.ok(sameLook(tweenLook(a, b, 1), b));
  near(tweenLook(a, b, 0.5).s, 1);
  assert.ok(sameLook(tweenLook(a, b, -1), a) && sameLook(tweenLook(a, b, 2), b));
});

test("the page's frame on the window: at home it sits inside the room left, and zoomed in it runs past every edge", async () => {
  const { pageFrame } = await import("../scripts/core/look.mjs");
  const w = 2560, h = 1271, m = { left: 1080, right: 48, top: 35, bottom: 305 };
  const f = pageFrame(viewOf(w, h, homeLook(w, h, m)));
  assert.ok(f.left >= m.left && f.right <= w - m.right && f.top >= m.top && f.bottom <= h - m.bottom, JSON.stringify(f));
  const close = pageFrame(viewOf(w, h, zoomAt(homeLook(w, h, m), w, h, (f.left + f.right) / 2, (f.top + f.bottom) / 2, 4)));
  assert.ok(close.left < 0 && close.top < 0 && close.right > w && close.bottom > h, "zoomed right in: nothing is framed off");
});
