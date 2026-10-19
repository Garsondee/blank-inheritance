// Draws each tab on the desktop app and prints the trees, one per line after @@TREE, for render.mjs to turn into a picture to look at.
// Not named *.test.ts on purpose: dump-and-render.ps1 runs it on its own, so the ordinary test run stays quiet.
// It is a test so that it runs against exactly the module that ships; it asserts only that each tab drew something.
import { expect, test } from 'claude-code/testing'

import { BAND, PANE, ready, until, wait, world } from '../harness'

test('every tab is drawn and kept for the picture', async ($, on) => {
  const w = world(on)
  on('turn.start', (_$: any, e: any) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: 'ok' }))
  await ready($)
  const shots: Record<string, unknown> = {}
  // 106 is what the Desktop app's docked pane really gave the body when it was first drawn (116 columns by 82 rows).
  const widths = { wide: 106, narrow: 52 }
  for (const [name, cols] of Object.entries(widths)) {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: cols } })
    await until(() => ui.find({ key: 'tab-queue' }))
    const grab = async (label: string) => {
      await wait(60)
      shots[`${name}:${label}`] = await ui.drawn()
    }
    await grab('home')
    await ui.press({ key: 'tab-queue' })
    await until(() => ui.find({ key: 'q-bi-bm3.12' }))
    await ui.press({ key: 'q-bi-bm3.1' })
    await grab('queue')
    await ui.press({ key: 'tab-scenes' })
    await until(() => ui.find({ key: 'g-c1e1' }))
    await ui.press({ key: 'g-c1e1' })
    await ui.press({ key: 'sc-episode-c1e1--assembly' })
    await wait(80)
    await grab('scenes')
    await ui.press({ key: 'v-read' })
    await wait(60)
    await grab('scenes-read')
    await ui.press({ key: 'v-changes' })
    await wait(60)
    await grab('scenes-changes')
    await ui.press({ key: 'tab-plot' })
    await grab('plot')
    await ui.press({ key: 'tab-board' })
    await grab('board')
    await ui.press({ key: 'tab-notes' })
    await grab('notes')
    await ui.press({ key: 'tab-home' })
    await ui.unmount()
  }
  await $.turn.start({ text: 'go', turnId: 't1' })
  await $.tool.call({ tool: 'Edit', file_path: 'C:/repo/canon/scenes/episode-c1e1--assembly.json' })
  const busyPane = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns: 106 } })
  await wait(80)
  shots['wide:home-busy'] = await busyPane.drawn()
  await busyPane.unmount()
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await wait(60)
  shots['band:busy'] = await band.drawn()
  await band.unmount()
  for (const [label, tree] of Object.entries(shots)) console.log(`@@TREE ${label} ${JSON.stringify(tree)}`)
  expect(Object.keys(shots).length).toBeGreaterThan(12)
  expect(Object.values(shots).every(v => v !== undefined)).toBe(true)
  expect(w.runs.length).toBeGreaterThan(0)
})
