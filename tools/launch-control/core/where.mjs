// Where each problem on a scene's ladder can best be fixed: the file it lives in and, where the Timeline holds it, the item to
// point at. The ladder says what is wrong; this says where to go. Pure.

/** "old-town-drains → old-town-drains.smuggled-crates: promised here, not told yet" (canon's own finding, put into words). */
const FACT_PROMISED = /^([a-z0-9-]+) → ([a-z0-9-]+(?:\.[a-z0-9-]+)+): promised here, not told yet$/;

/**
 * Give every item on a ladder's rungs the file it lives in (`file`) and, for a fact the scene promises and does not tell,
 * the Timeline item to open (`point`). `files` is the row's { scene, place } as the snapshot builds it. Changes `rungs`.
 */
export function annotateItems(rungs, files) {
  for (const it of rungs.checks?.items || []) {
    // A check about the place (it is approximate, it has no depth) is mended on the location, the others in the scene.
    if (it.pass === "place" && files.place) it.file = `data/locations/${files.place}.json`;
    else if (files.scene) it.file = files.scene;
  }
  for (const it of rungs.seams?.items || []) {
    const promised = String(it.text).match(FACT_PROMISED);
    if (promised) {
      it.point = promised[2];
      it.file = `canon/world/${promised[1]}.md`;
    } else if (files.scene) it.file = files.scene;
  }
  return rungs;
}
