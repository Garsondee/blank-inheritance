# The mitflit, as a people a player can choose

*Plot 2.0 · the design of the mitflit ancestry offered at the Induction (D182, card bi-a67.66, step 1) · the Paizo
Rules and Mechanics Agent · 25 November 2026*

Step 1 is this design. Step 2 builds it as an sf2e Ancestry item, its heritages and its feats, with an entry in
`data/campaign/ancestry-catalogue.json` so that the Induction terminal (`core/induction-ancestry.mjs`) offers it. The
Boss assigns step 2, and the auto-sync is paused first. Nothing in `module/` or `data/` changes in this step.

## In short

- **Her word.** First "Yes, if they ask" (C111), then "I have no problem with the induction offering Mitflit as a
  choice" (C112). So it is offered openly, like any people (D182).
- **Paizo first.** The numbers are the ysoki's, SF2E's own Small people of tinkerers (Starfinder Player Core), with
  two changes. Low-light vision becomes darkvision, and the ysoki's sharp teeth are left out. Paizo's other Small
  peoples with 6 Hit Points and a Speed of 25 feet carry darkvision and no free bite (the goblin, the bantrid), so the
  trade stays inside Paizo's own budget.
- **Within the ruling.** Small and humanoid, with darkvision. No fey, gremlin or tech trait, and no weakness or
  resistance (`design/npc-agent.md`, Mitflits). Nothing a player reads says gremlin or goblin.
- **The rest is SF2E's own pieces.** SF2E's standard ancestry feats, set for mitflits (Ancestral Skills, Climbing
  Specialist). Four heritages and three more first-level feats, each one a ysoki heritage or feat reskinned, with its
  rules unchanged.
- **The boundary.** What the story does for a mitflit stays out of the mechanics and out of everything a player
  reads. That covers the things passing a mitflit by on foot, as they pass the fitter (part 13; `ledger/facts.md`,
  section 8, number 11), the marker in full, the makers, the ship and the Gen Two machines. It is the GM's and the
  plot's, never a rule.
- **One question for her** (below): whether the terminal treats a mitflit as one of Golarion's own peoples. ◇ I
  recommend that it should.

## What the people is, as a player can know it

This is only what the world knows, which is all a player's sheet may carry. Mitflits are a small people of Kortos and
of the hills round Kurose, with blue skin. They mend things, and in the hill villages they keep the farmers' pumps and
the water moving. The coast has a habit of leaving something out for them. Kurose treats the few in the city like
vermin: they are served last, and the same rude saying about them exists in every language. A mitflit on the island
is a rare thing, and a mitflit recruit is the first ever to sign for a machine (Hangar Two).

What the world does not know stays the GM's. That covers what mitflits really are and where they came from, what
they can make, their history (D06: they do not know it themselves), the marker and the sleepers. None of it is a
rule here.

## The Ancestry item

Every field of sf2e's Ancestry item, as the ysoki's has it, with this people's values.

