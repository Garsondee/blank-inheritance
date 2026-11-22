// The values the pane draws from, kept by the session so a reload does not lose them (design/control-panel.md section 8).
export type Tab = 'home' | 'queue' | 'scenes' | 'plot' | 'board' | 'notes'

export type UiState = {
  tab: Tab
  /** the queue item opened out, if any */
  open: string | null
  /** which kind of queue item to show */
  filter: 'all' | 'decide' | 'read' | 'make' | 'check' | 'do'
  /** show the whole queue, not the first dozen */
  more: boolean
  /** the brief opened out on the Notes tab */
  brief: string | null
  /** the scene group shown on the Scenes tab: an episode key such as c1e1, or "rests" */
  group: string | null
  /** the scene opened out, if any */
  scene: string | null
  /** what the opened scene shows */
  view: 'ladder' | 'read' | 'changes'
  /** the rung of the opened scene she pressed, so the panel is about that one */
  rung: string | null
  /** which scenes the matrix shows: all, the ones waiting on her, on Claude, or the broken ones */
  show: 'all' | 'you' | 'claude' | 'broken'
  /** the scenes not written yet are listed */
  unwritten: boolean
  /** the matrix shows every scene of the group, not the first screenful */
  allRows: boolean
  /** a note to show under the header after an action */
  notice: string | null
  /** a link to show beside the note, when there is one */
  href: string | null
  /** which light's sentence is shown on Home */
  light: string | null
}

export type Run = {
  /** a turn is running */
  isRunning: boolean
  startedAt: number | null
  tools: number
  last: string
  /** how long the last turn took, in ms */
  lastMs: number | null
  /** usage windows, as the session reports them */
  usage: { percent: number | null; resetsAt: string | null } | null
  context: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'launch-control': {
      ui: UiState
      /** the snapshot from the engine, as JSON text (parsed when drawn) */
      snapshot: string | null
      fetchedAt: number
      isLoading: boolean
      error: string | null
      /** the opened scene's detail, as JSON text */
      detail: string | null
      /** the last search's results, as JSON text */
      hits: string | null
      run: Run
      /** the text typed in the pane, kept so a redraw does not empty it */
      draft: { reason: string; note: string; say: string; find: string; card: string; brief: string }
    }
  }
}
