/**
 * MSG, the comms device's messages app (phase 3b, 30 Nov 2026), drawn on the lid's liquid crystal: the threads on the
 * left, the open thread and the compose line on the right (round two of the LCD design, design/ui/lcd-gallery/
 * round-2.js#commsOpen, as she chose it). foundry/comms.mjs keeps and carries the messages; this only shows and asks.
 *
 * A player: the table (everyone), each contact (whom Ingram has made contactable), each player thread, and "+ a
 * player". The compose switch: IN CHARACTER (their character's name) or AS MYSELF. With no GM online a message waits
 * on their screen and says so.
 * The GM: the queue's three counts (TO ANSWER, REPLYING, ANSWERED), every thread, who typed a character's reply ("by
 * the Watcher"), the Watcher's draft as it is written, the switch AS <the character> or AS GM, a key on a world thread
 * that marks it answered or hands it back to the queue, and CONTACTS, where an actor dropped in becomes contactable
 * ("Characters who are contactable should be a decision we make together").
 *
 * The app paints its own lists when a message comes, and never redraws the compose line, so a half-written message
 * and its caret survive every arrival.
 */
import { EVERYONE_THREAD, threadIdFor } from "../core/comms.mjs";
import {
  commsContacts, commsTyping, draftIn, markSeen, messagesOf, onCommsChange, outbox, queueCountsHere, sendMessage,
  setCommsContacts, settleCommsThread, threadsHere, typingIn
} from "./comms.mjs";
import { localClock } from "./session-log.mjs";
import { segmentSvg } from "../core/segments.mjs";

/** Every string MSG shows, named in full (the architecture test reads literal keys). */
const KEYS = Object.freeze({
  Everyone: "BLANKINHERITANCE.Comms.Everyone",
  InCharacter: "BLANKINHERITANCE.Comms.InCharacter",
  AsThemselves: "BLANKINHERITANCE.Comms.AsThemselves",
  ByWatcher: "BLANKINHERITANCE.Comms.ByWatcher",
  ByGm: "BLANKINHERITANCE.Comms.ByGm",
  KindWorld: "BLANKINHERITANCE.Comms.KindWorld",
  KindPlayers: "BLANKINHERITANCE.Comms.KindPlayers",
  KindEveryone: "BLANKINHERITANCE.Comms.KindEveryone",
  ToAnswer: "BLANKINHERITANCE.Comms.ToAnswer",
  Replying: "BLANKINHERITANCE.Comms.Replying",
  Answered: "BLANKINHERITANCE.Comms.Answered",
  WatcherReplying: "BLANKINHERITANCE.Comms.WatcherReplying",
  GmReplying: "BLANKINHERITANCE.Comms.GmReplying",
  LineBusy: "BLANKINHERITANCE.Comms.LineBusy",
  AsName: "BLANKINHERITANCE.Comms.AsName",
  AsGm: "BLANKINHERITANCE.Comms.AsGm",
  InCharacterAs: "BLANKINHERITANCE.Comms.InCharacterAs",
  AsMyself: "BLANKINHERITANCE.Comms.AsMyself",
  Contacts: "BLANKINHERITANCE.Comms.Contacts",
  ContactsHint: "BLANKINHERITANCE.Comms.ContactsHint",
  NewPlayer: "BLANKINHERITANCE.Comms.NewPlayer",
  PickPlayer: "BLANKINHERITANCE.Comms.PickPlayer",
  NoPlayers: "BLANKINHERITANCE.Comms.NoPlayers",
  Compose: "BLANKINHERITANCE.Comms.Compose",
  ComposeHint: "BLANKINHERITANCE.Comms.ComposeHint",
  Send: "BLANKINHERITANCE.Comms.Send",
  NoMessagesYet: "BLANKINHERITANCE.Comms.NoMessagesYet",
  Drafting: "BLANKINHERITANCE.Comms.Drafting",
  Waiting: "BLANKINHERITANCE.Comms.Waiting",
  Remove: "BLANKINHERITANCE.Comms.Remove",
  RemoveShort: "BLANKINHERITANCE.Comms.RemoveShort",
  NoContacts: "BLANKINHERITANCE.Comms.NoContacts",
  DropActor: "BLANKINHERITANCE.Comms.DropActor",
  MarkAnswered: "BLANKINHERITANCE.Comms.MarkAnswered",
  BackToQueue: "BLANKINHERITANCE.Comms.BackToQueue"
});
/** The keeper's refusals, each to its sentence. */
const REFUSED = Object.freeze({
  "empty": "BLANKINHERITANCE.Comms.Refused.empty",
  "too-long": "BLANKINHERITANCE.Comms.Refused.tooLong",
  "not-member": "BLANKINHERITANCE.Comms.Refused.notMember",
  "no-thread": "BLANKINHERITANCE.Comms.Refused.noThread",
  "not-gm": "BLANKINHERITANCE.Comms.Refused.notGm",
  "answered": "BLANKINHERITANCE.Comms.Refused.answered",
  "gm-replying": "BLANKINHERITANCE.Comms.Refused.gmReplying",
  "not-world": "BLANKINHERITANCE.Comms.Refused.notWorld",
  "no-gm": "BLANKINHERITANCE.Comms.Refused.noGm",
  "no-answer": "BLANKINHERITANCE.Comms.Refused.noAnswer",
  "not-keeper": "BLANKINHERITANCE.Comms.Refused.notKeeper",
  "unknown": "BLANKINHERITANCE.Comms.Refused.unknown",
  "unknown-op": "BLANKINHERITANCE.Comms.Refused.unknownOp"
});
const L = (key, data) => (data ? game.i18n.format(KEYS[key], data) : game.i18n.localize(KEYS[key]));
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
const userName = (id) => game.users.get(id)?.name ?? "";

