#!/usr/bin/env node
/**
 * Screenshots of the GM's tools in a real Foundry, for design/gm-book.md's before-and-after report.
 *
 *   node tools/book/shoot.mjs before [--out reviews/gm-book-shots] [--only name,name]
 *   node tools/book/shoot.mjs after  [--out reviews/gm-book-shots] [--only name,name]
 *
 * Drives the playtest rig's Foundry (tools/playtest, port 30100) with the rig's own Chrome and join routine: a real GPU,
 * real clicks, one browser context per user. Each plan is a list of shots; a shot sets the screen up (through the
 * module's own functions or a real click) and saves `<out>/<plan>/<NN>-<name>.png` at 2560 x 1271 (her real window). Nothing here writes
 * to the repo except the pictures.
 */

import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO } from "../playtest/paths.mjs";
import { readBook } from "./build.mjs";
// The "after" plan shot the old plot's pages, in states played by tools/book/playthrough.mjs. Both are retired (D154,
// attic/quarantine/old-plot/tools/book/); the 2.0 pages get their own plan as they are built.

const { books: BOOKS } = await readBook();

const args = process.argv.slice(2);
const plan = args[0];
if (plan === "before") {
  // The "before" shots were the retired Scene Runner (bd bi-jrj); they were taken for the review and are kept in
  // reviews/gm-book-shots/before. There is nothing left to shoot them from.
  console.error("shoot.mjs before: the Scene Runner is retired; the before shots are kept in reviews/gm-book-shots/before.");
  process.exit(2);
}
const opt = (name, fallback = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const outRoot = path.resolve(REPO, opt("out", "reviews/gm-book-shots"));
const only = opt("only") ? new Set(opt("only").split(",")) : null;
// Ingram's GM window: a 16:9 4K monitor at 150% scaling is a 2560 x 1440 desktop, and her browser leaves 2560 x 1271 of
// it to the page. Shot at that CSS size so every layout decision is the one she will see.
const VIEW = { width: Number(opt("width", 2560)), height: Number(opt("height", 1271)) };

const MOD = "/modules/blank-inheritance/scripts";
const EP1 = "episode-c1e1-mothers-maiden-name";

/* ------------------------------------------------------------------ helpers run inside the page */

const inPage = {
  /** Close every open application window and dialog except the ones the module keeps docked. */
  async tidy(page) {
    await page.evaluate(async () => {
      // Framed windows and dialogs go; the docked chrome (deck, stage, script drawer) is frameless and stays.
      for (const app of [...(foundry.applications.instances?.values?.() ?? [])]) {
        if (app.options?.window?.frame === false) continue;
        try { await app.close({ animate: false }); } catch {}
      }
      // Transient pop-ups (the world-sync card, toasts) are the same in both builds and only hide what is being compared.
      ui.notifications?.clear?.();
      document.querySelectorAll("#notifications li, .notification, #chat-notifications .chat-message, #chat-notifications li").forEach((n) => n.remove());
    });
  },
  async runnerOn(page, briefId) {
    await page.evaluate(async (ep, brief) => {
      await game.modules.get("blank-inheritance").api.openSceneRunner(ep, brief);
    }, EP1, briefId);
    await sleep(2500);
  },
  async setRunnerFolds(page, folds, width) {
    await page.evaluate(async (f, w) => {
      await game.settings.set("blank-inheritance", "runnerFolds", f);
      await game.settings.set("blank-inheritance", "runnerWidth", w);
    }, folds, width);
    await sleep(1500);
  },
  async scrollRunnerTop(page) {
    await page.evaluate(() => document.querySelectorAll("#bi-scene-runner *").forEach((el) => { if (el.scrollTop) el.scrollTop = 0; }));
  }
};

/* ------------------------------------------------------------------ the plans */

const PLANS = {
  before: [
    {
      name: "arrival",
      caption: "The GM's screen on arrival: the deck, the Director Bar and the chalk row, with no script open.",
      run: async (page) => {
        await page.evaluate(async () => {
          const { unmountSceneRunner } = await import("/modules/blank-inheritance/scripts/foundry/scene-runner.mjs");
          unmountSceneRunner();
        });
        await sleep(1500);
      }
    },
    {
      name: "runner-from-up-here",
      caption: "From Up Here in the Scene Runner (default settings): a nine-minute speech, shown as seven cards.",
      run: async (page) => {
        await inPage.setRunnerFolds(page, {}, 0);
        await inPage.runnerOn(page, "episode-c1e1--from-up-here");
        await inPage.scrollRunnerTop(page);
      }
    },
    {
      name: "runner-intake-medicals",
      caption: "Intake Medicals in the Scene Runner (default settings): seventeen beats, eight check pills.",
      run: async (page) => {
        await inPage.runnerOn(page, "episode-c1e1--intake-medicals");
        await inPage.scrollRunnerTop(page);
      }
    },
    {
      name: "runner-intake-as-found",
      caption: "The same scene in the state the review found it: \"show every beat in full\" on, the drawer at 24% width.",
      run: async (page) => {
        await inPage.setRunnerFolds(page, { detail: true }, 0.2424);
        await inPage.runnerOn(page, "episode-c1e1--intake-medicals");
        await inPage.scrollRunnerTop(page);
      },
      after: async (page) => inPage.setRunnerFolds(page, {}, 0)
    },
    {
      name: "runner-assembly",
      caption: "Assembly (default settings): the Deputy Director's address, the longest scroll in the episode.",
      run: async (page) => {
        await inPage.runnerOn(page, "episode-c1e1--assembly");
        await inPage.scrollRunnerTop(page);
      }
    },
    {
      name: "check-console",
      caption: "Opening one of Intake Medicals' checks: the console covers the stage, and the outcomes live only in here.",
      run: async (page) => {
        await inPage.runnerOn(page, "episode-c1e1--intake-medicals");
        const pill = await page.$("#bi-scene-runner [data-action='openCheck']");
        if (pill) {
          await pill.evaluate((el) => el.scrollIntoView({ block: "center" }));
          await sleep(300);
          await pill.click();
        }
        await sleep(2500);
      },
      after: async (page) => {
        await page.evaluate(async () => {
          const m = await import("/modules/blank-inheritance/scripts/foundry/check-console.mjs");
          await m.closeCheckConsole({ record: false });
        });
        await sleep(800);
      }
    },
    {
      name: "drafted-modal",
      caption: "Pressing a running-order number loads the script and cues the table at once, behind a drafted-scene modal.",
      run: async (page) => {
        await inPage.runnerOn(page, "episode-c1e1--assembly");
        const step = await page.$("#bi-scene-runner [data-action='cueScene'][data-brief-id='episode-c1e1--kit-issue']");
        if (step) await step.click();
        await sleep(2500);
      },
      after: async (page) => {
        await page.evaluate(() => document.querySelectorAll(".application.dialog button[data-action='no'], dialog button[data-action='no']").forEach((b) => b.click()));
        await sleep(800);
      }
    },
    {
      name: "runner-flood-tunnel",
      caption: "Flood Tunnel Clearance (default settings): the first fight, two choice points and the Set Up Fight key.",
      run: async (page) => {
        await inPage.runnerOn(page, "episode-c1e1--flood-tunnel");
        await inPage.scrollRunnerTop(page);
      }
    },
    {
      name: "player-screen",
      player: "PT Player 1",
      caption: "A player's screen during the same session: nothing keeps what has been said.",
      run: async () => {}
    }
  ],
  after: [
    {
      name: "book-arrival",
      caption: "Arrival: the Book is a labelled key on the left edge of the screen. One press opens it; nothing else on the GM's screen has to change.",
      run: async (page) => {
        await book.reset(page);
        await book.mount(page, false);
      }
    },
    {
      name: "book-from-up-here",
      caption: "From Up Here: the point in one plain line, the speech as one continuous text with its length in minutes, one key to read it out, and the line that sets up the next scene.",
      run: async (page) => book.openOn(page, "c1e1", "c1e1-from-up-here")
    },
    {
      name: "book-read-out",
      caption: "Read out: the speech one page at a time in 28px type, Space for the next page. Every page turned is filed for the players in The Story So Far.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-from-up-here");
        await book.click(page, "[data-action='readOut']");
      },
      after: async (page) => book.click(page, "[data-action='readClose']")
    },
    {
      name: "book-intake-open",
      caption: "Intake Medicals, Open: the point, what earlier choices change here (with the players' names), the read-aloud, and Then say: the options, said out loud.",
      state: "c1e1-intake-medicals",
      run: async (page) => book.openOn(page, "c1e1", "c1e1-intake-medicals")
    },
    {
      name: "book-intake-play",
      caption: "Intake Medicals, Play: the whole scene on one screen as typed cards (Choice, Look, Talk), each saying what it pays and what it can change, with secret rolls marked.",
      state: "c1e1-intake-medicals",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-intake-medicals");
        await book.part(page, "play");
      }
    },
    {
      name: "book-intake-card-open",
      caption: "One card opened in place: all four results on the card, each with what it makes true later. Pressing a result records it; no modal, and the board stays where it was.",
      state: "c1e1-intake-medicals",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-intake-medicals");
        await book.part(page, "play");
        await book.click(page, "[data-action='focusLever'][data-lever-id='the-desk']");
      }
    },
    {
      name: "book-assembly-open",
      caption: "Assembly, Open: the Deputy Director's address cut to about 260 words; the rest of what he knows became answers the players pull with their questions.",
      state: "c1e1-assembly",
      run: async (page) => book.openOn(page, "c1e1", "c1e1-assembly")
    },
    {
      name: "book-assembly-faces",
      caption: "Assembly: \"whose face do you watch?\" is a choice for each player, and each answer is remembered: Brack, Wren, Shucks and the elf at the end all notice back, in later scenes.",
      state: "c1e1-assembly",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-assembly");
        await book.part(page, "play");
        await book.click(page, "[data-action='focusLever'][data-lever-id='whose-face-do-you-watch']");
      }
    },
    {
      name: "book-go-live-armed",
      caption: "Reading ahead never moves the table. Go live is one-way, so the first press arms it and says exactly what will happen; the second press does it. No modal, nothing can stack.",
      state: "c1e1-assembly",
      live: "c1e1-intake-medicals",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-kit-issue");
        await book.click(page, "[data-action='goLive']");
      }
    },
    {
      name: "book-ask-the-players",
      caption: "A choice put to every screen: the question to read aloud, every option with the player's line and the GM's line, and the answers arriving live.",
      state: "c1e1-the-road-in",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-the-road-in");
        await book.part(page, "play");
        await book.click(page, "[data-action='focusLever'][data-lever-id='how-do-you-come-into-kurose']");
        await book.click(page, "[data-action='askPlayers'][data-lever-id='how-do-you-come-into-kurose']");
        await book.fakePicks(page, { 1: "the-tram", 2: "the-ferry", 4: "i-live-here" });
      }
    },
    {
      name: "player-choice-prompt",
      player: "PT Player 1",
      caption: "The same question on a player's screen (Susumu's): the options in plain words, no dice, and Something else always there.",
      run: async (page) => sleep(1500),
      after: async () => {}
    },
    {
      name: "book-flood-tunnel-play",
      caption: "Flood Tunnel Clearance after a full session: every earlier choice lands on the card it changes, with names. Workshop +2, the stamp on the crates, the vial at the top.",
      state: "c1e1-flood-tunnel",
      run: async (page) => {
        await book.closePrompt(page);
        await book.openOn(page, "c1e1", "c1e1-flood-tunnel");
        await book.part(page, "play");
      }
    },
    {
      name: "book-flood-tunnel-fight",
      caption: "The fight card: who is at risk (mechanically easy, narratively hard), the one-way Set up the fight, and how it ends as a choice that carries into Episode Two.",
      state: "c1e1-flood-tunnel",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-flood-tunnel");
        await book.part(page, "play");
        await book.click(page, "[data-action='focusLever'][data-lever-id='the-nest']");
      }
    },
    {
      name: "book-flood-tunnel-land",
      caption: "Flood Tunnel, Land: three ways it can end, what each makes true, what the players are told. Stamping is provisional until the scene is closed.",
      state: "c1e1-flood-tunnel",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-flood-tunnel");
        await book.part(page, "land");
        await book.click(page, "[data-action='stamp'][data-landing-id='line-runs']");
      }
    },
    {
      name: "book-as-discussed",
      caption: "Episode Two opens on what Episode One left behind: the vial filed so people would see, and Manako's number in someone's pocket.",
      state: "c1e2-as-discussed",
      run: async (page) => book.openOn(page, "c1e2", "c1e2-as-discussed")
    },
    {
      name: "book-record",
      caption: "The Record: where every person stands with the group now, everything that has become true and who made it so, the threads, and the session so far in plain words.",
      state: "c1e2-the-range",
      run: async (page) => {
        await book.openOn(page, "c1e2", "c1e2-the-range");
        await book.click(page, "[data-action='drawer'][data-drawer='record']");
      }
    },
    {
      name: "book-episode",
      caption: "The episode at a glance: every scene with its shape and length, how each closed scene landed, and which scene is live. Pressing one only opens it for reading.",
      state: "c1e2-first-contact",
      run: async (page) => {
        await book.openOn(page, "c1e2", "c1e2-first-contact");
        await book.click(page, "[data-action='drawer'][data-drawer='episode']");
      }
    },
    {
      name: "book-first-contact",
      caption: "First Contact, Open: the rise, Vetch's order and Wren's answer as one read-aloud, and Then say: three targets, the order, the choice that is each player's own.",
      state: "c1e2-first-contact",
      run: async (page) => book.openOn(page, "c1e2", "c1e2-first-contact")
    },
    {
      name: "book-hearing",
      caption: "The Hearing: choices from both episodes come back at once, at the top and on the cards: the report on the sea wall, the note on the desk, the question at Assembly, the civics lesson.",
      state: "c1e2-the-hearing",
      run: async (page) => book.openOn(page, "c1e2", "c1e2-the-hearing")
    },
    {
      name: "book-hearing-wide",
      caption: "The same scene with the Book drawn wide: three columns of cards, and further down, people with attitude dials. The width is the Book's own edge, dragged by the grip on it (a double-click puts it back).",
      state: "c1e2-the-hearing",
      run: async (page) => {
        await book.openOn(page, "c1e2", "c1e2-the-hearing");
        await book.part(page, "play");
        await page.evaluate(async () => game.settings.set("blank-inheritance", "bookWidth", Math.round(window.innerWidth * 0.5)));
      },
      after: async (page) => page.evaluate(async () => game.settings.set("blank-inheritance", "bookWidth", 0))
    },
    {
      name: "book-secrets",
      caption: "Secrets are the one dark surface on the page, closed until pressed, and never inline with anything read aloud.",
      state: "c1e2-the-hearing",
      run: async (page) => {
        await book.openOn(page, "c1e2", "c1e2-the-hearing");
        await book.part(page, "play");
        await page.evaluate(() => {
          const d = document.querySelector("#bi-book .bi-book__secrets");
          if (d) { d.open = true; d.scrollIntoView({ block: "center" }); }
        });
        await sleep(600);
      }
    },
    {
      name: "book-the-names",
      caption: "The last scene: six choices from two episodes come back once more in the closing montage, before the names on the board.",
      state: "c1e2-the-names",
      run: async (page) => book.openOn(page, "c1e2", "c1e2-the-names")
    },
    {
      name: "player-story-so-far",
      player: "PT Player 1",
      caption: "A player's screen: The Story So Far, every read-aloud the GM read and every scene's outcome, kept where any player can read it again.",
      run: async (page) => {
        await page.evaluate(async () => {
          document.querySelectorAll(".application").forEach((a) => { if (/induction/i.test(a.id ?? "")) a.remove(); });
          const entry = game.journal.find((j) => j.getFlag("blank-inheritance", "storySoFar"));
          await entry?.sheet?.render(true, { width: 980, height: 1000 });
        });
        await sleep(2500);
      }
    }
  ]
};

