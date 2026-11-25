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
  reads. That covers the things passing a mitflit by on foot, as they pass the fitter (part 13 of the rewrite;
  DEPTH.md carries it, since the table of facts was retired on 25 November), the marker in full, the makers, the ship and the Gen Two machines. It is the GM's and the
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
| `languages` | `common`, with Minkaian in the free text (`languages.custom`) | the hill villages round Kurose are Minkai's. sf2e's own list has no Minkaian: its languages are `common` and its own set (`sf2e.mjs`, line 10442), and `minkaian` is only in pf2e's set, which the labels in `lang/en.json` also carry. The build looks at a character sheet to see that it is shown. |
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

**Mitflit Lore** (a note for the GM, the Plot Agent's) is the lore of mitflit customs, crafts and the hill villages
as they are now. It never reaches where mitflits came from, because they do not know it themselves (D06). A Recall
Knowledge with it answers as a hill villager would, never as a historian.

## The four heritages

Each is a ysoki heritage of Starfinder Player Core or Galactic Ancestries, reskinned. The rules are copied whole,
except where a change is named. The names and the flavour lines are signed off by the Plot Agent (25 November).

| Heritage | From | What it gives |
| --- | --- | --- |
| **Hill mitflit.** From the hill villages, where mitflits keep the pumps going. | Akitonian Ysoki | Trained in Crafting, and Crafting can be used in place of Thievery to Disable a Device. If already trained in Crafting, the Quick Repair feat instead. The rules are unchanged. |
| **Drain mitflit.** Grew up in the storm drains and culverts under the old town, where nobody looks. | Tunnel Ysoki | The Quick Squeeze feat, even untrained in Acrobatics. Tight spaces that do not need a Squeeze are not difficult terrain. The rules are unchanged. |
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
- `languages`: common, with Minkaian in the free text; `additionalLanguages`: 1. No entry in the catalogue has a
  free-text language yet, so the build adds one field for it (`languagesCustom`, say) and carries it through to the
  sheet's `languages.custom`. The build's tests hold that it gets there.
- `traits`: humanoid, mitflit; `rarity`: uncommon; `vision`: darkvision
- `description`: the text below
- `terrestrial`: true (the question below)

**The description the terminal shows** (signed off by the Plot Agent, 25 November; all of it is public, from Part One,
section 4, and the Errand):

> Mitflits are a small, blue-skinned people of Kortos and the hills round Kurose, clever with their hands and quick
> to anger. Most of Golarion calls them goblins. In the hill villages they keep the pumps working and the water
> moving, and on the coast people still leave something out for them. In the city they are served last and spoken of
> worse. Few have ever worn a uniform. Those who do are watched, by everybody.

The word goblin appears there once, as what the world calls them. That is what the story says, and the Plot Agent
checked it against the plot. The ruling keeps goblin and gremlin off a mitflit's sheet as a label. It does not stop
a sentence that says what other people call them.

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
- **What a player reads.** No public text on any of these items says gremlin, maker, ship, marker or Gen Two. Goblin
  appears only in the description's one sentence above, and nowhere else.
- **Tests, with the build.**
  - The ancestry and its items carry no `fey`, `gremlin` or `tech` trait, and no weakness or resistance (the
    ruling, as `test/npc-mitflit.test.mjs` holds it for people).
  - The catalogue entry matches the item.
  - The public text holds none of the words above, and goblin only in that one sentence.
  - The `terrestrial` exception, once she has answered.
- **Minkaian, and other tongues sf2e lacks,** go in the free text, as Evangeline's does (`design/npc-agent.md`, as
  the NPC Agent corrected it, 144bb128). An earlier draft of this design said sf2e has `minkaian`. That was wrong:
  it is pf2e's, read from the wrong list.

## Cold iron (C116, card bi-a67.75, 25 November)

Her words, 25 November: "Mitflits don't get effected by cold iron the way other fey do. What we should do though is
show Mitflits reacting to it at first." The fear is "all in their heads", and the mitflits who know it still treat
cold iron "with something bordering fear or at least respect".

**What Paizo has, looked up.**

| Who | Traits | Cold iron | Source |
| --- | --- | --- | --- |
| Mitflit | fey, gremlin | weakness 2 | Pathfinder Monster Core (pf2e's packs, in the local Foundry) |
| Mitflit (PFS 1-02), Mitflit Sneak | fey, gremlin | weakness 2 | Pathfinder Society Scenario #1-02 |
| Prank Workshop Mitflit | fey, gremlin | weakness 2 | Pathfinder Kingmaker |
| Boss Skrawng | fey, gremlin | weakness 3 | Pathfinder #163, Ruins of Gauntlight |
| Mitflit Vermin Cavalry | fey, gremlin, troop | weakness 4 | Pathfinder Battlecry! |
| (no mitflit at all) | | | sf2e 1.4.1's packs, and the SRD mirror (`reference/srd/`) |

- In sf2e, cold iron weakness comes with the fey trait: GM Core gives every fey low-light vision and cold iron
  weakness (pg. 130, its trait abilities), and sf2e's own gremlins carry it (Botnib 2, Clangit 1, both Alien Core).
- sf2e's equipment pack sells nothing made of cold iron. It appears only as a damage material (the spell Impaling
  Spike, the orc feat Alloyed Attacks). So cold iron on the Rock is a thing of the old world: a horseshoe, a nail, a
  grandmother's knife. It is a prop, never a priced weapon.
