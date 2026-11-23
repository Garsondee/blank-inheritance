---
id: c1e1-the-train-back
title: The Train Back
shape: breather, choice
minutes: 10
where: The island train across the causeway at dusk, then the stores hatch.
when: Day 1, evening, before nineteen hundred
backdrop: episode-c1e1--the-tram-back
sound: episode-c1e1--the-tram-back
cast: nobu
status: drafted
---

The point: A quiet ride back across the causeway at dusk, a moment for anyone who wants one, and then the stores hatch before nineteen hundred, where they decide how to hand in their paper.

## Because
- if no-vial: They turned Manako's plan down: at the hatch they have only the docket to hand back. Offer the filing question anyway; the table can still change its mind.
- if has-manakos-bill: Whoever kept Manako's bill has the part number in his handwriting, and Nobu can read it.

## Open

> The island train is four short carriages, half empty at this hour. Out of the window the city's lights are coming on behind you, and the causeway runs out ahead across the water.
>
> The light through the window has gone long and orange. Nobody needs anything from any of you for about twenty minutes.

### Then say
- A quiet ride is fine. If your character wants a moment of their own, tell me what it is.
- At the stores hatch, before nineteen hundred, you hand in your paper. The table decides how.

## Levers

### Do · A moment of their own
check: Any skill DC 15, texture, each
gets: A small scene that belongs to one character.
If a player wants a moment, ask what it is, let them roll a skill they can argue for, then let them tell it.
crit: A stranger on the train sees it and does something small in return (moves up a seat, offers a sweet, says a word), and from now on the character has a friendly face on the island train.
success: It goes fine, and it's theirs.
fail: It doesn't quite come off, and that's fine.
critfail: It goes wrong in a way that will be funny in a week.

### Choice · How do you hand it in?
who: nobu
ask: Nobu is closing the stores hatch. How do you hand in your paper?
each: no
- Quietly | File the vial paper and say nothing to anyone. | They hand in the requisition, or the receipt for a vial they bought. Nobu takes it without looking up: "Requisition? Medical countersigns those. It'll go up tonight. Next." Nobody else knows, until it comes back. [+filed-quietly]
- So people see | File it where the queue can hear exactly what it's for. | Nobu reads it aloud, slowly, and the candidates behind them laugh. By supper the whole base has heard what Section Nine sent up. [+filed-loudly]
- Hand in nothing | Give back the docket with nothing, as every section does. | Nobu takes the docket, sympathetic: "Bubble? He sends everyone for the bubble." It goes up with the night's paper all the same, and on to Vetch. [+came-back-empty]

### Look · The clock
gets: Whether they make the hatch by nineteen hundred.
If they dawdled in the city, or anyone made the train late, it is close.
mark: They reach the hatch after nineteen hundred. Nobu is pulling the shutter down, and lets them in with a sigh. Vetch will know the minute. [+late-at-the-hatch]

## People

### Nobu {#nobu}
here: Closing the stores hatch for the night.
wants: To shut the hatch and go home.
opens: "Paper. Quickly. I have a home, allegedly."
never: What happens to a vial requisition after it goes up to Medical, because he doesn't know. "Up. It goes up."

## Secrets
- Vials are Medical's, so a vial requisition goes up to Shucks's desk for its countersignature, where someone who signs as Rand reads everything at night. If they hand in only the docket, Rand writes on the back of that instead: "Received, one (1)."

## If they
- refused the docket: The refuser comes off the Deputy Director's office stairs as the train pulls in, and joins them at the hatch. Ask what they told him.
- try to file something else: Nobu takes anything with a number on it. It comes back tomorrow, stamped in green ink.

## Landings

### In by nineteen hundred {#in-time}
looks like: Their paper is in before the shutter comes down.
becomes: Vetch cannot fault them for being late; whatever happens next comes from what they handed in.
told: You rode the island train back across the causeway at dusk, and handed your paper in at the stores hatch before nineteen hundred.

### Late at the hatch {#late}
looks like: The shutter was coming down.
becomes: Vetch will have the minute written down at supper. [vetch -1]
told: You rode the island train back across the causeway at dusk, and reached the stores hatch just as the shutter came down.

## Objectives

- Tick c1e1-the-docket/requisition @how-do-you-hand-it-in: when what they file is handed in at the hatch.
- Tick c1e1-the-docket/back-by-1900: when they are at the hatch before nineteen hundred (not if they were late).
- Close c1e1-the-docket: when the docket is handed in, whatever was on it.

## Threads
- docket: filed, one way or another.
- rand: the requisition goes up to Medical tonight, if they filed one.

## Notes

The episode's breather after the city: its one job is the deadline and the filing. Keep it short, and add no events if nobody asks for a moment.
