// Feeding the pane the worst data it could meet: nothing at all, far too much, and words that are too long or in any script.
// Every tab must still draw, on both surfaces, and say something sensible.
import { expect, test } from 'claude-code/testing'

import { SNAPSHOT } from './fixtures/snapshot'
import { PANE, ready, until, world } from './harness'

const TABS = ['home', 'queue', 'scenes', 'plot', 'board', 'notes']
const LONG = 'An unbreakable-title-without-spaces-that-keeps-going-'.repeat(12)
const WILD = '日本語のとても長い題名 العنوان 🎌🛠️ line one\nline two <b>not markup</b> & "quotes" `ticks` ***'

function hostile(): any {
  const s: any = JSON.parse(JSON.stringify(SNAPSHOT))
  s.queue.items = Array.from({ length: 300 }, (_, n) => ({
    ...s.queue.items[0],
    id: `bi-x.${n}`,
    title: n % 3 === 0 ? LONG : n % 3 === 1 ? WILD : 'x',
    why: n % 2 ? '' : LONG,
    minutes: n * 7,
    priority: n % 5,
    kind: ['decide', 'read', 'make', 'check', 'do'][n % 5],
    kindLabel: ['Decide', 'Read', 'Make', 'Check', 'Do'][n % 5],
    blockedBy: n % 7 === 0 ? [{ id: 'bi-y', title: LONG }] : [],
    snoozedUntil: n % 11 === 0 ? '2099-01-01' : null,
    home: n % 2 ? { type: 'file', path: 'design/' + LONG } : { type: 'card', id: `bi-x.${n}` },
  }))
  s.queue.totals = { count: 300, minutes: 99999, quick: 0, byKind: { decide: { count: 60, minutes: 1 }, read: { count: 60, minutes: 1 }, make: { count: 60, minutes: 1 }, check: { count: 60, minutes: 1 }, do: { count: 60, minutes: 1 } } }
  s.next = { ...s.queue.items[1], alternatives: [] }
  s.scenes.rows = Array.from({ length: 120 }, (_, n) => ({ ...s.scenes.rows[n % s.scenes.rows.length], id: `episode-c1e1--s${n}`, ep: 'c1e1', n: n + 1, title: n % 2 ? LONG : WILD, summary: LONG, learn: WILD, step: n % 3 ? null : { rung: 'read', who: 'you', text: LONG } }))
  s.scenes.episodes = [{ id: 'c1e1', title: WILD, total: 120, written: 100, ready: 3 }]
  s.epics = Array.from({ length: 12 }, (_, n) => ({ id: `bi-e${n}`, key: 'story', name: n % 2 ? LONG : 'Road', title: 't', gate: 'Session 1', done: n, total: 0, open: 0, waitingOnYou: 0, yourMinutes: 0, claudeReady: 0 }))
  s.claude.ready = Array.from({ length: 60 }, (_, n) => ({ id: `bi-c.${n}`, title: LONG, priority: 9, road: null }))
  s.claude.readyCount = 5000
  s.worries = Array.from({ length: 30 }, (_, n) => ({ id: `w${n}`, label: WILD, light: ['green', 'amber', 'red', 'grey'][n % 4], evidence: LONG, tab: 'home' }))
  s.parked = [{ id: 'p1', text: LONG.repeat(20), at: '2026-10-19T00:00:00Z' }]
  s.handoff = [{ text: WILD, at: '2026-10-19T00:00:00Z', by: 'claude' }]
  s.briefs.open = [{ id: 'b1', kind: 'decision', title: LONG, status: 'open', postedAt: 'x', where: WILD, fixed: LONG, whyNow: LONG, options: [{ key: 'a', label: LONG, short: LONG, medium: WILD, long: LONG, ifPlayersDeviate: WILD }, { key: 'b', label: 'b', short: 's', medium: 'm', long: 'l', ifPlayersDeviate: 'd' }], recommendation: { key: 'z', why: '' } }]
  s.plot.decisionsDue = Array.from({ length: 40 }, (_, n) => ({ id: `d.${n}`, message: LONG }))
  s.errors = [LONG]
  return s
}

function empty(): any {
  const s: any = JSON.parse(JSON.stringify(SNAPSHOT))
  s.queue = { totals: { count: 0, minutes: 0, quick: 0, byKind: {} }, items: [] }
  s.next = null
  s.plan = { date: '2026-10-19', items: [], proposed: [], allDone: false }
  s.epics = []
  s.claude = { ready: [], readyCount: 0, busy: [] }
  s.scenes.rows = []
  s.scenes.episodes = []
  s.scenes.totals = { total: 0, written: 0, ready: 0, seamFail: 0, seamWarn: 0, changed: 0, unwritten: 0, rests: { total: 0, written: 0, ready: 0 } }
  s.board = { blocked: [], iced: [] }
  s.clock = { gates: [] }
  s.pace = []
  s.worries = []
  s.safety = { lights: [], worst: 'grey', git: null }
  s.plot = { horizon: null, decisionsDue: [], weakQuestions: [], toldUnused: 0, otherFindings: 0, merges: { total: 0, waiting: 0, accepted: 0, oldest: null }, books: [], chapters: [], counts: { facts: 0, ideas: 0, decisions: 0 }, laterScenes: {} }
  s.timeline = { running: false, pages: 0, viewing: null }
  s.briefs = { open: [], recent: [] }
  s.parked = []
  s.handoff = []
  s.focus = null
  return s
}

async function everyTab($: any, on: any, snap: any) {
  world(on, {}, JSON.stringify(snap))
  await ready($)
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface, props: { ...PANE.props, bodyColumns: surface === 'terminal' ? 40 : 90 } })
    expect(await until(() => ui.find({ key: 'tab-queue' }))).toBeDefined()
    for (const tab of TABS) {
      await ui.press({ key: `tab-${tab}` })
      const drawn = await ui.drawn()
      expect(drawn).toBeDefined()
      expect(await ui.find({ key: `tab-${tab}` })).toBeDefined()
    }
    await ui.press({ key: 'tab-home' })
    await ui.unmount()
  }
}

test('far too much, and words that are too long or in any script: every tab still draws', async ($, on) => {
  await everyTab($, on, hostile())
})

test('nothing at all: every tab still draws and says so', async ($, on) => {
  await everyTab($, on, empty())
  // the queue of nothing says nothing needs her
})

test('the queue of nothing says so, and the scenes tab of nothing does not fall over', async ($, on) => {
  world(on, {}, JSON.stringify(empty()))
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'tab-queue' }))
  await ui.press({ key: 'tab-queue' })
  expect(await until(() => ui.find({ type: 'Text', text: 'Nothing needs you' }))).toBeDefined()
  await ui.press({ key: 'tab-home' })
  expect(await until(() => ui.find({ type: 'Text', text: 'Nothing is waiting on you right now.' }))).toBeDefined()
  await ui.unmount()
})

test('a queue of three hundred shows the first dozen and offers the rest', async ($, on) => {
  world(on, {}, JSON.stringify(hostile()))
  await ready($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await until(() => ui.find({ key: 'tab-queue' }))
  await ui.press({ key: 'tab-queue' })
  expect(await until(() => ui.find({ key: 'q-more' }))).toBeDefined()
  expect((await ui.findAll({ type: 'Button' })).filter((b: any) => String(b.props?.key ?? '').startsWith('q-bi-x.')).length).toBe(12)
  await ui.press({ key: 'q-more' })
  expect((await ui.findAll({ type: 'Button' })).filter((b: any) => String(b.props?.key ?? '').startsWith('q-bi-x.')).length).toBe(300)
  await ui.unmount()
})
