// The one line of context that goes with what she types while she is looking at something in the pane. Pure.
import type { UiState } from '../types'
import type { Snap } from './model'

/** Kinds of prompt that are a person typing; anything a machine or another session sent is left alone. */
const TYPED = ['composer', 'bridge', 'sdk', 'unclassified']

export function contextLine(originKind: string | undefined, u: UiState, s: Snap | null): string | null {
  if (!originKind || !TYPED.includes(originKind)) return null
  const bits: string[] = []
  if (u.tab === 'scenes' && u.scene) bits.push(`the scene ${s?.scenes.rows.find(r => r.id === u.scene)?.title ?? u.scene} (${u.scene}) on the Scenes tab`)
  if (u.tab === 'queue' && u.open) bits.push(`the queue item ${u.open}`)
  if (u.tab === 'notes' && u.brief) bits.push(`the brief ${u.brief}`)
  if (!bits.length) return null
  return `Launch Control: Ingram has ${bits.join(' and ')} open in the pane beside this conversation.`
}
