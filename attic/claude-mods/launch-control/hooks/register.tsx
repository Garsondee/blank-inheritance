import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Actions, Draft, FindHit } from './actions'
import { contextLine } from './context'
import { ELSEWHERE, lc, lcAct, repoRoot } from './engine'
import { STATE_WORD, agoText, minutesText } from './format'
import type { Mark } from './format'
import { makeKit } from './kit'
import { parseSnap } from './model'
import type { SceneDetail, SceneRow, Snap } from './model'
import { briefMeText, fixText, looksRightText, needsWorkText, nextText, sayText, showFileText, startCardText, stopReportText, talkAboutText, toolLabel } from './prompts'
import { Band } from './screens/band'
import { Board } from './screens/board'
import { Header } from './screens/chrome'
import type { Ctx } from './screens/ctx'
import { Home } from './screens/home'
import { Notes } from './screens/notes'
import { Plot } from './screens/plot'
import { Queue } from './screens/queue'
import { Scenes } from './screens/scenes'
import { TOOL_SPECS, planTool, toolName } from './tools'
import type { Run, Tab, UiState } from '../types'

const PANE = 'launch-control'
const TABS: Tab[] = ['home', 'queue', 'scenes', 'plot', 'board', 'notes']

const DEFAULT_UI: UiState = { tab: 'home', open: null, filter: 'all', more: false, brief: null, group: null, scene: null, view: 'ladder', rung: null, show: 'all', unwritten: false, allRows: false, notice: null, href: null, light: null }
const DEFAULT_RUN: Run = { isRunning: false, startedAt: null, tools: 0, last: '', lastMs: null, usage: null, context: null }
const DEFAULT_DRAFT: Draft = { reason: '', note: '', say: '', find: '', card: '', brief: '' }

// Everything the drawing reads is kept by the session, so a reload of this module does not lose it.
const ui = atom({ plugin: 'launch-control', key: 'ui' } as const, DEFAULT_UI)
const snapshot = atom({ plugin: 'launch-control', key: 'snapshot' } as const, null as string | null)
const fetchedAt = atom({ plugin: 'launch-control', key: 'fetchedAt' } as const, 0)
const isLoading = atom({ plugin: 'launch-control', key: 'isLoading' } as const, false)
const error = atom({ plugin: 'launch-control', key: 'error' } as const, null as string | null)
const detail = atom({ plugin: 'launch-control', key: 'detail' } as const, null as string | null)
const hits = atom({ plugin: 'launch-control', key: 'hits' } as const, null as string | null)
const run = atom({ plugin: 'launch-control', key: 'run' } as const, DEFAULT_RUN)
const draft = atom({ plugin: 'launch-control', key: 'draft' } as const, DEFAULT_DRAFT)

// What the module itself remembers (it can be rebuilt from the session on a reload).
let isFetching = false
let wantsAgain = false
let currentTurn: string | null = null
let armed: { key: string; at: number } | null = null

/** Run something in the background and let it fail quietly: a pending call can outlive the module on a reload. */
function quiet(p: Promise<unknown> | void): void {
  if (p && typeof (p as Promise<unknown>).catch === 'function') (p as Promise<unknown>).catch(() => {})
}

const isTab = (v: string): v is Tab => (TABS as string[]).includes(v)

function parseJson<T>(text: string | null, fallback: T): T {
  try {
    return text ? (JSON.parse(text) as T) : fallback
  } catch {
    return fallback
  }
}

async function readUsage($: any): Promise<Pick<Run, 'usage' | 'context'>> {
  try {
    const u = await $.session.usage()
    const limit = (u.rateLimits ?? [])[0]
    return { usage: limit ? { percent: limit.percentUsed ?? null, resetsAt: limit.resetsAt ?? null } : null, context: u.context?.percent ?? null }
  } catch {
    return { usage: null, context: null }
  }
}

