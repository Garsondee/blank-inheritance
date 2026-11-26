// Shared set-up for the pane tests: everything the mod asks Claude Code for is answered here, and what it sends is kept.
import { mock } from 'claude-code/testing'

import { SNAPSHOT } from './fixtures/snapshot'

export const ROOT = 'C:/repo'
export const SNAP_TEXT = JSON.stringify(SNAPSHOT)

export const PANE = {
  plugin: 'launch-control',
  component: 'Pane',
  requestId: 'launch-control',
  viewport: { columns: 110, rows: 40 },
  props: { title: 'Launch Control', isFocused: true, bodyColumns: 64, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

/** The pane as the Desktop app first drew it: 106 columns across the body, wide enough for the whole matrix. */
export const PANE_WIDE = { ...PANE, props: { ...PANE.props, bodyColumns: 106 } } as const

export const BAND = {
  plugin: 'launch-control',
  component: 'AbovePrompt',
  requestId: 'band',
  viewport: { columns: 110, rows: 40 },
  props: { hasSurvey: false, isWorking: false, maxRows: 4, bodyColumns: 100, scroll: { offset: 0, bodyRows: 4 }, view: {} },
} as const

export const DETAIL = {
  ok: true,
  id: 'episode-c1e1--assembly',
  reader: '# Assembly\n\n*The whole base in the drill hall.*\n\n> It smells of floor polish.\n\n**Roll: Get through the anthem**, DC 13',
  rolls: [],
  changes: { summary: { added: 1, removed: 0, reworded: 1, places: ['intro'] }, ops: [{ op: '-', k: 'intro.readAloud', t: 'It smells of polish.' }, { op: '+', k: 'intro.readAloud', t: 'It smells of floor polish.' }, { op: '+', k: 'outro.endsWhen', t: 'Vetch leaves.' }], more: 0 },
}

export type World = ReturnType<typeof world>

/** Answer every call the mod makes, and keep what it did. `answers` overrides what the engine says for an `act`. */
export type Over = {
  /** false: no folder holds the engine (a session in some other project) */
  hasEngine?: boolean
  /** where the session says its root is (the repository's own folder when left out) */
  root?: string
  /** the one path that holds the engine, so a session started in a subfolder has to look above it */
  engineAt?: string
  run?: (argv: string[]) => { exitCode: number; stdout: string; stderr: string }
}

export function world(on: any, answers: Record<string, any> = {}, snapText: string = SNAP_TEXT, over: Over = {}) {
  const sent: string[] = []
  const submits: any[] = []
  const opens: any[] = []
  const aborts: any[] = []
  const runs: { argv: string[]; stdin?: string; cwd?: string }[] = []
  const toasts: string[] = []
  const commands: any[] = []
  const tools: any[] = []
  const store = new Map<string, unknown>()
  const clock = mock.clock(on)

  on('session.start', () => ({ cwd: over.root ?? ROOT }))
  on('command.register', (_$: any, e: any) => {
    commands.push(e)
    return { value: undefined }
  })
  on('tool.register', (_$: any, e: any) => {
    tools.push(e)
    return { value: { tool: 'registered' } }
  })
  on('store.get', (_$: any, e: any) => ({ value: store.get(e.key) }))
  on('store.set', (_$: any, e: any) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })
  on('store.delete', (_$: any, e: any) => {
    store.delete(e.key)
    return { value: undefined }
  })
  on('ui.open', (_$: any, e: any) => {
    opens.push(e.pane ?? e)
    return { value: { isPlaced: true } }
  })
  on('ui.panes', () => ({ value: [{ id: 'launch-control', title: 'Launch Control', isShown: true, isFocused: false, isPlaced: true }] }))
  on('ui.toast', (_$: any, e: any) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.copy', () => ({ value: { isCopied: true } }))
  on('session.root', () => ({ value: over.root ?? ROOT }))
  on('fs.exists', (_$: any, e: any) => ({ value: over.engineAt ? String(e.path).replace(/\\/g, '/') === over.engineAt : over.hasEngine !== false }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, percent: 12 }, rateLimits: [{ kind: 'five_hour', percentUsed: 41, resetsAt: '2026-10-19T14:00:00Z' }] } }))
  on('turn.abort', (_$: any, e: any) => {
    aborts.push(e)
    return { value: undefined }
  })
  on('prompt.submit', (_$: any, e: any) => {
    sent.push(e.text)
    submits.push(e)
    return { text: e.text, context: e.context }
  })
  on('process.run', (_$: any, e: any) => {
    runs.push({ argv: [...e.argv], stdin: e.init?.stdin, cwd: e.init?.cwd })
    if (over.run) return { value: over.run([...e.argv]) }
    const [, , cmd, name] = e.argv
    let out: any
    if (cmd === 'snapshot') out = snapText
    else if (cmd === 'scene') out = JSON.stringify({ ...DETAIL, id: e.argv[3] })
    else if (cmd === 'find') out = JSON.stringify({ ok: true, hits: [{ kind: 'person', id: 'rupiah', title: 'Rupiah', file: 'canon/world/rupiah.md', note: 'person', home: { type: 'canon', id: 'rupiah' } }] })
    else if (cmd === 'context') out = 'LAUNCH CONTROL, test'
    else if (cmd === 'act') out = JSON.stringify(answers[name] ?? { ok: true })
    else out = '{}'
    const failed = typeof out === 'string' && out.includes('"ok":false')
    return { value: { exitCode: failed ? 1 : 0, stdout: out, stderr: '' } }
  })

  return { sent, submits, opens, aborts, runs, toasts, commands, tools, store, clock, acts: () => runs.filter(r => r.argv[2] === 'act').map(r => ({ name: r.argv[3], payload: JSON.parse(r.stdin ?? '{}') })) }
}

/** Wait (in real time) for the mod's first look at the repository to land. */
export async function ready($: any, cwd: string = ROOT) {
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd })
  await wait(40)
}

export const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

/** Poll until `find` has an element, or give up. */
export async function until(find: () => Promise<any>, ms = 1500) {
  const end = Date.now() + ms
  let found = await find()
  while (found === undefined && Date.now() < end) {
    await wait(25)
    found = await find()
  }
  return found
}
