/**
 * The background's own skill feat, granted at creation by the induction terminal (the Boss Agent, 2026-11-23; E0's "made in the
 * system", D150). A background in SF2E gives one skill feat (Player Core pg. 92), and Bargain Hunter's starting credits count only
 * when it is taken at creation.
 *
 * The terminal strips every ABC item's own grants before embedding it (foundry/induction-terminal.mjs#prepareAbcSource): a class's
 * eighteen feature grants once hung the embed. That guard stays. This grants exactly ONE thing more: the background's single feat,
 * fetched by its UUID and linked both ways as sf2e links a grant (gamesystems/sf2e/sf2e.mjs #addGrantedItem: the feat's
 * flags.pf2e.grantedBy, the background's flags.pf2e.itemGrants).
 *
 * A feat that asks a question (a ChoiceSet: Assurance asks which skill) is granted only when the answer is known, so that sf2e
 * never opens a window of its own mid-creation: a Kurose background names it (data/backgrounds, feat.skill), and an sf2e one says
 * it in its text ("the Assurance skill feat with Society"). A question that cannot be answered (a terrain, a craft, a Lore that is
 * not a skill) leaves the feat to the character sheet, as every feat was before.
 *
 * Pure: no Foundry.
 */

import { keyOfChoice } from "./induction-rule-choices.mjs";

const FEAT_UUID = /^Compendium\.sf2e\.feats\.Item\.[A-Za-z0-9]{16}$/;
const SELECTION = /^\{item\|flags\.system\.rulesSelections\.([A-Za-z0-9_]+)(?:\.([A-Za-z0-9_]+))?\}$/;

/**
 * The feat a GrantItem rule names: a UUID, or a template filled from one of the background's own questions
 * ("{item|flags.system.rulesSelections.advocate.feat}": Advocate's chosen option's feat), answered from the player's picks.
 * Null when it names no feat, or a question the terminal did not ask (sf2e's choice-of-feat backgrounds stay on the sheet).
 */
function featOfGrantRule(rule, rules, picks) {
  const uuid = rule?.uuid;
  if (typeof uuid !== "string") return null;
  if (FEAT_UUID.test(uuid)) return uuid;
  const m = uuid.match(SELECTION);
  if (!m) return null;
  const question = rules.find((r) => r?.key === "ChoiceSet" && r.flag === m[1]);
  const chosen = Array.isArray(question?.choices) ? question.choices.find((c) => picks?.[m[1]] != null && keyOfChoice(c) === picks[m[1]]) : null;
  const value = m[2] ? chosen?.value?.[m[2]] : chosen?.value;
  return typeof value === "string" && FEAT_UUID.test(value) ? value : null;
}

/**
 * The background's one granted feat ({uuid, name?}), or null. sf2e grants it in `system.items` (most), or by a GrantItem rule
 * (Escaped Experiment, Chevalier, Trooper... sixteen; the QA Agent's run, 2026-11-23), which #prepareAbcSource strips with every
 * other grant rule, so it is read here before that. Never more than one.
 *
 * @param picks  the player's answers to the background's own questions, by flag (state.background.choices)
 */
export function backgroundFeatGrant(backgroundSource, picks = {}) {
  const items = Object.values(backgroundSource?.system?.items ?? {}).filter((g) => typeof g?.uuid === "string" && FEAT_UUID.test(g.uuid));
  const rules = Array.isArray(backgroundSource?.system?.rules) ? backgroundSource.system.rules : [];
  const byRule = rules.filter((r) => r?.key === "GrantItem").map((r) => featOfGrantRule(r, rules, picks)).filter(Boolean).map((uuid) => ({ uuid }));
  const grants = [...items, ...byRule.filter((g) => !items.some((i) => i.uuid === g.uuid))];
  return grants.length === 1 ? grants[0] : null;
}

/** sf2e's own key for a grant (sluggify(slug ?? name, {camel: "dromedary"})): "bargain-hunter" -> "bargainHunter". */
export function grantKey(slugOrName) {
  const words = String(slugOrName ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  return words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join("");
}

const plain = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

/**
 * The skill a background's text says its feat is taken with ("...the @UUID[..]{Assurance} skill feat with Society."), as a skill
 * slug, or null when it names none, or names something that is not a skill (a Lore).
 */
export function skillNamedInText(description, featName, skillLabels) {
  const text = plain(description);
  const at = text.indexOf(`{${featName}}`);
  if (at < 0) return null;
  const m = text.slice(at).match(/\b(?:with|for) (?:the )?([A-Z][\w' -]*?)(?: skill)?\s*\./);
  if (!m) return null;
  return skillLabels.get(m[1].trim().toLowerCase()) ?? null;
}

/**
 * The answer to every question the feat asks, by ChoiceSet flag, or null when one cannot be known (then the feat is left to the
 * sheet). {} when it asks nothing.
 *
 * @param rules  the feat's system.rules
 * @param opts { skill, description, featName, skillLabels }  skill: a Kurose background's named skill (or null); description: the
 *        background's text; skillLabels: Map of a skill's lower-case label -> its slug
 */
export function featAnswers(rules, { skill = null, description = "", featName = "", skillLabels = new Map() } = {}) {
  const answers = {};
  for (const rule of Array.isArray(rules) ? rules : []) {
    if (rule?.key !== "ChoiceSet") continue;
    if (rule.choices?.config === "skills") {
      const slug = skill ?? skillNamedInText(description, featName, skillLabels);
      if (!slug) return null;
      answers[rule.flag] = slug;
    } else {
      return null;
    }
  }
  return answers;
}

/**
 * The feat as it is embedded: whole, its questions answered, linked to the embedded background as sf2e links a grant. Null when
 * a question cannot be answered.
 *
 * @param featSource  the feat's toObject()
 * @param opts { backgroundItemId, grantUuid, skill, description, skillLabels }
 * @returns {{ source, key } | null}  `key` is the background's flags.pf2e.itemGrants key for it
 */
export function backgroundFeatPlan(featSource, { backgroundItemId, grantUuid, skill = null, description = "", skillLabels = new Map() } = {}) {
  if (!featSource || featSource.type !== "feat") return null;
  const answers = featAnswers(featSource.system?.rules, { skill, description, featName: featSource.name, skillLabels });
  if (!answers) return null;
  const { _id, ...rest } = featSource;
  const rules = (featSource.system?.rules ?? []).map((r) => (r?.key === "ChoiceSet" && r.flag in answers ? { ...r, selection: answers[r.flag] } : { ...r }));
  const flags = { ...(rest.flags ?? {}), pf2e: { ...(rest.flags?.pf2e ?? {}), grantedBy: { id: backgroundItemId ?? null, onDelete: "cascade" } } };
  return {
    key: grantKey(featSource.system?.slug ?? featSource.name),
    answers,
    source: { ...rest, system: { ...rest.system, rules }, flags, _stats: { ...(rest._stats ?? {}), compendiumSource: grantUuid ?? rest._stats?.compendiumSource ?? null } }
  };
}
