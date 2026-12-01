/**
 * MSG, the comms device's messages app (phase 3b, 30 Nov 2026; simplified at her word the same evening, round three),
 * drawn on the lid's liquid crystal: the threads on the left, the open thread's messages and the compose line on the
 * right. foundry/comms.mjs keeps and carries the messages; this only shows and asks.
 *
 * Ingram, 30 Nov: "something a bit simpler with less elements"; "remove the ability to send messages out of character
 * ... this is only for in character communication"; a real pager's words; never "queue" here ("it's a queue for you to
 * deal with"); and no "duplication of information": a thread chosen on the left is not titled again on the right.
 *
 * A player writes as their character: to the table (Everyone), to each person in the world she has made contactable,
 * and to other characters ("+ New"). The GM writes only as a character in the world, in that character's thread, and
 * reads the rest; one count, NEW, is what is still to be answered; "Mark read" and "Mark unread" say whether a thread
 * still wants an answer (the Watcher answers what is unread); the Watcher's draft shows as it is written, and "by the
 * Watcher" on the GM's copy of its replies. CONTACTS: an actor dropped in becomes contactable.
 *
 * The app paints its own lists when a message comes and never redraws the compose line, so a half-written message and
 * its caret survive every arrival; each thread keeps its own half-written message.
 */
import { EVERYONE_THREAD, threadIdFor } from "../core/comms.mjs";
import {
  commsContacts, commsTyping, draftIn, markSeen, messagesOf, onCommsChange, outbox, queueCountsHere, sendMessage,
  setCommsContacts, settleCommsThread, threadsHere, typingIn
} from "./comms.mjs";
import { localClock } from "./session-log.mjs";
import { segmentSvg } from "../core/segments.mjs";
import { characterOf } from "./player-character.mjs";

/** Every string MSG shows, named in full (the architecture test reads literal keys). */
const KEYS = Object.freeze({
  Everyone: "BLANKINHERITANCE.Comms.Everyone",
  ByWatcher: "BLANKINHERITANCE.Comms.ByWatcher",
  ByGm: "BLANKINHERITANCE.Comms.ByGm",
  NewThread: "BLANKINHERITANCE.Comms.NewThread",
  PickPerson: "BLANKINHERITANCE.Comms.PickPerson",
  NoOthers: "BLANKINHERITANCE.Comms.NoOthers",
  Contacts: "BLANKINHERITANCE.Comms.Contacts",
  MessageTo: "BLANKINHERITANCE.Comms.MessageTo",
  ReplyAs: "BLANKINHERITANCE.Comms.ReplyAs",
  Send: "BLANKINHERITANCE.Comms.Send",
  NoMessagesYet: "BLANKINHERITANCE.Comms.NoMessagesYet",
  NoCharacter: "BLANKINHERITANCE.Comms.NoCharacter",
  Typing: "BLANKINHERITANCE.Comms.Typing",
  WatcherTyping: "BLANKINHERITANCE.Comms.WatcherTyping",
  GmTyping: "BLANKINHERITANCE.Comms.GmTyping",
  Drafting: "BLANKINHERITANCE.Comms.Drafting",
  Waiting: "BLANKINHERITANCE.Comms.Waiting",
  MarkRead: "BLANKINHERITANCE.Comms.MarkRead",
  MarkUnread: "BLANKINHERITANCE.Comms.MarkUnread",
  Remove: "BLANKINHERITANCE.Comms.Remove",
  RemoveShort: "BLANKINHERITANCE.Comms.RemoveShort",
  NoContacts: "BLANKINHERITANCE.Comms.NoContacts",
  DropActor: "BLANKINHERITANCE.Comms.DropActor"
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
  "in-character": "BLANKINHERITANCE.Comms.Refused.inCharacter",
  "no-character": "BLANKINHERITANCE.Comms.Refused.noCharacter",
  "no-gm": "BLANKINHERITANCE.Comms.Refused.noGm",
  "no-answer": "BLANKINHERITANCE.Comms.Refused.noAnswer",
  "not-keeper": "BLANKINHERITANCE.Comms.Refused.notKeeper",
  "unknown": "BLANKINHERITANCE.Comms.Refused.unknown",
  "unknown-op": "BLANKINHERITANCE.Comms.Refused.unknownOp"
});
const L = (key, data) => (data ? game.i18n.format(KEYS[key], data) : game.i18n.localize(KEYS[key]));
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
/** A person as the device names them: in character, their character's name (their own name only without one). */
const nameOf = (userId) => {
  const user = game.users.get(userId);
  return characterOf(user)?.name ?? user?.name ?? "";
};

