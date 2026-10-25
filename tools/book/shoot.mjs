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

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { joinFoundry, launchChrome, sleep } from "../playtest/browser/chrome.mjs";
import { REPO } from "../playtest/paths.mjs";

const args = process.argv.slice(2);
const plan = args[0];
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
      caption: "The GM's screen on arrival: the Book is a labelled key on the left edge, and nothing else has changed.",
      run: async (page) => {
        await book.reset(page);
        await page.evaluate(() => game.modules.get("blank-inheritance").api.toggleBook() && null);
        await page.evaluate(() => { const b = foundry.applications.instances.get("bi-book"); if (b?.isOpen) b.setOpen(false); });
        await sleep(1500);
      }
    },
    {
      name: "book-from-up-here-open",
      caption: "From Up Here: the point in one line, the speech as one continuous text, a Read out key, and the line that sets up the next scene.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-from-up-here");
      }
    },
    {
      name: "book-read-out",
      caption: "Read out: one page of the speech at a time, in large type, Space for the next; each page turned is filed for the players.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-from-up-here");
        await book.click(page, "[data-action='readOut']");
      },
      after: async (page) => book.click(page, "[data-action='readClose']")
    },
    {
      name: "book-intake-open",
      caption: "Intake Medicals, Open: the point, what earlier choices change here (with names), the read-aloud, and Then say: the options, spoken.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-intake-medicals");
      }
    },
    {
      name: "book-intake-play",
      caption: "Intake Medicals, Play: every option in the scene on one screen, each tile saying what it pays and what it can change.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-intake-medicals");
        await book.click(page, "[data-action='part'][data-part='play']");
      }
    },
    {
      name: "book-intake-lever-open",
      caption: "One tile opened in place: all four results with what each makes true, the roll, and who rolled what. No modal; the board stays put.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-intake-medicals");
        await book.click(page, "[data-action='part'][data-part='play']");
        await book.click(page, "[data-action='focusLever'][data-lever-id='the-desk']");
      }
    },
    {
      name: "book-intake-land",
      caption: "Intake Medicals, Land: the ways the scene can end, what each makes true later, and what the players are told.",
      run: async (page) => {
        await book.openOn(page, "c1e1", "c1e1-intake-medicals");
        await book.click(page, "[data-action='part'][data-part='land']");
      }
    }
  ]
};

/* ------------------------------------------------------------------ the Book, driven like a GM would */

const book = {
  /** A fresh run state, so every shot starts from the same place. */
  async reset(page) {
    await page.evaluate(async () => {
      await game.settings.set("blank-inheritance", "bookState", { version: 1, episode: "c1e1", reading: null, live: null, liveSince: null, flags: {}, picks: {}, attitudes: {}, landings: {}, results: {}, read: {}, threads: {}, events: [] });
      await game.settings.set("blank-inheritance", "bookSize", "comfortable");
    });
    await sleep(500);
  },
  async openOn(page, episode, scene) {
    await page.evaluate(async (e, s) => {
      await game.modules.get("blank-inheritance").api.openBook(e, s);
    }, episode, scene);
    await sleep(2000);
  },
  async click(page, selector) {
    const el = await page.$(`#bi-book ${selector}`);
    if (!el) throw new Error(`no ${selector} in the Book`);
    await el.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await sleep(200);
    await el.click();
    await sleep(1200);
  }
};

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
      await shot.run(page);
      const file = path.join(dir, `${String(n).padStart(2, "0")}-${shot.name}.png`);
      await page.screenshot({ path: file });
      console.log(`shot ${path.relative(REPO, file)} — ${shot.caption}`);
      if (shot.after) await shot.after(page);
      if (ctx) await ctx.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
