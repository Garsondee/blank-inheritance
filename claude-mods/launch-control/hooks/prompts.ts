// What a button says to Claude. Each message is framed by Claude Code as the plugin's ("The launch-control plugin sent a
// message"), so it can never be mistaken for words Ingram typed; words she did type are quoted and flagged as hers.
// Pure, so the tests can pin every sentence.
import type { QueueItem, SceneRow } from './model'

const quote = (text: string) => text.split('\n').map(l => `> ${l}`).join('\n')

export function briefMeText(i: Pick<QueueItem, 'id' | 'title' | 'kind' | 'why' | 'roadName'>): string {
  const press = i.kind === 'decide' ? 'Brief me' : 'Talk it through'
  const base = `Ingram pressed "${press}" on ${i.id}, "${i.title}", in Launch Control (${i.roadName ?? 'no road'}). ${i.why}`
  if (i.kind === 'decide')
    return `${base}\n\nBefore you ask her anything, read what canon holds about it (/plot) and prepare the full decision brief: where it sits in the plot, what is already fixed, why it has to be decided now, each option played out short, medium and long term, how each survives the players going another way, and your recommendation. Put it in front of her with the post_brief tool so she can answer in the pane. Do not put a story question to her in the chat without it.`
  if (i.kind === 'read')
    return `${base}\n\nTell her in plain words what she should know before she reads it and whether anything is in the way (call the state tool for its ladder), then help her read it.`
  return `${base}\n\nTalk it through in plain words: what it needs, what you can do for her, and what only she can do. One question at a time.`
}

export function talkAboutText(what: string, id: string, title: string): string {
  return `Ingram pressed "Talk about it" on the ${what} ${id} ("${title}") in Launch Control. She has it open, so she wants to talk about it. Read what canon holds about it (/plot), then talk it through in plain words, with the context she needs, one question at a time.`
}

export function nextText(item: { id: string; title: string; why: string } | null): string {
  if (!item) return 'Ingram asked Launch Control for her next move, and nothing is waiting on her. Tell her so, and say what you could do next on your side.'
  return `Ingram asked for her next move in Launch Control. It is ${item.id}, "${item.title}". ${item.why}\n\nTalk it through with her in plain words, with everything she needs to act on it. One question at a time.`
}

export function sayText(text: string): string {
  return `Ingram typed this into Launch Control's "Say it" box. These are her words, word for word. If they concern the story, record them verbatim in canon/sources/S002.md the same turn and file whatever they settle by the filing rules (/lore). If they concern the work, act on them. Then answer her.\n\n${quote(text)}`
}

export function needsWorkText(row: Pick<SceneRow, 'id' | 'title' | 'missing' | 'card'>, notes: string): string {
  const missing = row.missing.length ? `Its ladder is missing: ${row.missing.join(', ')}.` : 'Its ladder is complete.'
  return `Ingram read "${row.title}" (${row.id}) in Launch Control and says it needs work. ${missing}\n\nHer notes, typed in the pane (record them verbatim as hers in canon/sources/S002.md, never reworded):\n${quote(notes)}\n\nTake her notes as the pivot: reimagine the scene around them, riff, and talk it through until you both understand it, then rewrite it in canon, ripple the change through everything it touches, redo its re-read and update its card${row.card ? ` (${row.card.id})` : ''}.`
}

export function looksRightText(row: Pick<SceneRow, 'id' | 'title' | 'missing' | 'card'>): string {
  const rest = row.missing.length ? ` Before you ink it, say plainly what its ladder still lacks (${row.missing.join(', ')}) and whether that changes anything.` : ''
  return `Ingram read "${row.title}" (${row.id}) in Launch Control and pressed "Looks right". Her words, as given: "Looks right".${rest}\n\nRecord it as her decision and ink it by the filing rules (canon/README.md; story ink), update its card${row.card ? ` (${row.card.id})` : ''} and anything it releases, and tell her what changed.`
}