/** Ask the engine for a fresh snapshot. One at a time; a request that arrives meanwhile runs once more when this one ends. */
async function refresh($: any): Promise<void> {
  if (isFetching) {
    wantsAgain = true
    return
  }
  isFetching = true
  await update($, isLoading, () => true)
  try {
    const root = await repoRoot($)
    if (!root) {
      await update($, error, () => ELSEWHERE)
      return
    }
    const r = await lc($, root, ['snapshot'])
    const now = await $.clock.now()
    if (r.json && r.json.v) {
      await update($, snapshot, () => r.text)
      await update($, fetchedAt, () => now)
      await update($, error, () => null)
    } else await update($, error, () => r.error ?? 'The engine did not answer.')
    const used = await readUsage($)
    await update($, run, s => ({ ...s, ...used }))
  } catch (e: any) {
    await update($, error, () => String(e?.message ?? e))
  } finally {
    isFetching = false
    try {
      await update($, isLoading, () => false)
    } catch {
      /* the module was reloaded while this ran */
    }
    if (wantsAgain) {
      wantsAgain = false
      quiet(refresh($))
    }
  }
}

async function loadDetail($: any, id: string): Promise<void> {
  const root = await repoRoot($)
  const r = await lc($, root, ['scene', id], undefined, 30_000)
  const value: SceneDetail = r.json?.ok ? r.json : { ok: false, id, reader: null, rolls: [], changes: null, error: r.error ?? 'Could not read the scene.' }
  await update($, detail, () => JSON.stringify(value))
}