- Paizo already has a fey people a player can choose with no weakness at all: sf2e's Moyishuu (fey and humanoid,
  Galactic Ancestries). So "no weakness" is Paizo's own practice for a player's people, not an exception of ours.

**The ruling.**

- **No mitflit takes cold iron weakness,** neither a person's sheet nor the player ancestry. This was already ruled
  and is under test (`design/npc-agent.md`, Mitflits; `test/npc-mitflit.test.mjs`). Her words confirm it.
- **The fear is roleplay only, with no rule attached.** A mitflit who still believes flinches, steps back, won't
  touch it bare-handed, and goes quiet near it. One who knows better still handles it with tongs or a glove, and
  doesn't joke about it. There is no condition (not frightened), no penalty and no bonus to anybody.
  - Why no mechanical edge, even a light one. A rule here would be a weakness by another name, and the reveal that
    it does not hurt only lands if nothing on the sheet changes. It would also hand the six a cheap lever against a
    people the city already treats like vermin.
  - If a player finds a use for a mitflit's fear (a nail held up to get a frightened mitflit to talk), it is the
    ordinary rules: Intimidation, and Rule · Good RP is the roll (D143) for doing it well. It is never a special bonus.
- **A player's own mitflit.** The player decides how their character takes cold iron. The GM never imposes it. The
  ancestry's text says nothing about cold iron (it would point past what a player can know).
- **Evangeline,** ◇ for the NPC Agent and the Plot Agent: a private-note line, "never touches cold iron bare-handed;
  keeps tongs on the crate", is all her sheet would need, if the Plot Agent wants it. Her numbers do not change.

**Do her words and the no-fey ruling disagree?** Not at the table. "The way other fey do" is how the world sees
mitflits, and her own sentence says the burning is not real for them. The sheets agree with that: the cold iron
doesn't bite because they aren't fey in body. In sf2e, the effects that key on the fey trait are few, and each one
reads the same way under the ruling:
- Summon Fey and Primal Call cannot call a mitflit;
- Bloomguard (kalo) gives no defence against a mitflit's doings;
- Mother Tongue (moyishuu) gives no Diplomacy opening with a mitflit;
- Foul Fragrance (gnarefuroid) cannot choose fey to catch a mitflit, though it can choose the mitflit ancestry trait,
  as with any people.

Each of these reads "they aren't really fey", which is her point. The one place it shows is Recall Knowledge. GM
Core's table identifies fey with Nature and humanoids with Society (pg. 54). So a mitflit is identified with Society.
The GM may also allow Nature at a hard DC, which brings back the hill-country folklore: the fey story and the fear of
iron, the world's belief rather than the truth. That is GM Core's own leeway, and it plays her misconception at the
table. ◇ No question for her is needed. If the Boss wants it confirmed, the one question is: are mitflits fey in
body, or only in what Golarion believes? Her "all in their heads" already answers it.

**The sheets.** In `data/npcs/`, only `evangeline.json` is a mitflit (`ancestry: "Mitflit"`). She already carries no
fey or gremlin trait and no weakness, so the ruling needs no change to her sheet. A private note is optional, as
above. `chalk.json` (Auntie Chalk) is a goblin, a different people in this story (her card), and is untouched.
Nothing else in `data/npcs/` names a mitflit.

## Who decides what

| What | Who |
| --- | --- |
| The numbers, heritages and feats above, and their balance | the Rules Agent (this design) |
| The heritages' names and flavour lines, the terminal's description, the GM note on Mitflit Lore, and their tongue (none of their own: they speak the tongues of where they live) | the Plot Agent, signed off on 25 November |
| `terrestrial` | Ingram, through the Boss |
| The build, the trait registration and the tests | whoever the Boss assigns, with the auto-sync paused |

## Where it comes from

- **sf2e 1.4.1's packs**, read with `tools/pack-extractor`:
  - the Ysoki and Goblin ancestries, and their standard-feat settings;
  - the heritages Akitonian, Tunnel, Shipborn and Fierce Ysoki;
  - the feats Tinkering Fingers, Extended Family, Pick On Someone My Size, Ancestral Skills, Climbing Specialist,
    Quick Squeeze and Quick Repair;
  - sf2e's own language list in `sf2e.mjs` (line 10442), which has no Minkaian.
- **The catalogue's 51 entries,** for Paizo's Small, 6-Hit-Point peoples with darkvision: the goblin and the bantrid.
- **The story:** `node tools/plot.mjs brief mitflit`, read whole (D02 to D182, and the secrets it lists). The public
  picture above comes only from the facts the city has: the coast's custom, the hill villages, served last, the rude
  saying.
- **The ruling:** `design/npc-agent.md`, Mitflits (25 November).
