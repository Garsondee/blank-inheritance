---
id: c1e1-flood-tunnel
title: Flood Tunnel Clearance
shape: job, fight, choice
minutes: 50
where: Down a ladder from the old landing's quay: a disused drainage chamber under the old town.
when: Day 1, twenty-one hundred
backdrop: episode-c1e1--flood-tunnel
sound: episode-c1e1--flood-tunnel
cast: vetch, takamine
status: drafted
---

The point: Waders, a launch across the black harbour and a ladder down. Section Nine powers the drainage line and clears the jam, which turns out to be a stack of smuggled crates; a nest of giant centipedes wakes, and they end the fight their way. At the top of the ladder Vetch is holding what they handed in, countersigned by someone nobody has heard of.

## Because
- if took-workshop @power-the-line: Whoever passed Brack's workshop induction gets +2 circumstance on panel work.
- if took-natural-history @the-nest: Whoever learned about them in natural history knows giant centipedes on sight: they have already made the Recall Knowledge check. If they got a critical success in class, a show of force sends one running.
- if took-range @the-nest: Whoever qualified at the range gets +1 circumstance on their first ranged Strike.
- if late-to-stores @clear-the-jam: Whoever was kept back by Ota has no handlamp, and works by the others' light.
- if came-by-ferry @clear-the-jam: The ferry arrivals know this stamp: it was on the three crates the tug tipped off the island's point at first light.
- if came-by-lorry @clear-the-jam: The lorry riders watched crates with this exact stamp waved through a police checkpoint on a Directorate slip.
- if got-nobus-extra @clear-the-jam: It is the same stamp as the one under the paint of Nobu's extra.
- if refused-drains @the-hearing: Whoever refused the order is in the Deputy Director's office. Cut between the office and the drains.
- if filed-quietly @the-top: Vetch is holding their paper for the vial, countersigned in green ink over Medical's stamp: Rand, Medical. He genuinely wants to know.
- if filed-loudly @the-top: Vetch is holding their requisition, countersigned "Rand, Medical". He has had a whole supper of the hall laughing at him, and he is very, very calm.
- if came-back-empty @the-top: Vetch has the empty docket, and across the back of it, in green ink over Medical's stamp: "Received, one (1). Rand, Medical." He is not laughing.

## Open

> The night lockup is a counter, a single bulb and a clerk who has already issued everything worth having. There are six pairs of waders, every one the wrong size, and one chit to sign. At the door, Taka catches your eye: "Told you. Waders."
>
> At Dock C, Vetch ticks something on his clipboard. "Power to the drainage line. Clear the compactor feed. Report to me when it runs. The launch will take you over. I'll be at the top."
>
> The launch is cold and loud and smells of oil. Behind you are the island's lights, and Hangar Two's doors standing open under floodlights, with a Frame inside on its gantry. Ahead, the old town is dark down at the waterline. The crew don't talk. It's ten minutes across black water.

Ask each player what their character does with the ten minutes on the launch. Then read the hatch and the climb down:

> The smell reaches you before the light does: standing water that hasn't moved in a long time, and under it something sweeter.
>
> The ladder puts you on a raised platform with a bank of panels, half their lights dead. Below, a wide floor slopes under black water to a grate the size of a cart wheel, glowing faint amber. Conveyor walkways run along both walls.

### Then say
- The job is in two places: the panels up here, to power the line, and the jam down in the compactor feed, on the flooded floor. Or someone can wait at the ladder.
- Look around first if you want. Nobody is hurrying you yet.

## Levers

### Choice · Where do you work?
ask: The job is in two places. Where does your character work?
each: yes
- The panels | Power the line from the platform, out of the water. | They work up on the platform, where the workshop's +2 applies, and when the nest wakes they are above it.
- The feed | Down on the flooded floor, clearing the jam. | They work at the jam in dim light and standing water. When the nest wakes they are standing in it. [+in-the-water]
- The ladder | Wait at the ladder and watch. | They can come down any time. The job doesn't wait for them.