function actionsFor($: any, found: FindHit[] = []): Actions {
  const say = (text: string | null, href: string | null = null) => update($, ui, s => ({ ...s, notice: text, href }))
  const patch = (p: Partial<UiState>) => update($, ui, s => ({ ...s, ...p }))
  const root = () => repoRoot($)
  const clearDraft = (key: keyof Draft) => update($, draft, d => ({ ...d, [key]: '' }))

  const act = async (name: string, payload: Record<string, unknown> = {}, toast?: string) => {
    const r = await lcAct($, await root(), name, payload)
    if (!r.ok) {
      await say(r.error ?? `${name} did not work.`)
      return r
    }
    if (toast) await say(toast)
    quiet(refresh($))
    return r
  }

  const ask = async (text: string, toast = 'Sent to Claude.') => {
    try {
      await $.prompt.submit({ text })
      await say(toast)
    } catch (e: any) {
      await say(`Could not send that to Claude: ${e?.message ?? e}`)
    }
  }

  const confirm = async (key: string, prompt: string): Promise<boolean> => {
    const now = await $.clock.now()
    if (armed && armed.key === key && now - armed.at < 10_000) {
      armed = null
      return true
    }
    armed = { key, at: now }
    await say(prompt)
    return false
  }

  const a: Actions = {
    tab: async t => {
      await patch({ tab: t })
      try {
        await $.store.set('tab', t)
      } catch {
        /* the tab is only a convenience */
      }
    },
    refresh: () => quiet(refresh($)),
    notice: t => quiet(say(t)),
    patch: p => quiet(patch(p)),
    draft: (key, value) => quiet(update($, draft, d => ({ ...d, [key]: value }))),

    point: async (id, note = '') => {
      const dir = await root()
      let r = await lcAct($, dir, 'point', { id, note })
      if (!r.ok) {
        await say('Starting the Timeline…')
        const s = await lcAct($, dir, 'timeline-start', {})
        if (s.ok) r = await lcAct($, dir, 'point', { id, note })
      }
      const s = parseSnap(await read($, snapshot))
      const port = s?.timeline.port ?? 4193
      if (r.ok && (r.json?.pages ?? 0) > 0) await say(`Showing ${id} on the Timeline.`)
      else if (r.ok) await say('The Timeline is running but no page is open. Open it here:', `http://localhost:${port}/#${encodeURIComponent(id)}`)
      else await say(r.error ?? 'Could not reach the Timeline.')
      quiet(refresh($))
    },
    startTimeline: async () => {
      await say('Starting the Timeline…')
      const r = await lcAct($, await root(), 'timeline-start', {})
      await say(r.ok ? 'The Timeline is running.' : r.error ?? 'The Timeline did not start.')
      quiet(refresh($))
    },
    copy: async text => {
      let copied = false
      try {
        copied = (await $.ui.copy({ text })).isCopied === true
      } catch {
        copied = false
      }
      await say(copied ? 'Copied.' : `Select and copy: ${text}`)
    },

    ask: (text, toast) => quiet(ask(text, toast)),
    act: (name, payload, toast) => quiet(act(name, payload, toast)),

    planDay: async () => {
      const s = parseSnap(await read($, snapshot))
      await act('today-set', { ids: s?.plan.proposed ?? [] }, 'Today has three things. Tick them off as you go.')
    },
    tick: (id, done) => quiet(act('today-tick', { id, done })),
    later: async (id, days) => {
      await act(days > 0 ? 'snooze' : 'unsnooze', { id, days }, days > 0 ? `Put off for ${days === 1 ? 'a day' : `${days} days`}.` : 'Back on the list.')
    },
    briefMe: item => quiet(ask(briefMeText(item), item.kind === 'decide' ? 'Asked Claude for the full brief. It will appear under Notes.' : 'Sent to Claude.')),
    talkAbout: (what, id, title) => quiet(ask(talkAboutText(what, id, title))),
    closeCard: async (id, reason) => {
      const r = await act('card-close', { id, reason, by: 'ingram' }, `Closed ${id}.`)
      if (r.ok) await clearDraft('reason')
    },
    handBack: (id, to, note) => quiet(act('card-handback', { id, to, note, by: 'ingram' }, to === 'claude' ? `Handed ${id} to Claude.` : `Handed ${id} back.`)),
    startCard: async (id, title) => {
      const r = await act('card-claim', { id }, `Claimed ${id} for Claude.`)
      if (r.ok) await ask(startCardText(id, title), `Started ${id}.`)
    },
    addCard: async (title, to) => {
      const r = await act('card-create', { title, to, by: 'ingram' }, to === 'claude' ? 'Added a card for Claude.' : 'Added a card for you.')
      if (r.ok) await clearDraft('card')
    },

    openScene: async id => {
      await patch({ scene: id, rung: null, view: 'ladder' })
      await update($, detail, () => null)
      if (id) await loadDetail($, id)
    },
    focusRung: async (id, rung) => {
      const now = await read($, ui)
      if (now.scene === id && now.rung === rung) {
        await patch({ scene: null, rung: null })
        return
      }
      const view = rung === 'read' ? 'read' : rung === 'unchanged' ? 'changes' : 'ladder'
      await patch({ scene: id, rung, view })
      if (now.scene !== id || view !== 'ladder') {
        await update($, detail, () => null)
        await loadDetail($, id)
      }
    },
    goTo: async id => {
      const s = parseSnap(await read($, snapshot))
      const row = s?.scenes.rows.find(r => r.id === id)
      await patch(row ? { group: row.ep, scene: id, rung: null, view: 'ladder' } : { scene: id, rung: null, view: 'ladder' })
      await update($, detail, () => null)
      await loadDetail($, id)
    },
    fixWith: (row, rung, label) => quiet(ask(fixText(row, rung, label, STATE_WORD[(row.rungs[rung]?.state ?? 'na') as Mark]), `Sent to Claude: ${label} of ${row.title}, with exactly what is wrong.`)),
    showFile: (row, path, line) => quiet(ask(showFileText(row, path, line), 'Asked Claude to open it for you.')),
    markRead: async (row: SceneRow) => {
      const r = await act('read-scene', { id: row.id }, `Marked read: ${row.title}. I will tell you if it changes.`)
      if (r.ok) await loadDetail($, row.id)
    },
    markRun: row => quiet(act('ran-scene', { id: row.id }, `Noted: ${row.title} was played in Foundry.`)),
    needsWork: async (row, notes) => {
      await ask(needsWorkText(row, notes), 'Sent to Claude, word for word.')
      await clearDraft('note')
    },
    looksRight: async row => {
      if (await confirm(`right-${row.id}`, `Press "Looks right" again to confirm. This asks Claude to ink "${row.title}" in your words.`)) await ask(looksRightText(row), 'Asked Claude to ink it.')
    },

    answerBrief: async (id, choice, words, answers) => {
      const r = await lcAct($, await root(), 'brief-answer', { id, choice, words, answers })
      if (!r.ok) return await say(r.error ?? 'Could not record that.')
      const kind = r.json?.brief?.kind
      if (kind !== 'notice' && r.json?.message) await ask(r.json.message, 'Your answer is with Claude, exactly as you gave it.')
      await update($, draft, d => ({ ...d, brief: '' }))
      await patch({ brief: null })
      quiet(refresh($))
    },
    dismissBrief: id => quiet(act('brief-dismiss', { id }, 'Put aside.')),
    say: async text => {
      await ask(sayText(text), 'Sent, word for word.')
      await clearDraft('say')
    },
    park: async text => {
      const r = await act('park', { text }, 'Parked.')
      if (r.ok) await clearDraft('say')
    },
    find: async text => {
      const r = await lc($, await root(), ['find', text], undefined, 30_000)
      await update($, hits, () => (r.json?.hits ? JSON.stringify(r.json.hits) : '[]'))
      if (!r.ok) await say(r.error ?? 'The search did not work.')
    },
    hits: () => found,
    setConfig: (key, value) => quiet(act('config-set', { key, value }, 'Saved.')),
    stopAndReport: async () => {
      try {
        if (currentTurn) await $.turn.abort({ turnId: currentTurn })
      } catch {
        /* the turn may have just ended */
      }
      await ask(stopReportText(), 'Stopped. Claude will report.')
    },
  }
  return a
}

