// The pane, drawn on the terminal and on the desktop app, pressed and typed into the way she will.
import { expect, test } from 'claude-code/testing'

import { PANE, ready, until, wait, world } from './harness'
import { SNAPSHOT } from './fixtures/snapshot'

const SURFACES = ['terminal', 'desktop'] as const

test('Home draws the next move, today, the runway, the safety lights and the worries on both surfaces', async ($, on) => {
  world(on)
  await ready($)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await until(() => ui.find({ key: 'tab-home' }))).toBeDefined()
    // the app's own title bar says "Launch Control": the pane does not say it a second time
    expect(await ui.find({ type: 'Text', text: 'Launch Control' })).toBeUndefined()
    expect(await until(() => ui.find({ type: 'Text', text: /Decide: what 'ready' means for a scene/ }))).toBeDefined()
    expect(await ui.find({ key: 'plan-day' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Session 0/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Is everything safe/i })).toBeDefined()
    expect(await ui.find({ key: 'worry-done' })).toBeDefined() // a worry is a pressable line: its words are the button's label
    expect(await ui.find({ type: 'Text', text: /Proposed: 7 things must be true of a scene/ })).toBeDefined()
    expect(await ui.find({ key: 'next-brief' })).toBeDefined()
    expect(await ui.find({ key: 'tab-queue' })).toBeDefined()
    await ui.unmount()
  }
})

/** The buttons in a drawn tree that hold anything but words. */
function dressedButtons(tree: any, found: string[] = []): string[] {
  if (!tree || typeof tree !== 'object') return found
  if (tree.type === 'Button' && (tree.children ?? []).some((c: any) => c !== null && typeof c === 'object')) found.push(String(tree.props?.key ?? tree.props?.label ?? '?'))
  for (const c of tree.children ?? []) dressedButtons(c, found)
  return found
}

test('a button holds words only: the app draws its contents in its own colours, so dots, ticks and dim parts sit beside it', async ($, on) => {
  // Learned from the real pane: the traffic-light dots inside buttons came out white.
  world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'tab-queue' }))
  const dressed: string[] = []
  for (const tab of ['home', 'queue', 'scenes', 'plot', 'board', 'notes']) {
    await ui.press({ key: `tab-${tab}` })
    await wait(40)
    if (tab === 'queue') await ui.press({ key: 'q-bi-bm3.1' })
    if (tab === 'scenes') {
      await ui.press({ key: 'g-c1e1' })
      await ui.press({ key: 'sc-episode-c1e1--assembly' })
    }
    await wait(60)
    dressed.push(...dressedButtons(await ui.drawn()).map(k => `${tab}:${k}`))
  }
  await ui.unmount()
  expect(dressed).toEqual([])
})

test('the runway uses a drawing where the app has one and blocks of text where it does not', async ($, on) => {
  world(on)
  await ready($)
  const desktop = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => desktop.find({ type: 'Text', text: /Session 1/ }))
  expect(await desktop.find({ type: 'Svg' })).toBeDefined()
  await desktop.unmount()
  const terminal = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await until(() => terminal.find({ type: 'Text', text: /Session 1/ }))
  expect(await terminal.find({ type: 'Svg' })).toBeUndefined()
  expect(await terminal.find({ type: 'Text', text: /█/ })).toBeDefined()
  await terminal.unmount()
})

test('"Brief me" on the next move asks Claude for the full brief, in the panel\'s name', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'next-brief' }))
  await ui.press({ key: 'next-brief' })
  await wait(30)
  expect(w.sent.length).toBe(1)
  expect(w.sent[0]).toContain('Ingram pressed "Brief me" on bi-bm3.1')
  expect(w.sent[0]).toContain('post_brief')
  await ui.unmount()
})

test('planning the day asks the engine to keep the three it proposes', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'plan-day' }))
  await ui.press({ key: 'plan-day' })
  await wait(40)
  const act = w.acts().find(a => a.name === 'today-set')
  expect(act).toBeDefined()
  expect(act!.payload.ids).toEqual(SNAPSHOT.plan.proposed)
  expect(act!.payload.ids.length).toBe(3)
  expect(act!.payload.ids[0]).toBe('bi-bm3.1')
  await ui.unmount()
})

test('ticking a thing off today is one press, and a done one can be un-ticked', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'today-bi-bm3.1' }))
  await ui.press({ key: 'today-bi-bm3.1' })
  await ui.press({ key: 'today-bi-dah.2' })
  await wait(40)
  expect(w.acts().filter(a => a.name === 'today-tick').map(a => [a.payload.id, a.payload.done])).toEqual([['bi-bm3.1', true], ['bi-dah.2', false]])
  await ui.unmount()
})

test('the tabs switch the screen, and the choice is kept for the next session', async ($, on) => {
  const w = world(on)
  await ready($)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await until(() => ui.find({ key: 'tab-queue' }))
    await ui.press({ key: 'tab-queue' })
    expect(await until(() => ui.find({ type: 'Text', text: /things need you/ }))).toBeDefined()
    await ui.press({ key: 'tab-scenes' })
    expect(await until(() => ui.find({ type: 'Text', text: /written scenes are ready to run/ }))).toBeDefined()
    await ui.press({ key: 'tab-plot' })
    expect(await until(() => ui.find({ type: 'Text', text: /The story, as far as the table can see/ }))).toBeDefined()
    await ui.press({ key: 'tab-board' })
    expect(await until(() => ui.find({ type: 'Text', text: /The roads to the table/ }))).toBeDefined()
    await ui.press({ key: 'tab-notes' })
    expect(await until(() => ui.find({ key: 'say' }))).toBeDefined()
    await ui.press({ key: 'tab-home' })
    await ui.unmount()
  }
  expect(w.store.get('tab')).toBe('home')
})

test('a queue item opens out, can be put off, closed with a reason, or handed to Claude', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'tab-queue' }))
  await ui.press({ key: 'tab-queue' })
  await until(() => ui.find({ key: 'q-bi-bm3.12' }))
  await ui.press({ key: 'q-bi-bm3.12' })
  expect(await until(() => ui.find({ key: 'brief-bi-bm3.12' }))).toBeDefined()
  expect(await ui.find({ key: 'read-bi-bm3.12' })).toBeDefined()

  await ui.input({ key: 'done-bi-bm3.12', text: 'Read it; it is good.' })
  await wait(40)
  const close = w.acts().find(a => a.name === 'card-close')
  expect(close!.payload).toEqual({ id: 'bi-bm3.12', reason: 'Read it; it is good.', by: 'ingram' })

  await ui.press({ key: 'claude-bi-bm3.12' })
  await wait(40)
  expect(w.acts().find(a => a.name === 'card-handback')!.payload.to).toBe('claude')

  await ui.select({ key: 'later-bi-bm3.12', value: '3' })
  await wait(40)
  expect(w.acts().find(a => a.name === 'snooze')!.payload).toEqual({ id: 'bi-bm3.12', days: 3 })
  await ui.unmount()
})

test('filtering the queue to one kind shows only that kind', async ($, on) => {
  world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'tab-queue' }))
  await ui.press({ key: 'tab-queue' })
  await until(() => ui.find({ key: 'f-decide' }))
  await ui.press({ key: 'f-decide' })
  await wait(30)
  expect(await ui.find({ key: 'q-bi-bm3.1' })).toBeDefined()
  expect(await ui.find({ key: 'q-bi-bm3.12' })).toBeUndefined()
  await ui.press({ key: 'f-all' })
  await wait(30)
  expect(await ui.find({ key: 'q-bi-bm3.12' })).toBeDefined()
  await ui.unmount()
})
