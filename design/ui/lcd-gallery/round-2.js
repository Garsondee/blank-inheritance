// Round two of the deck's new modules (design gallery only, not module code). Builds each module as an HTML string
// so the same pieces render in round-2.html and, injected, on the real deck in the local Foundry for in-context shots.
// Needs seg.js (window.segText). Every size is in the deck's authored pixels (the deck scales them by --bi-deck-scale).
(function () {
  const seg = (text, kind = "seven", cls = "") => window.segText(text, { kind, cls });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---- Retro lamps: each condition drawn as an early dashboard warning lamp (24 x 24, low-poly) ----
  // Lit in its colour on dark glass; harm red, hindrance amber, help cyan. A cut (class "cut") is drawn in the glass's
  // own black so it reads as a gap in the lit shape.
  const ICON = {
    slowed: `<polygon points="3,16 5,11 8,8.5 13,8.5 16,11 17.5,16"/><polygon points="17,12.5 20.5,11 22.5,12.5 21,14.5 17.5,15"/><polygon points="4.5,15.5 7.5,15.5 7.5,19 4.5,19"/><polygon points="12.5,15.5 15.5,15.5 15.5,19 12.5,19"/><polygon points="3.4,14.6 1,16.6 3.6,16.6"/><polyline class="cut" points="6,15.6 8,11 13,11 15,15.6" fill="none" stroke-width="1.3"/>`,
    quickened: `<polygon points="3,15 6,11.5 11,10.5 15,11.5 17,13.5 16,16 11,16.5 7,17"/><polygon points="16,10 19.5,9 21.5,10.5 20.5,12.5 17,13"/><polygon points="17,10 16.4,3.6 18,3.6 18.9,9.3"/><polygon points="19.1,9.4 20,4.2 21.5,4.7 20.5,9.9"/><polygon points="14,15.5 18.4,18 17.6,19.2 13,16.6"/><polygon points="4,15.5 1.8,19.6 3.5,19.9 6.6,16.6"/>`,
    immobilized: `<circle cx="12" cy="12" r="6.6" fill="none" stroke-width="1.9"/><path fill-rule="evenodd" d="M10 8.4 H13.1 A2.5 2.5 0 0 1 13.1 13.4 H11.7 V15.8 H10 Z M11.7 9.9 V11.9 H13 A1 1 0 0 0 13 9.9 Z"/><path d="M4 6.2 A8.6 8.6 0 0 0 4 17.8" fill="none" stroke-width="1.7"/><path d="M20 6.2 A8.6 8.6 0 0 1 20 17.8" fill="none" stroke-width="1.7"/>`,
    fatigued: `<polygon fill="none" stroke-width="1.8" points="3,7.2 19,7.2 19,16.8 3,16.8"/><polygon points="19.6,10 21.6,10 21.6,14 19.6,14"/><polygon points="5,9.2 8,9.2 8,14.8 5,14.8"/>`,
    grabbed: `<circle cx="12" cy="4.8" r="2.5"/><polygon points="8.4,8.6 15.6,8.6 17.2,13 16.2,20 7.8,20 6.8,13"/><polyline class="cut" points="8,8.8 17.4,19.6" fill="none" stroke-width="1.8"/>`,
    frightened: `<polygon fill="none" stroke-width="1.9" stroke-linejoin="round" points="12,3 22,20 2,20"/><polygon points="11,8.6 13,8.6 13,15 11,15"/><polygon points="11,16.4 13,16.4 13,18.4 11,18.4"/>`,
    fire: `<polygon points="12,2.5 14.5,7 17.5,10.5 18,14.5 16,19 12,21 8,19 6,15 6.5,11.5 9,8.5 10,11 11.5,7"/><polygon class="cut" points="12,12.6 14.3,15.8 13.9,18.6 12,19.6 10.1,18.6 9.8,16"/>`,
    bleed: `<polygon points="12,3 16.5,10 18,14 17,17.5 14.5,20 12,20.6 9.5,20 7,17.5 6,14 7.5,10"/><polygon class="cut" points="9.2,14 10.4,13.4 10.8,16.6 12.4,18.2 11.6,19 9.6,17.4"/>`,
    hidden: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><polygon points="2.4,12 7,7.6 12,6.6 17,7.6 21.6,12"/><circle cx="12" cy="13.6" r="2.4"/>`,
    invisible: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><circle cx="12" cy="12" r="2.8"/><line class="cut" x1="4" y1="20.5" x2="20.5" y2="4" stroke-width="4"/><line x1="4" y1="20.5" x2="20.5" y2="4" stroke-width="1.9"/>`,
    offguard: `<polygon fill="none" stroke-width="1.8" stroke-linejoin="round" points="12,2.6 20,5.6 19,13 12,21.4 5,13 4,5.6"/><polyline fill="none" stroke-width="1.7" points="12.4,3 10.4,8.2 13.6,11.2 10.8,15.2 12.2,20.6"/>`,
    prone: `<circle cx="4.6" cy="14.6" r="2.3"/><polygon points="7.6,13.2 21,13.2 21,16.4 7.6,16.4"/><polygon points="10.2,13.4 13.4,10 14.6,11 12.2,13.6"/><polygon points="2,19 22,19 22,20.4 2,20.4"/>`,
    stunned: `<polygon points="6,3 7.2,6.8 11,8 7.2,9.2 6,13 4.8,9.2 1,8 4.8,6.8"/><polygon points="18,3 19.2,6.8 23,8 19.2,9.2 18,13 16.8,9.2 13,8 16.8,6.8"/><polygon points="12,11 13.2,14.8 17,16 13.2,17.2 12,21 10.8,17.2 7,16 10.8,14.8"/>`,
    sickened: `<circle cx="12" cy="12" r="8.4" fill="none" stroke-width="1.8"/><polygon points="8.4,8.6 10.2,8.6 10.2,10.6 8.4,10.6"/><polygon points="13.8,8.6 15.6,8.6 15.6,10.6 13.8,10.6"/><polyline fill="none" stroke-width="1.6" points="7.6,15.6 9.1,14 10.6,15.6 12.1,14 13.6,15.6 15.1,14 16.6,15.6"/>`,
    effect: `<polygon points="12,2 13.8,10.2 22,12 13.8,13.8 12,22 10.2,13.8 2,12 10.2,10.2"/>`,
    // the rest of sf2e's conditions, for the panel and its fourteenth lamp
    drained: `<polygon fill="none" stroke-width="1.8" stroke-linejoin="round" points="12,20 3.5,11.5 3.5,7.5 6.5,4.5 9.5,4.5 12,7 14.5,4.5 17.5,4.5 20.5,7.5 20.5,11.5"/><polygon points="12,20 5.4,13.4 18.6,13.4"/>`,
    suppressed: `<circle cx="6.5" cy="15.2" r="2.6"/><polygon points="2.4,22 3.4,18.8 9.6,18.4 11.2,22"/><polygon points="9,5.8 12,4.8 22,4.8 22,6.8 12,6.8"/><polygon points="12,9.6 15,8.6 22,8.6 22,10.6 15,10.6"/><polygon points="14.6,13.4 17.6,12.4 22,12.4 22,14.4 17.6,14.4"/>`,
    clumsy: `<polyline fill="none" stroke-width="2" stroke-linejoin="round" points="2,18 6,11.5 9.5,16.5 13,10.5 16,14.5"/><polygon points="14.6,9.4 21.6,8.6 19.6,15.6"/>`,
    enfeebled: `<polyline fill="none" stroke-width="2" points="5,9.6 12,14.6 19,9.6"/><polygon points="1.6,6 5,6 6.6,13.4 3.2,13.4"/><polygon points="22.4,6 19,6 17.4,13.4 20.8,13.4"/><polygon points="10,18 14,18 12,21.4"/>`,
    stupefied: `<polygon points="7,8 9,4 15,4 18,7.4 17,11 13.2,13.4 13.2,16 10.8,16 10.8,12 15,9.4 15,7.6 13.6,6.2 10.4,6.2 9.2,8.6"/><polygon points="10.8,17.8 13.2,17.8 13.2,20.4 10.8,20.4"/>`,
    blinded: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><line x1="5" y1="4.6" x2="19" y2="19.4" stroke-width="2.2"/><line x1="19" y1="4.6" x2="5" y2="19.4" stroke-width="2.2"/>`,
    dazzled: `<circle cx="12" cy="12" r="4.3"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<polygon points="11,1.6 13,1.6 12.6,5.6 11.4,5.6" transform="rotate(${a} 12 12)"/>`).join("")}`,
    deafened: `<polygon points="3,9 7,9 12,4.6 12,19.4 7,15 3,15"/><line x1="15" y1="9" x2="21" y2="15" stroke-width="2"/><line x1="21" y1="9" x2="15" y2="15" stroke-width="2"/>`,
    restrained: `<circle cx="12" cy="4.8" r="2.5"/><polygon points="8.4,8.6 15.6,8.6 16.6,20 7.4,20"/><line class="cut" x1="5" y1="12.2" x2="19" y2="12.2" stroke-width="1.7"/><line class="cut" x1="5" y1="16.2" x2="19" y2="16.2" stroke-width="1.7"/>`,
    confused: `<path fill="none" stroke-width="2" d="M18.4 8.4 A7.2 7.2 0 1 0 19.2 14"/><polygon points="15.4,8.8 21.2,5.2 21.6,11.6"/><polygon points="10.8,10.4 13.2,10.4 13.2,13.6 10.8,13.6"/>`,
    fascinated: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><polygon points="12,8 13,11 16,12 13,13 12,16 11,13 8,12 11,11"/>`,
    fleeing: `<circle cx="15.4" cy="4.4" r="2.2"/><polygon points="10.6,7.8 15.2,7.8 13.6,14 9,14"/><polygon points="9.2,13.4 11.6,14 8,19.6 5.4,20.6 5,19.2 7.2,18.2"/><polygon points="12.6,13.8 14.6,13.4 17.6,17 20.2,17.2 20,18.8 16.4,18.6"/><polygon points="12,9 16.6,10.4 19.2,8.2 20.2,9.2 16.8,12.4 11.6,11"/>`,
    paralyzed: `<path fill="none" stroke-width="2" d="M8 11 V8 A4 4 0 0 1 16 8 V11"/><polygon points="6,11 18,11 18,20.6 6,20.6"/><polygon class="cut" points="11,13.8 13,13.8 13,17.6 11,17.6"/>`,
    unconscious: `<polygon points="3,4 11.6,4 11.6,6 6.6,12.6 11.6,12.6 11.6,14.6 3,14.6 3,12.6 8,6 3,6"/><polygon points="13.6,10.6 20.6,10.6 20.6,12.2 16.6,17.6 20.6,17.6 20.6,19.2 13.6,19.2 13.6,17.6 17.6,12.2 13.6,12.2"/>`,
    wounded: `<polygon points="12,20.4 3.4,11.6 3.4,7.4 6.4,4.4 9.6,4.4 12,6.8 14.4,4.4 17.6,4.4 20.6,7.4 20.6,11.6"/><polyline class="cut" fill="none" stroke-width="1.6" points="12.6,5.4 10.6,9.4 13.6,12.4 11,16.4 12,20"/>`,
    doomed: `<polygon points="12,2.8 18,5 19.6,10.6 17.6,14.6 16.4,15 16.4,19.6 7.6,19.6 7.6,15 6.4,14.6 4.4,10.6 6,5"/><polygon class="cut" points="7.8,9.4 11,9.4 11,12.6 8.4,12.6"/><polygon class="cut" points="13,9.4 16.2,9.4 15.6,12.6 13,12.6"/><polygon class="cut" points="12,13.4 13,15.4 11,15.4"/><line class="cut" x1="10.2" y1="16.4" x2="10.2" y2="19.8" stroke-width="1.1"/><line class="cut" x1="13.8" y1="16.4" x2="13.8" y2="19.8" stroke-width="1.1"/>`,
    concealed: `<polyline fill="none" stroke-width="1.9" points="2,7.6 6,5.6 10,7.6 14,5.6 18,7.6 22,5.6"/><polyline fill="none" stroke-width="1.9" points="2,13 6,11 10,13 14,11 18,13 22,11"/><polyline fill="none" stroke-width="1.9" points="2,18.4 6,16.4 10,18.4 14,16.4 18,18.4 22,16.4"/>`,
    untethered: `<ellipse cx="12" cy="13" rx="10" ry="3.6" fill="none" stroke-width="1.6" transform="rotate(-18 12 13)"/><circle cx="13.6" cy="6" r="2.2"/><polygon points="10.2,9 14.6,8.6 15.4,14 10.6,15.4"/>`,
    glitching: `<polygon points="3,4.6 12,4.6 12,7.6 3,7.6"/><polygon points="8,9.6 21,9.6 21,12.6 8,12.6"/><polygon points="3.6,14.4 10.6,14.4 10.6,17.4 3.6,17.4"/><polygon points="13,16.6 21,16.6 21,19.6 13,19.6"/>`,
    encumbered: `<polygon points="7.6,9 16.4,9 20.4,20.4 3.6,20.4"/><path fill="none" stroke-width="2" d="M9 9 A3 3.6 0 0 1 15 9"/>`,
    controlled: `<polygon points="3,2.6 21,2.6 21,4.6 3,4.6"/><line x1="6" y1="4.6" x2="8.6" y2="13" stroke-width="1.2"/><line x1="18" y1="4.6" x2="15.4" y2="13" stroke-width="1.2"/><line x1="12" y1="4.6" x2="12" y2="7.4" stroke-width="1.2"/><circle cx="12" cy="9.2" r="2"/><polygon points="9,12 15,12 16,21 8,21"/>`,
    acid: `<polygon points="10,3 14,9.6 15.4,13.6 14.4,17 12,19 10,19.4 7.6,19 5.4,17 4.6,13.6 6,9.6"/><circle cx="18.6" cy="8" r="2"/><circle cx="19" cy="14" r="1.4"/>`,
    electricity: `<polygon points="13.6,2 5,13.2 11,13.2 9,22 19,9.6 13,9.6 15.4,2"/>`,
    // the GM's lamps
    comms: `<polygon fill="none" stroke-width="1.8" points="3,6 21,6 21,18 3,18"/><polyline fill="none" stroke-width="1.8" points="3.4,6.6 12,13 20.6,6.6"/>`,
    watcher: `<polygon fill="none" stroke-width="1.8" points="2,12 7,7.6 12,6.6 17,7.6 22,12 17,16.4 12,17.4 7,16.4"/><polygon points="12,8.6 15.4,12 12,15.4 8.6,12"/>`,
    rolls: `<polygon fill="none" stroke-width="1.8" points="4,4 20,4 20,20 4,20"/><rect x="7" y="7" width="2.6" height="2.6"/><rect x="10.7" y="10.7" width="2.6" height="2.6"/><rect x="14.4" y="14.4" width="2.6" height="2.6"/>`,
    track: `<polygon points="3,15 7,15 7,20 3,20"/><polygon points="10,10 14,10 14,20 10,20"/><polygon points="17,4 21,4 21,20 17,20"/>`,
    sheet: `<polygon fill="none" stroke-width="1.8" points="5,2.8 15,2.8 19,6.8 19,21.2 5,21.2"/><polygon points="8,10 16,10 16,11.6 8,11.6"/><polygon points="8,13.6 16,13.6 16,15.2 8,15.2"/><polygon points="8,17.2 13,17.2 13,18.8 8,18.8"/>`
  };
  const icon = (name, cls = "") => `<svg class="r2-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] ?? ""}</svg>`;

  /** A lamp tile. tone: harm | hinder | help | info. value: a number shown in seven segments in the corner. */
  const lamp = ({ name, tone = "hinder", value = null, lit = true, label = "" }) =>
    `<span class="r2-lamp r2-lamp--${tone}${lit ? " is-lit" : ""}" title="${esc(label)}">${icon(name)}${value != null ? `<span class="r2-lamp__val">${seg(String(value))}</span>` : ""}</span>`;

  // ---- The conditions panel: sf2e's conditions as dashboard lamps ----
  // From sf2e's own conditions compendium (46; the NPC attitudes, the detection defaults and the object-only one are
  // left out). Each: its name, a dashboard word (six segments at most), its lamp, and a tone. The bank holds the
  // commonest thirteen, always faintly visible; the fourteenth lamp stands in for whichever other one is on. The hover's
  // rule is sf2e's own text, read off the condition item on the actor at the build (no rule is copied by hand).
  const COND = {
    frightened: ["Frightened", "FEAR", "frightened", "harm"], sickened: ["Sickened", "SICK", "sickened", "harm"],
    "persistent-damage": ["Persistent damage", "PERS", "fire", "harm"], drained: ["Drained", "DRAIN", "drained", "harm"],
    suppressed: ["Suppressed", "SUPPR", "suppressed", "hinder"], "off-guard": ["Off-Guard", "OFF-G", "offguard", "hinder"],
    prone: ["Prone", "PRONE", "prone", "hinder"], grabbed: ["Grabbed", "GRAB", "grabbed", "hinder"],
    slowed: ["Slowed", "SLOW", "slowed", "hinder"], stunned: ["Stunned", "STUN", "stunned", "hinder"],
    fatigued: ["Fatigued", "TIRED", "fatigued", "hinder"], hidden: ["Hidden", "HIDE", "hidden", "help"],
    quickened: ["Quickened", "QUICK", "quickened", "help"],
    clumsy: ["Clumsy", "CLUMSY", "clumsy", "hinder"], enfeebled: ["Enfeebled", "WEAK", "enfeebled", "hinder"],
    stupefied: ["Stupefied", "DULL", "stupefied", "hinder"], blinded: ["Blinded", "BLIND", "blinded", "harm"],
    dazzled: ["Dazzled", "DAZZLE", "dazzled", "hinder"], deafened: ["Deafened", "DEAF", "deafened", "hinder"],
    restrained: ["Restrained", "BOUND", "restrained", "hinder"], immobilized: ["Immobilized", "STUCK", "immobilized", "hinder"],
    confused: ["Confused", "CONF", "confused", "harm"], fascinated: ["Fascinated", "FASCIN", "fascinated", "hinder"],
    fleeing: ["Fleeing", "FLEE", "fleeing", "harm"], paralyzed: ["Paralyzed", "FROZEN", "paralyzed", "harm"],
    unconscious: ["Unconscious", "KO", "unconscious", "harm"], wounded: ["Wounded", "WOUND", "wounded", "harm"],
    doomed: ["Doomed", "DOOM", "doomed", "harm"], invisible: ["Invisible", "INVIS", "invisible", "help"],
    concealed: ["Concealed", "HAZY", "concealed", "help"], untethered: ["Untethered", "FLOAT", "untethered", "hinder"],
    glitching: ["Glitching", "GLITCH", "glitching", "harm"], encumbered: ["Encumbered", "HEAVY", "encumbered", "hinder"],
    controlled: ["Controlled", "CTRL", "controlled", "harm"]
  };
  const BANK = ["frightened", "sickened", "persistent-damage", "drained", "suppressed", "off-guard", "prone",
    "grabbed", "slowed", "stunned", "fatigued", "hidden", "quickened"];
  // persistent damage shows its type when lit
  const PERSIST = { fire: ["FIRE", "fire"], bleed: ["BLEED", "bleed"], acid: ["ACID", "acid"], electricity: ["ELEC", "electricity"] };
  /** One lamp. on: false | true | a number (its value). mini: the icon only (the GM's party view). */
  function condTile(slug, { on = false, type = null, mini = false, more = 0 } = {}) {
    let [name, short, ico, tone] = COND[slug] ?? ["?", "?", "effect", "hinder"];
    if (slug === "persistent-damage" && type && PERSIST[type]) [short, ico] = PERSIST[type];
    const value = typeof on === "number" ? on : null;
    const label = `${name}${slug === "persistent-damage" && type ? ` (${type})` : ""}${value != null ? ` ${value}` : ""}`;
    return `<span class="r2-cond r2-cond--${tone}${on ? " is-lit" : ""}${mini ? " is-mini" : ""}" data-cond="${slug}" title="${esc(label)}">${icon(ico)}`
      + (mini ? "" : `<span class="r2-cond__name${short.length > 5 ? " long" : ""}">${seg(short, "fourteen")}</span>`)
      + (value != null ? `<span class="r2-cond__val">${seg(String(value))}</span>` : "")
      + (more ? `<span class="r2-cond__more">${seg(`+${more}`, "fourteen")}</span>` : "") + `</span>`;
  }
  /** The bank: the thirteen, faint until lit, then the fourteenth lamp for any other condition (and how many more). */
  function condBank(active = {}) {
    const tiles = BANK.map((s) => condTile(s, { on: active[s] ?? false, type: s === "persistent-damage" ? active.persistentType : null }));
    const others = Object.keys(active).filter((s) => COND[s] && !BANK.includes(s));
    const wild = others.length
      ? condTile(others[0], { on: active[others[0]], more: others.length - 1 })
      : `<span class="r2-cond r2-cond--wild" title="Any other condition lights here"><span class="r2-cond__plus">+</span><span class="r2-cond__name">${seg("OTHER", "fourteen")}</span></span>`;
    return `<span class="r2-condbank">${tiles.join("")}${wild}</span>`;
  }
  /** The hover: the full name and sf2e's rule, on glass above the lamp. */
  const condTip = ({ title, tone = "harm", rule, source }) =>
    `<span class="r2-condtip r2-cond--${tone}"><span class="r2-condtip__title">${esc(title)}</span><span class="r2-condtip__rule">${esc(rule)}</span><span class="r2-condtip__src">${esc(source)}</span></span>`;

  // ---- Gauges ----
  /** A vertical bar graph: `of` cells, `on` lit from the bottom. */
  const bars = ({ of, on, tone = "glow", tall = 38, w = 14 }) => {
    let cells = "";
    for (let i = of - 1; i >= 0; i--) cells += `<i class="${i < on ? "on" : ""}"></i>`;
    return `<span class="r2-bars r2-bars--${tone}" style="--n:${of};height:${tall}px;width:${w}px">${cells}</span>`;
  };
  /** The wedge: a right triangle in `of` slanted cells, `on` lit; a tick at `mark` (the limit). */
  const wedge = ({ of = 10, on = 4, mark = null, w = 92, h = 34 }) => {
    const gap = 1.6;
    let cells = "";
    for (let i = 0; i < of; i++) {
      const x0 = (i * w) / of + gap / 2, x1 = ((i + 1) * w) / of - gap / 2;
      const y0 = h - (x0 / w) * h, y1 = h - (x1 / w) * h;
      cells += `<polygon class="${i < on ? "on" : ""}" points="${x0.toFixed(1)},${h} ${x1.toFixed(1)},${h} ${x1.toFixed(1)},${y1.toFixed(1)} ${x0.toFixed(1)},${y0.toFixed(1)}"/>`;
    }
    const tick = mark != null ? `<polygon class="tick" points="${((mark * w) / of - 1).toFixed(1)},${h + 3} ${((mark * w) / of + 1).toFixed(1)},${h + 3} ${((mark * w) / of + 1).toFixed(1)},${(h - (mark / of) * h - 4).toFixed(1)} ${((mark * w) / of - 1).toFixed(1)},${(h - (mark / of) * h - 4).toFixed(1)}"/>` : "";
    return `<svg class="r2-wedge" viewBox="0 0 ${w} ${h + 4}" style="width:${w}px;height:${h + 4}px">${cells}${tick}</svg>`;
  };

  // ---- Steel parts ----
  const screws = (cls = "") => `<i class="r2-screw tl ${cls}"></i><i class="r2-screw tr ${cls}"></i><i class="r2-screw bl ${cls}"></i><i class="r2-screw br ${cls}"></i>`;
  const key = (label, { cls = "", lamp: lampOn = null, small = "" } = {}) =>
    `<button type="button" class="r2-key ${cls}"><i class="r2-key__cap"></i>${small ? `<span class="r2-key__small">${seg(small, small.includes("/") ? "fourteen" : "seven")}</span>` : ""}<span class="r2-key__txt">${esc(label)}</span>${lampOn != null ? `<i class="r2-key__lamp${lampOn ? " on" : ""}"></i>` : ""}</button>`;

  // ---- Perception and the saves: four liquid-crystal windows, where the round keys were ----
  const save = ({ name, value, dc, state = "", foot = null }) => {
    const big = value;
    const low = foot ?? (dc != null ? `DC${dc}` : "");
    return `<button type="button" class="r2-save ${state}">
      <span class="r2-save__glass"><span class="r2-lcd r2-save__lcd">
        <span class="r2-save__name">${seg(name, "fourteen")}</span>
        <span class="r2-save__big">${seg(big, /^[-+0-9 ]*$/.test(big) ? "seven" : "fourteen")}</span>
        <span class="r2-save__low">${seg(low, "fourteen")}</span>
      </span></span></button>`;
  };

  // ---- The instrument: the glass display where the hotbar's left half was ----
  const modeLegends = (mode, list) => `<span class="r2-modes">${list.map((m) => `<span class="r2-modes__m${m === mode ? " on" : ""}"><i></i>${m}</span>`).join("")}</span>`;

  function charWindow(c) {
    return `
      <span class="r2-zone r2-zone--conds">${condBank(c.conds)}</span>
      <span class="r2-rule"></span>
      <span class="r2-zone r2-zone--gauges">
        <span class="r2-gauge">${bars({ of: 3, on: c.focus, tone: "glow", w: 14, tall: 42 })}<span class="r2-gauge__lbl">FOCUS</span></span>
        <span class="r2-gauge">${bars({ of: 8, on: c.shield, tone: "glow", w: 14, tall: 42 })}<span class="r2-gauge__lbl">SHLD</span></span>
        <span class="r2-gauge r2-gauge--wedge"><span class="r2-gauge__row">${wedge({ of: 10, on: c.bulk, mark: c.bulkLimit, w: 54, h: 34 })}<span class="r2-gauge__num">${seg(`${c.bulk}/${c.bulkLimit}`, "fourteen")}</span></span><span class="r2-gauge__lbl">BULK</span></span>
      </span>`;
  }
  /** The GM's party at a glance: six characters, each with the lamps that are lit. */
  function partyWindow(p) {
    const pcs = p.pcs.map((pc) => `<span class="r2-pc"><span class="r2-pc__name">${seg(pc.name, "fourteen")}</span><span class="r2-pc__lamps">${
      pc.conds.length ? pc.conds.map(([s, v, t]) => condTile(s, { on: v ?? true, type: t, mini: true })).join("") : `<span class="r2-pc__clear">${seg("CLEAR", "fourteen")}</span>`
    }</span></span>`).join("");
    return `<span class="r2-zone r2-zone--party">${pcs}</span>`;
  }
  function macroWindow(m) {
    const slots = m.slots.map((s, i) => `<span class="r2-slot${s ? " is-set" : ""}"><span class="r2-slot__n">${seg(String((i + 1) % 10))}</span>${s ? `<span class="r2-slot__ico">${icon(s.icon)}</span>` : ""}</span>`).join("");
    return `<span class="r2-zone r2-zone--macros"><span class="r2-slots">${slots}</span></span>
      <span class="r2-rule"></span>
      <span class="r2-zone r2-zone--macro-info"><span class="r2-ticker r2-ticker--wide">${seg(m.ticker, "fourteen")}</span>
        <span class="r2-page">${seg("PG 1", "fourteen")}<span class="r2-arrows"><i></i><i class="dn"></i></span></span></span>`;
  }
  function setWindow(s) {
    const items = s.choices.map((t, i) => `<span class="r2-choice${i === s.at ? " on" : ""}">${esc(t)}</span>`).join("");
    return `<span class="r2-zone r2-zone--set"><span class="r2-set-head"><span class="blink">${seg(`SET ${s.slot}`, "fourteen")}</span></span>
      <span class="r2-choices">${items}</span></span>`;
  }
  function trackWindow(t) {
    const rows = t.tracks.map((r) => `<span class="r2-track"><span class="r2-track__name">${seg(r.name, "fourteen")}</span>${bars({ of: r.of, on: r.on, tone: r.tone ?? "glow", tall: 12, w: 0 }).replace('class="r2-bars', 'class="r2-hbars r2-bars')}<span class="r2-track__num">${seg(`${r.on}/${r.of}`, "fourteen")}</span></span>`).join("");
    return `<span class="r2-zone r2-zone--tracks">${rows}</span><span class="r2-rule"></span>
      <span class="r2-zone r2-zone--rolls"><span class="r2-dc">${seg(t.rolls, "fourteen")}</span><span class="r2-gauge__lbl">ROLLS IN</span></span>`;
  }

  /**
   * opts: { gm, mode: "char"|"macro"|"set"|"track", data, phos }
   * 574 x 104: steel case, black glass face, the orange window, the key row; pushers MODE and SET on the left side,
   * PHOSPHOR on the right side (it turns every liquid crystal on the deck green, and nothing else).
   */
  function instrument({ gm = false, mode = gm ? "track" : "char", data = {} } = {}) {
    const win = mode === "char" ? charWindow(data.char) : mode === "macro" ? macroWindow(data.macro) : mode === "set" ? setWindow(data.set)
      : mode === "party" ? partyWindow(data.party) : trackWindow(data.track);
    const modes = gm ? ["TRACK", "PARTY", "MACRO"] : ["CHAR", "MACRO", "SET"];
    const keys = gm
      ? [key("COMMS", { lamp: true, small: "02" }), key("WATCHER", { lamp: true }), key("ROLLS", { lamp: true, small: "3/6" }), key("TRACKS", { lamp: false }), key("F1", { cls: "fkey is-empty" }), key("F2", { cls: "fkey is-empty" })]
      : [key("STRIKES", { cls: "sheet" }), key("GEAR", { cls: "sheet" }), key("SPELLS", { cls: "sheet" }), key("FEATS", { cls: "sheet" }), key("EFFECTS", { cls: "sheet" }),
         ...(data.fkeys ?? []).map((f, i) => key(f || "SET", { cls: `fkey${f ? "" : " is-empty"}${data.setting === i ? " is-setting" : ""}`, small: `F${i + 1}` }))];
    return `<div class="r2-mod r2-instrument${gm ? " is-gm" : ""}" data-mode="${mode}">
      <span class="r2-pusher r2-pusher--l" style="top:22px"></span><span class="r2-pusher r2-pusher--l" style="top:62px"></span>
      <span class="r2-pusher r2-pusher--r r2-pusher--phos" style="top:22px"></span>
      <div class="r2-case">${screws()}
        <div class="r2-gasket"><div class="r2-face">
          <span class="r2-vlegend r2-vlegend--l" style="top:10px">MODE</span><span class="r2-vlegend r2-vlegend--l" style="top:52px">SET</span>
          <span class="r2-vlegend r2-vlegend--r r2-vlegend--phos" style="top:6px">PHOSPHOR</span>
          <div class="r2-window r2-glass">${win}</div>
          ${modeLegends(mode.toUpperCase(), modes)}
          <div class="r2-keyrow${gm ? " is-gm" : ""}">${keys.join("")}</div>
        </div></div>
      </div></div>`;
  }

  // ---- The comms device ----
  function commsClosed({ who = "A CHARACTER", line = "MEET ME BY THE FERRY", count = "02", gm = false } = {}) {
    return `<div class="r2-mod r2-comms" data-state="closed">
      <span class="r2-antenna"></span>
      <span class="r2-pusher r2-pusher--r" style="top:22px"></span>
      <div class="r2-case r2-comms__case">${screws()}
        <span class="r2-seam"></span>
        <span class="r2-lip"><span class="r2-engr">COMMS</span><span class="r2-grille"></span><span class="r2-engr">OPEN</span></span>
        <div class="r2-gasket"><div class="r2-face r2-comms__face">
          <span class="r2-lcd r2-comms__ticker"><span class="l1">${seg(who, "fourteen")}</span><span class="l2">${seg(line, "fourteen")}</span></span>
          <span class="r2-glass r2-comms__count">${seg(count)}<span class="r2-comms__countlbl">${gm ? "QUEUE" : "NEW"}</span></span>
        </div></div>
      </div>
      <span class="r2-hinge r2-hinge--a"></span><span class="r2-hinge r2-hinge--b"></span><i class="r2-led on"></i>
    </div>`;
  }

  /** Opened: lifted off the deck to the middle of the space above it, the lid flipped up. 600 x 380. */
  function commsOpen({ gm = false, threads, thread, compose, sw, queue = null, app = "MSG", angle = 0 } = {}) {
    const list = threads.map((t) => `<span class="r2-thread${t.on ? " on" : ""}"><i class="r2-thread__lamp ${t.lamp ?? ""}"></i><span class="r2-thread__who">${esc(t.who)}</span><span class="r2-thread__kind">${esc(t.kind)}</span>${t.n ? `<span class="r2-thread__n">${seg(t.n)}</span>` : ""}</span>`).join("");
    const msgs = thread.map((m) => `<span class="r2-msg${m.me ? " me" : ""}${m.draft ? " draft" : ""}"><span class="r2-msg__meta">${esc(m.meta)}</span><span class="r2-msg__txt">${esc(m.txt)}</span></span>`).join("");
    const q = queue ? `<span class="r2-queue">${queue.map((x) => `<span class="r2-queue__c"><span class="r2-glass r2-queue__n">${seg(x.n)}</span><span class="r2-queue__l">${x.l}</span></span>`).join("")}</span>` : "";
    const apps = ["MSG", "SETUP", "NET"].map((a) => key(a, { cls: `app${a === app ? " is-on" : ""}${a === "NET" ? " is-soon" : ""}`, lamp: a === app })).join("");
    return `<div class="r2-mod r2-comms r2-comms--open${gm ? " is-gm" : ""}" data-state="open" style="--lid:${angle}deg">
      <div class="r2-lid"><div class="r2-case r2-lid__case">${screws()}
        <span class="r2-earpiece"></span>
        <div class="r2-gasket"><div class="r2-face"><div class="r2-lcd r2-screen">${msgs}</div></div></div>
      </div></div>
      <div class="r2-hingebar"><i></i><i></i><i></i></div>
      <div class="r2-base"><span class="r2-antenna r2-antenna--base"></span><div class="r2-case r2-base__case">${screws()}
        <span class="r2-seam"></span>
        <span class="r2-lip"><span class="r2-engr">COMMS</span><span class="r2-grille"></span><span class="r2-engr">CLOSE</span></span>
        <div class="r2-gasket"><div class="r2-face r2-base__face">
          <span class="r2-base__left">${q}<span class="r2-lcd r2-threads">${list}</span></span>
          <span class="r2-base__right">
            <span class="r2-lcd r2-compose"><span class="r2-compose__txt">${esc(compose)}</span><i class="r2-cursor"></i></span>
            <span class="r2-base__keys">
              <span class="r2-slide"><span class="r2-slide__track"><i class="r2-slide__knob${sw.at ? " at-b" : ""}"></i></span><span class="r2-slide__l${sw.at ? "" : " on"}">${sw.a}</span><span class="r2-slide__l${sw.at ? " on" : ""}">${sw.b}</span></span>
              ${key("SEND", { cls: "send" })}${key("▲", { cls: "arrow" })}${key("▼", { cls: "arrow" })}
            </span>
            <span class="r2-apps">${apps}</span>
          </span>
        </div></div>
      </div></div></div>`;
  }

  /** The SETUP app, on the open device's lid: the player's own settings as bar graphs. */
  function setupScreen() {
    const row = (name, on, of = 12, note = "") => `<span class="r2-setrow"><span class="r2-setrow__name">${name}</span>${bars({ of, on, tone: "ink", tall: 14, w: 0 }).replace('class="r2-bars', 'class="r2-hbars r2-bars')}<span class="r2-setrow__val">${note || seg(String(Math.round((on / of) * 100)).padStart(3, " "))}</span></span>`;
    return `${row("MUSIC", 7)}${row("EFFECTS", 9)}${row("VOICES", 10)}${row("DECK SIZE", 8, 12, "")}${row("COMMS BEEP", 4)}`;
  }

  // ---- Skill keys: a small watch each (steel ring, black glass, the attribute as its hairline) ----
  const skillKey = ({ name, mod, rank = 0, attr, ask = false, lit = rank > 0, state = "" }) =>
    `<button type="button" class="r2-skill r2-attr--${attr}${lit ? " is-trained" : ""}${ask ? " is-ask" : ""} ${state}">
      <i class="r2-skill__cap"></i>
      <span class="r2-skill__ranks" title="rank ${rank}">${[1, 2, 3, 4].map((n) => `<i class="${n <= rank ? "on" : ""}"></i>`).join("")}</span>
      <span class="r2-skill__name">${esc(name)}</span>
      <span class="r2-skill__mod">${seg(ask ? "ASK" : mod, ask ? "fourteen" : "seven")}</span>
    </button>`;
  function skillPlate({ columns, title = "SKILLS" }) {
    const cols = columns.map((c) => `<span class="r2-skillcol"><span class="r2-skillcol__head">${c.head.map((h) => `<b class="r2-attr--${h.attr}">${h.label}</b>`).join(`<em>·</em>`)}</span>${c.keys.map(skillKey).join("")}</span>`).join("");
    return `<div class="r2-skillplate"><span class="r2-skillplate__title">${title}</span><span class="r2-skillcols">${cols}</span>${screws("dark")}</div>`;
  }

  window.R2 = { seg, icon, lamp, bars, wedge, key, save, instrument, commsClosed, commsOpen, setupScreen, skillKey, skillPlate, ICON,
    COND, BANK, condTile, condBank, condTip };
})();