/**
 * What the pane was last drawn into, kept in the plugin's own store so Claude can see how it really looks (which
 * surface, how many columns) without a screen. Written at most once in ten seconds, and only when something changed.
 */
async function noteRender($: any, e: any, tab: string): Promise<void> {
  const now = await $.clock.now()
  const note = { surface: e.surface ?? null, columns: e.viewport?.columns ?? null, rows: e.viewport?.rows ?? null, bodyColumns: e.props?.bodyColumns ?? null, placement: e.props?.placement ?? null, tab }
  const bad: any = await $.store.get('renderError')
  if (bad && bad.tab === tab) await $.store.delete('renderError') // it drew this time: the old failure no longer stands
  const tabs: any = (await $.store.get('tabs')) ?? {} // which of the six tabs have ever drawn on a real surface, and when
  if (!tabs[tab] || now - tabs[tab].at > 600_000) await $.store.set('tabs', { ...tabs, [tab]: { at: now, columns: note.columns, rows: note.rows } })
  const before: any = await $.store.get('render')
  if (before) {
    const { at, ...was } = before
    const changed = JSON.stringify(was) !== JSON.stringify(note)
    if (!changed && now - at < 600_000) return // the same as last time: only the time is refreshed, every ten minutes
    if (changed && now - at < 10_000) return // changing fast (the window being resized): wait
  }
  await $.store.set('render', { ...note, at: now })
}

/** The pane's drawing record, as plain lines for Claude's state report. */
async function paneNote($: any): Promise<string> {
  try {
    const d: any = await $.store.get('render')
    const bad: any = await $.store.get('renderError')
    const now = await $.clock.now()
    const lines = ['PANE (the real thing, as last drawn):']
    if (!d) lines.push('  never drawn yet: nobody has had it open since it was installed.')
    else lines.push(`  ${d.surface} surface, ${d.columns ?? '?'} columns by ${d.rows ?? '?'} rows (body ${d.bodyColumns ?? '?'} wide, ${d.placement ?? 'placement unknown'}), tab ${d.tab}, ${agoText(d.at, now)}.`)
    if (d) {
      const tabs: any = (await $.store.get('tabs')) ?? {}
      const order = ['home', 'queue', 'scenes', 'plot', 'board', 'notes']
      const seen = order.filter(t => tabs[t])
      const never = order.filter(t => !tabs[t])
      lines.push(`  tabs drawn on the real surface: ${seen.length ? seen.map(t => `${t} (${agoText(tabs[t].at, now)})`).join(', ') : 'none since this was recorded'}${never.length ? `; never drawn: ${never.join(', ')}` : '; all six'}.`)
    }
    if (bad) lines.push(`  last draw failure on the ${bad.tab} tab: ${bad.message} (${agoText(bad.at, now)})`)
    return lines.join('\n')
  } catch {
    return ''
  }
}

