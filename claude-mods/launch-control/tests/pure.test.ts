// The parts of the mod that are plain functions: the words it uses, the messages it sends Claude, the selections it makes.
import { expect, test } from 'claude-code/testing'

import { contextLine } from '../hooks/context'
import { agoText, clip, minutesText, plural, spanText } from '../hooks/format'
import { KINDS, lightOfRow, parseSnap, rowsOf, sceneGroups, visibleQueue } from '../hooks/model'
import { briefMeText, fixText, looksRightText, needsWorkText, nextText, sayText, showFileText, startCardText, stopReportText, talkAboutText, toolLabel } from '../hooks/prompts'
import { nextLabel, rungPlan } from '../hooks/fixes'
import { TOOL_SPECS, planTool, toolName } from '../hooks/tools'
import { answersOf } from '../hooks/screens/notes'
import { SNAPSHOT } from './fixtures/snapshot'

test('durations and counts are said the way a person says them', () => {
  expect(minutesText(0)).toBe('under a minute')
  expect(minutesText(45)).toBe('45 min')
  expect(minutesText(65)).toBe('1 h 5 min')
  expect(minutesText(1500)).toBe('25 h')
  expect(spanText(12_000)).toBe('12 s')
  expect(spanText(4_320_000)).toBe('1 h 12 min')
  expect(plural(1, 'thing')).toBe('1 thing')
  expect(plural(2, 'thing')).toBe('2 things')
  expect(plural(2, 'merge', 'merges')).toBe('2 merges')
  expect(clip('abcdefghij', 6)).toBe('abcde…')
  expect(clip('short', 20)).toBe('short')
  expect(agoText(0, 2_000)).toBe('just now')
  expect(agoText(0, 30_000)).toBe('30 s ago')
  expect(agoText(0, 5 * 60_000)).toBe('5 min ago')
})

test('a decision asks Claude to prepare the full brief and post it, never to ask in the chat', () => {
  const text = briefMeText({ id: 'bi-bm3.1', title: "Decide: what 'ready' means for a scene", kind: 'decide', why: 'The board marks it first.', roadName: 'Episode One' })
  expect(text).toContain('Ingram pressed "Brief me" on bi-bm3.1')
  expect(text).toContain('post_brief')
  expect(text).toContain('where it sits in the plot')
  expect(text).toContain('Do not put a story question to her in the chat without it.')
})

test('other kinds of item ask for a talk in plain words, one question at a time', () => {
  const read = briefMeText({ id: 'bi-1', title: 'Episode One: Assembly', kind: 'read', why: 'Early in play order.', roadName: 'Episode One' })
  expect(read).toContain('Ingram pressed "Talk it through"')
  expect(read).toContain('state tool')
  expect(briefMeText({ id: 'bi-2', title: 'Make art', kind: 'make', why: '', roadName: null })).toContain('One question at a time.')
  expect(talkAboutText('item on the Timeline', 'rupiah', 'rupiah')).toContain('(/plot)')
})

test('her typed words are quoted, flagged as hers and never reworded', () => {
  const say = sayText('Rupiah is male.\nShucks is a skeleton.')
  expect(say).toContain("Launch Control's \"Say it\" box")
  expect(say).toContain('word for word')
  expect(say).toContain('> Rupiah is male.\n> Shucks is a skeleton.')
  expect(say).toContain('canon/sources/S002.md')
  const work = needsWorkText({ id: 'episode-c1e1--assembly', title: 'Assembly', missing: ['checks', 'read'], card: { id: 'bi-bm3.12', status: 'open', assignee: null } }, 'Too passive.\nGive them a lever.')
  expect(work).toContain('Its ladder is missing: checks, read.')
  expect(work).toContain('> Too passive.\n> Give them a lever.')
  expect(work).toContain('never reworded')
  expect(work).toContain('(bi-bm3.12)')
})

test('"Looks right" is her blessing only when she has pressed it, and names what is still missing', () => {
  const clear = looksRightText({ id: 'x', title: 'X', missing: [], card: null })
  expect(clear).toContain('pressed "Looks right"')
  expect(clear).toContain('story ink')
  expect(looksRightText({ id: 'x', title: 'X', missing: ['placed'], card: null })).toContain('what its ladder still lacks (placed)')
})

test('the next move, starting a card and stopping to report are each their own message', () => {
  expect(nextText(null)).toContain('nothing is waiting on her')
  expect(nextText({ id: 'bi-1', title: 'T', why: 'Because.' })).toContain('It is bi-1, "T". Because.')
  expect(startCardText('bi-2', 'Fix it')).toContain('the card is claimed for you')
  const stop = stopReportText()
  expect(stop).toContain('Stop what you are doing')
  expect(stop).toContain('note tool')
})

test('what Claude is doing is told in a few words', () => {
  expect(toolLabel({ tool: 'Bash', command: 'npm test', description: 'Run the tests' })).toBe('Run the tests')
  expect(toolLabel({ tool: 'Edit', file_path: 'C:\\repo\\canon\\scenes\\a.json' })).toBe('editing scenes/a.json')
  expect(toolLabel({ tool: 'Read', file_path: '/repo/canon/reread.md' })).toBe('reading canon/reread.md')
  expect(toolLabel({ tool: 'Grep', pattern: 'Rupiah' })).toBe('searching Rupiah')
  expect(toolLabel({ tool: 'Agent' })).toBe('a helper agent')
  expect(toolLabel({ tool: 'mcp__launch-control__state' })).toBe('state')
})

