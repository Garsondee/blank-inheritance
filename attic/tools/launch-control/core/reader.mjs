// A scene as Markdown to read in the pane: what it is for, who is in it, each beat with its read-aloud as a quote, and the
// rolls as a table. Reading is the bottleneck of her whole job, so this is the scene's own words in a readable order, not a
// summary. Pure: it takes the parsed scene and the checks it refers to.

const s = (v) => (typeof v === "string" ? v.trim() : "");
const list = (v) => (Array.isArray(v) ? v : []);
const quote = (text) => text.split("\n").map((l) => `> ${l}`).join("\n");
const SKILL = (x) => String(x).replace(/^./, (c) => c.toUpperCase());
const DEGREES = [["criticalSuccess", "Critical success"], ["success", "Success"], ["failure", "Failure"], ["criticalFailure", "Critical failure"]];

/** Every check a scene can ask for: [{ beat, name, skills, dc, basis, outcomes, repeatable }]. */
export function rollsOf(scene, challenges = {}) {
  const out = [];
  for (const beat of list(scene.beats)) {
    const ref = beat.challengeRef;
    const challenge = ref ? challenges[ref] : null;
    if (!challenge) continue;
    const checks = list(challenge.checks);
    const picked = beat.checkRef ? checks.filter((c) => c.id === beat.checkRef) : checks;
    for (const c of picked)
      out.push({
        beat: beat.id,
        name: c.name || c.id,
        skills: list(c.skillOptions).map(SKILL),
        dc: c.dc?.value ?? null,
        basis: c.dc?.basis ?? null,
        outcomes: Object.fromEntries(DEGREES.map(([k]) => [k, s(c.outcomes?.[k])])),
        repeatable: Boolean(c.repeatable),
      });
  }
  return out;
}

/** The scene as Markdown. */
export function readerMarkdown(scene, challenges = {}) {
  const out = [];
  out.push(`# ${s(scene.title) || scene.id}`);
  if (s(scene.summary)) out.push(`*${s(scene.summary)}*`);
  const meta = [s(scene.mode) && `mode: ${s(scene.mode)}`, s(scene.runsAbout) && `runs about ${s(scene.runsAbout)}`].filter(Boolean).join(" · ");
  if (meta) out.push(meta);
  if (s(scene.goal)) out.push(`**What it is for.** ${s(scene.goal)}`);
  if (s(scene.howToPlay)) out.push(`**How to play it.** ${s(scene.howToPlay)}`);

  const intro = scene.intro || {};
  if (s(intro.where) || s(intro.readAloud)) {
    out.push("## Opening");
    if (s(intro.where)) out.push(`**Where.** ${s(intro.where)}`);
    if (s(intro.readAloud)) out.push(quote(s(intro.readAloud)));
    for (const c of list(intro.carriesIn)) out.push(`- *${s(c.when)}* ${s(c.then)}`);
  }

  const cast = list(scene.cast);
  if (cast.length) {
    out.push("## Cast");
    for (const c of cast) {
      const b = c.brief || {};
      const bits = [s(c.role), s(b.wants) && `wants: ${s(b.wants)}`, s(b.voice?.register) && `voice: ${s(b.voice.register)}`].filter(Boolean);
      out.push(`- **${s(c.label) || c.id}**${bits.length ? `: ${bits.join(" · ")}` : ""}`);
    }
  }

  const beats = list(scene.beats);
  if (beats.length) {
    out.push("## Beats");
    beats.forEach((beat, i) => {
      const tags = [s(beat.kind), beat.mandatory ? "happens" : "optional", s(beat.delivery)].filter(Boolean).join(" · ");
      out.push(`### ${i + 1}. ${s(beat.title) || beat.id} *(${tags})*`);
      if (s(beat.text)) out.push(s(beat.text).replace(/<trig[^>]*\/>/g, "").replace(/<\/?chk>/g, "").replace(/\s+/g, " ").trim());
      if (s(beat.readAloud)) out.push(quote(s(beat.readAloud)));
      if (s(beat.note)) out.push(`*${s(beat.note).replace(/\n/g, " ")}*`);
      for (const r of rollsOf({ beats: [beat] }, challenges)) {
        out.push(`**Roll: ${r.name}**, ${r.skills.join(" or ")}${r.dc !== null ? `, DC ${r.dc}` : ""}${r.basis ? ` (${r.basis})` : ""}`);
        for (const [k, label] of DEGREES) if (r.outcomes[k]) out.push(`- ${label}: ${r.outcomes[k]}`);
      }
    });
  }

  const outro = scene.outro || {};
  if (s(outro.endsWhen)) out.push("## Ending", `It ends when ${s(outro.endsWhen).replace(/^[A-Z]/, (c) => c.toLowerCase()).replace(/\.$/, "")}.`);
  if (s(outro.transition?.mechanism)) out.push(`Hand-off: ${s(outro.transition.mechanism)}`);
  const tempt = list(scene.temptations);
  if (tempt.length) {
    out.push("## Twists to keep in your pocket");
    for (const t of tempt) out.push(`- ${s(t.text)}`);
  }
  return out.join("\n\n");
}