/**
 * This screen's choice: which thread is open, a new one being started, the voice, the GM's contacts pane, and each
 * thread's half-written message and chosen voice (so a reply begun in one thread is never sent to another, and a
 * character's thread opens in character, whatever was chosen at the table: found live, 30 Nov).
 */
const view = { open: EVERYONE_THREAD, start: null, voice: null, pane: null, drafts: {}, voices: {} };

/** The threads this person sees, as the list draws them: id, title, kind, whether something is new. */
function threadList() {
  const me = game.user.id;
  const gm = game.user.isGM;
  const seen = game.settings.get("blank-inheritance", "commsSeen") ?? {};
  const held = threadsHere();
  const rows = [];
  const add = (row) => { if (!rows.some((r) => r.id === row.id)) rows.push(row); };
  const fresh = (id) => (messagesOf(id).filter((m) => m.from?.userId !== me).at(-1)?.at ?? 0) > (seen[id] ?? 0);
  const titleOf = (t) => {
    if (t.kind === "everyone") return L("Everyone");
    if (t.kind === "world") return gm ? `${t.contact?.name ?? ""} · ${t.members.map(userName).join(", ")}` : t.contact?.name ?? "";
    return t.members.filter((id) => gm || id !== me).map(userName).join(", ");
  };
  if (gm) {
    const order = (t) => (t.state === "waiting" ? 0 : 1);
    for (const t of [...held].sort((a, b) => order(a) - order(b) || (a.waitingSince ?? a.lastAt) - (b.waitingSince ?? b.lastAt)))
      add({ id: t.id, title: titleOf(t), kind: t.kind, state: t.state, fresh: t.state === "waiting" });
    add({ id: EVERYONE_THREAD, title: L("Everyone"), kind: "everyone", fresh: false, start: { kind: "everyone" } });
    return rows;
  }
  // the table's thread is there before anyone writes in it: its first message starts it (found live, 30 Nov: with no
  // start it could never be written to first)
  add({ id: EVERYONE_THREAD, title: L("Everyone"), kind: "everyone", fresh: fresh(EVERYONE_THREAD), start: { kind: "everyone" } });
  for (const c of commsContacts()) {
    const id = threadIdFor({ kind: "world", contactId: c.id, userIds: [me] });
    add({ id, title: c.name, kind: "world", fresh: fresh(id), start: { kind: "world", contactId: c.id } });
  }
  for (const t of held.filter((t) => t.kind === "players")) add({ id: t.id, title: titleOf(t), kind: "players", fresh: fresh(t.id) });
  return rows;
}

function metaLine(m) {
  const time = localClock(new Date(m.at).toISOString());
  const voice = m.voice === "in-character" ? L("InCharacter") : L("AsThemselves");
  const by = game.user.isGM && m.by ? ` · ${L(m.by === "watcher" ? "ByWatcher" : "ByGm")}` : "";
  return `${esc(m.from?.name)} · ${esc(time)} · ${esc(voice)}${by}`;
}

/**
 * The open thread's head: its name, its kind, and (a world thread) where it stands; for the GM, the key that marks it
 * answered or hands it back to the queue.
 */
