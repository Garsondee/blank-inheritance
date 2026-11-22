// The commands, the tools Claude can call, the strip that follows Claude's work, and the band above the prompt.
import { expect, test } from 'claude-code/testing'

import { BAND, PANE, ROOT, ready, until, wait, world } from './harness'

test('/launch opens the pane (on the tab she names) and says so', async ($, on) => {
  const w = world(on)
  await ready($)
  const r = await $.command.run({ command: 'launch', args: 'queue' })
  expect(r.text).toBe('Launch Control is open.')
  expect(w.opens.some(o => o.id === 'launch-control')).toBe(true)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await until(() => ui.find({ type: 'Text', text: /things need you/ }))).toBeDefined()
  await ui.unmount()
})

test('/next asks Claude to talk the next move through', async ($, on) => {
  const w = world(on)
  await ready($)
  const r = await $.command.run({ command: 'next', args: '' })
  expect(r.text).toContain("Decide: what 'ready' means for a scene")
  expect(w.sent.length).toBe(0)
  await w.clock.advance(100)
  await wait(20)
  expect(w.sent[0]).toContain('It is bi-bm3.1')
})

test('/today shows the three, /park keeps a thought, /where says where things live', async ($, on) => {
  const w = world(on)
  await ready($)
  const today = await $.command.run({ command: 'today', args: '' })
  expect(today.text).toContain("Today's three:")
  expect(today.text).toContain('[ ] Decide: what')
  expect(today.text).toContain('[x] Decide: what Nozomi says')

  const park = await $.command.run({ command: 'park', args: 'ask about the ferry' })
  expect(park.text).toBe('Parked.')
  expect(w.acts().find(a => a.name === 'park')!.payload.text).toBe('ask about the ferry')

  const where = await $.command.run({ command: 'where', args: 'rupiah' })
  expect(where.text).toContain('canon/world/rupiah.md')
  expect(where.text).toContain('(rupiah)')
})

test('Claude\'s state tool reads the engine, and asks for every scene when told to', async ($, on) => {
  const w = world(on)
  await ready($)
  const plain = await $.tool.call({ tool: 'mcp__launch-control__state' })
  expect(String(plain.result)).toContain('LAUNCH CONTROL')
  const all = await $.tool.call({ tool: 'mcp__launch-control__state', scenes: true })
  expect(String(all.result)).toContain('LAUNCH CONTROL')
  const calls = w.runs.filter(r => r.argv[2] === 'context').map(r => r.argv.slice(2))
  expect(calls).toEqual([['context'], ['context', '--scenes']])
})

test('a thin brief is refused with the missing parts named; a full one is posted and she is told', async ($, on) => {
  const w = world(on, { 'brief-post': { ok: false, error: 'This decision brief cannot be posted yet. It still needs: whyNow (why it has to be decided now); recommendation.key.', missing: ['whyNow', 'recommendation.key'] } })
  await ready($)
  const refused = await $.tool.call({ tool: 'mcp__launch-control__post_brief', kind: 'decision', title: 'Who is Taka?' })
  expect(JSON.stringify(refused)).toContain('It still needs: whyNow')
  expect(w.toasts.length).toBe(0)
})

test('a posted brief tells Claude where she will answer, and puts a note on her screen', async ($, on) => {
  const w = world(on, { 'brief-post': { ok: true, brief: { id: 'b7', kind: 'decision' } } })
  await ready($)
  const r = await $.tool.call({ tool: 'mcp__launch-control__post_brief', kind: 'decision', title: 'Who is Taka?' })
  expect(String(r.result)).toContain('Posted as brief b7')
  expect(String(r.result)).toContain('words quoted verbatim')
  expect(w.toasts[0]).toContain('a decision for you in Launch Control')
})

test('the focus, a hand-off note and today\'s plan go to the engine as the actions they are', async ($, on) => {
  const w = world(on)
  await ready($)
  await $.tool.call({ tool: 'mcp__launch-control__set_focus', id: 'episode-c1e1--assembly', title: 'Assembly', note: 'second pass' })
  await $.tool.call({ tool: 'mcp__launch-control__note', text: 'Stopped after the Errand.' })
  const plan = await $.tool.call({ tool: 'mcp__launch-control__today', action: 'show' })
  expect(String(plan.result)).toContain('bi-bm3.1')
  expect(w.acts().map(a => a.name)).toEqual(['focus', 'handoff'])
  expect(w.acts()[1].payload).toEqual({ text: 'Stopped after the Errand.', by: 'claude' })
})

