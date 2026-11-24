"""Derive the stage's portraits from the registered character artwork: now only a name kept for old habits.

    python tools/assets/derive-stage-portraits.py

RETIRED as a producer (bi-a8g, 2026-11-24). This script once wrote every registered person to
`module/blank-inheritance/assets/stage/<npc id>.webp`. Since H11 (the Boss Agent, 2026-11-23) a person's pictures ship only under
a neutral `portrait-<hash>` (module/blank-inheritance/scripts/core/staged-art.mjs), because a file path reaches every browser and
`<npc id>.webp` is a name in all but spelling. Run on 2026-11-24, this script put a held-back name back under assets/stage, and
the deploy would have carried it to the live server.

So it no longer writes anything itself. It runs tools/token-ring/stage_npc_portraits.py, the one stager of stage pictures, which
the deploy also runs. That script writes a person under their neutral id, and a crowd card or a generic faceless card (kind
"card" or "generic" in data/campaign/asset-registry.json) under the id its Book page asks for. test/token-ring/
test_stage_npc_portraits.py holds that this file stays a wrapper.
"""

import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(REPO, "tools", "token-ring"))

import stage_npc_portraits  # noqa: E402  (the one stager of stage pictures)


def main(argv=None):
    # `--force` was this script's old flag: the stager always re-derives, so it is accepted and dropped.
    args = [a for a in (sys.argv[1:] if argv is None else argv) if a != "--force"]
    return stage_npc_portraits.main(args)


if __name__ == "__main__":
    raise SystemExit(main())