function headOf(row, thread) {
  const kind = L(row?.kind === "world" ? "KindWorld" : row?.kind === "players" ? "KindPlayers" : "KindEveryone");
  let state = "";
  let settle = "";
  if (row?.kind === "world" && thread) {
    const typing = typingIn(thread.id);
    if (game.user.isGM) {
      state = typing ? L(typing.by === "watcher" ? "WatcherReplying" : "GmReplying") : thread.state === "waiting" ? L("ToAnswer") : L("Answered");
      const to = thread.state === "waiting" ? "answered" : "waiting";
      settle = `<button type="button" class="bi-msg__settle" data-msg-settle="${to}">${esc(L(to === "answered" ? "MarkAnswered" : "BackToQueue"))}</button>`;
    } else if (typing) state = L("LineBusy");
  }
  // the GM's world thread says only where it stands: its title already names the character, and beside the key "in
  // the world · the Watcher is replying" lost its last word (seen 30 Nov)
  const line = settle && state ? state : `${kind}${state ? ` · ${state}` : ""}`;
  return `<span class="bi-msg__title" data-tooltip="${esc(row?.title ?? "")}">${esc(row?.title ?? "")}</span><span class="bi-msg__kind">${esc(line)}</span>${settle}`;
}

/** The voices this person may use in this thread, the first the default. */
function voicesFor(row, thread) {
  if (game.user.isGM) {
    const name = thread?.contact?.name ?? commsContacts().find((c) => c.id === row?.start?.contactId)?.name;
    return row?.kind === "world" && name ? [{ id: "contact", label: L("AsName", { name }) }, { id: "gm", label: L("AsGm") }] : [{ id: "gm", label: L("AsGm") }];
  }
  const character = game.user.character?.name;
  const ic = character ? [{ id: "in-character", label: L("InCharacterAs", { name: character }) }] : [];
  const me = { id: "as-myself", label: L("AsMyself") };
  return row?.kind === "world" ? [...ic, me] : [me, ...ic];
}