### Look · Read the water
check: Nature, Survival or Perception DC 15, blind
gets: A warning about what is asleep under the grate.
If anyone studies the water before touching anything, roll it for them in secret.
crit: There is a nest under the grate, several creatures, all still asleep. Starting the machinery will wake them, so the section can get into position first.
success: Something large lives under that water, more than one of it, and it's asleep.
fail: It is just black water, and they can't read anything in it.
critfail: They're sure the water is empty.

### Do · Power the line {#power-the-line}
check: Crafting or Computers DC 15
gets: The first half of the job, worked alongside the jam.
crit: It comes up cleanly on the first try, and the others notice.
success: The line comes up.
fail: It comes up with a bang that carries through the drains. The nest wakes now, before anyone's in position.
critfail: As failure, with a shower of sparks: whoever was working it is off-guard in the first round.

### Do · Clear the jam {#clear-the-jam}
check: Athletics or Crafting DC 15
gets: The second half of the job, and what the jam really is.
The feed is packed solid with whatever the old town puts down its drains, pressed into something with a grain to it. It comes apart if you work it in the right place: it is a stack of wooden crates, stamped OLD LANDING. If they open one: rice wine, cigarettes with no tax stamp, tins of lamp oil and a bundle of blank customs forms already stamped, all in straw, with a tally chalked on the lid. Someone is smuggling, and that is all it says.
crit: They clear it cleanly and fast; the machinery starts smoothly, and they get a good look at the crates and the chandlers' stamp before the feed takes them. [+found-the-crates] [thread crates]
success: It clears, crates and all; the stamp is plain on every one. [+found-the-crates] [thread crates]
fail: It clears with a shove and the compactor lurches into motion: its clock on the fight card starts at 1. Splinters with a stamp on them go down the grate. [+found-the-crates]
critfail: As failure, and they get a face full of standing water. Nobody is hurt, and nobody sees what the jam was.

### Fight · The nest wakes {#the-nest}
encounter: c1e1-flood-tunnel
clock: c1e1-compactor-cycle
stakes: Whoever is on the flooded floor when the machinery wakes the nest. If the compactor cycle starts, the feed closes on anyone still in it; the fight is easy on the dice and hard on anyone caught in the wrong place.
gets: The first fight: six giant centipedes up out of the water around the grate.
The machinery wakes the nest. Six giant centipedes come up out of the water around the grate. They are animals: nothing about them points at anything else. Once it is clear how the table means to finish it, ask the players how they end it.
- Kill the nest | Fight until the last one is dead. | A straight fight, until the last centipede is dead.
- Drive them off | Hurt them enough that the rest flee. | Losses and a show of force send the rest down the grate. They will be back, somewhere. [+drove-them-off]
- Use the room | The compactor, the grate or the water. | The machinery does the work: someone at the panels runs the compactor, or floods the grate. Brack will hear about it and approve. [+used-the-room] [brack +1]

### Do · Override the compactor
gets: Someone at the panels can save whoever is in the feed.
If the compactor is closing in, anyone at the north panels can spend their turn overriding it (Crafting or Computers against the same DC as the line). Say plainly who is in danger before anyone acts.

### Talk · The hearing {#the-hearing}
only if: refused-drains
who: takamine
check: Diplomacy, Society or Deception DC 15
gets: Their side heard by the Deputy Director, the same night.
Cut between the office and the drains. "Sit down. Section Officer Vetch says you refused a direct order. Tell me why." He listens to all of it before he says anything.
crit: They are put on report, with his note beside it: "Heard. A fair objection." Anyone who reads their file reads that too, and he remembers their name. [takamine +1] [+takamine-remembers]
success: They are put on report. He thanks them for an honest answer, and tells them plainly that the order stood.
fail: They are put on report, with extra duty at five tomorrow morning scrubbing the drill hall floor, so they start tomorrow Fatigued.
critfail: As failure, and he says he is disappointed. Their next refused order is heard with this one on the table beside it. [takamine -1]

### Do · The top of the ladder {#the-top}
who: vetch
gets: The episode's last surprise, and a question nobody can answer.
They climb out. Vetch is waiting at the top of the ladder with a lamp and a sheet of paper.
- "Which one of you is Rand?"
- If nobody answers: "Medical has no Rand. I asked." He folds the paper very small. "Dismissed."
Whatever they handed in came back countersigned in green ink (the Because on this card says what it was).