/**
 * This screen's choice: which thread is open, a new one being started, the GM's contacts pane or a player's "+ New",
 * and each thread's half-written message (so a reply begun in one thread is never sent to another).
 */
const view = { open: EVERYONE_THREAD, start: null, pane: null, drafts: {} };

/**
 * The threads this person sees, as the list draws them: id, name (and, on the GM's character threads, the character
 * they are with, on a second line), kind, whether something is new, and whether this person can write in it.
 */
function threadList() {
  const me = game.user.id;
  const gm = game.user.isGM;
  const seen = game.settings.get("blank-inheritance", "commsSeen") ?? {};
  const held = threadsHere();
  const rows = [];
  const add = (row) => { if (!rows.some((r) => r.id === row.id)) rows.push(row); };
  const fresh = (id) => (messagesOf(id).filter((m) => m.from?.userId !== me).at(-1)?.at ?? 0) > (seen[id] ?? 0);
  const others = (t) => t.members.filter((id) => gm || id !== me).map(nameOf).join(", ");
  if (gm) {
    // the GM writes only as a character in the world: those threads first, what still wants an answer at the top
    const order = (t) => (t.kind !== "world" ? 2 : t.state === "waiting" ? 0 : 1);
    for (const t of [...held].sort((a, b) => order(a) - order(b) || (a.waitingSince ?? a.lastAt) - (b.waitingSince ?? b.lastAt))) {
      if (t.kind === "world") add({ id: t.id, title: t.contact?.name ?? "", sub: others(t), kind: "world", fresh: t.state === "waiting", writable: true, contact: t.contact?.name ?? "" });
      else add({ id: t.id, title: t.kind === "everyone" ? L("Everyone") : others(t), kind: t.kind, fresh: false, writable: false });
    }
    add({ id: EVERYONE_THREAD, title: L("Everyone"), kind: "everyone", fresh: false, writable: false });
    return rows;
  }
  const writable = Boolean(characterOf(game.user));
  // the table's thread is there before anyone writes in it: its first message starts it (found live, 30 Nov)
  add({ id: EVERYONE_THREAD, title: L("Everyone"), kind: "everyone", fresh: fresh(EVERYONE_THREAD), start: { kind: "everyone" }, writable });
  for (const c of commsContacts()) {
    const id = threadIdFor({ kind: "world", contactId: c.id, userIds: [me] });
    add({ id, title: c.name, kind: "world", fresh: fresh(id), start: { kind: "world", contactId: c.id }, writable });
  }
  for (const t of held.filter((t) => t.kind === "players")) add({ id: t.id, title: others(t), kind: "players", fresh: fresh(t.id), writable });
  return rows;
}

/** A message's line above its words: who and when (and, on a GM's copy of a character's reply, who typed it). */
function metaLine(m) {
  const time = localClock(new Date(m.at).toISOString());
  const by = game.user.isGM && m.by ? ` · ${L(m.by === "watcher" ? "ByWatcher" : "ByGm")}` : "";
  return `${esc(m.from?.name)} · ${esc(time)}${by}`;
}

/** Who is typing in a thread, as this person may know it: a character typing for a player; who for a GM. */
function typingLine(row, thread) {
  const mark = thread ? typingIn(thread.id) : null;
  if (!mark || row?.kind !== "world") return "";
  if (!game.user.isGM) return L("Typing", { name: row.title });
  if (mark.userId === game.user.id) return "";
  return mark.by === "watcher" ? L("WatcherTyping") : L("GmTyping");
}