/** The hook that answers one of Claude's tools: ask the engine, and say plainly what came of it. */
async function serveTool($: any, e: any, short: string) {
  const input: Record<string, any> = { ...e }
  delete input.tool
  delete input.tool_use_id
  delete input.agentId
  const plan = planTool(short, input)
  if (!plan) return { deny: `Launch Control has no tool called ${short}.` }
  const root = await repoRoot($)
  if (plan.kind === 'read') {
    const r = await lc($, root, plan.args)
    if (!r.text) return { deny: r.error ?? 'Launch Control did not answer.' }
    return { result: short === 'state' ? `${r.text}\n\n${await paneNote($)}` : r.text }
  }
  if (plan.kind === 'today') {
    const mode = plan.input.action ?? 'show'
    let r: any = null
    if (mode === 'propose') {
      const s = parseSnap(await read($, snapshot))
      r = await lcAct($, root, 'today-set', { ids: s?.plan.proposed ?? [] })
    } else if (mode === 'set') r = await lcAct($, root, 'today-set', { ids: plan.input.ids ?? [] })
    else if (mode === 'tick') r = await lcAct($, root, 'today-tick', { id: plan.input.id, done: plan.input.done !== false })
    if (r && !r.ok) return { deny: r.error ?? 'That did not work.' }
    if (r) await refresh($)
    const s = parseSnap(await read($, snapshot))
    const lines = s ? s.plan.items.map(i => `${i.done ? '[x]' : '[ ]'} ${i.id} ${i.title}`) : []
    return { result: s ? lines.join('\n') || 'No plan for today.' : 'Not looked yet.' }
  }
  const r = await lcAct($, root, plan.name, plan.payload)
  if (!r.ok) return { deny: r.error ?? 'That did not work.' }
  quiet(refresh($))
  if (short === 'post_brief') {
    const kind = r.json.brief.kind
    $.ui.toast(`Claude has ${kind === 'decision' ? 'a decision' : kind === 'questions' ? 'a few questions' : 'a note'} for you in Launch Control.`)
    return { result: `Posted as brief ${r.json.brief.id}. Ingram will see it in the Launch Control pane (Notes) and answer there; her answer will arrive as a message with her words quoted verbatim.` }
  }
  return { result: 'Done.' }
}

function toolFailed($: any, e: any, next: any) {
  return next.called ? next(e) : { deny: 'Launch Control could not do that just now.' }
}

// One named hook for each tool, because a hook has to be a function the validator can read.
async function toolState($: any, e: any) {
  return serveTool($, e, 'state')
}
async function toolPostBrief($: any, e: any) {
  return serveTool($, e, 'post_brief')
}
async function toolSetFocus($: any, e: any) {
  return serveTool($, e, 'set_focus')
}
async function toolToday($: any, e: any) {
  return serveTool($, e, 'today')
}
async function toolNote($: any, e: any) {
  return serveTool($, e, 'note')
}

/** Draw the pane: the snapshot as the six tabs, or a plain word about why there is nothing to show yet. */
async function drawPane($: any, e: any) {
  const els = $.ui.resolve(e)
  const k = makeKit(els, e.props.bodyColumns ?? 60, e.surface)
  const { Box, Text } = k
  const u = await read($, ui)
  quiet(noteRender($, e, u.tab))
  const text = await read($, snapshot)
  const failure = await read($, error)
  const loading = await read($, isLoading)
  const fetched = await read($, fetchedAt)
  const detailText = await read($, detail)
  const hitsText = await read($, hits)
  const nowMs = await $.clock.now()
  const a = actionsFor($, parseJson<FindHit[]>(hitsText, []))
  const snap: Snap | null = parseSnap(text)
  if (!snap) {
    return (
      <Box flexDirection="column" gap="md">
        {failure ? <Text color="error">{failure}</Text> : <Text dimColor>{loading ? 'Looking at the repository…' : 'Starting up…'}</Text>}
        {k.Btn({ id: 'again', label: 'Try again', onPress: a.refresh })}
      </Box>
    )
  }
  const c: Ctx = { k, snap, ui: u, detail: parseJson<SceneDetail | null>(detailText, null), run: await read($, run), draft: await read($, draft), nowMs, fetchedAt: fetched, isLoading: loading, a }
  const body = u.tab === 'queue' ? Queue(c) : u.tab === 'scenes' ? Scenes(c) : u.tab === 'plot' ? Plot(c) : u.tab === 'board' ? Board(c) : u.tab === 'notes' ? Notes(c) : Home(c)
  return (
    <Box flexDirection="column" gap="md">
      {Header(c)}
      {failure ? (
        <Text color="error" size="footnote">
          {`The last look failed: ${failure}`}
        </Text>
      ) : null}
      {body}
    </Box>
  )
}

