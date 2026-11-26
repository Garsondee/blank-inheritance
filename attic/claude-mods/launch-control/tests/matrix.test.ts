// The Scenes matrix: a dot for every rung of every scene, each one pressable, leading to what is wrong and where to mend it.
import { expect, test } from 'claude-code/testing'

import { SNAPSHOT } from './fixtures/snapshot'
import { PANE, PANE_WIDE, ready, until, wait, world } from './harness'

/** Every node of a drawn tree that the predicate accepts. */
function nodes(tree: any, pred: (n: any) => boolean, out: any[] = []): any[] {
  if (!tree || typeof tree !== 'object') return out
  if (pred(tree)) out.push(tree)
  for (const c of tree.children ?? []) nodes(c, pred, out)
  return out
}
const buttonLabel = async (ui: any, key: string) => nodes(await ui.drawn(), n => n.type === 'Button' && n.props?.key === key)[0]?.props?.label?.trim() // a dot has spaces either side, to be easier to press
const textsOf = async (ui: any) => nodes(await ui.drawn(), n => n.type === 'Text').flatMap(n => (n.children ?? []).filter((c: any) => typeof c === 'string'))

const ASSEMBLY = 'episode-c1e1--assembly'
const KIT = 'episode-c1e1--kit-issue'
const RUNGS = ['written', 'reread', 'checks', 'placed', 'seams', 'run', 'read', 'unchanged']

async function openScenes(ui: any) {
  await until(() => ui.find({ key: 'tab-scenes' }))
  await ui.press({ key: 'tab-scenes' })
  await until(() => ui.find({ key: 'g-c1e1' }))
  await ui.press({ key: 'g-c1e1' })
  await until(() => ui.find({ key: `sc-${ASSEMBLY}` }))
}

test('the matrix has column heads, a row for each written scene with a pressable dot for each rung, totals, and the unwritten folded away', async ($, on) => {
  world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  const texts = await textsOf(ui)
  for (const head of ['SCENE', 'WRITTEN', 'RE-READ', 'CHECKS', 'PLACED', 'SEAMS', 'RUN', 'READ', 'SAME', 'NEXT']) expect(texts).toContain(head)

  for (const id of ['episode-c1e1--from-up-here', 'episode-c1e1--the-road-in', ASSEMBLY, KIT]) for (const rung of RUNGS) expect(await buttonLabel(ui, `cell-${id}-${rung}`)).toBeDefined()
  // the dots are coloured emoji, because the app flattens the colour of text inside a button
  expect(await buttonLabel(ui, `cell-${ASSEMBLY}-written`)).toBe('🟢')
  expect(await buttonLabel(ui, `cell-${ASSEMBLY}-reread`)).toBe('🟡')
  expect(await buttonLabel(ui, `cell-${ASSEMBLY}-checks`)).toBe('🔴')
  expect(await buttonLabel(ui, `cell-${ASSEMBLY}-run`)).toBe('⚪')
  expect(await buttonLabel(ui, `cell-${ASSEMBLY}-read`)).toBe('🟢') // she read it...
  expect(await buttonLabel(ui, `cell-${ASSEMBLY}-unchanged`)).toBe('🟡') // ...and it has changed since
  expect(await buttonLabel(ui, 'cell-episode-c1e1--from-up-here-unchanged')).toBe('·') // nothing to compare until she reads it

  // an unwritten scene is not a row of empty dots: it is folded away until asked for
  expect(await ui.find({ key: `cell-episode-c1e1--way-in-ferry-written` })).toBeUndefined()
  expect(await buttonLabel(ui, 'un-toggle')).toBe('Show the 1 not written yet')
  await ui.press({ key: 'un-toggle' })
  expect(await until(() => ui.find({ key: 'un-episode-c1e1--way-in-ferry' }))).toBeDefined()
  expect(await buttonLabel(ui, 'un-toggle')).toBe('Hide the 1 not written yet')

  // the footer says how many scenes have each rung lit
  expect(texts).toContain('done so far')
  expect(texts).toContain('4/5') // written
  await ui.unmount()
})