| Field | Value | From |
| --- | --- | --- |
| `name`, `slug` | Mitflit, `mitflit` | |
| `hp` | 6 | the ysoki |
| `size` | `sm` (Small) | the ruling; the ysoki |
| `speed` | 25 | the ysoki |
| `reach`, `hands` | 5, 2 | the ysoki |
| `boosts` | Dexterity; Intelligence; one free | the ysoki: nimble, small, and clever with their hands |
| `flaws` | Strength | the ysoki |
| `vision` | `darkvision` | the ruling (in place of the ysoki's low-light vision) |
| `languages` | `common`, `minkaian` | ◇ the hill villages round Kurose are Minkai's. sf2e 1.4.1 has Minkaian (`minkaian`, among its rare languages), so no free text is needed. |
| `additionalLanguages` | count 1, plus the usual one for each point of Intelligence | the goblin's two plus one, as Paizo gives a Small people with two set languages |
| `traits` | `humanoid`, `mitflit`; rarity uncommon | the ruling. Uncommon, as Paizo marks a people rarely met. The Induction grants access by D182. |
| `items` | none | the ysoki's Sharp Teeth is left out |
| `rules` | the standard ancestry feats (below) | |

**The standard ancestry feats, set for mitflits.** SF2E sets these on the ancestry with one rule, an
`ActiveEffectLike` that overrides `flags.system.standardizedAncestryFeats`, as the ysoki's and the gnome's do:

- `ancestralSkills`: Crafting and Stealth. They are a people who mend things and go unseen. The Ancestral Skills
  feat gives both, and Mitflit Lore.
- `climbingSpecialist`: 10 feet, as the ysoki's (the Climbing Specialist feat, level 5). They climb into the pumps
  and the walls they mend.
- Nothing else. No swim, burrow or flight Speed, and no ancestral resistance or unarmed attack, because the ruling
  gives a mitflit no resistance, and the bite is left out.

**Mitflit Lore** knows what mitflits themselves know: the hill villages, their customs, the people and the roads.
Never the secrets (D06). A Recall Knowledge with it answers from the world's picture above.

## The four heritages

Each is a ysoki heritage of Starfinder Player Core or Galactic Ancestries, reskinned. The rules are copied whole,
except where a change is named. ◇ The names and the flavour lines are mine, and the Plot Agent's to change.

| Heritage | From | What it gives |
| --- | --- | --- |
| **Hill mitflit.** From the hill villages, where mitflits keep the pumps going. | Akitonian Ysoki | Trained in Crafting, and Crafting can be used in place of Thievery to Disable a Device. If already trained in Crafting, the Quick Repair feat instead. The rules are unchanged. |
| **Drain mitflit.** Grew up in the culverts and the ruins, where nobody looks. | Tunnel Ysoki | The Quick Squeeze feat, even untrained in Acrobatics. Tight spaces that do not need a Squeeze are not difficult terrain. The rules are unchanged. |
| **Yard mitflit.** Grew up round the docks, the trams and the yards, riding whatever moves. | Shipborn Ysoki | Trained in Piloting (a skill of choice if already trained). A success to Navigate or Plot Course is a critical success. +1 circumstance to Tumble Through the space of a Medium or larger foe, whose presence is not difficult terrain. The rules are unchanged. |
| **Rough mitflit.** Grew up hard, far from any bench. | Fierce Ysoki | A Strength boost in place of Dexterity and a Dexterity flaw in place of Strength, and 8 Hit Points from the ancestry in place of 6. **Changed:** the three rules that alter the ysoki's jaws are dropped, since a mitflit has none. That leaves the `ancestryhp` override and the swapped boost and flaw. |

Each heritage's `system.ancestry` points at the Mitflit ancestry, by name, slug and uuid.

## The first ancestry feats

At level 1 a player chooses one of these four. Each has the `mitflit` trait in place of the ysoki's `ratfolk`.

| Feat | From | What it gives | Changed |
| --- | --- | --- | --- |
| **Ancestral Skills** | SF2E's standard feat | Trained in Crafting and Stealth, and the Additional Lore feat for Mitflit Lore | nothing: the ancestry's setting does it |
| **Tinkering Fingers** | the ysoki's | Trained in Crafting (or another skill). Repair with no toolkit at no penalty, and +1 circumstance to Repair with one. | the trait only |
| **Kin by the Water** | the ysoki's Extended Family | Trained in Diplomacy (or another skill). +1 circumstance to Make an Impression on, or make a Request of, another mitflit. | the name, the trait, and *another ysoki* read as *another mitflit* in its text (it has no rules to change) |
| **Pick On Someone My Size** | the ysoki's | Trained in Intimidation, or Intimidating Glare if already trained. +1 circumstance to Demoralize a larger creature that attacked an ally since your last turn began. | the trait only |

**Later.** Climbing Specialist comes at level 5. The next ancestry feat is chosen at level 5, so before Book One's
level-5 mark a short list of level-5 feats is reskinned the same way, from the ysoki's, and ruled by me.

## The catalogue entry

The same shape as the other 51 entries (`data/campaign/ancestry-catalogue.json`):

- `id` mitflit, `name` Mitflit, `hp` 6, `size` sm, `speed` 25
- `boosts`: dex; int; one free (str, dex, con, int, wis or cha), written as the other entries write a free choice
- `flaws`: str
- `languages`: common, minkaian; `additionalLanguages`: 1
- `traits`: humanoid, mitflit; `rarity`: uncommon; `vision`: darkvision
- `description`: the text below
- `terrestrial`: true (the question below)

**The description the terminal shows** (◇ a draft, for the Plot Agent to sign off, since a player reads it):

> Mitflits are a small, blue-skinned people of Kortos and the hills round Kurose. In the hill villages they keep the
> pumps working and the water moving, and on the coast people still leave something out for them. In the city they
> are served last and spoken of worse. Few have ever worn a uniform. Those who do are watched, by everybody.

**`terrestrial`: the one question for her.** The tag says whether a people is one of Golarion's own, and so skips the
terminal's sub-flow for aliens in disguise (Page 6a). Her rule of 26 September, as the catalogue's
own note records it, is that a people that is not a PF2E ancestry is an alien one. Mitflits are no ancestry in PF2E, but they are Golarion's own people there (as creatures), and in
this story the city knows them and treats them as vermin. A mitflit recruit does not hide, and is not offered a
disguise (D182). ◇ My recommendation is `true`, as the one stated exception to her rule. If she agrees,
`test/tier1-induction-ancestry.test.mjs`, which holds the PF2E list, names mitflit as that exception.

## For the build (step 2)

- **The trait.** `mitflit` is new to sf2e. The module registers it, with its label, in the trait lists the Ancestry,
  Heritage and Feat items use, in its setup hook. The builder checks that sf2e keeps the trait on all three items.
- **The items.** An Ancestry, four Heritages and three Feats, each copied from the sf2e item named above. Each one
  keeps its rules and its publication, with its name, slug, trait and text changed as above. Its id comes from
  `deriveFoundryId`. Ancestral Skills and Climbing Specialist are sf2e's own, used as they are.
- **What a player reads.** No public text on any of these items says gremlin, goblin, maker, ship, marker or Gen Two.
- **Tests, with the build.**
  - The ancestry and its items carry no `fey`, `gremlin` or `tech` trait, and no weakness or resistance (the
    ruling, as `test/npc-mitflit.test.mjs` holds it for people).
  - The catalogue entry matches the item.
  - The public text holds none of the words above.
  - The `terrestrial` exception, once she has answered.
- **Evangeline's sheet, in passing.** The ruling put her Minkaian in the free text because sf2e was thought to have
  no such language. sf2e 1.4.1 does have `minkaian`, among its rare languages. It is the NPC Agent's to move it into
  her languages, if the NPC sheet accepts it. I will correct the ruling's line in `design/npc-agent.md` through the
  Boss.

## Who decides what

| What | Who |
| --- | --- |
| The numbers, heritages and feats above, and their balance | the Rules Agent (this design) |
| The heritages' names and flavour lines, the terminal's description, and whether mitflits keep a tongue of their own (none is in the ledger, so none is given) | the Plot Agent |
| `terrestrial` | Ingram, through the Boss |
| The build, the trait registration and the tests | whoever the Boss assigns, with the auto-sync paused |

## Where it comes from

- **sf2e 1.4.1's packs**, read with `tools/pack-extractor`:
  - the Ysoki and Goblin ancestries, and their standard-feat settings;
  - the heritages Akitonian, Tunnel, Shipborn and Fierce Ysoki;
  - the feats Tinkering Fingers, Extended Family, Pick On Someone My Size, Ancestral Skills, Climbing Specialist,
    Quick Squeeze and Quick Repair;
  - `minkaian` in `sf2e.mjs`'s rare languages.
- **The catalogue's 51 entries,** for Paizo's Small, 6-Hit-Point peoples with darkvision: the goblin and the bantrid.
- **The story:** `node tools/plot.mjs brief mitflit`, read whole (D02 to D182, and the secrets it lists). The public
  picture above comes only from the facts the city has: the coast's custom, the hill villages, served last, the rude
  saying.
- **The ruling:** `design/npc-agent.md`, Mitflits (25 November).
