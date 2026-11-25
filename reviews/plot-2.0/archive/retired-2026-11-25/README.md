# Retired on 25 November 2026

Ingram took step 3 of the rewrite whole (C115, D183, `proposals/step3-memory-and-protocols.md`). Its third change
retired the stamp, and kept the seal.

- `stamps.json` was `ledger/stamps.json`: 233 stamps, each recording that a section of `DEPTH.md` had been re-read
  against the ledger records it leaned on. The check called a section stale when one of those records changed.
- `stamp.mjs` is the code that wrote and read them, as it was at commit 204ce769: the `plot.mjs stamp` command, and
  the check's stale and unstamped warnings. It is kept to be read, and is never run.

Why it went: it faced the wrong way. A change to the ledger made sections stale, but a change to `DEPTH.md` told
nothing, and the third sweep found 47 copies left behind that way. Its warnings had become noise (115 of 164 on the
day it went), and in its whole life it led to two real fixes. The arrow that faces the right way is
`tools/ripple.mjs`: when a passage of `DEPTH.md` changes, the check lists the copies that name the same people and
things.

The seal is another thing, and is unchanged: `plot.mjs validate` and `ledger/lock.json`'s `validated`, a scene
approved and its words locked.

Kept here as they were, and not read for facts.