export function renderMessages(mount) {
  const gm = game.user.isGM;
  mount.innerHTML = `
    <div class="bi-msg">
      <div class="bi-msg__side">
        ${gm ? `<div class="bi-msg__counts" data-msg-counts></div>` : ""}
        <div class="bi-msg__threads" data-msg-threads></div>
        <div class="bi-msg__sidekeys">
          ${gm ? `<button type="button" class="bi-msg__sidekey" data-msg-contacts>${esc(L("Contacts"))}</button>` : `<button type="button" class="bi-msg__sidekey" data-msg-new>${esc(L("NewThread"))}</button>`}
        </div>
      </div>
      <div class="bi-msg__main">
        <div class="bi-msg__list" data-msg-list></div>
        <p class="bi-msg__typing" data-msg-typing></p>
        <div class="bi-msg__compose" data-msg-compose>
          <textarea class="bi-msg__text" rows="2" maxlength="600" data-msg-text></textarea>
          <div class="bi-msg__keys">
            <span class="bi-msg__keysleft" data-msg-settle-slot></span>
            <button type="button" class="bi-msg__send" data-msg-send>${esc(L("Send"))}</button>
          </div>
          <p class="bi-msg__note" data-msg-note></p>
        </div>
        <p class="bi-msg__note" data-msg-cannot></p>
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
    if (!rows.some((r) => r.id === view.open) && !view.start) openThread(rows[0]?.id ?? EVERYONE_THREAD);
    // plain buttons: a list-item role would hide from a screen reader that they can be pressed
    $("[data-msg-threads]").innerHTML = rows.map((r) => {
      const open = r.id === view.open && !view.pane;
      const label = [r.title, r.sub].filter(Boolean).join(" · ");
      return `
      <button type="button" class="bi-msg__thread${r.sub ? " is-two" : ""}${open ? " is-open" : ""}${r.fresh ? " is-fresh" : ""}"${open ? ' aria-current="true"' : ""} data-msg-thread="${esc(r.id)}" data-tooltip="${esc(label)}">
        <i class="bi-msg__lamp" aria-hidden="true"></i><span class="bi-msg__names"><span class="bi-msg__who">${esc(r.title)}</span>${r.sub ? `<span class="bi-msg__sub">${esc(r.sub)}</span>` : ""}</span></button>`;
    }).join("");
    const counts = $("[data-msg-counts]");
    if (counts) {
      // one count: messages to characters still to be answered (one being typed is still to be). No word beside it, as on
      // the pager (Ingram, 2026-11-30: "Remove the word 'NEW' - we don't want expanding LCD display areas that makes no
      // sense"); what it counts is said under a hand.
      const c = queueCountsHere();
      const n = Math.min(99, c.waiting + c.replying);
      const tip = esc(game.i18n.localize(game.user?.isGM ? "BLANKINHERITANCE.Phone.CountTipGm" : "BLANKINHERITANCE.Phone.CountTip"));
      counts.innerHTML = `<span class="bi-msg__count" role="img" aria-label="${n} ${tip}" data-tooltip="${tip}"><span class="bi-msg__countnum">${segmentSvg(String(n).padStart(2, "0"))}</span></span>`;
    }
  };

  const paintMain = () => {
    const compose = $("[data-msg-compose]");
    const cannot = $("[data-msg-cannot]");
    cannot.textContent = "";
    $("[data-msg-typing]").textContent = "";
    if (view.pane === "contacts") return paintContacts();
    if (view.pane === "pick") return paintPicker();
    const row = rowOf(view.open) ?? (view.start ? { id: view.open, title: view.start.title ?? "", kind: view.start.kind, start: view.start, writable: true } : null);
    const thread = threadOf(view.open);
    const list = messagesOf(view.open);
    const draft = draftIn(view.open);
    $("[data-msg-list]").innerHTML = (list.length ? list.map((m) => `
      <div class="bi-msg__msg${m.from?.userId === game.user.id ? " is-mine" : ""}">
        <span class="bi-msg__meta">${metaLine(m)}</span><span class="bi-msg__body">${esc(m.text)}</span></div>`).join("")
      : `<p class="bi-msg__empty">${esc(L("NoMessagesYet"))}</p>`)
      + (draft ? `<div class="bi-msg__msg is-draft"><span class="bi-msg__meta">${esc(L("Drafting"))}</span><span class="bi-msg__body">${esc(draft.text)}</span></div>` : "");
    const listEl = $("[data-msg-list]");
    listEl.scrollTop = listEl.scrollHeight;
    $("[data-msg-typing]").textContent = typingLine(row, thread);
    // in character only: a player with no character, or a GM outside a character's thread, reads without writing
    compose.hidden = !row?.writable;
    if (!gm && !characterOf(game.user)) cannot.textContent = L("NoCharacter");
    text.placeholder = gm ? L("ReplyAs", { name: row?.contact ?? row?.title ?? "" }) : L("MessageTo", { name: row?.title ?? "" });
    text.setAttribute("aria-label", text.placeholder);
    // the GM's key on a character's thread: whether it still wants an answer (the Watcher answers what is unread)
    const slot = $("[data-msg-settle-slot]");
    slot.innerHTML = gm && thread?.kind === "world"
      ? `<button type="button" class="bi-msg__settle" data-msg-settle="${thread.state === "waiting" ? "answered" : "waiting"}">${esc(L(thread.state === "waiting" ? "MarkRead" : "MarkUnread"))}</button>`
      : "";
    const waiting = outbox().length;
    $("[data-msg-note]").textContent = waiting ? L("Waiting", { n: waiting }) : "";
    if (list.length && document.querySelector(".bi-comms.is-open")) markSeen(view.open);
  };

  const paneHead = (key) => `<p class="bi-msg__panehead">${esc(L(key))}</p>`;

  const paintContacts = () => {
    $("[data-msg-compose]").hidden = true;
    const contacts = commsContacts();
    $("[data-msg-list]").innerHTML = `${paneHead("Contacts")}
      ${contacts.length ? contacts.map((c) => `<div class="bi-msg__contact"><span>${esc(c.name)}</span><button type="button" class="bi-msg__remove" data-msg-remove="${esc(c.id)}" aria-label="${esc(L("Remove", { name: c.name }))}">${esc(L("RemoveShort"))}</button></div>`).join("")
        : `<p class="bi-msg__empty">${esc(L("NoContacts"))}</p>`}
      <div class="bi-msg__drop" data-msg-drop>${esc(L("DropActor"))}</div>`;
  };

  const paintPicker = () => {
    $("[data-msg-compose]").hidden = true;
    // other characters, by their characters' names: this is in character
    const others = game.users.filter((u) => !u.isGM && u.id !== game.user.id && characterOf(u));
    $("[data-msg-list]").innerHTML = paneHead("PickPerson") + (others.length
      ? others.map((u) => `<button type="button" class="bi-msg__thread" data-msg-pick="${esc(u.id)}"><i class="bi-msg__lamp" aria-hidden="true"></i><span class="bi-msg__names"><span class="bi-msg__who">${esc(characterOf(u).name)}</span></span></button>`).join("")
      : `<p class="bi-msg__empty">${esc(L("NoOthers"))}</p>`);
  };

  const paint = () => {
    paintSide();
    paintMain();
  };

  // a GM typing as the character marks the thread (renewed while they type), so the Watcher stands aside
  let lastTyping = 0;
  const onInput = () => {
    view.drafts[view.open] = text.value;
    const thread = threadOf(view.open);
    if (!gm || thread?.kind !== "world") return;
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
    sending = true;
    let answer;
    try {
      // always in character: a player as their character, a GM as the thread's character
      answer = await sendMessage({ target, text: text.value, voice: "in-character", asContact: gm, by: "gm" });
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
      view.start = { kind: "players", userIds: [other], title: nameOf(other) };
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
    if (!event.target.closest?.("[data-msg-drop]") || !gm) return;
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
