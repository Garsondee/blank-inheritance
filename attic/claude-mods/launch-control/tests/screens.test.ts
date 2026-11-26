// The Scenes, Plot, Board and Notes screens: opening a scene, reading it, saying what is wrong, answering Claude's brief.
import { expect, test } from 'claude-code/testing'

import { PANE, ready, until, wait, world } from './harness'

const SURFACES = ['terminal', 'desktop'] as const

async function openTab(ui: any, tab: string, waitFor: string | RegExp) {
  await until(() => ui.find({ key: `tab-${tab}` }))
  await ui.press({ key: `tab-${tab}` })
  expect(await until(() => ui.find({ type: 'Text', text: waitFor }))).toBeDefined()
}

test("Scenes lists the chain with each scene's ladder, on both surfaces", async ($, on) => {
  world(on)
  await ready($)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await openTab(ui, 'scenes', /written scenes are ready to run/)
    await ui.press({ key: 'g-c1e1' })
    for (const key of ['sc-episode-c1e1--assembly', 'sc-episode-c1e1--kit-issue', 'g-c1e1', 'g-c1e2']) {
      if ((await ui.find({ key })) === undefined) throw new Error(`${surface}: nothing with the key ${key}`)
    }
    await ui.press({ key: 'g-c1e2' })
    // a scene only the old draft of which exists is not a row of dots: it waits in the fold of what is not rebuilt yet
    if ((await until(() => ui.find({ key: 'un-toggle' }))) === undefined) throw new Error(`${surface}: Episode Two's fold of unwritten scenes did not appear`)
    if ((await ui.find({ key: 'un-episode-c1e2--the-board' })) === undefined) await ui.press({ key: 'un-toggle' }) // the fold stays open from one surface to the next
    if ((await until(() => ui.find({ key: 'un-episode-c1e2--the-board' }))) === undefined) throw new Error(`${surface}: Episode Two's first scene did not appear`)
    await ui.unmount()
  }
})

test('opening a scene shows its ladder and the one thing missing, and fetches it to read', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'scenes', /written scenes are ready to run/)
  await ui.press({ key: 'sc-episode-c1e1--assembly' })
  expect(await until(() => ui.find({ type: 'Text', text: /Re-read against the questions at version 4/ }))).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /2 required checks failing/ })).toBeDefined() // every rung's sentence, in the ladder list
  expect(await ui.find({ key: 'v-read' })).toBeDefined()
  expect(w.runs.some(r => r.argv[2] === 'scene' && r.argv[3] === 'episode-c1e1--assembly')).toBe(true)

  await ui.press({ key: 'v-read' })
  expect(await until(() => ui.find({ type: 'Markdown' }))).toBeDefined()
  await ui.press({ key: 'v-changes' })
  expect(await until(() => ui.find({ type: 'Text', text: /1 line reworded, 1 added, 0 removed/ }))).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '+ It smells of floor polish.' })).toBeDefined()
  await ui.unmount()
})

test('marking a scene read and played are actions on the engine, and "needs work" sends her words to Claude verbatim', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'scenes', /written scenes are ready to run/)
  await ui.press({ key: 'sc-episode-c1e1--assembly' })
  await until(() => ui.find({ key: 's-markread' }))
  await ui.press({ key: 's-markread' })
  await ui.press({ key: 'lad-run' }) // the Run rung's own panel has the button for having played it
  await until(() => ui.find({ key: 'fx-ran' }))
  await ui.press({ key: 'fx-ran' })
  await wait(50)
  expect(w.acts().map(a => [a.name, a.payload.id])).toEqual([['read-scene', 'episode-c1e1--assembly'], ['ran-scene', 'episode-c1e1--assembly']])

  await ui.input({ key: 's-notes', text: 'Too passive. Give them a lever.' })
  await wait(40)
  expect(w.sent.length).toBe(1)
  expect(w.sent[0]).toContain('> Too passive. Give them a lever.')
  expect(w.sent[0]).toContain('Assembly')
  await ui.unmount()
})

test('"Looks right" asks twice before it asks Claude to ink anything', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'scenes', /written scenes are ready to run/)
  await ui.press({ key: 'sc-episode-c1e1--assembly' })
  await until(() => ui.find({ key: 's-right' }))
  await ui.press({ key: 's-right' })
  await wait(30)
  expect(w.sent.length).toBe(0)
  expect(await until(() => ui.find({ type: 'Text', text: /Press "Looks right" again to confirm/ }))).toBeDefined()
  await ui.press({ key: 's-right' })
  await wait(30)
  expect(w.sent.length).toBe(1)
  expect(w.sent[0]).toContain('pressed "Looks right"')
  await ui.unmount()
})

