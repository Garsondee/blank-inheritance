// What waits on her, in the order that helps most, and the one next move. Pure.
//
// The order is a plain sum, so the reason it gives is the same sum read aloud: the board's own priority first, then how
// many cards wait behind the item, how close the gate it feeds is, how long it has sat, how quick it is, and (for a
// scene to read) how early the scene comes in play order. Blocked and snoozed items stay in the list but never come first.
import { daysBetween, dayOf, minutesText } from "./time.mjs";
import { KIND_LABEL, cardMinutes, kindOf, openBlockers, openDependents, roadOf, waitingOnIngram } from "./cards.mjs";

const PRIORITY_WEIGHT = [1000, 400, 150, 50, 10];

/** The last sentence of a card's description, when it is short enough to say why the card matters. */
export function lastSentence(text) {
  const parts = String(text || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
  const last = parts[parts.length - 1] || "";
  return last.length >= 12 && last.length <= 140 ? last : "";
}

function canonRef(card) {
  const ref = String(card.external_ref || "");
  return ref.startsWith("canon:") ? ref.slice("canon:".length) : null;
}

/** Where the thing lives, so a button can open it: the canon id on the Timeline, a file, or the card. */
export function homeOf(card) {
  const canon = canonRef(card);
  if (canon) return { type: "canon", id: canon };
  if (card.spec_id) return { type: "file", path: String(card.spec_id).split("#")[0] };
  return { type: "card", id: card.id };
}

/**
 * Every card waiting on her, scored.
 * `ctx`: { index, today, gates: { "Session 0": days, ... }, readMinutes: Map<canonId, minutes>, sceneOrder: Map<canonId, n>, snoozed: { id: untilDay } }
 */
export function queueItems(cards, ctx) {
  const { index, today } = ctx;
  const items = waitingOnIngram(cards).map((card) => {
    const kind = kindOf(card);
    const road = roadOf(card, index);
    const canon = canonRef(card);
    const minutes = ctx.minutesByCard?.get(card.id) ?? cardMinutes(card, { readMinutes: canon ? ctx.readMinutes?.get(canon) ?? null : null });
    const dependents = openDependents(card, index);
    const blockers = openBlockers(card, index);
    const staleDays = Math.max(0, daysBetween(card.updated_at, today));
    const gateDays = road?.gate ? ctx.gates?.[road.gate] ?? null : null;
    const snoozedUntil = ctx.snoozed?.[card.id] && dayOf(ctx.snoozed[card.id]) > dayOf(today) ? dayOf(ctx.snoozed[card.id]) : null;
    const order = canon ? ctx.sceneOrder?.get(canon) : undefined;

    const parts = [];
    const p = Math.min(4, Math.max(0, Number(card.priority) || 0));
    parts.push(PRIORITY_WEIGHT[p]);
    parts.push(30 * Math.min(dependents.length, 5));
    parts.push(Math.min(staleDays, 30));
    if (gateDays !== null && gateDays <= 60) parts.push(40);
    if (minutes <= 10) parts.push(25);
    else if (minutes <= 20) parts.push(10);
    if (kind === "read" && order !== undefined) parts.push(Math.max(0, 40 - order * 2));
    let score = parts.reduce((a, b) => a + b, 0);
    if (kind === "decide" && p === 0) score += 40;
    if (blockers.length) score -= 500;
    if (snoozedUntil) score -= 800;

    return {
      id: card.id,
      title: card.title,
      kind,
      kindLabel: KIND_LABEL[kind],
      priority: p,
      status: card.status,
      road: road?.key ?? null,
      roadName: road?.name ?? null,
      gate: road?.gate ?? null,
      gateDays,
      minutes,
      unblocks: dependents.length,
      blockedBy: blockers.map((b) => ({ id: b.id, title: b.title })),
      staleDays,
      canon,
      home: homeOf(card),
      snoozedUntil,
      hint: kind === "decide" ? lastSentence(card.description) : "",
      order: order ?? null,
      score,
    };
  });
  for (const item of items) item.why = whyText(item);
  return items.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/** A short reason an item sits where it does, in the order a person would say it. */
export function whyText(item) {
  if (item.blockedBy.length) return `Waiting on ${item.blockedBy.map((b) => b.id).join(", ")} first.`;
  if (item.snoozedUntil) return `Put off until ${item.snoozedUntil}.`;
  const bits = [];
  if (item.priority === 0) bits.push("the board marks it first");
  if (item.hint && (item.priority <= 1 || item.kind === "decide")) bits.push(item.hint.replace(/\.$/, "").replace(/^It /, "it "));
  if (item.unblocks > 0) bits.push(`${item.unblocks} card${item.unblocks === 1 ? "" : "s"} wait behind it`);
  if (item.kind === "read" && item.order !== null && item.order <= 12) bits.push("it comes early in play order");
  if (item.gate && item.gateDays !== null && item.gateDays <= 90) bits.push(`${item.gate} is ${item.gateDays} days away`);
  if (item.staleDays >= 7) bits.push(`untouched for ${item.staleDays} days`);
  const lead = bits.length ? bits.slice(0, 3).join("; ") : "it is next on your list";
  return `${lead[0].toUpperCase()}${lead.slice(1)}. About ${minutesText(item.minutes)}.`;
}

/** The one item to do next: the best that is neither blocked nor put off. */
export function nextMove(items) {
  return items.find((i) => !i.blockedBy.length && !i.snoozedUntil) ?? null;
}

/**
 * Three things for today: the next move, then the quickest worthwhile one (so there is a win in it), then the best from a
 * different road (so the day is not all one thing). Fewer when there are fewer.
 */
export function proposeToday(items, { limit = 3 } = {}) {
  const pool = items.filter((i) => !i.blockedBy.length && !i.snoozedUntil);
  const picked = [];
  const take = (item) => {
    if (item && !picked.some((p) => p.id === item.id)) picked.push(item);
  };
  take(pool[0]);
  take(pool.filter((i) => i.priority <= 1 && i.minutes <= 15).sort((a, b) => a.minutes - b.minutes || b.score - a.score)[0]);
  take(pool.find((i) => !picked.some((p) => p.road === i.road)));
  for (const i of pool) {
    if (picked.length >= limit) break;
    take(i);
  }
  return picked.slice(0, limit).map((i) => i.id);
}

/** Totals for the queue: counts and minutes by kind. */
export function queueTotals(items) {
  const byKind = {};
  let minutes = 0;
  for (const i of items) {
    byKind[i.kind] ||= { count: 0, minutes: 0 };
    byKind[i.kind].count += 1;
    byKind[i.kind].minutes += i.minutes;
    minutes += i.minutes;
  }
  return { count: items.length, minutes, quick: items.filter((i) => i.minutes <= 10).length, byKind };
}
