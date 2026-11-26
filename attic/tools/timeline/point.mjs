#!/usr/bin/env node
// Point at something on Ingram's open plot timeline, or ask what she has open (design/narrative-agent.md §4).
//
//   node tools/timeline/point.mjs <id> ["a few words"]   open it on every open timeline page; if she is typing, it waits
//                                                         on a card with a "Show me" button instead of jumping
//   node tools/timeline/point.mjs --what                 what she has open right now, in words, with its id
//   node tools/timeline/point.mjs --link <id>            the address that opens it, for the chat
//   ... --port N                                          a timeline on another port than 4193
//
// <id> is anything the page can open: a fact, scene, beat, chapter, question, idea, thread, person or place, decision
// record (D085) or Book, or a view (play, strip, entities, decisions). Nothing here touches canon.
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { snapshot } from "../story/snapshot.mjs";
import { itemRef, itemTitle } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";
import { DEFAULT_PORT } from "./server.mjs";

/** Ask the running timeline server; resolves { status, body } or rejects with ECONNREFUSED when it isn't running. */
export function ask(port, method, p, body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({ host: "127.0.0.1", port, path: p, method, headers: { host: `localhost:${port}`, ...(data ? { "content-type": "application/json", "content-length": Buffer.byteLength(data) } : {}) } }, (res) => {
      let text = "";
      res.on("data", (d) => { text += d; });
      res.on("end", () => { let parsed = null; try { parsed = JSON.parse(text); } catch { parsed = text; } resolve({ status: res.statusCode, body: parsed }); });
    });
    req.on("error", reject);
    req.setTimeout(5000, () => req.destroy(new Error("the timeline did not answer")));
    req.end(data);
  });
}

/** Ids in canon that contain `raw`, for a helpful "did you mean". */
export function nearIds(snap, raw, limit = 6) {
  const q = String(raw).toLowerCase();
  const all = [...(snap.facts || []), ...(snap.entities || []), ...(snap.scenes || []), ...(snap.chapters || []), ...(snap.questions || []), ...(snap.threads || [])].map((x) => x.id);
  return all.filter((id) => id.toLowerCase().includes(q) || q.includes(id.toLowerCase())).slice(0, limit);
}

const ago = (iso) => {
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  return s < 60 ? `${s} seconds ago` : s < 3600 ? `${Math.round(s / 60)} minutes ago` : `${Math.round(s / 3600)} hours ago`;
};

export async function main(argv) {
  const portAt = argv.indexOf("--port");
  const port = portAt >= 0 ? Number(argv[portAt + 1]) : DEFAULT_PORT;
  const args = portAt < 0 ? argv : argv.filter((a, i) => i !== portAt && i !== portAt + 1);
  const notRunning = `The timeline isn't running on port ${port}. Start it (the browser pane's "plot-timeline" preview, or \`npm run timeline\`) and try again.`;
  if (!args.length) { console.log("Usage: point.mjs <id> [\"a few words\"] | --what | --link <id>   [--port N]"); return 1; }

  if (args[0] === "--what") {
    let focus;
    try { focus = (await ask(port, "GET", "/api/focus")).body; } catch { console.log(notRunning); return 1; }
    if (!focus.pages) { console.log("No timeline page is open, so there is nothing she is looking at there."); return 0; }
    if (!focus.viewing) { console.log(`The timeline is open (${focus.pages} page${focus.pages === 1 ? "" : "s"}) with nothing selected.`); return 0; }
    const snap = snapshot();
    const ref = itemRef(snap, focus.viewing.id);
    console.log(`She has open (${ago(focus.viewing.at)}): ${ref ? itemTitle(snap, ref, { max: 400 }) : focus.viewing.id}\nid: ${focus.viewing.id}${focus.sandbox ? "\n(this timeline is the sandbox, a scratch copy)" : ""}`);
    return 0;
  }

  const link = args[0] === "--link";
  const raw = link ? args[1] : args[0];
  const note = link ? "" : args.slice(1).join(" ");
  const snap = snapshot();
  const ref = itemRef(snap, raw);
  if (!ref) {
    const near = nearIds(snap, raw);
    console.log(`Canon has nothing called "${raw}" (it may have been merged: take ids from \`story context\`).${near.length ? ` Close: ${near.join(", ")}` : ""}`);
    return 1;
  }
  const address = `http://localhost:${port}/#${encodeURIComponent(ref)}`;
  if (link) { console.log(address); return 0; }
  let res;
  try { res = await ask(port, "POST", "/api/point", { id: ref, note }); } catch { console.log(`${notRunning}\nThe link, for when it is: ${address}`); return 1; }
  if (res.status !== 200 || !res.body?.ok) { console.log(`The timeline refused: ${res.body?.error || res.status}`); return 1; }
  const pages = res.body.pages;
  console.log(pages
    ? `On her screen (${pages} open page${pages === 1 ? "" : "s"}): ${itemTitle(snap, ref)}`
    : `No timeline page is open to show it on. The link: ${address}`);
  return 0;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) process.exitCode = await main(process.argv.slice(2));
