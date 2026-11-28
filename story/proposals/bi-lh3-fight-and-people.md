# bi-lh3: the drain's fights and people, and the fitter on the wall

*By the Paizo Rules and Mechanics Agent, 28 November 2026, at the Boss's word, for the Plot Agent's edition. It adds
to the two cards that aa67953c began in `DEPTH.md`. ◇ marks a choice for the Plot Agent to keep, change or cut.*

## What was read

- `story/DEPTH.md`: Flood Tunnel Clearance whole (from line 5820), with its card as it stands; Slack Water whole
  (6135), with its card; every line that names Whistle Sanza or Nib (The people of Book One, Faces in the crowd, The
  Night Off, the tug yard, The cells); the gallery entries of Dame Ottoline Marsh and Evangeline Bright.
- `node tools/plot.mjs brief` for sanza, nib, marsh and evangeline, each read whole.
- The packs: the giant centipede, in sf2e's Tales from the Vast bestiary: level −1, animal, Medium, darkvision,
  a climb Speed of 30 feet, Stealth +6, venom.
- The sheets: `data/npcs/evangeline.json` (Perception +25) and `data/npcs/seasick-knight.json` (the knight's).
- The rules: GM Core pg. 52 to 54 (DCs; a Lore's DC); pg. 76 (the budget for six); pg. 93 (deep water); Player
  Core pg. 415 (difficult terrain).

## The rules point: a Lore at 13 against a standard 15

**Right, by GM Core, and a DC for each skill is the rule.** GM Core sets the DC for the task, then adjusts it for
the skill a character uses. Its own example (pg. 52, Adjusting Difficulty) gives one task a standard DC, makes it
very hard for a skill that fits badly, and easy or very easy for a character with an applicable Lore. On Recall
Knowledge it says the same: the applicable Lore "usually has an easy or very easy DC" (pg. 54). Rule · Kurose's own
Lore says so for this adventure. So *Medicine, standard (15), or Hospital Lore, easy (13)* is one check with two DCs,
and `explore.mjs` should take a DC for each skill, as the Boss has asked the Stagecraft Agent.

## A Clock is a line of the Fight, not a piece

The card has no Clock piece. `SCENE-MECHANICS.md`'s Fight row puts the Clock among a fight's lines ("Clock: what
changes each round"), and `card.mjs` would call a Clock piece an error ("not one of the card's pieces"). So the tide is
the **Clock** line of Fight · The nest, below, and the card's head ("a fight with a clock") holds.

## B1.C1.E1.S11 · Flood Tunnel Clearance: pieces for its card, before the Place piece

```md
- **Knows · Natural history.** Whoever sat in natural history this afternoon knows, with no roll, that these
  animals come at warmth and run from a hard light.
- **Knows · The machine shop.** Whoever was in the machine shop can read the old panel, with no roll.
- **Knows · The range.** Whoever was on the range knows what a shot does in a brick pipe, and can say so before a
  freelance finds out.
- **Fight · The sleepers, if it comes to that.** Whistle Sanza, level 1; Nib, level 0 ◇. A first fight before the
  room fills, if the six want one.
  - **Ground.** The sluice: the stack of crates, the lamp turned low, the water at the knee (difficult terrain).
  - **Tactics.** Sanza swings his club at whoever is nearest; Nib keeps a uniform off him with the boat-hook's reach.
  - **Breaks.** They run for the outfall the moment they are losing: when either is below half his Hit Points, or
    the other is down ◇.
  - **Wins.** Arrested, let go, or run off.
  - **Net.** Anybody who would go down drops out of it alive (Rule · No death without the player's choice).
- **Fight · The nest.** Six giant centipedes, level −1 (SF2E's compendium, Tales from the Vast). The fight starts
  when the machinery wakes them, between the six and the freelances: when somebody works the sluice, or the water
  rises.
  - **Ground.** The sluice and the nest, on her grid map: brick, the old machinery, the crates jamming the sluice, the
    lamp, the panel by the ladder. The water is at the knee: difficult terrain (Player Core pg. 415) for everybody
    without a climb or swim Speed ◇. The centipedes climb (30 feet), so the walls and the machinery are theirs.
  - **Clock.** The tide makes a step every three rounds ◇. From the start of round 4 the water is at the thigh:
    greater difficult terrain for a Small creature (Nib, a mitflit recruit), difficult for the rest. At the start of
    round 7 it is at the waist and the room is lost: everybody gets out by the ladder or the outfall, soaked, and the
    crates are left (the sluice never opens). Once the sluice is open the water falls a step a round, and at the
    ankle the floor is plain.
  - **Lever.** The old panel. Whoever was in the machine shop opens the sluice with three actions in one turn, with
    no roll (Knows · The machine shop), if no centipede is next to them when they begin: the three breaths somebody
    must keep the centipedes off for. Anybody else may try the same three actions with Crafting or Thievery, hard
    (17): a failure costs the turn, and a critical failure jams the wheel until the next round.
  - **Lever.** A hard light. A lamp turned full and held on one centipede (an Interact, each turn) sends it away from
    the light on its next turn, and it does not bite while the light is on it ◇. Whoever sat in natural history
    knows it (Knows · Natural history). One light holds one centipede.
  - **Lever.** The pipe. A ranged attack that misses in the brick pipe comes back: the GM rolls it once more, against
    the nearest other creature in its line, friend or foe ◇ (Knows · The range).
  - **Tactics.** They come at warmth: each goes for the nearest living body. They are animals, and the water is
    nothing to them.
  - **Breaks.** A centipede with a hard light on it gives ground; one below half its Hit Points goes up the wall
    into the machinery, and stays there ◇.
  - **Wins.** The sluice opens and the room drains; or the nest is driven back into the machinery; or every
    centipede is down. Every freelance brought up the ladder is the hero point.
  - **Talk.** The freelances, already in the room when the nest wakes, take the six for smugglers. Dame Ottoline as
    a friend: one sentence turns them, with no roll. Indifferent: one sentence, and a Request with Diplomacy against
    her Will DC; a Hiring-Hall Runner's sentence counts as a friend's. Unfriendly: she wants their papers at sword's
    point first; shown them, she hears a Request. A good speech passes without a roll (Rule · Good RP is the roll).
    Turned, the company fights the centipedes beside the six.
  - **Net.** Anybody who would go down drops out of it alive (Rule · No death without the player's choice), and the
    knight leaves alive even if she is carried. If it goes wrong, the six can go back up the ladder and leave the
    room to the freelances, who get out by the outfall with the crates; or hold on until the water reaches the
    waist.
  - **Leaves.** The crates, with the lorry's stamp; the stores slip; the grey paste in one crate.
- **Person · Whistle Sanza and Nib, of the Salt Dogs.** They want to sit on the load until the tide goes out, and
  not to fight six uniforms.
  - **Opens.** Woken, they offer a share to forget it. Refused, they try for the outfall. Cornered, they fight, and
    run the moment they are losing (Fight · The sleepers).
  - **Asked.** Who the load is for: Sanza keeps it to himself, because it is worth more to him than a night in a
    cell, and in Chapter Four it is his price (The cells). Nib gives his name and nothing else.
  - **Tell.** Sanza whistles through his tusks when he is thinking of hitting somebody.
  - **Force.** Arrested, they go quietly if both are held, and Nib asks for his boat-hook back.
- **Person · Dame Ottoline Marsh.** With her company, she wants to find out what the three is for, as the ward
  association paid them to.
  - **Opens.** She takes the six for smugglers, with her blood up, and is turned as the fight's Talk says. If the six
    bring every one of the company up the ladder, its captain hands them the ward association's purse.
  - **Asked.** What she is doing down here: the ward association paid the company to find out what the three is for.
  - **Force.** A blade or a shot at her company makes it a fight with the freelances, which is a bad fight in a
    flooding room (the fight's Net).
```

**Why it is built this way:**

- **The threat is worked out by the check:** six centipedes, level −1 against level 1, at 20 XP each, make 120 XP,
  **moderate** for six (GM Core pg. 76), and Foundry's window says the same. The sleepers come to 70 XP, low.
- **The fight follows the scene** in every lever: the three breaths, the hard light, the pipe and the knight's one
  sentence each need a different recruit, as Room to show off says. Its Net and Wins are the scene's own Ways it can
  go.
- **The tide** steps every three rounds, so the room is lost at round 7 if nobody opens the sluice. That is long
  enough for six to try every lever, and short enough to feel. "Floods to the waist" is the scene's own end. The
  thigh step uses GM Core's deep water (pg. 93) only for Small creatures; nobody has to Swim before the room is lost.
- **The hard light and the pipe** are the story's facts made into rules ◇: SF2E has no rule for either. Each is
  one sentence, and the Plot Agent may want the light harder or softer.
- **The freelances are not foes.** The fight with them is the bad way it can go, and is left to the Net, not
  statted. If the Plot Agent wants that fight playable, the company needs statblocks (NPC Core's, level 2 or 3), and
  it is extreme for six.
- **Levels for the NPC Agent:** Whistle Sanza level 1, an orc with a club; Nib level 0, a goblin with a boat-hook ◇.
  Sanza fights one recruit in The Night Off and comes back with a new trick in Book Two, so a level above the six's is
  too much here and right later.

## For the gallery (B1/the-gallery), so that the Person pieces and the nest are judged

```md
**Person · Whistle Sanza.** The Salt Dogs' collector, an orc who whistles through his tusks when he is thinking of
hitting somebody (card `sanza`). Dry Jiro pays him to be frightening, so that he never has to be. Starts
indifferent.

- **Wins.** Money rather than a fight; being let go; a debt honoured.
- **Loses.** Being shown up in front of the Salt Dogs ◇.
- **Each step.** Friendly: let go, he owes the six one answer, and looks at them first (The Night Off). Indifferent:
  a collector, who would always rather have the money than the fight. Unfriendly or worse: the Salt Dogs hear about
  the number nine his way.
- **Known by.** Society, standard (15), or Kurose Lore, easy (13), at the six's level: the Salt Dogs' collector. A
  Tug-Yard Hand knows him by sight, with no roll, and he knows them.
- **Level.** 1, for a fight and for talk ◇.
- **Statblock.** Wanted: asked of the NPC Agent (an orc with a club, level 1).

**Person · Nib.** A goblin of fifteen with a boat-hook, a Salt Dog, and Auntie Chalk's nephew, though at the Day
Board she will swear she has never seen him (card `nib`). Dry Jiro is teaching him the tide tables. Starts
indifferent.

- **Wins.** Being let go; his boat-hook given back, which he wants more than being let go.
- **Loses.** His boat-hook kept.
- **Each step.** Friendly: at the tug yard he throws down his boat-hook rather than fight a recruit who let him go.
  Indifferent: he does what Sanza does. Unfriendly or worse: he fights beside the Dogs at the yard ◇.
- **Known by.** Society, hard (17), or Kurose Lore, standard (15): a tug-yard boy of the Salt Dogs.
- **Level.** 0, for a fight ◇.
- **Statblock.** Wanted: asked of the NPC Agent (a goblin with a boat-hook, level 0).

**Foe · Giant centipede.** Level −1, an animal, with a climb Speed and darkvision. They come at warmth, and run
from a hard light. **Statblock.** SF2E's compendium: giant centipede (Tales from the Vast).
```

## B1.C1.E2.S3 · Slack Water: one piece for its card, before the Place piece

```md
- **Person · Evangeline Bright.** Walking the wall with her gauge, she wants the mooring rings certified, and to be
  asked.
  - **Asked.** Off the record, how to get past Vetch's inspection: she tells them exactly where his thumbnail will
    go, and that they owe her nothing, which she makes quite clear. About the sheen, the crate or the survey marks:
    they are not on her sheet, which is true, and what she knows of them she keeps to herself ◇.
  - **Tell.** Nothing that shows: her face tells nobody anything.
```

- **Why she keeps it to herself:** she holds the Sap's secret (S-sap) and the Rock's (she sees the ship's metal, as a
  mitflit would). Her voice "wants: to be asked", and would rather not let her face tell anybody anything. So the
  thumbnail is given freely and truly, and the rest is not hers to give: not a lie, a thing kept back, as C103 asks.
- **Her Perception stays off `DEPTH.md`** (rule 8): the wall's Notice line names her, and her statblock holds the
  number. **For the Book Agent's `notice:` line:** her Perception is +25 on `data/npcs/evangeline.json`, so DC 35.
  Nobody slips off the job unseen while she is on the wall, which is right for her.

## For the Book Agent, the numbers the page's lines need

- **The nest's `hidden:` line** in the sluice: the giant centipede's Stealth DC is 16 (+6, from the packs).
- **The sleepers' `notice:` line:** each one's Perception DC from their statblocks when the NPC Agent has made them,
  less 4 while asleep (unconscious, Player Core pg. 440).
- **Dame Ottoline's Request** in the fight's Talk: her Will DC is on `data/npcs/seasick-knight.json`.

## The check on these drafts

Run with the gallery entries above in the gallery, both cards come to no error and no R1 warning. The only open
tasks are Sanza's and Nib's statblocks (the NPC Agent's). The scenes' place and picture are judged as they already
are.
