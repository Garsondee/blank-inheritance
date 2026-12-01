# The rethink of Book One

*Plot 2.0 · Book One rethought for play, episode by episode · her answers of 1 December 2026 (C162, D199)*

---

## Her answers

Asked four questions by the Boss on 1 December, she chose:
- **Who writes:** "API writer, one episode".
- **How free:** "Fully free". Scenes may be cut, merged, replaced or newly made, her own ideas included, and even an
  episode's edges may move if the result is better. She decides what holds.
- **Her gate:** "You see each episode's plan".
- **Where:** "All of Book One", episode by episode, without stopping after a pilot.

The reason is C162: a scene can look good on the surface and fail a ludology check, and the fault is in how scenes
have been made, not in one scene.

## What is here

- `rethink/CONTRACTS.md`: each episode's contract, for reference only: what it comes in with, what it must leave
  with, what it is for, what of hers it holds, and what is free. Since she allows even the edges to move, a contract
  guides a plan; it never binds one.
- `rethink/E1-PLAN.md`, and a plan for each episode after it: one page for her, the scenes as ideas, each through
  the ludology check (`LUDOLOGY.md`), with what the episode is for, anything of hers that would be replaced, and a
  cost estimate.
- `rethink/candidates/`: where the writer puts an episode after her yes. Never `DEPTH.md` itself.

## How each episode goes

1. **The contract** is read, and the episode's scenes are put through the ludology check as they stand.
2. **The plan** is written: each scene kept, reworked, replaced, cut or newly made, as an idea, each through the
   check again. What the episode is for, and anything of hers that would be replaced, are shown plainly.
3. **The Boss puts the plan to her**, with its cost. Nothing is written before her yes, on the plan and on the spend.
4. **A snapshot is taken by name** (`npm run depth:snapshot -- 'before the rethink of Episode One'`).
5. **The API writer writes the candidate** into `rethink/candidates/`, from the plan, the contract and the scenes
   that carry over. Only the scenes the plan changes are written new; the rest carry over word for word.
6. **The candidate is read:** against the contract, by the ludology check, for facts against `DEPTH.md` and the
   ledger, and then by her.
7. **An edition brings it into `DEPTH.md`**, which snapshots first by itself. A sealed scene that changes is
   re-sealed by the Boss after the Book follows.

## What is kept safe

- Every write of `DEPTH.md` by the tools is snapshotted first, inside git (`tools/snapshot.mjs`, PROTOCOL 10a,
  step 7).
- Her own words, decisions and ideas are open to replacement, but never silently: each plan names any of hers that
  it would replace, and why, and she decides.
- The secrets keep their times (`ledger/secrets.md`). The six belong to their players (D75).