test('each row says what comes next, and one press opens that rung', async ($, on) => {
  world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  expect(await buttonLabel(ui, `next-${ASSEMBLY}`)).toBe('Claude: re-read')
  expect(await buttonLabel(ui, 'next-episode-c1e1--from-up-here')).toBe('Claude: seams') // its plan row does not say where it leads
  await ui.press({ key: `next-${ASSEMBLY}` })
  expect(await until(() => ui.find({ key: 'fx-ask' }))).toBeDefined()
  expect(await buttonLabel(ui, 'fx-ask')).toBe('Ask Claude to re-read it')
  await ui.unmount()
})

test('pressing a dot shows what is wrong in the checks\' own words, with a button that shows the file and one that asks Claude to fix it', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  await ui.press({ key: `cell-${ASSEMBLY}-checks` })
  expect(await until(() => ui.find({ key: 'fx-ask' }))).toBeDefined()
  const texts = (await textsOf(ui)).map((t: string) => t.trim()) // a chip pads its word with spaces
  expect(texts).toContain('Assembly · Checks')
  expect(texts).toContain('broken')
  expect(texts).toContain('S1')
  expect(texts).toContain('P2')
  expect(texts.some((t: string) => t.includes('opens with no locationRef'))).toBe(true)
  expect(texts.some((t: string) => t.includes('marked approximate'))).toBe(true)
  // where each lives: a seam check in the scene, a place check on the location
  expect(texts).toContain('canon/scenes/episode-c1e1--assembly.json')
  expect(texts).toContain('data/locations/the-drill-hall.json')

  await ui.press({ key: 'fx-file-1' })
  await wait(30)
  expect(w.sent.length).toBe(1)
  expect(w.sent[0]).toContain('data/locations/the-drill-hall.json')
  expect(w.sent[0]).toContain('Files pane')
  expect(w.sent[0]).toContain('Do not change anything')

  await ui.press({ key: 'fx-ask' })
  await wait(30)
  expect(w.sent.length).toBe(2)
  const ask = w.sent[1]
  expect(ask).toContain('"Fix with Claude" on the Checks cell of "Assembly"')
  expect(ask).toContain('What is wrong (broken): 2 required checks failing.')
  expect(ask).toContain('- S1 (seam): opens with no locationRef')
  expect(ask).toContain('- P2 (place): marked approximate')
  expect(ask).toContain('its plan row canon/plan/chapter-01.md:27')
  expect(ask).toContain('npm run edits')
  expect(ask).toContain('Anything that is her decision')

  // a second press of the same dot closes it again
  await ui.press({ key: `cell-${ASSEMBLY}-checks` })
  await wait(40)
  expect(await ui.find({ key: 'fx-ask' })).toBeUndefined()
  await ui.unmount()
})

test('a promised fact opens on the Timeline, and a hand-off that names another scene takes her to that scene', async ($, on) => {
  const snap: any = JSON.parse(JSON.stringify(SNAPSHOT))
  const kit = snap.scenes.rows.find((r: any) => r.id === KIT)
  kit.rungs.seams.items = [
    { text: 'nobu → nobu.off-book: promised here, not told yet', scene: null, point: 'nobu.off-book', file: 'canon/world/nobu.md' },
    { text: 'follows Assembly, but runs before it', scene: ASSEMBLY, file: `canon/scenes/${KIT}.json` },
  ]
  const w = world(on, {}, JSON.stringify(snap))
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  await ui.press({ key: `cell-${KIT}-seams` })
  expect(await until(() => ui.find({ key: 'fx-pt-0' }))).toBeDefined()
  expect(await buttonLabel(ui, 'fx-pt-0')).toBe('On the Timeline')
  expect(await buttonLabel(ui, 'fx-go-1')).toBe('Go to Assembly')

  await ui.press({ key: 'fx-pt-0' })
  await wait(40)
  expect(w.acts().some(a => a.name === 'point' && a.payload.id === 'nobu.off-book')).toBe(true)

  await ui.press({ key: 'fx-go-1' })
  expect(await until(() => ui.find({ type: 'Text', text: 'Assembly · Re-read' }))).toBeDefined()
  expect(w.runs.some(r => r.argv[2] === 'scene' && r.argv[3] === ASSEMBLY)).toBe(true)
  await ui.unmount()
})

