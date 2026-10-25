// The snapshot the engine prints (tools/launch-control/core/snapshot.mjs), as the screens use it, and the few
// selections the screens share. Pure.
import type { Light, Mark } from './format'

export type Gate = { id: string; name: string; what: string; date: string; days: number; dateText: string }

export type QueueItem = {
  id: string
  title: string
  kind: 'decide' | 'read' | 'make' | 'check' | 'do'
  kindLabel: string
  priority: number
  road: string | null
  roadName: string | null
  gate: string | null
  minutes: number
  unblocks: number
  blockedBy: { id: string; title: string }[]
  staleDays: number
  canon: string | null
  home: { type: 'canon'; id: string } | { type: 'file'; path: string } | { type: 'card'; id: string }
  snoozedUntil: string | null
  why: string
  hint: string
}

/** One thing that is wrong on a rung, in the records' own words, with where it can be mended. */
export type RungItem = {
  /** a check's id ("S1"), when the item is a failing check */
  tag?: string
  /** which pass of the Sign-Off the check belongs to */
  pass?: string
  text: string
  /** how bad it is: a hand-off can be a warning where a check is a failure */
  state?: Mark
  /** the scene a hand-off points at */
  scene?: string | null
  /** the file it lives in */
  file?: string
  /** the item on the Timeline to open (a fact the scene promises and does not tell) */
  point?: string
}

export type Rung = { state: Mark; why: string; items?: RungItem[] }

export type SceneRow = {
  id: string
  n: number
  title: string
  ep: string
  day: number | null
  time: string | null
  kind: 'plot' | 'light' | 'downtime'
  fight: boolean
  state: 'awaiting-read' | 'approved' | 'old-draft' | 'unwritten'
  group: string | null
  branch: string | null
  summary: string
  learn: string
  next: string
  rungs: Record<string, Rung>
  missing: string[]
  lit: number
  ready: boolean
  step: { rung: string; who: string; text: string } | null
  seam: { state: Mark; why: string; ins: { id: string | null; state: Mark; why: string }[]; outs: { id: string | null; state: Mark; why: string }[]; notes: { state: Mark; why: string }[] } | null
  words: number | null
  readMinutes: number | null
  readAt: string | null
  changed: boolean
  reread: { against: number; date: string | null; state: string | null } | null
  card: { id: string; status: string; assignee: string | null } | null
  /** where its pieces live: its row in the plan, its canon file, its re-read, and the place it is set */
  files?: { plan: { path: string; line: number } | null; scene: string | null; reread: string | null; place: string | null }
}

export type Brief = {
  id: string
  kind: 'decision' | 'questions' | 'notice'
  title: string
  status: string
  postedAt: string
  ref?: string | null
  where?: string
  fixed?: string
  whyNow?: string
  options?: { key: string; label: string; short: string; medium: string; long: string; ifPlayersDeviate: string }[]
  recommendation?: { key: string; why: string }
  context?: string
  questions?: { key: string; text: string; why: string }[]
  text?: string
  answer?: { choice?: string | null; words?: string | null; answers?: Record<string, string>; at: string } | null
}