/* ------------------------------------------------------------------ the Book, driven like a GM would */

let SEATS = null;
const book = {
  /** The test seats, in seat order (PT Player 1-6), as the playthrough expects them. */
  async seats(page) {
    if (!SEATS) SEATS = await page.evaluate(() => game.users.filter((u) => !u.isGM).sort((a, b) => a.name.localeCompare(b.name)).map((u) => ({ id: u.id, name: u.character?.name ?? u.name })));
    return SEATS;
  },
  /** A fresh run state, so every shot starts from the same place. */
  async reset(page) {
    await page.evaluate(async () => {
      await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: null, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
      await game.settings.set("blank-inheritance", "bookWidth", 0);
    });
    await sleep(500);
  },
  /** The state a real session would have at `stop`: tools/book/playthrough.mjs, played with the Book's own functions. */
  async stateAt(page, stop, { live = null } = {}) {
    // Each shot starts with no question or check out on the table.
    await book.closePrompt(page);
    await page.evaluate(async () => {
      const m = await import("/modules/blank-inheritance/scripts/foundry/check-console.mjs");
      await m.closeCheckConsole({ record: false });
    });
    throw new Error(`shoot.mjs: a played state (until ${stop}) came from the old plot's playthrough, which is retired to attic/quarantine/old-plot/tools/book/playthrough.mjs`);
    const state = null;
    if (live) {
      state.live = live;
      state.liveSince = Date.now() - 14 * 60_000;
    } else state.liveSince = Date.now() - 14 * 60_000;
    await page.evaluate(async (s) => game.settings.set("blank-inheritance", "bookState", s), state);
    await sleep(800);
    // The canvas shows the live scene's backdrop, as it would at the table.
    const liveScene = BOOKS.flatMap((b) => b.scenes).find((x) => x.id === state.live);
    const moved = await page.evaluate(async (briefRef) => {
      const scene = game.scenes.find((x) => x.getFlag("blank-inheritance", "briefRef") === briefRef && x.getFlag("blank-inheritance", "kind") !== "sub");
      if (!scene || scene.active) return false;
      await scene.activate();
      return true;
    }, liveScene?.backdrop ?? null);
    if (moved) await sleep(5000);
  },
  async mount(page, open = true) {
    await page.evaluate(async (o) => {
      const api = game.modules.get("blank-inheritance").api;
      const b = foundry.applications.instances.get("bi-book") ?? api.toggleBook();
      if (b && b.isOpen !== o) b.setOpen(o);
    }, open);
    await sleep(1500);
  },
  async openOn(page, episode, scene) {
    await page.evaluate(async (e, s) => {
      await game.modules.get("blank-inheritance").api.openBook(e, s);
    }, episode, scene);
    await sleep(1800);
    await page.evaluate(() => document.querySelectorAll("#bi-book .bi-book__body").forEach((b) => (b.scrollTop = 0)));
  },
  async part(page, part) {
    await book.click(page, `[data-action='part'][data-part='${part}']`);
  },
  async click(page, selector) {
    const el = await page.$(`#bi-book ${selector}`);
    if (!el) throw new Error(`no ${selector} in the Book`);
    await el.evaluate((node) => node.scrollIntoView({ block: "nearest" }));
    await sleep(200);
    await el.click();
    await sleep(1300);
  },
  /** Answers arriving from the players, written the way their own clients write them. */
  async fakePicks(page, bySeat) {
    const seats = await book.seats(page);
    const picks = Object.fromEntries(Object.entries(bySeat).map(([n, option]) => [seats[Number(n) - 1].id, option]));
    await page.evaluate(async (p) => {
      const s = foundry.utils.deepClone(game.settings.get("blank-inheritance", "choicePrompt"));
      if (s?.prompt) {
        s.prompt.picks = p;
        await game.settings.set("blank-inheritance", "choicePrompt", s);
      }
    }, picks);
    await sleep(1200);
  },
  async closePrompt(page) {
    await page.evaluate(async () => {
      const m = await import("/modules/blank-inheritance/scripts/foundry/choice-prompt.mjs");
      await m.closeChoicePrompt();
    });
    await sleep(600);
  },
  /** File what a session up to the end of Episode Two would have filed in The Story So Far. */
  async fileStory(page) {
    await page.evaluate(async (books) => {
      for (const j of game.journal.filter((x) => x.getFlag("blank-inheritance", "storySoFar"))) await j.delete();
      const { fileToStory } = await import("/modules/blank-inheritance/scripts/foundry/story-so-far.mjs");
      const state = game.settings.get("blank-inheritance", "bookState");
      for (const b of books) {
        for (const s of b.scenes) {
          if (!state.landings?.[s.id]?.closed) continue;
          const place = { sceneId: s.id, n: b.number * 100 + s.order, title: `E${b.number} · ${s.order}. ${s.title}` };
          for (const r of s.open.read) await fileToStory({ ...place, key: r.id, kind: "read", paragraphs: r.paragraphs });
          const landing = s.landings.find((l) => l.id === state.landings[s.id].id);
          if (landing?.told) await fileToStory({ ...place, key: "told", kind: "told", paragraphs: [landing.told] });
        }
      }
    }, BOOKS.map((b) => ({ number: b.episode.number, scenes: b.scenes.map((s) => ({ id: s.id, order: s.order, title: s.title, open: { read: s.open.read }, landings: s.landings.map((l) => ({ id: l.id, told: l.told })) })) })));
    await sleep(500);
  }
};