test('the snapshot parses, and a damaged one is nothing rather than an error', () => {
  expect(parseSnap(JSON.stringify(SNAPSHOT))?.v).toBe(1)
  expect(parseSnap('{ not json')).toBeNull()
  expect(parseSnap(null)).toBeNull()
})

test('the queue is filtered by kind, with anything put off last', () => {
  const s = SNAPSHOT
  expect(visibleQueue(s, 'all').length).toBe(s.queue.items.length)
  expect(visibleQueue(s, 'decide').every((i: any) => i.kind === 'decide')).toBe(true)
  const putOff = { ...s, queue: { ...s.queue, items: s.queue.items.map((i: any, n: number) => (n === 0 ? { ...i, snoozedUntil: '2026-10-21' } : i)) } }
  const list = visibleQueue(putOff, 'all')
  expect(list[list.length - 1].snoozedUntil).toBe('2026-10-21')
  expect(KINDS.map(k => k.key)).toEqual(['decide', 'read', 'make', 'check', 'do'])
})

test('scenes are grouped by episode, and a row says how it stands', () => {
  const groups = sceneGroups(SNAPSHOT)
  expect(groups.map(g => g.key)).toEqual(['c1e1', 'c1e2'])
  const rows = rowsOf(SNAPSHOT, 'c1e1')
  expect(rows.length).toBe(5)
  expect(rowsOf(SNAPSHOT, null).length).toBe(5)
  expect(lightOfRow(rows.find(r => r.title === 'Way In: By Ferry')!)).toBe('grey')
  expect(lightOfRow(rows.find(r => r.title === 'Kit Issue')!)).toBe('red')
  expect(lightOfRow(rows.find(r => r.title === 'Assembly')!)).toBe('red')
})

test('the tools Claude can call are named for the plugin, and each request is planned as a read or an action', () => {
  expect(TOOL_SPECS.map(t => t.name)).toEqual(['state', 'post_brief', 'set_focus', 'today', 'note'])
  expect(toolName('state')).toBe('mcp__launch-control__state')
  expect(planTool('state', {})).toEqual({ kind: 'read', args: ['context'] })
  expect(planTool('state', { scenes: true })).toEqual({ kind: 'read', args: ['context', '--scenes'] })
  expect(planTool('post_brief', { title: 'x' })).toEqual({ kind: 'act', name: 'brief-post', payload: { title: 'x' } })
  expect(planTool('note', { text: 'stopped' })).toEqual({ kind: 'act', name: 'handoff', payload: { text: 'stopped', by: 'claude' } })
  expect(planTool('set_focus', { id: 'a', title: 'A' })).toEqual({ kind: 'act', name: 'focus', payload: { id: 'a', title: 'A', note: undefined } })
  expect(planTool('today', { action: 'show' })?.kind).toBe('today')
  expect(planTool('nope', {})).toBeNull()
  // the two tools Claude should always see are not deferred behind a search
  expect(TOOL_SPECS.filter(t => t.isDeferred === false).map(t => t.name)).toEqual(['state', 'post_brief'])
})

test('answers to question briefs are kept as JSON in the one draft, and a bad draft is empty', () => {
  expect(answersOf('{"q1":"yes"}')).toEqual({ q1: 'yes' })
  expect(answersOf('')).toEqual({})
  expect(answersOf('not json')).toEqual({})
})

test('what she types carries one line of where she is, only when she typed it and is looking at something', () => {
  const ui: any = { tab: 'scenes', scene: 'episode-c1e1--assembly', open: null, brief: null }
  const line = contextLine('composer', ui, SNAPSHOT)
  expect(line).toBe('Launch Control: Ingram has the scene Assembly (episode-c1e1--assembly) on the Scenes tab open in the pane beside this conversation.')
  expect(contextLine('sdk', ui, SNAPSHOT)).not.toBeNull()
  expect(contextLine('plugin', ui, SNAPSHOT)).toBeNull()
  expect(contextLine('task-notification', ui, SNAPSHOT)).toBeNull()
  expect(contextLine(undefined, ui, SNAPSHOT)).toBeNull()
  expect(contextLine('composer', { ...ui, scene: null }, SNAPSHOT)).toBeNull()
  expect(contextLine('composer', { ...ui, tab: 'queue', scene: null, open: 'bi-bm3.1' }, SNAPSHOT)).toContain('the queue item bi-bm3.1')
  expect(contextLine('composer', { ...ui, tab: 'notes', scene: null, brief: 'b1' }, SNAPSHOT)).toContain('the brief b1')
  expect(contextLine('composer', { ...ui, tab: 'home' }, SNAPSHOT)).toBeNull()
})