export type Snap = {
  v: number
  at: string
  today: string
  line: string
  errors?: string[]
  clock: { gates: Gate[] }
  next: (QueueItem & { alternatives: string[] }) | null
  queue: { totals: { count: number; minutes: number; quick: number; byKind: Record<string, { count: number; minutes: number }> }; items: QueueItem[] }
  plan: { date: string; items: { id: string; title: string; minutes: number; kind: string; done: boolean; gone: boolean }[]; proposed: string[]; allDone: boolean }
  epics: { id: string; key: string | null; name: string; title: string; gate: string | null; done: number; total: number; open: number; waitingOnYou: number; yourMinutes: number; claudeReady: number }[]
  claude: { ready: { id: string; title: string; priority: number; road: string | null }[]; readyCount: number; busy: { id: string; title: string }[] }
  scenes: {
    chapter: number
    episodes: { id: string | null; title: string; total: number; written: number; ready: number }[]
    rows: SceneRow[]
    totals: { total: number; written: number; ready: number; seamFail: number; seamWarn: number; changed: number; unwritten: number; rests: { total: number; written: number; ready: number } }
    hidden: { count: number; minutes: number; ids: string[] }
    coverage: Record<string, string[]>
    rungs: { key: string; label: string; asks: string; who: string }[]
    definition: { decided: boolean; cardId: string | null; required: string[]; proposed: boolean }
  }
  board: { blocked: { id: string; title: string; by: string[] }[]; iced: { id: string; title: string; until: string | null }[] }
  pace: { gate: string; date: string; days: number; totalMinutes: number; workdays: number; needDays: number; slackDays: number; ratio: number; fits: boolean; line: string; laterMinutes: number; unlistedMinutes: number }[]
  buffer: { readyScenes: number; sessions: number; target: number; met: boolean; line: string }
  safety: { lights: { id: string; label: string; light: Light; text: string }[]; worst: Light; git: { uncommitted: number; ahead: number; behind: number } | null }
  worries: { id: string; label: string; light: Light; evidence: string; tab: string }[]
  plot: {
    horizon: number | null
    decisionsDue: { id: string; message: string }[]
    weakQuestions: { id: string; message: string }[]
    toldUnused: number
    otherFindings: number
    merges: { total: number; waiting: number; accepted: number; oldest: string | null }
    books: { id: string; title: string; status: string; from: number; to: number }[]
    chapters: { id: string; n: number; title: string; status: string | null; beats: number }[]
    counts: { facts: number; ideas: number; decisions: number }
    laterScenes: Record<string, number>
  }
  timeline: { running: boolean; pages: number; viewing: { id: string; at: string } | null; port?: number }
  briefs: { open: Brief[]; recent: Brief[] }
  parked: { id: string; text: string; at: string }[]
  focus: { id: string; title: string; note: string; at: string } | null
  handoff: { text: string; at: string; by: string }[]
  config: { minutesPerDay: number; daysPerWeek: number; scenesPerSession: number; bufferTargetSessions: number; required: string[] }
}

export type SceneDetail = {
  ok: boolean
  id: string
  reader: string | null
  rolls: { beat: string; name: string; skills: string[]; dc: number | null; basis: string | null; outcomes: Record<string, string> }[]
  changes: { summary: { added: number; removed: number; reworded: number; places: string[] }; ops: { op: '+' | '-'; k: string; t: string }[]; more: number } | null
  error?: string
}

export function parseSnap(text: string | null): Snap | null {
  if (!text) return null
  try {
    return JSON.parse(text) as Snap
  } catch {
    return null
  }
}

export const KINDS: { key: QueueItem['kind']; label: string }[] = [
  { key: 'decide', label: 'Decide' },
  { key: 'read', label: 'Read' },
  { key: 'make', label: 'Make' },
  { key: 'check', label: 'Check' },
  { key: 'do', label: 'Do' },
]

/** The queue, kept to one kind when she filters, and with put-off items last. */
export function visibleQueue(s: Snap, filter: string): QueueItem[] {
  const items = filter === 'all' ? s.queue.items : s.queue.items.filter(i => i.kind === filter)
  return [...items.filter(i => !i.snoozedUntil), ...items.filter(i => i.snoozedUntil)]
}

/** The scene groups for the Scenes tab: Episode One, Episode Two, the night rests. */
export function sceneGroups(s: Snap): { key: string; title: string; total: number; written: number; ready: number }[] {
  return s.scenes.episodes.map(e => ({ key: e.id ?? 'rests', title: e.title, total: e.total, written: e.written, ready: e.ready }))
}

export function rowsOf(s: Snap, group: string | null): SceneRow[] {
  const key = group ?? sceneGroups(s)[0]?.key
  return s.scenes.rows.filter(r => r.ep === key)
}

export function lightOfRow(r: SceneRow): Light {
  if (r.ready) return 'green'
  if (r.state === 'unwritten') return 'grey'
  if (Object.values(r.rungs).some(x => x.state === 'fail')) return 'red'
  return 'amber'
}
