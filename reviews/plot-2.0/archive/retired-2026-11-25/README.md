# Retired on 25 November 2026

Ingram took step 3 of the rewrite whole (C115, D183, `proposals/step3-memory-and-protocols.md`). Two of its changes
retired these files.

## The stamp (change 3)

Its third change retired the stamp, and kept the seal.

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

## The table of facts and the run log (change 1, step A)

Its first change makes `DEPTH.md` the one home of every fact, and these two files were copies.

- `facts.md` was `ledger/facts.md`, the rewrite's table of facts (REWRITE.md, step 1): every number, span, count and
  callsign the rewrite used, each with its source, and the small fills each part of the rewrite settled, marked ◇
  where they were the Plot Agent's own. It did its work: the rewrite was written from one set of numbers. Then it
  drifted, as every copy did. Before it went, every fact in it was checked against `DEPTH.md` and found there, most
  word for word and the rest in other words; nothing true had to be moved. What it held beyond the facts (the
  places that had drifted, two notes on what not to say, and which fills were whose) is kept here as it was.
- `RUN-LOG.md` was `ledger/RUN-LOG.md`, the log of every run from 16 to 23 November, with the runs before them in a
  line each (the earliest log is `../RUN-LOG-to-15-November.md`). Since then the record of a round has been its
  commit, and PROTOCOL section 6 now says so.

Kept here as they were, and not read for facts.
