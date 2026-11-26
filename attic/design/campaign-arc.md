# Campaign Arc & Evolving Design

Everything in this document emerged *after* [design-bible.md](design-bible.md) and either extends it or, in one specific case (Frame leveling), corrects something the original text got wrong once the full 8-level shape became clear. Keep `design-bible.md` untouched as the original pitch; this is where the campaign keeps growing.

Treat this document's own confidence level literally where stated — several sections are explicitly first drafts ("very basic," "maybe," "we should") rather than locked decisions. Don't tighten that language on the user's behalf; update it only when they actually decide something.

## Design principle: penalties cost risk, never choice

Stated directly, 2026-09-06, answering a specific balance question but reaching well past it:

> "We might start an injured pilot with less HP but we don't force players to have less choice. One pilot is the veteran pilot for example, they start with low HP but that doesn't matter for Frame combat unless they get removed from their frame, they start with perhaps a stronger frame with more stuff on it and they are better at using it, but because their HP are so low they [are] forced to spend time in the hospital OR forced to turn up to the next personnel scale fight with very low HP which would be a seriously dangerous risk to take. ... we should focus on providing the players with decisions that have pros and cons, we should expect some players to sit on the bleeding edge of pushing their luck, we should expect other players to embrace a more cautious approach trying to get buffs and stay rested to operate at full potential, because resting brings its own buffs and improvements too. Opportunity cost will be an interesting thing throughout the campaign."

**The rule this sets, generalised beyond the one example it was given for:** a drawback should shrink the *menu* as little as possible and grow the *stakes* instead. Taking a discretionary slice away permanently makes a character have fewer things to ever choose between, forever — a flat tax with no play in it. Taking HP away instead leaves every choice on the table exactly as it was, and makes some of those choices *matter more* than they used to. The kid with a stronger, better-equipped Frame and a bad personnel-scale HP pool isn't playing a worse character than everyone else — they're playing a character whose good scenes and dangerous scenes are more sharply separated than most, which is a genuinely different character to be, not a punished one.

**This extends into character creation itself:** a build that trades personnel-scale safety for Frame-scale strength should read as a real, felt difference in what a scene demands of you, not a number quietly worse than someone else's.

**The corollary worth keeping in view for every future system:** this is exactly what a campaign built on opportunity cost should produce — some players sitting deliberately close to the edge because the payoff is worth it to them, others banking rest and buffs to stay comfortably clear of it, and neither approach being the "correct" one. Rest already pays real, chosen dividends (`design/downtime-activities.md`), and the Exhaustion track already works this way structurally — a live, recoverable state a player opts into by choosing to keep working rather than a fixed tax levied at character creation. **Checked against this principle and confirmed clean:** Frame damage's action caps and the Exhaustion track are both dynamic states a player actively manages turn to turn, never a permanent reduction to what's on a character's menu. The Day 1 pilot's slice-loss penalty, below, was the one place this campaign had actually built the wrong shape — see its resolution for what replaced it.

## Design principle: fewer fights, each carrying story

