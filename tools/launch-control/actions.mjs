// Everything the panel can change, as named actions. The mod never builds a command line; it names one of these and passes
// plain data. Writes are of two kinds only: the panel's own state file (core/state.mjs), and Beads cards through `bd`
// (claim, close, comment, create, hand back), each as the person who pressed. Canon, scene files and `data/` are never
// written here; a button that would change the story hands the request to Claude instead (see the mod).
import { spawn } from "node:child_process";

import { addBrief, answerBrief, answerMessage, dismissBrief, validateBrief } from "./core/briefs.mjs";
import { addDays, dayOf } from "./core/time.mjs";
import { diffLines, summariseDiff } from "./core/drift.mjs";
import { DEFAULT_CONFIG } from "./core/pace.mjs";
import { DEFAULT_REQUIRED, RUNGS } from "./core/ladder.mjs";
import { handoff, loadReceiptLines, markRun, mutate, park, readState, saveReceipt, setToday, snooze, stateFile, tickToday } from "./core/state.mjs";
import { INGRAM, CLAUDE } from "./core/cards.mjs";
import { pointTimeline, readTimeline } from "./sources/timeline.mjs";

const CARD_ID = /^[a-z0-9]+-[a-z0-9]+(\.[0-9]+)*$/;
const SCENE_ID = /^[a-z0-9][a-z0-9-]*$/;
const fail = (error) => ({ ok: false, error });

const actorOf = (who) => (who === "claude" ? CLAUDE : INGRAM);
const need = (cond, message) => {
  if (!cond) throw new Error(message);
};
const cardId = (id) => {
  need(typeof id === "string" && CARD_ID.test(id), `"${id}" is not a card id.`);
  return id;
};
const sceneId = (id) => {
  need(typeof id === "string" && SCENE_ID.test(id), `"${id}" is not a scene id.`);
  return id;
};

/** Start the Timeline server on its own, so it keeps running after the panel's command ends. */
function startTimeline(root) {
  const child = spawn(process.execPath, ["tools/timeline/serve.mjs"], { cwd: root, detached: true, stdio: "ignore", windowsHide: true });
  child.unref();
}

async function bd(ctx, args, who) {
  const r = await ctx.run("bd", args, { cwd: ctx.root, timeoutMs: 30_000, env: { BEADS_ACTOR: actorOf(who) } });
  if (r.code !== 0) throw new Error(`bd ${args[0]} failed: ${(r.stderr || r.stdout).trim().split("\n")[0].slice(0, 200)}`);
  return r.stdout.trim();
}

/**
 * ctx: { root, run, now, docs }  where docs(sceneId) -> { hash, lines } | null reads the scene as it is now.
 * Returns { ok: true, ... } or { ok: false, error }. Never throws.
 */