const row = (id: string): any => SNAPSHOT.scenes.rows.find((r: any) => r.id === `episode-c1e1--${id}`)
const titleOf = (id: string) => SNAPSHOT.scenes.rows.find((r: any) => r.id === id)?.title ?? id

test("a row's next step says who and what, and nothing when the scene is ready", () => {
  expect(nextLabel(row('assembly'))).toBe('Claude: re-read')
  expect(nextLabel({ ...row('assembly'), step: { rung: 'read', who: 'you', text: '' } })).toBe('You: read it')
  expect(nextLabel({ ...row('assembly'), step: { rung: 'run', who: 'both', text: '' } })).toBe('Both: play it')
  expect(nextLabel({ ...row('assembly'), ready: true })).toBeNull()
  expect(nextLabel({ ...row('assembly'), step: null })).toBeNull()
})

test('each rung offers the buttons for mending it, and each thing wrong offers its own', () => {
  const assembly = rungPlan(row('assembly'), 'checks', titleOf)
  expect(assembly.intents.map(i => [i.kind, i.label])).toEqual([['ask', 'Fix with Claude'], ['point', 'On the Timeline']])
  expect(assembly.items.map(p => p.item.tag)).toEqual(['S1', 'P2'])
  expect(assembly.items[1].intents).toEqual([{ kind: 'file', key: 'fx-file-1', label: 'Show the file', path: 'data/locations/the-drill-hall.json' }])

  const kit = rungPlan(row('kit-issue'), 'seams', titleOf)
  const promised = kit.items.find(p => p.item.point)!
  expect(promised.intents.map(i => i.kind)).toEqual(['point', 'file'])
  expect(kit.intents.map(i => i.kind)).toEqual(['ask', 'file']) // the plan row, to see where it sits

  const placed = rungPlan(row('kit-issue'), 'placed', titleOf)
  expect(placed.hint).toContain('Location Editor')
  expect(placed.intents[0]).toMatchObject({ kind: 'ask', primary: true, label: 'Ask Claude for candidate places' })

  const reread = rungPlan(row('assembly'), 'reread', titleOf)
  expect(reread.intents.map(i => i.label)).toEqual(['Ask Claude to re-read it', 'Show the re-read'])
})

test('a rung that is done offers no fix, only what she can still do', () => {
  const written = rungPlan(row('assembly'), 'written', titleOf)
  expect(written.intents.some(i => i.kind === 'ask')).toBe(false)
  const read = rungPlan(row('assembly'), 'read', titleOf)
  expect(read.intents).toEqual([{ kind: 'mark', key: 'fx-mark', label: 'Mark read again', primary: false }])
  const run = rungPlan(row('assembly'), 'run', titleOf)
  expect(run.intents.map(i => [i.kind, i.label])).toEqual([['ran', 'I played it in Foundry'], ['ask', 'Ask Claude to run it']])
})

test('a hand-off that names another scene offers to go there, by that scene\'s own name', () => {
  const r = { ...row('kit-issue'), rungs: { ...row('kit-issue').rungs, seams: { state: 'fail', why: 'x', items: [{ text: 'follows Assembly, but runs before it', scene: 'episode-c1e1--assembly' }] } } }
  const plan = rungPlan(r, 'seams', titleOf)
  expect(plan.items[0].intents).toEqual([{ kind: 'goto', key: 'fx-go-0', label: 'Go to Assembly', scene: 'episode-c1e1--assembly' }])
})

test('"Fix with Claude" says what is wrong, where it lives and how to go about it, and protects her own words', () => {
  const text = fixText(row('assembly'), 'checks', 'Checks', 'broken')
  expect(text).toContain('Ingram pressed "Fix with Claude" on the Checks cell of "Assembly" (episode-c1e1--assembly)')
  expect(text).toContain('What is wrong (broken): 2 required checks failing.')
  expect(text).toContain('- S1 (seam): opens with no locationRef and is not `scattered` -- every other state owes a real coordinate  [canon/scenes/episode-c1e1--assembly.json]')
  expect(text).toContain('its plan row canon/plan/chapter-01.md:27; the scene canon/scenes/episode-c1e1--assembly.json')
  expect(text).toContain('its place data/locations/the-drill-hall.json')
  expect(text).toContain('How to go about it: Read the failing checks')
  expect(text).toContain('run npm run edits before you touch any scene text')
  expect(text).toContain('Keep its card (bi-bm3.12) up to date.')
  // siting stays hers
  expect(fixText(row('kit-issue'), 'placed', 'Placed', 'broken')).toContain('Siting is her call')
})

test('"Show the file" asks Claude to open it in the Files pane at the line, and to change nothing', () => {
  expect(showFileText({ id: 'episode-c1e1--assembly', title: 'Assembly' }, 'canon/plan/chapter-01.md', 27)).toBe(
    'Ingram pressed "Show the file" in Launch Control: canon/plan/chapter-01.md at line 27, about "Assembly" (episode-c1e1--assembly). Open it for her in the app\'s Files pane (show_pane, pane "file", line 27) and say in one sentence what she should look at there. Do not change anything.',
  )
  expect(showFileText({ id: 'a', title: 'A' }, 'data/locations/x.json')).not.toContain('line')
})
