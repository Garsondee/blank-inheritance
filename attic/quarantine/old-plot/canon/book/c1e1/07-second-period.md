---
id: c1e1-second-period
title: Second Period
shape: choice, montage
minutes: 15
where: The school block and the Butts, the period after the stores.
when: Day 1, early afternoon
backdrop: episode-c1e1--school-second-period
sound: episode-c1e1--school-second-period
cast: naturalist, brack, range-officer
status: drafted
---

The point: Their first free period: each player picks natural history, Hulda Brack's workshop induction or the small-arms range, and whatever they pick pays off in the drains tonight.

## Because
- if watched-brack: Whoever watched Hulda Brack at Assembly walks into her workshop and gets a nod: "You. Front row. You looked at me like I was the only one up there who'd ever fixed anything. Good. Stand there."
- if got-nobus-extra: Brack spots Nobu's extra on whoever has it, turns it over, and grunts: "Chandler's. Better than ours." She hands it back.

## Open

> The timetable has nothing against second period but two words: own choice. Down the corridor, a door is propped open on a room that smells of seawater and preserving jars, and from the far end somebody is already shouting about fingers. Across the yard, a long roofed range is popping with small-arms fire.

### Then say
- Second period is yours. You can go to natural history, the room full of jars; the workshop induction, where someone is shouting about fingers; or the small-arms range across the yard.
- Pick one each. You can split up.

## Levers

### Choice · Where do you go?
ask: Second period is yours. Where does your character go?
each: yes
- Natural history | A room full of jars and a teacher glad of company. | They learn what lives in the city's drains. A success in the room pays off tonight: they will know giant centipedes on sight. [+room-natural-history]
- The workshop | Hulda Brack's machine shop, and a safety talk. | They learn safe hands, tools and how a control panel works. A success in the room pays off tonight: +2 on the drain chamber's panels. [+room-workshop]
- The range | The Butts: fire your new weapon for the first time. | They fire their own weapon properly for the first time. A success at the range pays off tonight: +1 on their first ranged Strike. [+room-range]

### Look · What lives down there
only if: room-natural-history
who: naturalist
check: Nature, Medicine or Survival DC 13
gets: The creatures in the drains, before they meet them.
The teacher hands round the jars. If anyone engages, offer the check.
crit: As success, and they know a centipede's nerve is its weak spot: a show of force sends one running. [+took-natural-history]
success: They learn about giant centipedes: they climb, they nest, and their bite is venomous. Tonight they have already made the Recall Knowledge check. [+took-natural-history]
fail: They knock a jar over, and tidying up takes the rest of the period.
critfail: They break a jar and stay late to help clean up; they go into tonight's job Fatigued.

### Do · The workshop induction
only if: room-workshop
who: brack
check: Crafting, Athletics, Medicine or Intimidation DC 15
gets: Safe hands, how a control panel thinks, and Brack's eye.
Brack runs the safety induction herself. Admitting you are useless with your hands gets more of her attention, not less; it is the people who say they are handy she watches.
crit: As success, and she says their name out loud in front of everyone, and means it well. [brack +1] [+took-workshop]
success: They can work safely on her floor, and she shows them how a control panel thinks: +2 circumstance on panel work tonight. [+took-workshop]
fail: She stops them with one hand and a word. They sweep while the others work.
critfail: They do something that would have cost a finger. She stops the whole floor and keeps them past the bell; they go into tonight's job Fatigued.

### Do · Range qualification
only if: room-range
who: range-officer
check: Perception, Crafting or Athletics DC 15
gets: A qualification on their own weapon.
At the Butts, the range officer runs them through their weapons. If anyone fires, offer the check.
crit: They qualify, and the range officer remembers their name: +1 circumstance on their first ranged Strike tonight. [range-officer +1] [+took-range]
success: They qualify: +1 circumstance on their first ranged Strike tonight. [+took-range]
fail: They don't qualify today, but nothing is lost, and they can come back.
critfail: They breach range drill, and stay to strip and clean every rifle on the rack, and go into tonight's job Fatigued.

### Talk · The unlabelled jar
who: naturalist
gets: The teacher's delight, and nothing else.
If anyone asks about the one jar with no label: "I don't know. I've had it thirty years. Isn't that wonderful?" It is just a jar: not a clue, and it never will be.

### Do · Pass at the gate
gets: The way into the city.
The bell goes. Give them thirty seconds to compare notes; then they collect a pass at the Candidate Gate and take the train into the city with the docket.

## People

### The natural history teacher {#naturalist}
here: Among the jars, delighted anyone has come.
wants: Anyone, at all, to be interested.
opens: "Ask me something. Anything. I've four minutes and nobody ever asks me anything."

### Hulda Brack {#brack}
here: On her shop floor, taking the safety induction herself.
wants: Everyone leaving her workshop with the same number of fingers they came in with.
opens: "Hands where I can see them. Both. That's it. Now: who here thinks they're handy?"

### The range officer {#range-officer}
here: On the line at the Butts.
wants: Nobody shot, and every round accounted for.
opens: "The line is hot. Breathe out, then squeeze. No. Out."

## If they
- skip the period: Nothing happens, and nothing pays off tonight.
- go to two rooms: Each player gets one room; there is only time for one before the bell.

## Landings

### Everyone found their room {#rooms}
looks like: Each player went somewhere and did something there.
becomes: Section Nine leaves for the city with the docket, carrying what each room taught them.
told: Second period was your own choice: natural history, Hulda Brack's workshop, or the range. Then you collected a pass at the gate and took the train into the city with Vetch's docket.

### Someone left Fatigued {#fatigued}
looks like: A critical failure in a room kept someone late.
becomes: Whoever it was goes into tonight's job Fatigued.
told: Second period was your own choice. One of you stayed late to make amends, and caught the last train into the city.

## Objectives

- Tick c1e1-the-docket/second-period @pass-at-the-gate: when second period is over and they pass the gate.

## Notes

What each room pays tonight needs a success in that room, and the Book applies it in the drains with the names of whoever earned it. Not rolling is free, and earns nothing tonight.
