---
id: c1e1-the-errand
title: The Errand
shape: journey, talk, choice
minutes: 35
where: The city: an instrument makers' workshop, then a tea house on The Slope.
when: Day 1, afternoon
backdrop: episode-c1e1--the-errand
sound: episode-c1e1--the-errand
cast: instrument-maker, manako
status: drafted
---

The point: In the city with the docket, the instrument maker laughs at it and sends them to Manako, an old chemist in a tea house who was sent for the same bubble forty years ago and came back empty-handed; he gives them a plan to win, and they decide whether to take it.

## Because
- if has-tram-map: Ota's tram map takes them straight to the instrument makers without a wrong turn, and they reach the tea house with time in hand.
- if local: The Kurose local knows The Slope, and knows the tea house by sight: everyone says hello to the old man in the corner.
- if noticed-marks: At the tram stop on the way up The Slope there is a violet mark at head height, the same shade they noticed before.
- if came-by-tram: The tram arrivals have seen a mark at every stop down from the Upper Wards; this one is the same shade, at the same height.

## Open

> Off the train, the city is loud and close: cranes working behind the rooftops, a tram grinding past, a man arguing with a delivery van. The harbour is two streets over, and you can smell it. Your new uniforms are very obviously new.

Let them find the instrument makers (the Talk card). Afterwards, read the tea house:

> The tea house is small, warm and full: steam, low voices, a counter polished by a century of elbows. The regulars nod to the old man at the corner table as they pass, and his tea arrives without his asking. He is already looking at the docket in your hands.

### Then say
- The docket says COMPOUND, LEVELLING, BUBBLE, ONE (1). The instrument makers are a few streets from the station.
- At the tea house: you can ask the old man anything. He likes being asked.
- Before you go, the table decides together whether to take his plan.

## Levers

### Talk · The instrument maker
who: instrument-maker
check: Diplomacy, Deception or Intimidation DC 13, texture
gets: A laugh at Vetch's expense, and the name Manako, on any result.
She reads the docket twice and laughs: "Love, we make the vials. There's nothing in the bubble. That's the whole point of the bubble. It's the bit that isn't there."
crit: She walks them to the door: "Manako. Tea house, few streets on. Tell him I sent you." They arrive half-trusted. [manako +1]
success: She is cheerful and no help at all, but she gives them a name: "Ask Manako."
fail: She treats the docket as somebody else's problem, but a voice from the back says, "Ask Manako."
critfail: She calls them "the Directorate" for the rest of the visit, the way you'd say "the electric company". Someone still says, "Ask Manako."

### Look · The mark at the tram stop
check: Occultism, Crafting or Society DC 17, blind
gets: That someone chooses where the marks go.
On the walk up The Slope there is a small deep-violet mark at head height on a tram-stop wall. If anyone looks, roll it for them in secret.
crit: Like every one they've seen, it is where a crowd stands and waits. Somebody is choosing these walls. [+noticed-marks] [thread marks]
success: The paint has been touched up more than once: somebody has been doing this for a while. [+noticed-marks]
fail: It looks like paint, nothing more.
critfail: They decide it's a tram company mark, and say so with confidence.

### Talk · Manako and his story
who: manako
gets: A little of who he is, and why he wants to help.
He reads the docket before they finish explaining: "May I? Ah. They've sent you for the bubble." Then, once they are sitting:
- "They did this to me, you know. Forty-odd years ago. I came back with nothing, and they laughed, and I've had a long time to think about what I should have done."
- On himself: "Manako. I was a chemist, a long time ago. For them, as it happens."
- On the Directorate: "They're not wicked. They're just very good at not talking."
- On chemistry, happily and at length, until he catches himself: "Sorry. You asked one question and I've given you four."

### Talk · The plan
who: manako
gets: A way to win: take the docket at its word.
He gives it plainly, tapping the docket:
- "He's written BUBBLE, ONE. Don't argue with him. Take him at his word. The bubble lives in a sealed vial, and the vial is a real part, with a real number, and it isn't cheap."
- "Requisition a new vial against this docket, exactly as he wrote it. It needs a signature from a desk above his, and it makes a form that says who asked for it, and why."
- "You'll have done exactly what you were told. Somebody upstairs will spend four minutes of their afternoon working out why."
He writes the vial's part number on the back of a bill and gives it to them.
mark: A player keeps the bill with his handwriting on it. [+has-manakos-bill]

### Choice · Do you take his plan?
ask: Manako's plan: file a real requisition for a real vial, exactly as the docket says. Do you take it?
each: no
- Take it | File for the vial, exactly as the docket says. | They leave with the part number and a plan. How they file it is decided at the hatch, on the way back.
- Go back empty-handed | Thank him, and take Vetch nothing. | Manako is disappointed, and too polite to say so. "Well. It's your joke now." They will hand Vetch the docket with nothing, as every section does. [+no-vial] [manako -1]

### Look · Watch the regulars
check: Society or Perception DC 15, blind
gets: How much Manako matters on The Slope.
If anyone watches the regulars rather than Manako, roll it for them in secret.
crit: As success, and when he speaks, the room lowers its voice without being asked.
success: People come to his table with things to settle (a lease, a quarrel, a job), and he settles each in a sentence. He matters round here.
fail: They see a tea house full of regulars who are fond of the old man in the corner.
critfail: They decide he's a lonely old man the regulars humour.

