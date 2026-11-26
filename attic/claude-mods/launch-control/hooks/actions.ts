// What the screens can ask for. register.tsx builds the real ones (they need `$`); the tests build recording ones.
import type { Tab, UiState } from '../types'
import type { QueueItem, SceneRow } from './model'

export type Draft = { reason: string; note: string; say: string; find: string; card: string; brief: string }

export type FindHit = { kind: string; id: string; title: string; file: string | null; note: string; home: { type: string; id: string } }

export type Actions = {
  tab(t: Tab): void
  refresh(): void
  notice(text: string | null): void
  patch(p: Partial<UiState>): void
  draft(key: keyof Draft, value: string): void

  /** show something on the Timeline she has open (starting it if it is not running) */
  point(id: string, note?: string): void
  startTimeline(): void
  copy(text: string): void

  /** send Claude a message, framed as the panel's */
  ask(text: string, toast?: string): void
  /** run an engine action, then refresh */
  act(name: string, payload: Record<string, unknown>, toast?: string): void

  planDay(): void
  tick(id: string, done: boolean): void
  later(id: string, days: number): void
  briefMe(item: QueueItem): void
  talkAbout(what: string, id: string, title: string): void
  closeCard(id: string, reason: string): void
  handBack(id: string, to: 'claude' | 'ingram', note: string): void
  startCard(id: string, title: string): void
  addCard(title: string, to: 'claude' | 'ingram'): void

  openScene(id: string | null): void
  /** open a scene's row on one of its rungs (a second press of the same one closes it) */
  focusRung(id: string, rung: string): void
  /** go to another scene's row, in whichever group it is */
  goTo(id: string): void
  /** send Claude one rung of one scene, with exactly what is wrong */
  fixWith(row: SceneRow, rung: string, label: string): void
  /** have Claude open a file for her at a line */
  showFile(row: SceneRow, path: string, line?: number): void
  markRead(row: SceneRow): void
  markRun(row: SceneRow): void
  needsWork(row: SceneRow, notes: string): void
  looksRight(row: SceneRow): void

  answerBrief(id: string, choice: string | null, words: string | null, answers?: Record<string, string>): void
  dismissBrief(id: string): void
  say(text: string): void
  park(text: string): void
  find(text: string): void
  hits(): FindHit[]
  setConfig(key: string, value: unknown): void
  stopAndReport(): void
}
