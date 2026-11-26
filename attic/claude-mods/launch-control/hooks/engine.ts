// The mod's only way to the repository: it asks the engine (tools/launch-control/lc.mjs) and reads what it prints.
export const LC = 'tools/launch-control/lc.mjs'

export type Answer = { ok: boolean; json: any; text: string; error?: string }

/** What a call answers when the session is in some other project: there is no engine to ask. */
export const ELSEWHERE = 'Launch Control works inside the Blank Inheritance repository, and this session is somewhere else.'

export async function lc($: any, root: string | null, args: string[], stdin?: string, timeoutMs = 90_000): Promise<Answer> {
  if (!root) return { ok: false, json: null, text: '', error: ELSEWHERE }
  try {
    const r = await $.process.run(['node', LC, ...args], { cwd: root, stdin, timeoutMs })
    const text = String(r.stdout ?? '').trim()
    let json: any = null
    try {
      json = JSON.parse(text)
    } catch {
      /* some commands print plain text */
    }
    if (r.exitCode !== 0) {
      const why = json && json.ok === false ? json.error : String(r.stderr || text || `exit ${r.exitCode}`).split('\n')[0]
      return { ok: false, json, text, error: why }
    }
    return { ok: json?.ok !== false, json, text, error: json?.ok === false ? json.error : undefined }
  } catch (e: any) {
    return { ok: false, json: null, text: '', error: String(e?.message ?? e) }
  }
}

export function lcAct($: any, root: string | null, name: string, payload: Record<string, unknown> = {}): Promise<Answer> {
  return lc($, root, ['act', name, '--stdin'], JSON.stringify(payload), 60_000)
}

export async function hasEngine($: any, root: string): Promise<boolean> {
  try {
    return await $.fs.exists(`${root}/${LC}`)
  } catch {
    return false
  }
}

/**
 * The repository the engine lives in: the folder the session started in, or the nearest folder above it that holds the
 * engine (a session can start in a subfolder of the repository). Null in any other project, so the mod can stay out of
 * that project's way. `from` is where to start looking, the session's own folder when it is left out. Found at the
 * first step it costs one file check; nothing is remembered, so a repository that changes under it is read afresh.
 */
export async function repoRoot($: any, from?: string): Promise<string | null> {
  let start: string
  try {
    start = String(from ?? (await $.session.root())).replace(/[\\/]+$/, '')
  } catch {
    return null
  }
  const sep = start.includes('/') ? '/' : '\\'
  const parts = start.split(/[\\/]/)
  for (let n = parts.length; n >= Math.max(1, parts.length - 8); n -= 1) {
    const dir = parts.slice(0, n).join(sep) || sep
    if (await hasEngine($, dir)) return dir
  }
  return null
}