test('a placed rung says siting is hers and where to do it; the read and unchanged dots open the reader and the changes', async ($, on) => {
  const w = world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  await ui.press({ key: `cell-${KIT}-placed` })
  expect(await until(() => ui.find({ key: 'fx-ask' }))).toBeDefined()
  expect((await textsOf(ui)).some((t: string) => t.includes('Siting a scene is your call') && t.includes('Location Editor'))).toBe(true)
  expect(await buttonLabel(ui, 'fx-ask')).toBe('Ask Claude for candidate places')

  await ui.press({ key: `cell-${ASSEMBLY}-read` })
  expect(await until(() => ui.find({ type: 'Markdown' }))).toBeDefined()
  expect(w.runs.some(r => r.argv[2] === 'scene' && r.argv[3] === ASSEMBLY)).toBe(true)
  await ui.press({ key: `cell-${ASSEMBLY}-unchanged` })
  expect(await until(() => ui.find({ type: 'Text', text: /1 line reworded, 1 added, 0 removed/ }))).toBeDefined()
  await ui.unmount()
})

test('the filters narrow the matrix to what needs her, what needs Claude, or what is broken', async ($, on) => {
  world(on)
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  expect(await buttonLabel(ui, 'show-all')).toBe('All 4')
  expect(await buttonLabel(ui, 'show-you')).toBe('Needs you 0')
  expect(await buttonLabel(ui, 'show-claude')).toBe('Needs Claude 4')
  expect(await buttonLabel(ui, 'show-broken')).toBe('Broken 2')

  await ui.press({ key: 'show-broken' })
  await wait(40)
  expect(await ui.find({ key: `sc-${ASSEMBLY}` })).toBeDefined()
  expect(await ui.find({ key: `sc-${KIT}` })).toBeDefined()
  expect(await ui.find({ key: 'sc-episode-c1e1--from-up-here' })).toBeUndefined()
  await ui.press({ key: 'show-you' })
  await wait(40)
  expect(await ui.find({ key: `sc-${ASSEMBLY}` })).toBeUndefined()
  expect((await textsOf(ui)).some((t: string) => t.includes('No scene matches that filter'))).toBe(true)
  await ui.press({ key: 'show-claude' })
  await wait(40)
  expect(await ui.find({ key: 'sc-episode-c1e1--from-up-here' })).toBeDefined()
  await ui.unmount()
})

test('a pane too narrow for the matrix, and the terminal, keep the marks as text and open the same panel from the ladder', async ($, on) => {
  world(on)
  await ready($)
  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await openScenes(ui)
    expect(await ui.find({ key: `cell-${ASSEMBLY}-checks` })).toBeUndefined()
    await ui.press({ key: `sc-${ASSEMBLY}` })
    await until(() => ui.find({ key: 'lad-checks' }))
    await ui.press({ key: 'lad-checks' })
    expect(await until(() => ui.find({ type: 'Text', text: 'S1' }))).toBeDefined()
    expect(await ui.find({ key: 'fx-ask' })).toBeDefined()
    await ui.unmount()
  }
})

test('a long chapter shows the first screenful and offers the rest, so the pane stays inside the size the app will draw', async ($, on) => {
  const snap: any = JSON.parse(JSON.stringify(SNAPSHOT))
  const base = snap.scenes.rows.find((r: any) => r.id === ASSEMBLY)
  const more = Array.from({ length: 30 }, (_, n) => ({ ...base, id: `episode-c1e1--long-${n}`, n: 10 + n, title: `A scene with a longish title ${n}` }))
  snap.scenes.rows = [...snap.scenes.rows, ...more]
  world(on, {}, JSON.stringify(snap))
  await ready($)
  const ui = await $.ui.mount({ ...PANE_WIDE, surface: 'desktop' })
  await openScenes(ui)
  expect(await buttonLabel(ui, 'rows-more')).toBe('Show the other 16 scenes') // 34 written, 18 shown
  expect(await ui.find({ key: 'cell-episode-c1e1--long-29-seams' })).toBeUndefined()
  expect(JSON.stringify(await ui.drawn()).length).toBeLessThan(100_000)
  await ui.press({ key: 'rows-more' })
  expect(await until(() => ui.find({ key: 'cell-episode-c1e1--long-29-seams' }))).toBeDefined()
  expect(await buttonLabel(ui, 'rows-less')).toBe('Show fewer')
  await ui.unmount()
})
