// Plain-text helpers the screens share. Pure, so the tests can pin them.

export function minutesText(m: number): string {
  const n = Math.round(Number(m) || 0)
  if (n < 1) return 'under a minute'
  if (n < 60) return `${n} min`
  const h = Math.floor(n / 60)
  const r = n % 60
  if (h >= 20) return `${Math.round(n / 60)} h`
  return r ? `${h} h ${r} min` : `${h} h`
}

/** "12 s", "5 min", "1 h 12 min". */
export function spanText(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s} s`
  return minutesText(Math.round(s / 60))
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

export function clip(text: string, max: number): string {
  const t = String(text ?? '')
  return t.length > max ? `${t.slice(0, Math.max(0, max - 1)).trimEnd()}…` : t
}

/** How long ago, for a "last updated" label. */
export function agoText(thenMs: number, nowMs: number): string {
  const s = Math.max(0, Math.round((nowMs - thenMs) / 1000))
  if (s < 5) return 'just now'
  if (s < 60) return `${s} s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  return `${Math.round(m / 60)} h ago`
}

export type Light = 'green' | 'amber' | 'red' | 'grey'
export type Mark = 'ok' | 'warn' | 'fail' | 'todo' | 'na'

export const MARK: Record<Mark, string> = { ok: '●', warn: '◐', fail: '✕', todo: '○', na: '·' }

/**
 * A coloured dot for a state, for the cells she can press. The app draws the text inside a button in the button's own
 * colour, but an emoji keeps its own, so the colour has to live in the glyph.
 */
export const DOT: Record<Mark, string> = { ok: '🟢', warn: '🟡', fail: '🔴', todo: '⚪', na: '·' }

/** What a state is called, in a sentence. */
export const STATE_WORD: Record<Mark, string> = { ok: 'done', warn: 'look', fail: 'broken', todo: 'not yet', na: 'waiting' }

/** Theme colour keys for a state, so the pane follows the person's theme. */
export const LIGHT_COLOR: Record<Light, string> = { green: 'success', amber: 'warning', red: 'error', grey: 'inactive' }
export const MARK_COLOR: Record<Mark, string> = { ok: 'success', warn: 'warning', fail: 'error', todo: 'inactive', na: 'subtle' }

/** The same colours as plain hex, for the drawings (an image cannot read the person's theme). */
export const HEX = { green: '#3fae7a', amber: '#d9a13b', red: '#e0554c', blue: '#5b94d6', grey: '#8a93a0', track: 'rgba(138,147,160,0.28)', ink: '#8a93a0' }

export function lightHex(l: Light): string {
  return l === 'green' ? HEX.green : l === 'amber' ? HEX.amber : l === 'red' ? HEX.red : HEX.grey
}

/** A plain description of a light for people who cannot tell colours apart, and for the tests. */
export function lightWord(l: Light): string {
  return l === 'green' ? 'ok' : l === 'amber' ? 'check' : l === 'red' ? 'not ok' : 'unknown'
}