Ingram's standing request (2026-10-18, canon D094): fewer fights, each more impactful, with story happening in them.
Not every fight does (the flood tunnel's centipedes do little for the story), but as a rule a fight has a story beat
inside it, so it is never an aside or a distraction: someone arrives, something is learned, a choice is forced, a
person in the world is put at risk. The re-read asks it of every fight (R39).

## Design pattern: player moments

Stated directly by Ingram, 2026-09-24, while shaping The Road In:

> "we ask them to describe a small problem they hit on the journey in to the city. We then ask them what skill they used to try and overcome it. They tell us the skill. We then ask them to make a roll against a normal DC. We then record the result, it's a bit of the players own unique moment story telling and we'll try and do this on a fairly regular basis. We'll ask players to describe something that happens to them, they don't need to say much but we'd appreciate even just a few sentences on how an event unfolds."

**The pattern, as a standing tool for any scene:**

1. **The GM asks a player to describe something that happens to their character** -- a small problem, a moment, an event. Small is the point.
2. **The player names the skill** they use on it. Any skill they can argue for; the GM does not argue back.
3. **They roll it against the normal DC** for their level (Chapter One: DC 15, no adjustment).
4. **The player tells how it unfolds**, shaped by the degree of success. A few sentences is plenty; one is fine.
5. **The GM writes it down** -- the problem, the skill, the result, one line of how it went. These are callbacks, and the start of each character's own record.

**Rules that keep it working:**

- **It costs nothing mechanical on any result.** A failure is a story the player tells, never a lost resource, slice or opportunity -- the same floor as an Encyclopaedia check, and for the same reason: it exists to hand the camera to a player, and a camera that can hurt you is one nobody wants to hold. It is not an Encyclopaedia check, though: that one is offered for information, this one is offered for authorship.
- **A player who would rather not roll does not have to.** They tell us how it went, and nothing is lost.
- **The player narrates, not the GM.** The GM's job is to ask the question, say the degree, and listen. If a player hands it back, a single prompt ("so what happens?") is enough; never take the story off them.
- **It is its own beat, one player at a time.** Author it as a `delivery: "each"` check with `anySkill: true` (the Scene Runner posts every skill and the player clicks the one they named, so the result still records itself -- `core/roll-intent.mjs#checkSkills`).
- **Use it regularly, not constantly.** A journey, a night off, the walk to a briefing, the first morning after a fight. It is best where a scene would otherwise be the GM narrating six people's quiet time for them.

**First instance:** The Road In's `the-small-problem` (`data/scene-briefs/episode-c1e1--the-road-in.json`, `data/challenges/c1e1-the-road-in.json`).

## Corrections to the design bible, recorded here rather than edited into it

- *(Cut 2026-09-20: Resonance and Bleed, and with them the bible's 2-action default, its sync bands and the Bleed-visibility question. Removed from this document 2026-09-25.)*
- **Discretionary slices changed from 2 to 4 per day, 2026-09-06.** The bible's Days 2–5 line — *"Mandatory school/training plus two discretionary slices per day"* — is superseded: one slice per day-quarter, four quarters. See `config.json`'s `timeEconomy.slicesRevisionNote`.

  **Resolved 2026-09-06, and not by rescaling the number.** The bible's stated disadvantage — a real injury that *"permanently lose[s] one discretionary slice per day to ongoing medical obligations"* — was flagged because the 2→4 slice change had quietly halved its real weight. The actual fix isn't a bigger slice tax; per the new design principle directly above, a permanent slice loss was always the wrong shape of penalty regardless of its size, because it shrinks the character's menu forever rather than raising the stakes of playing them. **Superseded: the Day 1 pilot's injury is now reduced starting Hit Points at personnel scale, not a discretionary-slice tax.** It costs them nothing in a Frame — full choice of what to do with every slice — and everything the moment they're not in one: a Frame going down puts its pilot on foot, at personnel scale, against a real HP pool. A low one turns those moments into something that reads as genuinely dangerous rather than a rules footnote. Their existing advantage (a slightly better Frame, LEDGER #10) is untouched — this changes the shape of the cost, not the size of the reward it was already paired against.

  **New detail, 2026-09-10 (`bible/LEDGER.md` #10), asked about as "starting as a veteran" before the
  connection to this existing mechanic was made explicit: the Day 1 pilot starts *exhausted from
  their duties*, on top of the reduced personnel-scale HP.** Ingram's own framing: *"if they do this
  then they'll start as an active frame pilot, with a slightly better frame, damaged HP and they will
  be exhausted from their duties."* Confirms this is a genuine **player-chosen chargen option** (opt
  in, not assigned), not just narrative flavour attached to a pre-written character. The natural home
  for "exhausted" is the Exhaustion track (`design/downtime-activities.md` §1 — Fatigued at stage 1,
  climbing to Slowed/Stupefied/Unconscious) — a strong, obvious connection, **not yet confirmed as the
  actual mechanism**, since that track is itself still a proposal, not locked. Still fully open:
  `day1-pilot-hp-reduction-amount` (the exact number) and `day1-pilot-day6-choice` (both
  `open-questions.json`) — and now also **whether the induction
  terminal needs a real "new recruit or Day 1 veteran" branch in its own chargen flow**, which nothing
  built so far accounts for (`design/induction-terminal.md`).

## Levelling: lockstep and the Frame economy

*(This section was "The 8-level arc". The whole-campaign shape, the midpoint and the endgame that sat beside the levelling mechanics are story and live in canon now: see "Where the story went" at the end.)*

> **⚠ UPDATED 2026-09-20 — lockstep is now the literal, confirmed model.**
> Ingram confirmed pilot and Frame share one level, starting at level 1: Frame combat begins within the
> party's first two levels, they are solidly combat pilots by level 3, and Gen 2 arrives around level 4.
> There is no level-12 Frame in this campaign any more, and no scale gap for one to sit across. Frames
> and vehicles are PC-grade sheets that amplify the pilot's own sheet (GitHub #196).
>
> **Resolved the same day:** the upgrade economy survives as a credit budget that buys capability,
> never levels, so the 2026-09-06 "lockstep is a *cap*, not an equality" revision (a Frame one level
> either side of its pilot) is void. See `open-questions.json#frame-upgrade-economy` and
> `config.json`'s `frameEconomy.upgradePoints`.

- **Kids and Frames level up in lockstep**, milestone-based (not XP-budget), gated by: a **significant defeat of a Claimant**, followed by **enough downtime for the pilots' Frames to actually be refit/upgraded**. Leveling is earned by surviving and recovering, not just by fighting. Upgrades are a **credit budget that buys capability, never levels**: the machine's own feats, weapons, armour and equipment, earned from downtime activities and from winning fights at both scales. The budget is **individual per pilot**, not drawn from the shared technician-day pool, because each pilot has their own repair crew. Over-investing punishes itself through the existing systems rather than a new one: hangar time is time not resting, so Exhaustion climbs. Full detail in `config.json`'s `frameEconomy.upgradePoints` and `frameEconomy.repairCrew`; see also `frame-upgrade-economy` (resolved) and `repair-crew-relationship`.
## Supporting cast: what is still needed

- **Needs a fleshed-out cast on both sides**: school-side NPCs (teachers, club leaders, fellow students who aren't PCs) and Directorate-side NPCs (command structure beyond the three existing poles — the user's own shorthand for this internally is "NERV," borrowed casually from the genre this campaign is deliberately *not* copying; that's not a proposed in-fiction name, just how the ask was phrased). Per this project's standing practice, none of these get invented unilaterally here — this is a flagged need, not a roster.

## Character creation: the ancestry reveal mechanic

Players may pick any ancestry freely. The twist: **player characters with a visibly non-human ("weird alien") ancestry present as outwardly ordinary humans**, with their true nature something the player can choose to reveal over time rather than something visible from character creation on.

Needs an in-fiction justification tied to ongoing campaign events — explicitly not decided yet. Worth noting as a design opportunity: this creates a natural, player-controlled reveal beat for any PC who picks a non-human ancestry, and (once the in-fiction reason exists) a possible thread connecting individual PC backstories to the wider Claimant mystery.

## Non-pilot students: avoiding a second-line role

*(Cut 2026-09-20: the five ground roles and the non-pilot ground-command thread; every player is in a Frame or a vehicle for large-scale combat, `open-questions.json#ground-roles-viability`. Removed from this document 2026-09-25.)*

## Evolving mechanics threads and Foundry module concept threads

These moved to `ideas/entries/` once that tracking system existed, rather than staying as prose here — this section is now just a pointer, not the record itself. Check status there before treating any of this as more or less settled than it actually is:

- **School Schedule** (`ideas/entries/school-schedule-system.json`, `new`) — class periods, attendance rolls, report cards, clubs.
- **Contact Pool curve retuning** (`ideas/entries/contact-pool-curve-retuning.json`, `accepted`) — front-loaded quiet days, back-loaded near-certainty.
- **World map / satellite-scale combat** (`ideas/entries/world-map-satellite-combat.json`, `accepted`) — now substantially concretized by two related ideas, `civilian-protection-combat-layer` and `mech-physical-classification-and-equipment`.
- **Dialogue management panel** (`ideas/entries/dialogue-management-panel.json`, `accepted`) — GM tool for running critical NPC conversations.
- **Chat log as ground truth** (`ideas/entries/chat-log-knowledge-base.json`, `accepted`) — scraping session results into structured, queryable data.
- **Player-private and GM journals, ingested as growing context** (`ideas/entries/player-and-gm-journals-context-ingestion.json`, `accepted`) — a concrete use case for the harvest mechanism in `design/foundry-module-design.md` §4.
- **Campaign-managing system** (`ideas/entries/campaign-managing-system.json`, `new`) — the least-settled of this cluster; possibly just what the director's panel becomes once the above are built, rather than a separate thing.

A much larger second wave of ideas (Mitflits and Anabala, the cicada motif, civilian-protection combat, the asset review pipeline, mech radio-chatter audio, the Mimetic Controls UI panel, a Three.js/WebGPU overlay, the terminal login, SF2E terminology reflavor, automated Recall Knowledge, mech physical classification and equipment, the antagonist structure, Golarion-grounding touches) is tracked entirely in `ideas/entries/` and was never duplicated into this document at all — see `ideas/README.md`.

## Open questions this raises

Added to `data/campaign/open-questions.json` rather than duplicated here — see that file for: the ancestry-reveal in-fiction justification and whether school and the civil-defense facility are the same location. New naming placeholders (excavation/dig site, the excavated spaceship) are also in `data/campaign/open-questions.json` — `naming-placeholders.json` was merged into it 2026-09-19 and now survives only as an empty stub.

## Where the story went

This document used to hold the setting's tone, the campaign's themes, the Watcher's early voice, the mayor and the two branches of combat, the campaign's whole shape and an inventory of what Episodes One and Two plant. All of it was imported into canon (D071 to D077) and the old copy was moved out on 2026-10-31 (D100): the whole original is `quarantine/design/campaign-arc.md`, read-only, for searching for ideas and never cited.

Read the story from canon, not from here:

- **Tone and setting:** `node tools/story/story.mjs context era`.
- **The core theme and the two over-arching themes:** the ideas `idea--the-core-theme` and `idea--themes-on-both-sides` in `canon/ideas/`, and `node tools/story/story.mjs context watcher`.
- **The Watcher, including its early voice:** `story context watcher`, and `idea--the-watchers-early-voice`.
- **The mayor, the raids and the two branches of personnel-scale combat:** `story context mayor`, and `canon/decisions/D068.md`.
- **The whole-campaign shape (Second Impact, the two ships, the mitflit home world, the starship, the flashbacks):** `canon/plan/books.md`, `story context second-rift`, `story context search-ship`, `story context generation-ship`.
- **What Episodes One and Two plant for the rest of the campaign:** the Timeline's **Episodes** view computes it from canon, and `node tools/story/story.mjs research <person>` follows any one of them out (the founders, Shucks and the countersignature, the cicada marks, the Comms Officer's record, the anthem).