export function renderMessages(mount) {
  mount.innerHTML = `
    <div class="bi-msg">
      <div class="bi-msg__side">
        ${game.user.isGM ? `<div class="bi-msg__counts" data-msg-counts></div>` : ""}
        <div class="bi-msg__threads" data-msg-threads></div>
        <div class="bi-msg__sidekeys">
          ${game.user.isGM ? `<button type="button" class="bi-msg__sidekey" data-msg-contacts>${esc(L("Contacts"))}</button>` : `<button type="button" class="bi-msg__sidekey" data-msg-new>${esc(L("NewPlayer"))}</button>`}
        </div>
      </div>
      <div class="bi-msg__main">
        <div class="bi-msg__head" data-msg-head></div>
        <div class="bi-msg__list" data-msg-list></div>
        <div class="bi-msg__compose" data-msg-compose>
          <textarea class="bi-msg__text" rows="2" maxlength="600" data-msg-text aria-label="${esc(L("Compose"))}" placeholder="${esc(L("ComposeHint"))}"></textarea>
          <div class="bi-msg__keys">
            <span class="bi-msg__voices" role="radiogroup" data-msg-voices></span>
            <button type="button" class="bi-msg__send" data-msg-send>${esc(L("Send"))}</button>
          </div>
          <p class="bi-msg__note" data-msg-note></p>
        </div>
      </div>
    </div>`;
  const $ = (sel) => mount.querySelector(sel);
  const text = $("[data-msg-text]");
  text.value = view.drafts[view.open] ?? "";
  /** Open another thread: what was written here stays here, and that thread's own comes back. */
  const openThread = (id) => {
    view.drafts[view.open] = text.value;
    view.open = id;
    text.value = view.drafts[id] ?? "";
  };

  const rowOf = (id) => threadList().find((r) => r.id === id) ?? null;
  const threadOf = (id) => threadsHere().find((t) => t.id === id) ?? null;

  const paintSide = () => {
    const rows = threadList();
    if (!rows.some((r) => r.id === view.open) && !view.start) view.open = rows[0]?.id ?? EVERYONE_THREAD;
    // plain buttons: a list-item role would hide from a screen reader that they can be pressed
    $("[data-msg-threads]").innerHTML = rows.map((r) => {
      const open = r.id === view.open && !view.pane;
      return `
      <button type="button" class="bi-msg__thread${open ? " is-open" : ""}${r.fresh ? " is-fresh" : ""}"${open ? ' aria-current="true"' : ""} data-msg-thread="${esc(r.id)}" data-tooltip="${esc(r.title)}">
        <i class="bi-msg__lamp" aria-hidden="true"></i><span>${esc(r.title)}</span></button>`;
    }).join("");
    const counts = $("[data-msg-counts]");
    if (counts) {
      const c = queueCountsHere();
      counts.innerHTML = [["waiting", "ToAnswer"], ["replying", "Replying"], ["answered", "Answered"]].map(([k, key]) =>
        `<span class="bi-msg__count"><span class="bi-msg__countnum">${segmentSvg(String(Math.min(99, c[k])).padStart(2, "0"))}</span><span class="bi-msg__countlbl">${esc(L(key))}</span></span>`).join("");
    }
  };

  const paintMain = () => {
    const compose = $("[data-msg-compose]");
    if (view.pane === "contacts") return paintContacts();
    if (view.pane === "pick") return paintPicker();
    compose.hidden = false;
    const row = rowOf(view.open) ?? (view.start ? { id: view.open, title: view.start.title ?? "", kind: view.start.kind, start: view.start } : null);
    const thread = threadOf(view.open);
    $("[data-msg-head]").innerHTML = headOf(row, thread);
    const list = messagesOf(view.open);
    const draft = draftIn(view.open);
    $("[data-msg-list]").innerHTML = (list.length ? list.map((m) => `
      <div class="bi-msg__msg${m.from?.userId === game.user.id ? " is-mine" : ""}">
        <span class="bi-msg__meta">${metaLine(m)}</span><span class="bi-msg__body">${esc(m.text)}</span></div>`).join("")
      : `<p class="bi-msg__empty">${esc(L("NoMessagesYet"))}</p>`)
      + (draft ? `<div class="bi-msg__msg is-draft"><span class="bi-msg__meta">${esc(L("Drafting"))}</span><span class="bi-msg__body">${esc(draft.text)}</span></div>` : "");
    const listEl = $("[data-msg-list]");
    listEl.scrollTop = listEl.scrollHeight;
    const voices = voicesFor(row, thread);
    const chosen = view.voices[view.open];
    view.voice = voices.some((v) => v.id === chosen) ? chosen : voices[0]?.id ?? null;
    $("[data-msg-voices]").innerHTML = voices.map((v) => `
      <button type="button" class="bi-msg__voice${v.id === view.voice ? " is-on" : ""}" role="radio" aria-checked="${v.id === view.voice}" data-msg-voice="${esc(v.id)}">${esc(v.label)}</button>`).join("");
    const waiting = outbox().length;
    $("[data-msg-note]").textContent = waiting ? L("Waiting", { n: waiting }) : "";
    if (list.length && document.querySelector(".bi-comms.is-open")) markSeen(view.open);
  };

  const paintContacts = () => {
    $("[data-msg-compose]").hidden = true;
    $("[data-msg-head]").innerHTML = `<span class="bi-msg__title">${esc(L("Contacts"))}</span><span class="bi-msg__kind">${esc(L("ContactsHint"))}</span>`;
    const contacts = commsContacts();
    $("[data-msg-list]").innerHTML = `
      ${contacts.length ? contacts.map((c) => `<div class="bi-msg__contact"><span>${esc(c.name)}</span><button type="button" class="bi-msg__remove" data-msg-remove="${esc(c.id)}" aria-label="${esc(L("Remove", { name: c.name }))}">${esc(L("RemoveShort"))}</button></div>`).join("")
        : `<p class="bi-msg__empty">${esc(L("NoContacts"))}</p>`}
      <div class="bi-msg__drop" data-msg-drop>${esc(L("DropActor"))}</div>`;
  };

  const paintPicker = () => {
    $("[data-msg-compose]").hidden = true;
    $("[data-msg-head]").innerHTML = `<span class="bi-msg__title">${esc(L("NewPlayer"))}</span><span class="bi-msg__kind">${esc(L("PickPlayer"))}</span>`;
    const others = game.users.filter((u) => !u.isGM && u.id !== game.user.id);
    $("[data-msg-list]").innerHTML = others.length
      ? others.map((u) => `<button type="button" class="bi-msg__thread" data-msg-pick="${esc(u.id)}"><i class="bi-msg__lamp" aria-hidden="true"></i><span>${esc(u.name)}</span></button>`).join("")
      : `<p class="bi-msg__empty">${esc(L("NoPlayers"))}</p>`;
  };

  const paint = () => {
    paintSide();
    paintMain();
  };

  // a GM typing as the character marks the thread replying (renewed while they type), so the Watcher stands aside
  let lastTyping = 0;
  const onInput = () => {
    view.drafts[view.open] = text.value;
    const thread = threadOf(view.open);
    if (!game.user.isGM || view.voice !== "contact" || thread?.kind !== "world") return;
    const t = Date.now();
    if (text.value && t - lastTyping > 30_000) {
      lastTyping = t;
      commsTyping({ thread: thread.id, on: true, by: "gm" });
    } else if (!text.value && lastTyping) {
      lastTyping = 0;
      commsTyping({ thread: thread.id, on: false, by: "gm" });
    }
  };

  // one send at a time: Enter pressed twice while the keeper answers sends the message once
  let sending = false;
  const send = async () => {
    const from = view.open;
    const row = rowOf(from);
    const thread = threadOf(from);
    const target = thread ? { threadId: thread.id } : (row?.start ?? view.start);
    if (sending || !text.value.trim()) return;
    if (!target) return ui.notifications?.warn(game.i18n.localize(REFUSED["no-thread"]));
    const gmContact = game.user.isGM && view.voice === "contact";
    sending = true;
    let answer;
    try {
      answer = await sendMessage({
        target, text: text.value, voice: game.user.isGM ? (gmContact ? "in-character" : "as-myself") : view.voice,
        asContact: gmContact, by: "gm"
      });
    } finally {
      sending = false;
    }
    if (answer?.ok) {
      view.drafts[from] = "";
      lastTyping = 0;
      // still on the thread it went to (the keeper may have named a new one): the box empties and the thread stays open
      if (view.open === from) {
        text.value = "";
        if (answer.thread) view.open = answer.thread;
        view.start = null;
      }
      paint();
    } else {
      ui.notifications?.warn(game.i18n.localize(REFUSED[answer?.reason] ?? REFUSED.unknown));
    }
  };

  const onClick = async (event) => {
    const el = event.target.closest("button, [data-msg-drop]");
    if (!el || !mount.contains(el)) return;
    if (el.dataset.msgThread) {
      openThread(el.dataset.msgThread);
      view.pane = null;
      view.start = null;
      return paint();
    }
    if (el.dataset.msgVoice) {
      view.voices[view.open] = el.dataset.msgVoice;
      return paintMain();
    }
    if ("msgSend" in el.dataset) return send();
    if ("msgContacts" in el.dataset) {
      view.pane = view.pane === "contacts" ? null : "contacts";
      return paint();
    }
    if ("msgNew" in el.dataset) {
      view.pane = view.pane === "pick" ? null : "pick";
      return paint();
    }
    if (el.dataset.msgPick) {
      const other = el.dataset.msgPick;
      openThread(threadIdFor({ kind: "players", userIds: [game.user.id, other] }));
      view.start = { kind: "players", userIds: [other], title: userName(other) };
      view.pane = null;
      return paint();
    }
    if (el.dataset.msgRemove) {
      await setCommsContacts(commsContacts().filter((c) => c.id !== el.dataset.msgRemove));
      return paint();
    }
    if (el.dataset.msgSettle) {
      // the keeper hands the new state to every GM screen, and this one repaints when it lands
      const answer = await settleCommsThread(view.open, el.dataset.msgSettle);
      if (!answer?.ok) ui.notifications?.warn(game.i18n.localize(REFUSED[answer?.reason] ?? REFUSED.unknown));
    }
  };

  const onKey = (event) => {
    if (event.target === text && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  // CONTACTS: an actor dropped from the sidebar becomes contactable
  const onDragOver = (event) => {
    if (event.target.closest?.("[data-msg-drop]")) event.preventDefault();
  };
  const onDrop = async (event) => {
    if (!event.target.closest?.("[data-msg-drop]") || !game.user.isGM) return;
    event.preventDefault();
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
    if (data?.type !== "Actor") return;
    const actor = await fromUuid(data.uuid);
    if (!actor || commsContacts().some((c) => c.actorId === actor.id)) return;
    // personId: the story's id for the person, which a synced actor carries as its source id, so the Watcher reads
    // their whole brief before it speaks for them (null for an actor made by hand)
    const personId = actor.getFlag?.("blank-inheritance", "sourceId") ?? null;
    await setCommsContacts([...commsContacts(), { id: `c-${foundry.utils.randomID(10)}`, name: actor.name, actorId: actor.id, personId, img: actor.img ?? null }]);
    paint();
  };

  mount.addEventListener("click", onClick);
  mount.addEventListener("keydown", onKey);
  mount.addEventListener("dragover", onDragOver);
  mount.addEventListener("drop", onDrop);
  text.addEventListener("input", onInput);
  const stop = onCommsChange(paint);
  paint();
  return () => {
    stop();
    mount.removeEventListener("click", onClick);
    mount.removeEventListener("keydown", onKey);
    mount.removeEventListener("dragover", onDragOver);
    mount.removeEventListener("drop", onDrop);
    text.removeEventListener("input", onInput);
  };
}
