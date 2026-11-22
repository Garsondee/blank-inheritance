// What can be done about each rung of a scene, and where: the buttons of the fix panel, worked out from the scene's row. Pure,
// so the tests can pin every button and where it leads.
import type { RungItem, SceneRow } from './model'

/** One button of the panel. `kind` says what pressing it does; the screen turns that into a call. */
export type Intent =
  /** send Claude the whole rung, with exactly what is wrong */
  | { kind: 'ask'; key: string; label: string; primary?: boolean }
  /** open an item on the Timeline she has open */
  | { kind: 'point'; key: string; label: string; target: string }
  /** go to another scene's row in this pane */
  | { kind: 'goto'; key: string; label: string; scene: string }
  /** have Claude open a file for her, at a line, in the app's Files pane */
  | { kind: 'file'; key: string; label: string; path: string; line?: number }
  /** mark it read (or read again) */
  | { kind: 'mark'; key: string; label: string; primary?: boolean }
  /** note that it was played in Foundry */
  | { kind: 'ran'; key: string; label: string; primary?: boolean }

export type ItemPlan = { item: RungItem; intents: Intent[] }

export type RungPlan = {
  /** a sentence about doing it by hand somewhere the pane cannot take her */
  hint: string | null
  /** the buttons for the rung as a whole */
  intents: Intent[]
  /** each thing that is wrong, with the buttons for mending it where it lives */
  items: ItemPlan[]
}

/** Who can do what, by rung, in the words the pane uses. */
export const VERB: Record<string, string> = { written: 'write it', reread: 're-read', checks: 'checks', placed: 'place it', seams: 'seams', run: 'play it', read: 'read it', unchanged: 'changes' }

/** The short line for a row's next step: who, and what ("Claude: re-read"); null when nothing is missing. */
export function nextLabel(row: SceneRow): string | null {
  if (row.ready || !row.step) return null
  const who = row.step.who === 'you' ? 'You' : row.step.who === 'both' ? 'Both' : 'Claude'
  return `${who}: ${VERB[row.step.rung] ?? row.step.rung}`
}

/** The buttons for one rung of one scene. `titleOf` names a scene by its id. */
export function rungPlan(row: SceneRow, key: string, titleOf: (id: string) => string): RungPlan {
  const x = row.rungs[key]
  const state = x?.state ?? 'na'
  const done = state === 'ok'
  const f = row.files
  const intents: Intent[] = []
  let hint: string | null = null

  const planRow = (): Intent[] => (f?.plan ? [{ kind: 'file', key: 'fx-plan', label: 'Show its plan row', path: f.plan.path, line: f.plan.line }] : [])
  const timeline = (label: string): Intent => ({ kind: 'point', key: 'fx-timeline', label, target: row.id })

  if (key === 'written') {
    if (!done) intents.push({ kind: 'ask', key: 'fx-ask', label: row.state === 'old-draft' ? 'Rebuild it with Claude' : 'Talk it through with Claude', primary: true })
    intents.push(...planRow(), timeline('Its row on the Timeline'))
  } else if (key === 'reread') {
    if (!done) intents.push({ kind: 'ask', key: 'fx-ask', label: 'Ask Claude to re-read it', primary: true })
    if (f?.reread) intents.push({ kind: 'file', key: 'fx-reread', label: 'Show the re-read', path: f.reread })
  } else if (key === 'checks') {
    if (!done) intents.push({ kind: 'ask', key: 'fx-ask', label: 'Fix with Claude', primary: true })
    intents.push(timeline('On the Timeline'))
  } else if (key === 'placed') {
    if (!done) {
      hint = "Siting a scene is your call. In Foundry, open the Location Editor, go to its Story tab and pick this scene's place."
      intents.push({ kind: 'ask', key: 'fx-ask', label: 'Ask Claude for candidate places', primary: true })
    }
    intents.push(timeline('On the Timeline'))
  } else if (key === 'seams') {
    if (!done) intents.push({ kind: 'ask', key: 'fx-ask', label: 'Fix with Claude', primary: true })
    intents.push(...planRow())
  } else if (key === 'run') {
    intents.push({ kind: 'ran', key: 'fx-ran', label: 'I played it in Foundry', primary: !done })
    if (!done) intents.push({ kind: 'ask', key: 'fx-ask', label: 'Ask Claude to run it' })
  } else if (key === 'read') {
    intents.push({ kind: 'mark', key: 'fx-mark', label: done ? 'Mark read again' : 'Mark read', primary: !done })
  } else if (key === 'unchanged') {
    intents.push({ kind: 'mark', key: 'fx-mark', label: 'Mark read again', primary: state === 'warn' })
  }

  const items = (x?.items ?? []).map((item, i) => {
    const its: Intent[] = []
    if (item.scene) its.push({ kind: 'goto', key: `fx-go-${i}`, label: `Go to ${titleOf(item.scene)}`, scene: item.scene })
    if (item.point) its.push({ kind: 'point', key: `fx-pt-${i}`, label: 'On the Timeline', target: item.point })
    if (item.file) its.push({ kind: 'file', key: `fx-file-${i}`, label: 'Show the file', path: item.file })
    return { item, intents: its }
  })
  return { hint, intents, items }
}