test('Plot lists the decisions due and each can be briefed or shown on the Timeline', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'plot', /Decisions due \(1\)/i)
  await ui.press({ key: 'brief-nozomi.what-she-says' })
  await wait(30)
  expect(w.sent[0]).toContain('nozomi.what-she-says')
  expect(w.sent[0]).toContain('open decision')
  await ui.press({ key: 'tl-nozomi.what-she-says' })
  await wait(30)
  expect(w.acts().some(a => a.name === 'point' && a.payload.id === 'nozomi.what-she-says')).toBe(true)
  await ui.unmount()
})

test('Board starts Claude on a card one at a time, and adds a card for her or for Claude', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'board', /The roads to the table/)
  await ui.press({ key: 'start-bi-cl.2' })
  await wait(50)
  expect(w.acts().some(a => a.name === 'card-claim' && a.payload.id === 'bi-cl.2')).toBe(true)
  expect(w.sent.some(s => s.includes('"Start" on bi-cl.2'))).toBe(true)

  await ui.input({ key: 'card-me', text: 'Look at the harbour map' })
  await ui.input({ key: 'card-claude', text: 'Tidy the reread notes' })
  await wait(50)
  const created = w.acts().filter(a => a.name === 'card-create')
  expect(created.map(c => [c.payload.title, c.payload.to])).toEqual([['Look at the harbour map', 'ingram'], ['Tidy the reread notes', 'claude']])
  await ui.unmount()
})

test('Notes shows Claude\'s decision with everything needed to make it, and her choice goes back with her words', async ($, on) => {
  const w = world(on, { 'brief-answer': { ok: true, brief: { kind: 'decision', id: 'b1' }, message: 'Ingram answered brief b1 (...). She chose option b: A veteran pilot.' } })
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'notes', /Who is Taka\?/)
  for (const text of [/Where it sits/, /What is fixed/, /Why now/, /Next scene or two/, /Over the next episodes/, /By the end of the book/, /If the players go another way/, /recommended/, /Why I recommend A/]) {
    expect(await ui.find({ type: 'Text', text })).toBeDefined()
  }
  await ui.press({ key: 'choose-b1-b' })
  await wait(50)
  const answer = w.acts().find(a => a.name === 'brief-answer')
  expect(answer!.payload).toMatchObject({ id: 'b1', choice: 'b' })
  expect(w.sent[0]).toContain('She chose option b: A veteran pilot.')
  await ui.unmount()
})

test('a question brief takes her answers as typed and sends them all at once', async ($, on) => {
  const w = world(on, { 'brief-answer': { ok: true, brief: { kind: 'questions', id: 'b2' }, message: 'Ingram answered brief b2.' } })
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'notes', /Who is Taka\?/)
  await until(() => ui.find({ key: 'pick-b2' }))
  await ui.press({ key: 'pick-b2' })
  expect(await until(() => ui.find({ type: 'Text', text: /Who funds the cult\?/ }))).toBeDefined()
  await ui.input({ key: 'q-b2-q1', text: 'Nobody. It pays for itself.', kind: 'change' })
  await ui.input({ key: 'q-b2-q2', text: 'To be forgotten.', kind: 'change' })
  await ui.press({ key: 'send-b2' })
  await wait(50)
  const answer = w.acts().find(a => a.name === 'brief-answer')
  expect(answer!.payload.answers).toEqual({ q1: 'Nobody. It pays for itself.', q2: 'To be forgotten.' })
  await ui.unmount()
})

test('Say it sends her words to Claude quoted, or parks them; Find lists where things live', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'notes', /Who is Taka\?/)
  await ui.input({ key: 'say', text: 'Rupiah is male.' })
  await wait(40)
  expect(w.sent[0]).toContain('> Rupiah is male.')
  expect(w.sent[0]).toContain('word for word')

  await ui.input({ key: 'say', text: 'Ask Pippa about the ferry', kind: 'change' })
  await ui.press({ key: 'park-it' })
  await wait(40)
  expect(w.acts().find(a => a.name === 'park')!.payload.text).toBe('Ask Pippa about the ferry')

  await ui.input({ key: 'find', text: 'rupiah' })
  expect(await until(() => ui.find({ type: 'Text', text: 'canon/world/rupiah.md  ·  rupiah' }))).toBeDefined()
  await ui.unmount()
})

test('her pace is set with selects and kept by the engine', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await openTab(ui, 'notes', /Who is Taka\?/)
  await ui.select({ key: 'cfg-minutesPerDay', value: '90' })
  await wait(40)
  expect(w.acts().find(a => a.name === 'config-set')!.payload).toEqual({ key: 'minutesPerDay', value: 90 })
  await ui.unmount()
})