/** The pane's hook: a screen that cannot be drawn says so on the pane, and leaves the reason where Claude can read it. */
async function paneHook($: any, e: any) {
  try {
    return await drawPane($, e)
  } catch (err: any) {
    const message = String(err?.message ?? err)
    try {
      const shown = await read($, ui)
      await $.store.set('renderError', { at: await $.clock.now(), tab: shown.tab, message: message.slice(0, 300) })
    } catch {
      /* the note is only for Claude */
    }
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" gap="sm">
        <Text color="error">This screen could not be drawn. Claude can see why.</Text>
        <Text size="footnote" dimColor>
          {message.slice(0, 160)}
        </Text>
      </Box>
    )
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // In any other project the mod has nothing to offer: no commands, no tools, no pane, no timers.
    if (!(await repoRoot($, e.cwd))) return next(e)

    await $.command.register({ name: 'launch', description: 'Open Launch Control', argumentHint: '[home|queue|scenes|plot|board|notes]' })
    await $.command.register({ name: 'next', description: 'Talk through your next move with Claude' })
    await $.command.register({ name: 'today', description: "Show today's three things, or choose them: /today plan" })
    await $.command.register({ name: 'park', description: 'Park a thought for later', argumentHint: '<thought>' })
    await $.command.register({ name: 'where', description: 'Find where something lives', argumentHint: '<words>' })
    for (const spec of TOOL_SPECS) await $.tool.register(spec as any)

    try {
      const saved = await $.store.get('tab')
      if (typeof saved === 'string' && isTab(saved)) await update($, ui, s => ({ ...s, tab: saved }))
    } catch {
      /* start on Home */
    }

    quiet(refresh($))
    quiet($.ui.open({ id: PANE, title: 'Launch Control' }))

    let beats = 0
    $.clock.every(10_000, async () => {
      beats += 1
      const r = await read($, run)
      if (r.isRunning) $.ui.invalidate('ui.render')
      let open = false
      try {
        open = (await $.ui.panes()).some((p: any) => p.id === PANE)
      } catch {
        open = false
      }
      if (beats % (open ? 6 : 12) === 0) quiet(refresh($))
    })
    return next(e)
  })

  on('classic.SessionStart', { source: ['clear', 'resume', 'fork'] }, async ($, e, next) => {
    quiet(refresh($))
    return next(e)
  })

  // ---- commands
  on('command.run', { command: 'launch' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (isTab(word)) await update($, ui, s => ({ ...s, tab: word }))
    const r = await $.ui.open({ id: PANE, title: 'Launch Control', focus: true })
    quiet(refresh($))
    return { text: r.isPlaced ? 'Launch Control is open.' : `Launch Control is waiting for room: ${r.reason}` }
  })

  on('command.run', { command: 'next' }, async $ => {
    let snap = parseSnap(await read($, snapshot))
    if (!snap) {
      await refresh($)
      snap = parseSnap(await read($, snapshot))
    }
    const text = nextText(snap?.next ?? null)
    // A command's hook holds the turn, so the message is sent a moment later, from a timer.
    $.clock.after(50, () => quiet($.prompt.submit({ text })))
    return { text: snap?.next ? `Next move: ${snap.next.title}` : 'Nothing is waiting on you.' }
  })

  on('command.run', { command: 'today' }, async ($, e) => {
    const root = await repoRoot($)
    if (e.args.trim().toLowerCase() === 'plan') {
      const s = parseSnap(await read($, snapshot))
      await lcAct($, root, 'today-set', { ids: s?.plan.proposed ?? [] })
      await refresh($)
    }
    let snap = parseSnap(await read($, snapshot))
    if (!snap) {
      await refresh($)
      snap = parseSnap(await read($, snapshot))
    }
    if (!snap) return { text: 'Launch Control could not look at the repository just now. Open the pane for the reason.' }
    const items = snap.plan.items
    if (!items.length) return { text: `Today has no plan yet. /today plan chooses three: ${snap.plan.proposed.length ? 'the next move first.' : 'nothing is waiting.'}` }
    return { text: ["Today's three:", ...items.map(i => `${i.done ? '[x]' : '[ ]'} ${i.title} (${minutesText(i.minutes)})`)].join('\n') }
  })

  on('command.run', { command: 'park' }, async ($, e) => {
    const r = await lcAct($, await repoRoot($), 'park', { text: e.args })
    quiet(refresh($))
    return { text: r.ok ? 'Parked.' : r.error ?? 'Could not park that.' }
  })

  on('command.run', { command: 'where' }, async ($, e) => {
    const r = await lc($, await repoRoot($), ['find', e.args.trim()], undefined, 30_000)
    const found: FindHit[] = r.json?.hits ?? []
    if (!found.length) return { text: `Nothing found for "${e.args.trim()}".` }
    return { text: found.slice(0, 10).map(hit => `${hit.kind.padEnd(8)} ${hit.title}${hit.file ? `\n         ${hit.file}` : ''}  (${hit.id})`).join('\n') }
  })

  // ---- following Claude's work, for the strip and the band
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      currentTurn = e.turnId
      const now = await $.clock.now()
      await update($, run, r => ({ ...r, isRunning: true, startedAt: now, tools: 0, last: '' }))
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const label = toolLabel(e as any)
    await update($, run, r => ({ ...r, tools: r.tools + 1, last: label }))
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      currentTurn = null
      const used = await readUsage($)
      await update($, run, r => ({ ...r, ...used, isRunning: false, lastMs: e.durationMs ?? null }))
      quiet(refresh($))
    }
    return next(e)
  })

  // ---- one line of context when she types while looking at something
  on('prompt.submit', async ($, e, next) => {
    if (e.command || e.isMeta) return next(e)
    const line = contextLine((e.origin as any)?.kind, await read($, ui), parseSnap(await read($, snapshot)))
    return line ? next({ ...e, context: [...(e.context ?? []), line] }) : next(e)
  })

  // ---- the tools Claude can call
  on('tool.call', { tool: 'mcp__launch-control__state' }, toolState).catch(toolFailed)
  on('tool.call', { tool: 'mcp__launch-control__post_brief' }, toolPostBrief).catch(toolFailed)
  on('tool.call', { tool: 'mcp__launch-control__set_focus' }, toolSetFocus).catch(toolFailed)
  on('tool.call', { tool: 'mcp__launch-control__today' }, toolToday).catch(toolFailed)
  on('tool.call', { tool: 'mcp__launch-control__note' }, toolNote).catch(toolFailed)

  // ---- the pane
  on('ui.render', { component: 'Pane', requestId: PANE }, paneHook)

  // ---- the band above the prompt
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const snap = parseSnap(await read($, snapshot))
    if (!snap) return next(e)
    const els = $.ui.resolve(e)
    const k = makeKit(els, e.props.bodyColumns ?? 80, e.surface)
    const r = await read($, run)
    const nowMs = await $.clock.now()
    return Band(k, snap, r, nowMs, e.props.bodyColumns ?? 80, {
      open: () => quiet($.ui.open({ id: PANE, title: 'Launch Control', focus: true })),
      next: () => quiet($.prompt.submit({ text: nextText(snap.next) })),
      stop: () => quiet(actionsFor($).stopAndReport()),
    })
  })
}