### Do · Level two
gets: Their first level, characters and machines together.
Everyone goes up to level 2, their characters and their machines, before the night's rest.

### Do · Where do you spend the night?
departure: episode-c1e1--flood-tunnel
gets: Each player's own night's rest, chosen on The City.
Dismissed. Each of them picks where to spend the night: open The City and let them choose. When you press Go there, The City takes the first group to its rest and the Book opens that haunt's page by itself; closing each night moves the next group on.

## People

### Section Officer Vetch {#vetch}
here: At Dock C, then waiting at the top of the ladder with a lamp.
wants: To find out which of them is Rand.
opens: "Power to the drainage line. Clear the compactor feed. Report to me when it runs."
never: Why Section Nine got the drains.

### Deputy Director Seiichi Takamine {#takamine}
here: In his office, only if someone refused the order.
wants: The whole account before he decides anything.
opens: "Sit down. Section Officer Vetch says you refused a direct order. Tell me why."

## Secrets
- The jam is a stack of smuggled crates someone hid in the drains: the Old Landing chandlers' stamp, the same as on Nobu's off-book kit and the crates the tug dumped at dawn. It is a hint of the criminal side of Kurose and explains nothing yet.
- Nobody called Rand works in Medical. Vetch has asked. He has never heard of Rand, and it frightens him a little: somebody well above him is taking an interest in his section.
- The compactor cycle is optional; the fight works without it.

## If they
- refuse to go down: They are already standing at the hatch with the order given; refusing now is a refused order, heard tonight.
- go for Vetch: Striking him ends in a hearing, not a fight.
- carry a crate out: Vetch confiscates it at the top without looking inside, and it goes into the night lockup; nobody follows it up, and the players never see it again.
- leave someone in the feed: Say plainly that the compactor is closing on them before the next turn.

## Landings

### The line runs {#line-runs}
looks like: The line is powered, the jam is clear, the nest is dealt with, and they climbed out.
becomes: Vetch's report reads "satisfactory", which from him is a medal.
told: Section Nine went down the storm drains under the old town, powered the line, cleared a jam of smuggled crates and fought off a nest of giant centipedes. At the top of the ladder Vetch was waiting with a question: which one of you is Rand?

### The line runs, and it cost them {#cost}
looks like: Someone went down in the fight, or the compactor nearly had someone.
becomes: Whoever was hurt should think hard about the hospital tonight.
told: Section Nine went down the storm drains, powered the line and cleared the jam, but the centipedes made them pay for it. At the top, Vetch asked which one of them was Rand.

### The line never ran {#unfinished}
looks like: They climbed out with the line still dead.
becomes: Vetch writes them up, and the fortnight he gives them tomorrow starts with the drains again. [+drains-unfinished] [vetch -1]
told: Section Nine went down the storm drains and came back up with the line still dead. Vetch wrote it down.

## Stage

- nest-wakes @the-nest: The nest wakes: six centipedes come up around the grate. It fires by itself when you set up the fight.

## Objectives

- Tick c1e1-storm-drains/waders: when they sign for the waders at the night lockup.
- Tick c1e1-storm-drains/wear-them: when they are in the waders, going down the ladder.
- Tick c1e1-storm-drains/dock-c: when they reach Dock C.
- Reveal c1e1-storm-drains/power: when Vetch gives them the job at Dock C.
- Reveal c1e1-storm-drains/feed: when Vetch gives them the job at Dock C.
- Reveal c1e1-storm-drains/report: when Vetch gives them the job at Dock C.
- Tick c1e1-storm-drains/power @power-the-line: when the line has power.
- Tick c1e1-storm-drains/feed @clear-the-jam: when the jam is cleared.
- Tick c1e1-storm-drains/report @the-top: when they report the line running at the top of the ladder.
- Close c1e1-storm-drains @the-top: when the night's work is reported, done or not.

## Threads
- rand: the green ink, if they filed the vial.
- crates: the smuggled crates in the feed.
- docket: lands, one way or the other, at the top of the ladder.

## Notes

This is the episode's real climax, and its only fight. Everything the six chose today lands here, on the cards it changes, with their names: the room they took in second period, the way they came into Kurose, the thing Nobu gave them, the map they copied, the order they refused, the vial they filed.
