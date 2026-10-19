import type { Actions, Draft } from '../actions'
import type { Kit } from '../kit'
import type { SceneDetail, Snap } from '../model'
import type { Run, UiState } from '../../types'

/** Everything a screen is given: the kit to draw with, the data, the view state, and the things it can ask for. */
export type Ctx = {
  k: Kit
  snap: Snap
  ui: UiState
  detail: SceneDetail | null
  run: Run
  draft: Draft
  nowMs: number
  fetchedAt: number
  isLoading: boolean
  a: Actions
}
