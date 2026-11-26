/**
 * The gate's parsers: each machine check's real output turned into findings in the shared shape (core/findings.mjs). Pure.
 * The gate itself (tools/episode-confidence/gate.mjs) runs the tools; this file only reads what they printed, so every parser is
 * tested against output captured from the real tool (test/episode-confidence/gate.test.mjs).
 *
 * The gate never stops a run. What it finds is handed to the desk reviewers so they do not spend judgement re-finding it.
 */

const gate = (source, severity, summary, extra = {}) => ({ channel: "gate", source, kind: extra.kind ?? "bug", severity, summary, scene: extra.scene ?? null, beat: null, quote: null, file: extra.file ?? null, expected: "", actual: extra.actual ?? "", proposal: extra.proposal ?? null });

// The story check's and the scene audit's parsers left with those steps (D189, the canon cut, 26 November 2026): the story
// check ran tools/story, and the scene audit read the old plot's briefs. The sign-off board's parser left too, below.

/**
 * `node tools/location-sync/journeys.mjs --episode <id>`: a verdict, then `## Errors (n)` / `## Warnings (n)` sections of
 * `- [code] message` with indented `where:` and `try:` lines. Errors are S1 (the party cannot make the journey), warnings S2.
 */
export function parseJourneys(stdout, exit, { titleToBrief = {} } = {}) {
  const lines = String(stdout).split(/\r?\n/);
  const verdict = (lines.find((l) => /^Verdict:/.test(l)) ?? "").replace(/^Verdict:\s*/, "");
  const findings = [];
  let section = null;
  let current = null;
  for (const line of lines) {
    const head = line.match(/^## (Errors|Warnings|Notes)\b/);
    if (head) {
      section = head[1];
      current = null;
      continue;
    }
    if (section === "Notes" || !section) continue;
    const item = line.match(/^- \[([a-z0-9-]+)\] (.*)$/);
    if (item) {
      current = gate("journeys", section === "Errors" ? "S1" : "S2", item[2].trim(), { kind: "bug", actual: `[${item[1]}]` });
      findings.push(current);
      continue;
    }
    const where = line.match(/^\s+where: (.*)$/);
    if (where && current) {
      current.actual = `${current.actual} ${where[1].trim()}`.trim();
      const scene = where[1].match(/scene "([^"]+)"/);
      if (scene && titleToBrief[scene[1]]) current.scene = titleToBrief[scene[1]];
    }
    const tryLine = line.match(/^\s+try: (.*)$/);
    if (tryLine && current) current.proposal = { type: "fix", text: tryLine[1].trim() };
  }
  if (exit !== 0 && !findings.some((f) => f.severity === "S1")) findings.push(gate("journeys", "S1", `the journey check exited ${exit}`));
  return { findings, summary: verdict || `exit ${exit}` };
}

/** `node tools/npc-generator/apply.mjs --check --quiet`: exit 0 and "all N statblocks are what the roster generates", or a list. */
export function parseNpcCheck(stdout, exit) {
  const text = String(stdout).trim();
  if (exit === 0) return { findings: [], summary: text.split(/\r?\n/).pop() ?? "ok" };
  return { findings: [gate("npc check", "S2", "Some NPC statblocks differ from what the roster generates (npm run npcs to rewrite them)", { kind: "rules", actual: text.slice(0, 600) })], summary: `exit ${exit}` };
}

// The sign-off board's parser left with its step (D189): the Sign-Off's console loads tools/story/lib.mjs through its corpus.

/** `npm test` (node --test underneath): the `ℹ fail N` line, and the names after "failing tests:". */
export function parseTestRun(stdout, exit) {
  const text = String(stdout);
  const fail = Number((text.match(/\u{2139} fail (\d+)/u) ?? text.match(/# fail (\d+)/) ?? [])[1] ?? NaN);
  const pass = Number((text.match(/\u{2139} pass (\d+)/u) ?? text.match(/# pass (\d+)/) ?? [])[1] ?? NaN);
  const failing = [];
  const at = text.indexOf("failing tests:");
  if (at >= 0) for (const line of text.slice(at).split(/\r?\n/).slice(1)) {
    const m = line.match(/^\u{2716} (.+?) \(\d/u);
    if (m && !/^test[\\/]/.test(m[1])) failing.push(m[1]);
  }
  const findings = [];
  if (fail > 0 || (exit !== 0 && Number.isNaN(fail))) findings.push(gate("npm test", "S1", `The test suite fails${fail > 0 ? ` (${fail} test(s))` : ""}: ${[...new Set(failing)].slice(0, 6).join("; ") || "see its output"}`, { actual: text.slice(-600) }));
  return { findings, summary: Number.isNaN(pass) ? `exit ${exit}` : `${pass} passed, ${Number.isNaN(fail) ? "?" : fail} failed` };
}