export async function act(name, args, ctx) {
  const file = stateFile(ctx.root);
  const at = ctx.now;
  const today = dayOf(at);
  try {
    switch (name) {
      case "read-scene": {
        const id = sceneId(args.id);
        const doc = ctx.docs(id);
        need(doc, `Scene ${id} is not in canon, so there is nothing to mark read.`);
        mutate(file, (s) => saveReceipt(ctx.root, s, id, { hash: doc.hash, at, lines: doc.lines }));
        return { ok: true, id, hash: doc.hash };
      }
      case "ran-scene": {
        const id = sceneId(args.id);
        const doc = ctx.docs(id);
        need(doc, `Scene ${id} is not in canon.`);
        mutate(file, (s) => markRun(s, id, doc.hash, at));
        return { ok: true, id };
      }
      case "today-set": {
        need(Array.isArray(args.ids), "ids must be a list.");
        mutate(file, (s) => setToday(s, today, args.ids.map(cardId)));
        return { ok: true };
      }
      case "today-tick": {
        mutate(file, (s) => tickToday(s, today, cardId(args.id), args.done !== false));
        return { ok: true };
      }
      case "park": {
        let parked;
        mutate(file, (s) => {
          park(s, args.text, at);
          parked = s.parked[s.parked.length - 1];
          return s;
        });
        return { ok: true, parked };
      }
      case "park-done": {
        mutate(file, (s) => {
          const p = s.parked.find((x) => x.id === args.id);
          need(p, `There is no parked thought ${args.id}.`);
          p.done = true;
          return s;
        });
        return { ok: true };
      }
      case "snooze": {
        const until = args.until ? dayOf(args.until) : addDays(today, Math.max(1, Math.min(60, Number(args.days) || 1)));
        need(until, "Say how long to put it off.");
        mutate(file, (s) => snooze(s, cardId(args.id), until));
        return { ok: true, until };
      }
      case "unsnooze": {
        mutate(file, (s) => {
          delete s.snoozed[cardId(args.id)];
          return s;
        });
        return { ok: true };
      }
      case "focus": {
        mutate(file, (s) => {
          s.focus = args.id ? { id: String(args.id).slice(0, 120), title: String(args.title || args.id).slice(0, 160), note: String(args.note || "").slice(0, 400), at } : null;
          return s;
        });
        return { ok: true };
      }
      case "handoff": {
        need(String(args.text || "").trim(), "A hand-off note needs words.");
        mutate(file, (s) => handoff(s, args.text, at, args.by === "ingram" ? "ingram" : "claude"));
        return { ok: true };
      }
      case "brief-post": {
        const v = validateBrief(args);
        if (!v.ok) return { ok: false, error: v.message, missing: v.missing };
        let stored;
        mutate(file, (s) => {
          stored = addBrief(s, v.brief, at);
          return s;
        });
        return { ok: true, brief: stored };
      }
      case "brief-answer": {
        let brief;
        mutate(file, (s) => {
          brief = answerBrief(s, args.id, args, at);
          return s;
        });
        return { ok: true, brief, message: answerMessage(brief) };
      }
      case "brief-dismiss": {
        mutate(file, (s) => {
          dismissBrief(s, args.id, at);
          return s;
        });
        return { ok: true };
      }
      case "config-set": {
        const key = String(args.key);
        need(["minutesPerDay", "daysPerWeek", "scenesPerSession", "bufferTargetSessions", "required"].includes(key), `"${key}" is not a setting.`);
        let value = args.value;
        if (key === "required") {
          need(Array.isArray(value) && value.every((k) => RUNGS.some((r) => r.key === k)), "required must be a list of ladder rungs.");
          value = value.length ? value : DEFAULT_REQUIRED;
        } else {
          value = Number(value);
          need(Number.isFinite(value) && value > 0 && value < 10_000, `${key} must be a positive number.`);
          need(key !== "daysPerWeek" || value <= 7, "daysPerWeek is at most 7.");
        }
        mutate(file, (s) => {
          s.config = { ...s.config, [key]: value };
          return s;
        });
        return { ok: true, key, value, was: DEFAULT_CONFIG[key] };
      }
      case "card-claim": {
        const out = await bd(ctx, ["update", cardId(args.id), "--claim"], "claude");
        return { ok: true, id: args.id, out };
      }
      case "card-close": {
        const reason = String(args.reason || "").trim();
        need(reason, "A card is closed with a reason.");
        const out = await bd(ctx, ["close", cardId(args.id), `--reason=${reason}`], args.by === "claude" ? "claude" : "ingram");
        return { ok: true, id: args.id, out };
      }
      case "card-comment": {
        const text = String(args.text || "").trim();
        need(text, "A comment needs words.");
        const out = await bd(ctx, ["comments", "add", cardId(args.id), text], args.by === "claude" ? "claude" : "ingram");
        return { ok: true, id: args.id, out };
      }
      case "card-handback": {
        const id = cardId(args.id);
        await bd(ctx, ["update", id, "--assignee", args.to === "ingram" ? INGRAM : CLAUDE], args.by === "claude" ? "claude" : "ingram");
        if (String(args.note || "").trim()) await bd(ctx, ["comments", "add", id, String(args.note).trim()], args.by === "claude" ? "claude" : "ingram");
        return { ok: true, id };
      }
      case "card-create": {
        const title = String(args.title || "").trim();
        need(title && title.length <= 200, "A card needs a title (200 characters at most).");
        const argv = ["create", `--title=${title}`, "--type", ["task", "decision", "bug", "feature", "chore"].includes(args.type) ? args.type : "task", "--priority", String(Math.min(4, Math.max(0, Number(args.priority ?? 2)))), "--silent"];
        if (args.parent) argv.push("--parent", cardId(args.parent));
        argv.push("--assignee", args.to === "claude" ? CLAUDE : INGRAM);
        if (String(args.description || "").trim()) argv.push(`--description=${String(args.description).trim()}`);
        if (args.to !== "claude") argv.push("--labels", "human");
        const out = await bd(ctx, argv, args.by === "claude" ? "claude" : "ingram");
        return { ok: true, id: out.split("\n").pop().trim() };
      }
      case "timeline-start": {
        if ((await readTimeline({ port: args.port })).running) return { ok: true, already: true };
        (ctx.startTimeline || startTimeline)(ctx.root);
        const sleep = ctx.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
        for (let i = 0; i < 16; i += 1) {
          await sleep(400);
          if ((await readTimeline({ port: args.port })).running) return { ok: true, already: false };
        }
        return fail("The Timeline did not start in time. Run `npm run timeline` to see why.");
      }
      case "point": {
        const r = await pointTimeline(String(args.id || ""), String(args.note || ""), { port: args.port });
        return r.ok ? { ok: true, pages: r.pages } : fail("The Timeline is not running, so there is nothing to point at.");
      }
      case "diff": {
        const id = sceneId(args.id);
        const before = loadReceiptLines(ctx.root, id);
        const doc = ctx.docs(id);
        need(doc, `Scene ${id} is not in canon.`);
        if (!before) return { ok: true, id, hasReceipt: false };
        const ops = diffLines(before, doc.lines);
        return { ok: true, id, hasReceipt: true, summary: summariseDiff(ops), ops: ops.slice(0, 60), more: Math.max(0, ops.length - 60) };
      }
      case "state": {
        return { ok: true, state: readState(file) };
      }
      default:
        return fail(`There is no action called "${name}".`);
    }
  } catch (e) {
    return fail(e.message || String(e));
  }
}

export const ACTIONS = Object.freeze(["read-scene", "ran-scene", "today-set", "today-tick", "park", "park-done", "snooze", "unsnooze", "focus", "handoff", "brief-post", "brief-answer", "brief-dismiss", "config-set", "card-claim", "card-close", "card-comment", "card-handback", "card-create", "timeline-start", "point", "diff", "state"]);