/* ------------------------------------------------------------------ one page */

// `page`: one page of the Book, its three parts, at her window, from a clean run state (2.0's stage 5):
//   node tools/book/shoot.mjs page --episode e0 --scene e0-the-induction
if (plan === "page") {
  const episode = opt("episode");
  const sceneId = opt("scene");
  if (!episode || !sceneId) {
    console.error("shoot.mjs page --episode <episode id> --scene <page id>");
    process.exit(2);
  }
  PLANS.page = ["open", "play", "land"].map((part) => ({
    name: `${sceneId}-${part}`,
    caption: `${sceneId}: ${part}`,
    run: async (page) => {
      await page.evaluate(async (e) => {
        await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: e, reading: null, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
      }, episode);
      await book.mount(page, true);
      await book.openOn(page, episode, sceneId);
      await book.part(page, part);
      await sleep(800);
    }
  }));
}

/* ------------------------------------------------------------------ run */

async function main() {
  const shots = PLANS[plan];
  if (!shots) throw new Error(`no plan "${plan}" (${Object.keys(PLANS).join(", ")})`);
  const dir = path.join(outRoot, plan);
  await mkdir(dir, { recursive: true });
  const browser = await launchChrome();
  try {
    const gmContext = await browser.createBrowserContext();
    const gm = await gmContext.newPage();
    await gm.setViewport(VIEW);
    await joinFoundry(gm, "Gamemaster");
    await sleep(15000); // world-sync at GM login, and its whispered card
    let n = 0;
    const manifestFile = path.join(dir, "manifest.json");
    let manifest = {};
    try {
      manifest = JSON.parse(await readFile(manifestFile, "utf8"));
    } catch {}
    for (const shot of shots) {
      n += 1;
      if (only && !only.has(shot.name)) continue;
      let page = gm;
      let ctx = null;
      if (shot.player) {
        ctx = await browser.createBrowserContext();
        page = await ctx.newPage();
        await page.setViewport(VIEW);
        await joinFoundry(page, shot.player);
        await sleep(8000);
      } else await inPage.tidy(gm);
      if (shot.state) await book.stateAt(gm, shot.state, { live: shot.live ?? null });
      if (shot.name === "player-story-so-far") {
        await book.stateAt(gm, "c1e2-the-names");
        await book.fileStory(gm);
      }
      await shot.run(page);
      const file = path.join(dir, `${String(n).padStart(2, "0")}-${shot.name}.png`);
      await page.screenshot({ path: file });
      console.log(`shot ${path.relative(REPO, file)} — ${shot.caption}`);
      manifest[`${String(n).padStart(2, "0")}-${shot.name}`] = { caption: shot.caption, player: shot.player ?? null };
      if (shot.after) await shot.after(page);
      if (ctx) await ctx.close();
    }
    await writeFile(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
