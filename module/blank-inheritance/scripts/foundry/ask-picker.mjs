/**
 * Who a roll is asked of, picked as the GM asks it (her word, 2026-11-30: "When I ask for a roll I should have the option of
 * asking one player, multiple or all of them. Sometimes I want to setup a roll for anyone to be able to do, sometimes I'm
 * specifically asking specific people to roll something now."). One small dialog for every door to the check console: the
 * Book's Ask for the roll and a person's DC, the palette's ask, the director bar's Ask keys.
 *
 *   Roll now          the players ticked: a row of names, with All and In scene. In scene is the default when the party is
 *                     split (the Book's `here`), else All.
 *   Open to anyone    left standing for anyone to take when they choose: the first to roll, or each who wants to.
 *
 * Enter asks. Shift on the door's key skips the dialog and asks as the default would (defaultAsk).
 */
import { checkRoster } from "./check-console.mjs";
import { characterOf } from "./player-character.mjs";

// its words, by key under AskPicker (test/roll-modes.test.mjs holds each to lang/en.json)
const WORDS = ["BLANKINHERITANCE", "AskPicker"].join(".");
const say = (key) => game.i18n.localize(`${WORDS}.${key}`);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);

/** The default, with no dialog: asked now, of whoever is in the scene, else everyone. */
export const defaultAsk = (here = null) => ({ mode: "now", takers: "first", asked: Array.isArray(here) && here.length ? [...here] : null });

/**
 * Ask the GM how to ask. `here`: the players in the scene when the party is split (null when everyone is); `title`: what is
 * being asked for. Returns { mode, takers, asked } (asked null for everyone), or null when the GM thought better of it.
 */
export async function pickAsk({ here = null, title = "" } = {}) {
  if (!game.user?.isGM) return null;
  const roster = checkRoster().map((id) => game.users.get(id)).filter(Boolean);
  const inScene = Array.isArray(here) && here.length ? new Set(here) : null;
  const ticked = (u) => (inScene ? inScene.has(u.id) : true);
  const names = roster.map((u) => `<label class="bi-ask__who"><input type="checkbox" name="who" value="${esc(u.id)}" ${ticked(u) ? "checked" : ""}> ${esc(characterOf(u)?.name ?? u.name)}</label>`).join("");
  const content = `
    <div class="bi-ask">
      ${title ? `<p class="bi-ask__what">${esc(title)}</p>` : ""}
      <fieldset class="bi-ask__modes">
        <label class="bi-ask__mode"><input type="radio" name="mode" value="now" checked> <b>${esc(say("Now"))}</b> <span>${esc(say("NowHint"))}</span></label>
        <label class="bi-ask__mode"><input type="radio" name="mode" value="open"> <b>${esc(say("Open"))}</b> <span>${esc(say("OpenHint"))}</span></label>
      </fieldset>
      <fieldset class="bi-ask__players" data-for="now">
        <div class="bi-ask__row">${names || `<em>${esc(say("NoPlayers"))}</em>`}</div>
        <div class="bi-ask__quick">
          <button type="button" data-ask="all">${esc(say("All"))}</button>
          ${inScene ? `<button type="button" data-ask="scene">${esc(say("InScene"))}</button>` : ""}
          <button type="button" data-ask="none">${esc(say("None"))}</button>
        </div>
      </fieldset>
      <fieldset class="bi-ask__takers" data-for="open" hidden>
        <label><input type="radio" name="takers" value="first" checked> ${esc(say("First"))}</label>
        <label><input type="radio" name="takers" value="each"> ${esc(say("Each"))}</label>
      </fieldset>
    </div>`;
  return foundry.applications.api.DialogV2.prompt({
    window: { title: say("Title"), icon: "fa-solid fa-dice-d20" },
    classes: ["bi-ask-dialog"],
    content,
    ok: {
      label: say("Ask"),
      icon: "fa-solid fa-check",
      callback: (event, button) => {
        const form = button.form;
        const mode = form.elements.mode.value === "open" ? "open" : "now";
        const takers = form.elements.takers?.value === "each" ? "each" : "first";
        const picked = [...form.querySelectorAll('input[name="who"]:checked')].map((i) => i.value);
        if (mode === "now" && !picked.length) return null;
        const everyone = picked.length === roster.length;
        return { mode, takers, asked: mode === "open" || everyone ? null : picked };
      }
    },
    rejectClose: false,
    render: (event, dialog) => {
      const root = dialog.element ?? event?.target?.element;
      if (!root) return;
      const boxes = () => [...root.querySelectorAll('input[name="who"]')];
      root.querySelector('[data-ask="all"]')?.addEventListener("click", () => boxes().forEach((b) => { b.checked = true; }));
      root.querySelector('[data-ask="none"]')?.addEventListener("click", () => boxes().forEach((b) => { b.checked = false; }));
      root.querySelector('[data-ask="scene"]')?.addEventListener("click", () => boxes().forEach((b) => { b.checked = inScene?.has(b.value) ?? true; }));
      // the players' row for a roll asked now; the first-or-each choice for an open one
      const show = () => {
        const open = root.querySelector('input[name="mode"]:checked')?.value === "open";
        root.querySelector('[data-for="now"]').hidden = open;
        root.querySelector('[data-for="open"]').hidden = !open;
      };
      for (const r of root.querySelectorAll('input[name="mode"]')) r.addEventListener("change", show);
      show();
    }
  });
}
