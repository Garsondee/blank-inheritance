---
id: c1e1-kit-issue
title: Kit Issue
shape: job, choice
minutes: 20
where: The quartermaster's stores, after first period.
when: Day 1, midday
backdrop: episode-c1e1--kit-issue
sound: episode-c1e1--kit-issue
cast: nobu, vetch
status: drafted
---

The point: Nobu kits them out (uniforms and a hundred and fifty credits of gear each, maybe something extra off the books), Vetch inspects them and finds fault, and hands Section Nine a stores docket for a part that does not exist.

## Because
- if late-to-stores: Whoever was kept back by Ota is last to the counter. The handlamps have gone: "Last one went ten minutes ago. Sorry. Next."
- if in-vetchs-book: Vetch hands the docket to the first name in his book, by name.

## Open

> The stores smell of machine oil and stamped paper. There's no queue, only a scrum at one long counter, and behind it a young man in braces is talking to a candidate, a clipboard and somebody in the back room at once, and finishing all three conversations.
>
> "Section Nine? Good. Tunics first." The uniforms come over the counter in a stack: slate teal-grey, with an orange tab on the collar. "Sizes are approximate. Life is approximate. Next."

### Then say
- You each have a hundred and fifty credits to spend from the stores catalogue. I'll put it on your screens.
- If you want something that isn't on the list, ask Nobu properly.
- Your section officer is coming to inspect you before you go.

## Levers

### Do · A hundred and fifty credits each
who: nobu
tool: equipment-locker
gets: Each player's own kit, chosen from real SF2E gear reflavoured as Directorate issue.
Open the Equipment Locker so everyone sees the catalogue on their own screen, and let them shop. Nobu answers questions about any item in one breath.

### Talk · Ask Nobu for something extra
who: nobu
check: Diplomacy, Deception or Crafting DC 15
gets: Something off the books, if they ask him properly.
It is never automatic: they have to ask for something specific, and ask well.
crit: He stops writing, looks at them properly for the first time, and goes into the back. Everyone in Section Nine gets something extra. [+got-nobus-extra] [nobu +1]
success: "...Fine. Quickly." That player gets something extra: a good knife, a better lamp, a coil of real rope. [+got-nobus-extra]
fail: "You've had your allowance."
critfail: He loudly assumes they're after a second weapon, and won't be worked again today. [nobu -1]

### Look · The stamp under the paint
only if: got-nobus-extra
check: Crafting or Perception DC 15, blind
gets: Where Nobu's extra really came from.
If anyone looks closely at the thing Nobu gave them, roll it for them in secret.
crit: As success, and the stamp names a chandler on the old town's waterfront, with a price pencilled beside it in Nobu's own hand.
success: Under the fresh Directorate paint is a ship's chandler's stamp: OLD LANDING. This did not come out of Directorate stores.
fail: It looks like ordinary issue kit, freshly painted.
critfail: They decide it's old navy surplus, repainted, and tell anyone who asks.

### Do · Personal effects
who: nobu
gets: A moment for each character to say what they brought.
If there's time, Nobu logs personal effects: "Anything you brought that you couldn't leave? It goes in the book." Go round once. Whatever they name is safe in the stores for as long as they serve.

### Choice · Vetch's inspection
who: vetch
ask: Vetch is coming down the line to inspect you. How do you stand?
each: yes
- Fix it first | Straighten everything before he gets there. | He finds nothing wrong, which annoys him more than anything; he faults the angle of a button instead. [vetch -1]
- Swap tunics | Trade tunics with whoever's closer to your size. | He spots it at once: "That is not your tunic." But it fits, and he cannot find the rule it breaks. It is a pleasure to watch.
- Let him find it | Leave the loose thread where he'll see it. | He finds the loose thread he was looking for, and is satisfied. It's the most pleased anyone will see him all week. [vetch +1]

### Do · Refuse the docket
who: vetch
gets: A refused direct order, and a hearing with the Deputy Director.
If a player refuses the docket, Vetch says plainly that it is a refused direct order, writes it down, and sends them to the Deputy Director's office while the others go to the city.
mark: Someone refuses the docket. [+refused-docket] [vetch -1]

### Give · The docket
who: vetch
handout: episode-c1e1--kit-issue/the-docket
gets: The fool's errand, in writing: COMPOUND, LEVELLING, BUBBLE, ONE (1).
Vetch hands the docket to whoever is nearest (or the first name in his book): "Second period first. Then the city. Back to me by nineteen hundred." Read it aloud as it lands. It is the bubble in a spirit level: there is nothing in it, and that is the joke.

## People

### Nobu {#nobu}
here: Behind the counter, running three conversations at once.
wants: Forty candidates kitted by the end of the day, with nothing that matters dropped.
opens: "Sidearm or long arm, both on the list, your money, your choice. Good. Next thing."
tells: Anything about any item, how the stores run, that issue never arrives on time.
never: Where the off-book kit comes from. "Shelf in the back. Next."

### Section Officer Vetch {#vetch}
here: Down from the office to inspect Section Nine, with a clipboard.
wants: To find something wrong with Section Nine before they've done anything.
opens: "Line up. No. A line."

## Secrets
- Nobu buys some of what he hands out for cash from the chandlers on the old town's waterfront, because issue never arrives on time. The same chandlers' stamp is on the crates hidden in the drains tonight.
- Vetch sends every new section for the bubble because it was done to him. He believes it builds character.

## If they
- refuse the docket: Press the Refuse the docket card. The Deputy Director hears them while the others are in the city; that scene is in The Errand.
- ask what the part is: Vetch: "It's on the docket." Nobu, quietly, afterwards: "Ask in the city. Someone always knows."
- argue with the inspection: Vetch cannot let a wrong statement about procedure stand, and will correct it at length.

## Landings

### The docket in hand {#docket}
looks like: Everyone is kitted, Vetch has inspected them and handed over the docket.
becomes: Next comes second period, then the city, with the docket in someone's pocket.
told: Nobu kitted Section Nine out in slate teal-grey with orange tabs. Section Officer Vetch inspected you, found fault, and handed you a docket: COMPOUND, LEVELLING, BUBBLE, ONE (1). Back to him by nineteen hundred.

### The docket, and a grudge {#grudge}
looks like: Someone crossed Vetch at the inspection or refused the docket.
becomes: He leaves already looking forward to giving Section Nine tonight's worst job. [vetch -1]
told: Nobu kitted Section Nine out, and Section Officer Vetch handed you a docket for COMPOUND, LEVELLING, BUBBLE, ONE (1), after an inspection that did not go his way.

## Objectives

- Tick c1e1-report-for-enrolment/kit @a-hundred-and-fifty-credits-each: when their kit is drawn.
- Close c1e1-report-for-enrolment: when every one of them has drawn their kit; enrolment is done.
- Give c1e1-the-docket @the-docket: when Vetch hands over the docket; giving the docket gives it.

## Threads
- docket: Vetch hands it over.

## Notes

Nobu's extra is earned by asking properly, never automatic, and its stamp is a quiet plant: the same chandlers' stamp is on the crates in the drains tonight, and on a split stave in the rocks in Episode Two.