### Look · Place the name
check: Society or Academia Lore DC 20, blind
gets: Where they have heard the name before: a chemist disgraced long ago.
If anyone tries to place the name Manako, roll it for them in secret.
crit: They remember a Directorate scientist of that name who had a breakdown at a science conference, caused a huge fuss and was expelled. Nothing they remember says why. [+placed-manako]
success: They remember a chemist of that name, disgraced a long time ago. [+placed-manako]
fail: Nothing comes to mind.
critfail: They're sure they've heard it, and can't place it.

### Talk · What he says about your employer
who: manako
gets: One true thing about the Directorate.
Before they go, if it hasn't come up, he asks who they work for, and says one true thing about them:
- "They dig things up, you know, the people you work for. Whatever they find goes in a vault, and nobody talks about it again. That's not wicked, mind. Some things ought to be locked away. But keeping quiet gets to be a habit."
He asks them to come back and say how it went.
mark: One of them was especially kind to him, or impressed him. He writes his number on a napkin and gives it to that one. [+manakos-number] [manako +1]

### Talk · The hearing
only if: refused-docket
who: takamine
check: Diplomacy, Society or Deception DC 15
gets: Their side heard by the Deputy Director, the same day.
Cut between the office and the city. "Sit down. Section Officer Vetch says you refused a direct order. Tell me why." He listens to all of it before he says anything.
crit: They are put on report, with his note beside it: "Heard. A fair objection." Anyone who reads their file reads that too, and he remembers their name. [takamine +1] [+takamine-remembers]
success: They are put on report. He thanks them for an honest answer, and tells them plainly that the order stood.
fail: They are put on report, with extra duty at five tomorrow morning scrubbing the drill hall floor, so they start tomorrow Fatigued.
critfail: As failure, and he says he is disappointed. Their next refused order is heard with this one on the table beside it. [takamine -1]

## People

### Manako {#manako}
here: At his corner table, with tea that arrives without his asking.
wants: To help these six win, and to be listened to while he does it.
opens: "May I? Ah. They've sent you for the bubble."
tells: His name, that he was a chemist for the Directorate long ago, that the same joke was played on him, and anything about chemistry, at length.
pushed: Why he left: "They decided I'd made a fool of myself. Maybe I had." Then he changes the subject.
never: What the violet marks are. He shrugs: "Somebody's sign for something. The city's full of them."

### The instrument maker {#instrument-maker}
here: At her bench, among glass and brass.
wants: Six uniforms away from her bench, nicely.
opens: "That's not a thing. I've been here nineteen years and that's not a thing."

## Secrets
- Manako founded Cicada, the people behind the violet marks. The Directorate has never linked the tea-house owner to the cult, and both halves of that discovery belong to the players, much later. Nothing here hints at it.
- Every line of Manako's is checked for leaks: he is a book that takes a long time to open. He will say he was a chemist and worked for the Directorate, and that it ended badly; he says nothing about Sap, the Watcher, Hori, Aoi or the violet marks, and he never lies.
- The same errand was done to Vetch, and to Manako before him: the institution hands the joke down "like a watch".

## If they
- ask Manako to come with them: He laughs. "They'd have me arrested for loitering."
- try to pay: He won't take it. "Tell me how it went. That's the price."
- threaten him: The regulars stand up, all of them, quietly. He asks them to sit down, and they do.
- refused the docket: Whoever refused it is with the Deputy Director instead; play the hearing card, cutting between the office and the city.
- buy a vial or a level: The instrument maker sells a spirit level for forty credits and a sealed vial for more, with a receipt. A receipt is paper they can hand in at the hatch.

## Landings

### A plan in their pocket {#with-a-plan}
looks like: They took Manako's plan and the part number.
becomes: They leave with a plan, a part number and time to spare. How they file it is decided at the hatch.
told: The instrument maker laughed at Vetch's docket: there is nothing in the bubble. An old chemist called Manako, who was sent for the same bubble forty years ago, showed you how to take the docket at its word and requisition a real vial.

### Empty-handed, by choice {#empty}
looks like: They turned his plan down.
becomes: They will take Vetch nothing, and he will have his laugh.
told: The instrument maker laughed at Vetch's docket, and an old chemist called Manako offered you a way to turn the joke round. You thanked him, and decided to take Vetch nothing.

## Objectives

- Strike c1e1-the-docket/collect @the-instrument-maker: when the instrument maker tells them there is no such part.
- Reveal c1e1-the-docket/requisition @the-plan: when Manako tells them how to file it.
- Reveal c1e1-the-docket/tell-manako @what-he-says-about-your-employer: when he asks them to come back and say how it went.

## Threads
- docket: Manako's plan turns it round, if they take it.
- marks: the mark at the tram stop, for whoever looks.

## Notes

Manako's scenes need care: he is warm, fatherly to recruits and openly bitter about the Directorate, and he gives his real name. The workshop and the tea house still wait for Ingram's siting on the map.