/** How to go about mending each rung, by the project's own rules (CLAUDE.md, design/scene-edits.md, the Sign-Off). */
const GUIDE: Record<string, string> = {
  written: 'Talk it through with her first: she gives the feel and the ideas, you riff until you both understand the scene, and only then write it in canon (/narrative, /plot). Do not write it before she has said what she wants.',
  reread: 'Re-read it against the current question set (canon/reread.md) the way every scene is re-read, and record it beside the scene (canon/scenes/<id>.reread.md).',
  checks: 'Read the failing checks (node tools/scene-signoff/console.mjs shows them) and clear each one in the scene or in its location. Anything that is her decision, such as a place or a reveal, you propose and leave for her.',
  placed: 'Siting is her call. Prepare up to three candidate places from data/locations, with what each would mean for the scene, and let her choose in the Location Editor.',
  seams: "Mend the hand-off: the plan row (After, Next), the scene's own opening and closing positions, or the fact it promises and does not tell. Check the scenes either side of it.",
  run: 'Play it once in the local Foundry with the playtest rig (design/playtest-process.md) and record what you find.',
}

/** "Fix with Claude" on one rung of one scene: what is wrong, where it lives, how to go about it. */
export function fixText(row: Pick<SceneRow, 'id' | 'title' | 'rungs' | 'files' | 'card'>, key: string, label: string, stateWord: string): string {
  const x = row.rungs[key]
  const lines = (x?.items ?? []).map(i => `- ${i.tag ? `${i.tag}${i.pass ? ` (${i.pass})` : ''}: ` : ''}${i.text}${i.file ? `  [${i.file}]` : ''}${i.point ? `  [Timeline: ${i.point}]` : ''}`)
  const f = row.files
  const lives = [f?.plan ? `its plan row ${f.plan.path}:${f.plan.line}` : null, f?.scene ? `the scene ${f.scene}` : null, f?.reread ? `its re-read ${f.reread}` : null, f?.place ? `its place data/locations/${f.place}.json` : null].filter(Boolean)
  return [
    `Ingram pressed "Fix with Claude" on the ${label} cell of "${row.title}" (${row.id}) in Launch Control.`,
    '',
    `What is wrong (${stateWord}): ${x?.why ?? 'it is not done'}`,
    ...(lines.length ? lines : []),
    ...(lives.length ? ['', `Where it lives: ${lives.join('; ')}.`] : []),
    '',
    `How to go about it: ${GUIDE[key] ?? 'Say plainly what it needs and what you can do for her.'}`,
    '',
    `Her own wording from the Scene Runner is hers: run npm run edits before you touch any scene text, and never replace a line of hers silently (design/scene-edits.md). Tell her plainly what you changed and what is still hers to decide.${row.card ? ` Keep its card (${row.card.id}) up to date.` : ''}`,
  ].join('\n')
}

/** "Show the file": have Claude put a file, at a line, in front of her in the app's Files pane. */
export function showFileText(row: Pick<SceneRow, 'id' | 'title'>, path: string, line?: number): string {
  return `Ingram pressed "Show the file" in Launch Control: ${path}${line ? ` at line ${line}` : ''}, about "${row.title}" (${row.id}). Open it for her in the app's Files pane (show_pane, pane "file"${line ? `, line ${line}` : ''}) and say in one sentence what she should look at there. Do not change anything.`
}

export function startCardText(id: string, title: string): string {
  return `Ingram pressed "Start" on ${id}, "${title}", in Launch Control, and the card is claimed for you. Work on it now, one thing at a time, and tell her plainly when it is done or when you need her. Keep the Launch Control focus up to date (set_focus).`
}

export function stopReportText(): string {
  return `Ingram pressed "Stop and report" in Launch Control. Stop what you are doing. Then tell her in plain words: what you were doing and why, what is finished, what is half done, what you were about to do next, what it has cost (time and tool calls), and what you suggest. Leave a short hand-off note with the note tool so the next session can pick up where you stopped.`
}

export function toolLabel(e: Record<string, any>): string {
  const t = String(e.tool ?? '')
  const name = t.replace(/^mcp__[^_]+__/, '')
  const path = (p: unknown) => String(p ?? '').split(/[\\/]/).slice(-2).join('/')
  if (t === 'Bash') return String(e.description ?? e.command ?? '').slice(0, 60)
  if (['Edit', 'Write', 'Read', 'MultiEdit', 'NotebookEdit'].includes(t)) return `${t === 'Read' ? 'reading' : 'editing'} ${path(e.file_path ?? e.notebook_path)}`
  if (t === 'Grep' || t === 'Glob') return `searching ${String(e.pattern ?? '').slice(0, 30)}`
  if (t === 'Agent' || t === 'Task') return 'a helper agent'
  return name.slice(0, 40)
}
