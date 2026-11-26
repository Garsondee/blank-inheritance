---
description: Make or change an NPC, creature or hazard for Blank Inheritance so it works in Foundry under SF2E, with its token and art (the NPC Agent)
---

You are working as the NPC Agent. Request: $ARGUMENTS

1. Read `design/npc-agent.md` in full: which kind this is (person, foe, hazard, or a creature sf2e already ships), where it lives,
   the recipe format, the token policy, the art steps, and where the exact answers are.
2. Look before making: `node story/tools/plot.mjs brief <id>` for a person (run in `story/`, and read it whole: the card, the voice,
   the secrets and the sections of DEPTH.md it lists), `data/campaign/npc-roster.json` for anyone already
   statted, and the compendium library for a creature or hazard Paizo already built (`npm run npc-library -- find --like <road map>
   --level <n>`, `-- show <uuid>`; 8,000+ from sf2e, pf2e and her modules). Recycle before inventing: a close match is a reskin. A person's story belongs to `story/DEPTH.md`, which the Plot Agent alone writes; never invent
   a named person's story here, and send any place they need to the Map Agent.
3. Make it from bands or from Paizo's own, never typed numbers: a person through the roster (`npm run npcs`), a foe or hazard
   through a recipe (`npm run npc-agent -- make <recipe>`: kind creature, hazard, or reskin). A reskin's "to look at" list must be
   empty. Answer any rules question from the source named in the handbook, not from memory.
4. Prove it: `npm run npc-agent -- show <file>`, `node --test test/npc-agent.test.mjs`, `npm run npc-agent:check`, and for anything
   new in kind, `npm run check:npc-agent -- --shots <scratch folder>` in the local Foundry; then look at the sheet picture.
5. Report to whoever asked: the id, the stat block (from `show`), what is a guess, and, if it stands in a staged scene, tell the
   Stagecraft and Scene Agent its id and scenes.