test('the band says where things stand and, while Claude works, how long and on what', async ($, on) => {
  const w = world(on)
  on('turn.start', (_$: any, e: any) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: 'ok' }))
  on('turn.complete', () => ({ text: '' }))
  await ready($)
  const idle = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await until(() => idle.find({ type: 'Text', text: 'Launch Control' }))).toBeDefined()
  expect(await idle.find({ key: 'band-next' })).toBeDefined()
  expect(await idle.find({ key: 'band-stop' })).toBeUndefined()
  await idle.unmount()

  await $.turn.start({ text: 'hi', turnId: 't1' })
  await $.tool.call({ tool: 'Bash', command: 'npm test', description: 'Run the tests' })
  await $.tool.call({ tool: 'Edit', file_path: 'C:/repo/canon/scenes/a.json' })
  const busy = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await until(() => busy.find({ type: 'Text', text: /working .* · 2 tools/ }))).toBeDefined()
  expect(await busy.find({ key: 'band-stop' })).toBeDefined()
  await busy.press({ key: 'band-stop' })
  await wait(40)
  expect(w.aborts[0].turnId).toBe('t1')
  expect(w.sent[0]).toContain('pressed "Stop and report"')
  await busy.unmount()

  await $.turn.complete({ turnId: 't1', answer: '', durationMs: 90_000, isAborted: false, usage: null })
  const done = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await until(() => done.find({ key: 'band-next' }))).toBeDefined()
  await done.unmount()
})

test('the Claude strip on Home shows the work, the usage window and the way to stop', async ($, on) => {
  world(on)
  on('turn.start', (_$: any, e: any) => ({ turnId: e.turnId }))
  await ready($)
  await $.turn.start({ text: 'go', turnId: 't2' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await until(() => ui.find({ key: 'stop-report' }))).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Working .* · 0 tool calls/ })).toBeDefined()
  await ui.unmount()
})

test('in any other project the mod stays out of the way: no commands, no tools, no pane, no looking', async ($, on) => {
  const w = world(on, {}, undefined, { hasEngine: false })
  await ready($)
  await w.clock.advance(130_000)
  await wait(20)
  expect(w.commands.length).toBe(0)
  expect(w.tools.length).toBe(0)
  expect(w.opens.length).toBe(0)
  expect(w.runs.length).toBe(0)
})

test('in this repository it registers its five commands and five tools and opens the pane unasked', async ($, on) => {
  const w = world(on)
  await ready($)
  expect(w.commands.length).toBe(5)
  expect(w.tools.length).toBe(5)
  expect(w.opens.some(o => o.id === 'launch-control')).toBe(true)
})

test('a session that starts in a folder inside the repository finds the engine above it', async ($, on) => {
  const inside = 'C:/repo/claude-mods/launch-control'
  const w = world(on, {}, undefined, { root: inside, engineAt: 'C:/repo/tools/launch-control/lc.mjs' })
  await ready($, inside)
  expect(w.commands.length).toBe(5)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await until(() => ui.find({ key: 'tab-queue' }))).toBeDefined()
  await ui.unmount()
  const snapshotRun = w.runs.find(r => r.argv[2] === 'snapshot')
  expect(snapshotRun?.cwd).toBe('C:/repo')
  const where = await $.command.run({ command: 'where', args: 'rupiah' })
  expect(where.text).toContain('canon/world/rupiah.md')
  expect(w.runs.filter(r => r.argv[2] === 'find').every(r => r.cwd === 'C:/repo')).toBe(true)
})

test('the state tool says how the pane was last drawn, or that nobody has opened it yet', async ($, on) => {
  world(on)
  await ready($)
  const before = await $.tool.call({ tool: 'mcp__launch-control__state' })
  expect(String(before.result)).toContain('never drawn yet')

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await until(() => ui.find({ key: 'tab-queue' }))).toBeDefined()
  await ui.press({ key: 'tab-queue' })
  await ui.unmount()
  await wait(30)
  const after = await $.tool.call({ tool: 'mcp__launch-control__state' })
  expect(String(after.result)).toContain('PANE (the real thing, as last drawn):')
  expect(String(after.result)).toContain('desktop surface, 110 columns by 40 rows (body 64 wide, dock), tab home')
  // every tab she opens is noted, so Claude can tell which ones have really drawn
  expect(String(after.result)).toContain('tabs drawn on the real surface: home (')
  expect(String(after.result)).toContain('queue (')
  expect(String(after.result)).toContain('never drawn: scenes, plot, board, notes')
  expect(String(after.result)).not.toContain('last draw failure')
})

test('a screen that cannot be drawn says so on the pane instead of vanishing, and Claude can see why', async ($, on) => {
  world(on, {}, JSON.stringify({ v: 1 }))
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await until(() => ui.find({ type: 'Text', text: /could not be drawn/ }))).toBeDefined()
  await ui.unmount()
  const state = await $.tool.call({ tool: 'mcp__launch-control__state' })
  expect(String(state.result)).toContain('last draw failure on the home tab')
})

test('a failing engine is shown on the pane, with a way to try again', async ($, on) => {
  world(on, {}, undefined, { run: () => ({ exitCode: 1, stdout: '', stderr: 'bd: not found' }) })
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await until(() => ui.find({ type: 'Text', text: /bd: not found/ }))).toBeDefined()
  await ui.unmount()
  expect(ROOT).toBe('C:/repo')
})
