/**
 * What the bench checks share: how Chrome is started, and the GM's controls (module/stagecraft/scripts/foundry/rail.mjs)
 * pressed as a GM presses them, with the real mouse: on the stage behind its small Stage key, or in a home another module
 * gives them (#stagecraft-dock; in Foundry, the adventure's GM Book, opened with its own Stage key).
 *
 * Chrome draws with SwiftShader, its own processor-only renderer, unless a check is asked for the graphics card: the checks
 * prove what the stage does, and must never take the card from a game being played on the same machine. A check whose
 * subject is how fast something draws asks for `gpu`, and is run only when nothing else is on the card.
 */

/** Chrome's flags: SwiftShader unless `gpu` (then the graphics card, through Direct3D 11). */
export function chromeArgs({ gpu = false, width = 1920, height = 1080 } = {}) {
  return [
    ...(gpu ? ["--use-angle=d3d11", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
    `--window-size=${width},${height}`
  ];
}

/** One of the controls' six keys (a row of tabs along the panel's top): scene, cast, light, chalk, table, more. */
export const railKey = (key) => `.stagecraft-tabs .rail-key[data-key="${key}"]`;

/** The small key on the stage that opens the controls when nothing else gives them a home. */
export const STAGE_KEY = ".stagecraft-stagekey";

/** Is that key's panel open? */
export const panelOpen = (page, key) => page.evaluate((k) => { const body = document.getElementById(`stagecraft-panel-${k}`); return !!body && !body.hidden; }, key);

/** The middle of what matches, if it is drawn and something the pointer reaches there is it (or inside it); else null. */
const spotOf = (page, sel) => page.evaluate((sel) => {
  const b = document.querySelector(sel);
  if (!b || b.hidden || !b.getClientRects().length) return null;
  const r = b.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const top = document.elementFromPoint(x, y);
  return top && (top === b || b.contains(top)) ? { x, y } : null;
}, sel);

/**
 * Show the controls with real presses, as a GM would: the Stage key on the stage, or, in Foundry with the adventure, the GM
 * Book opened at its spine and its Stage key pressed. True once the panel's keys can be pressed.
 */
export async function showControls(page) {
  await page.bringToFront();
  const tab = () => spotOf(page, railKey("scene"));
  if (await tab()) return true;
  const key = await spotOf(page, STAGE_KEY);
  if (key) {
    await page.mouse.click(key.x, key.y);
    await new Promise((r) => setTimeout(r, 200));
    return !!(await tab());
  }
  if (!(await page.evaluate(() => !!document.getElementById("bi-book")))) return false;
  if (!(await page.evaluate(() => document.getElementById("bi-book").classList.contains("bi-book--open")))) {
    const spine = await spotOf(page, "#bi-book .bi-book__spine");
    if (spine) { await page.mouse.click(spine.x, spine.y); await new Promise((r) => setTimeout(r, 600)); }
  }
  const stage = await spotOf(page, '#bi-book [data-action="drawer"][data-drawer="stage"]');
  if (stage && !(await page.evaluate(() => !!document.querySelector("#bi-book [data-stage-dock] #stagecraft-dock")))) {
    await page.mouse.click(stage.x, stage.y);
    await new Promise((r) => setTimeout(r, 600));
  }
  return !!(await tab());
}

/**
 * Open one of the controls' sections with a real press on its key, as a GM would (nothing happens if it is open already),
 * showing the controls first. A page behind another gets no frames, so the page comes to the front first. True once open.
 */
export async function openPanel(page, key) {
  await page.bringToFront();
  if (await panelOpen(page, key)) return true;
  if (!(await showControls(page))) return false;
  if (await panelOpen(page, key)) return true;
  const at = await spotOf(page, railKey(key));
  if (!at) return false;
  await page.mouse.click(at.x, at.y);
  await new Promise((r) => setTimeout(r, 200));
  return panelOpen(page, key);
}

/** A point of the bare stage, right of the controls: no card, no box of chalk, nothing over it. */
export function bareSpot(page) {
  return page.evaluate(() => {
    const host = window.bench.host;
    for (let y = innerHeight * 0.3; y < innerHeight * 0.95; y += 40) {
      for (let x = innerWidth * 0.55; x < innerWidth * 0.95; x += 40) {
        if (document.elementFromPoint(x, y)?.tagName !== "CANVAS" || host.backend.pick(x, y)) continue;
        return { x: Math.round(x), y: Math.round(y) };
      }
    }
    return null;
  });
}
