/**
 * The dice's settings (dice.md §12.1) and their window. Each is a real Foundry setting, so Foundry keeps it: a player's
 * own choices are client scope (their browser), the table's are world scope (the GM's). They are gathered in one Dice
 * window, opened from Stagecraft's section of Configure Settings, so they do not flood the list.
 */

import { NS } from "./scene-data.mjs";

const CHOICES = {
  diceSize: ["normal", "small", "large"],
  diceFinish: ["house", "red", "ivory", "glass"],
  diceNumerals: ["shippori", "signika"]
};

/** Every dice setting: [key, scope, kind, default]. The window lists them in this order. */
export const DICE_SETTINGS = Object.freeze([
  ["dice", "client", "bool", true],
  ["diceSize", "client", "choice", "normal"],
  ["diceFinish", "client", "choice", "house"],
  ["diceHold", "client", "bool", true],
  ["diceLook", "client", "bool", true],
  ["diceTable", "world", "bool", true],
  ["diceMost", "world", "range", 40],
  ["diceNumerals", "world", "choice", "shippori"],
  ["diceReact", "world", "bool", true]
]);

const label = (key, part = "Name") => `STAGECRAFT.DiceSettings.${key}_${part}`;

export function registerDiceSettings() {
  const F = foundry.data.fields;
  for (const [key, scope, kind, initial] of DICE_SETTINGS) {
    let type;
    if (kind === "bool") type = new F.BooleanField({ initial });
    else if (kind === "range") type = new F.NumberField({ required: true, nullable: false, integer: true, min: 10, max: 60, step: 5, initial });
    else type = new F.StringField({ required: true, blank: false, initial, choices: Object.fromEntries(CHOICES[key].map((c) => [c, label(key, c)])) });
    game.settings.register(NS, key, {
      name: label(key), hint: label(key, "Hint"), scope, config: false, type,
      onChange: () => Hooks.callAll("stagecraft.settingsChanged", key)
    });
  }
  game.settings.registerMenu(NS, "diceMenu", {
    name: "STAGECRAFT.Dice.Menu.Name",
    label: "STAGECRAFT.Dice.Menu.Label",
    hint: "STAGECRAFT.Dice.Menu.Hint",
    icon: "fa-solid fa-dice-d20",
    type: diceWindowClass(),
    restricted: false
  });
}

/** What the dice settings say now, for foundry/dice.mjs. */
export function diceSettings() {
  const get = (k) => { try { return game.settings.get(NS, k); } catch { return DICE_SETTINGS.find((s) => s[0] === k)?.[3]; } };
  return {
    show: get("dice") !== false,
    size: { small: 0.8, large: 1.25 }[get("diceSize")] ?? 1,
    finish: get("diceFinish") ?? "house",
    hold: get("diceHold") !== false,
    look: get("diceLook") !== false,
    table: get("diceTable") !== false,
    most: Number(get("diceMost")) || 40,
    numerals: get("diceNumerals") ?? "shippori",
    react: get("diceReact") !== false && get("diceLook") !== false
  };
}

/**
 * The Dice window: every dice setting this user may change (a player sees only their own; the GM sees the table's too),
 * written when Save is pressed. Made when the settings are registered (Foundry's classes exist only inside Foundry).
 */
let made = null;
function diceWindowClass() {
  if (made) return made;
  made = class DiceSettingsWindow extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "stagecraft-dice-settings",
    tag: "form",
    classes: ["stagecraft-dice-settings"],
    window: { title: "STAGECRAFT.Dice.Menu.Name", icon: "fa-solid fa-dice-d20" },
    position: { width: 520 },
    form: { handler: DiceSettingsWindow.#save, closeOnSubmit: true }
  };

  async _renderHTML() {
    const t = (k) => game.i18n.localize(k);
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const rows = [];
    for (const [key, scope, kind] of DICE_SETTINGS) {
      if (scope === "world" && !game.user.isGM) continue;
      const value = game.settings.get(NS, key);
      let input;
      if (kind === "bool") input = `<input type="checkbox" name="${key}" ${value ? "checked" : ""}>`;
      else if (kind === "range") input = `<input type="number" name="${key}" min="10" max="60" step="5" value="${Number(value)}">`;
      else input = `<select name="${key}">${CHOICES[key].map((c) => `<option value="${c}" ${c === value ? "selected" : ""}>${esc(t(label(key, c)))}</option>`).join("")}</select>`;
      rows.push(`<div class="form-group"><label>${esc(t(label(key)))}${scope === "world" ? ` <span class="scope">${esc(t("STAGECRAFT.Dice.Menu.Table"))}</span>` : ""}</label><div class="form-fields">${input}</div><p class="hint">${esc(t(label(key, "Hint")))}</p></div>`);
    }
    const div = document.createElement("div");
    div.className = "standard-form";
    div.innerHTML = `${rows.join("")}<footer class="form-footer"><button type="submit"><i class="fa-solid fa-floppy-disk"></i> ${esc(t("STAGECRAFT.Dice.Menu.Save"))}</button></footer>`;
    return div;
  }

  _replaceHTML(result, content) { content.replaceChildren(result); }

  static async #save(event, form) {
    for (const [key, scope, kind] of DICE_SETTINGS) {
      if (scope === "world" && !game.user.isGM) continue;
      const el = form.elements[key];
      if (!el) continue;
      const value = kind === "bool" ? el.checked : kind === "range" ? Math.max(10, Math.min(60, Number(el.value) || 40)) : el.value;
      if (value !== game.settings.get(NS, key)) await game.settings.set(NS, key, value);
    }
  }
  };
  return made;
}
