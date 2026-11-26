# UI/UX review: the module's interface and a full Scene Runner read-through of Episode One

**Date:** 2026-10-25. **Build reviewed:** `fb01d96a`, live on `mythicamachina.com`, Scene Runner default width (43vw) and "Show every beat in full" as currently persisted (see M1/M2 — both are sticky client settings, not fixed defaults, and I changed one of them mid-review; noted where it matters).

**Method.** This is not a content review — it does not grade scene prose, and it proposes no fixes. It is a GM-chair review: I drove the actual live Scene Runner, as GM, through all twelve briefs of Episode One (`From Up Here` through `Flood Tunnel Clearance`), cross-referenced every beat against its source JSON (`data/scene-briefs/`, `data/challenges/`), opened a real Check Console, and read the module's own code and CSS where the live UI didn't explain itself. The persona throughout is the one asked for: a GM who did not get enough prep time, running this cold, with one ear on the table the whole time. Nothing below is proposed as a fix; it's what I hit, in the order I hit it.

**Why some of this reads like an incident report.** Early in this session I broke the live server by accident (clicked "Return to Setup" trying to pick up a new deploy, which requires the server admin password to undo) and had to ask Ingram to log back in. Twice more I found myself fighting the UI to do completely ordinary GM things — resizing a panel, dismissing a dialog, closing a check. Those fights are evidence, not just friction for me: a few of them are exactly the kind of thing that eats a live table's patience.

---

## Index

- **Part 1 — General module UI (GM).** [G1–G14]
- **Part 2 — Scene Runner mechanics, cross-scene.** [M1–M11]
- **Part 3 — Player-facing UI.** [P1–P5]
- **Part 4 — Walkthrough log.** First-person, four representative scenes.
- **Part 5 — Scene-by-scene findings, all 12 Episode One scenes.** [S0–S11]
- **Part 6 — Patterns, not scenes.** [PAT-1–PAT-8] — the cross-cutting stuff asked for specifically.
- **Appendix — The numbers.** Full per-scene table.

---

## Part 1 — General module UI (GM)

**G1. The Scene Runner's own labelled entry point is invisible once the deck has loaded.**
The toggle button whose accessible name is literally "Scene Runner" (`.bi-runner-toggle`, `fa-clipboard-list`) is set `display: none` by `bi-foundry-bridge.css` the moment the Director's deck (`#bi-command-bar.bi-deck`) mounts — which is always, in normal play. The CSS comment says this is deliberate ("the deck carries its own keys... so the floating round buttons... would be a second, detached way to do the same thing"). The real entry point is a one-word tab, **Script**, sitting in the LOG panel's row of six one-word tabs (Script / Sound / Find / Console / Comms / Demo), bottom-right of the screen. I went looking for "Scene Runner" by that literal name — its own design doc's own string — and found nothing visible; I only found **Script** by reading the CSS that hides the real button and the lang file that names the fallback. A GM who has read a "press the Scene Runner button" instruction anywhere (a cheat-sheet, a memory of training, the module's own tooltip text elsewhere) has nothing on screen that says those words.

**G2. Foundry's own sidebar is collapsed to unlabelled icons, and the module's full-screen stage sits on top of it.**
The native Chat / Combat / Scenes / Actors / Items / Journal / Tables / Cards / Macros / Playlists / Compendium / **Settings** tabs are a bare vertical icon strip at the screen's right edge, no text, no visible tooltips at a glance. My own first attempt to reach Settings (to relaunch after a deploy) clicked **Chat** instead — same visual weight, wrong icon, and I had the code open in another window while I did it. A GM without that advantage, mid-session, trying to find anything Foundry-native (a journal page, an actor sheet) is reading tiny icon glyphs against a busy painted background.

**G3. The Stagecraft Director Bar is fifteen one-word commands with no visible labels until hover.**
`Life / Board / Line / Huddle / Talk / Gang-up / Panel / Stand-off / Circle / Queue / Scatter / Audience / Pos[ition] / Keep places / Box here / Edit stage` sit in one dense row above the stage. Each has a real, well-written tooltip (I pulled them from the accessibility tree — they're genuinely good, concrete instructions), but tooltips are discovered one at a time, by hovering, which a GM glancing down while talking won't do. Several names are genuinely ambiguous out of context — "Panel," "Queue," "Pos" — and two are near-synonyms a stressed GM could swap under pressure (**Stand-off** = two sides facing across a gap; **Gang-up** = everyone closing on one person; **Circle** = round a table/fire/body). Picking the wrong one mid-scene silently rearranges the stage.

**G4. The chalk control row is six more one-word buttons, immediately above the Director Bar, same visual weight.**
`Hands off / Chalk: off (scene) / Freeze / Undo / Wipe / Wipe one… / Hide wall` — stacked directly over the Director Bar's row, same size, same font, no grouping or visual separation between "who can draw" controls and "what the stage people are doing" controls. Two dense command rows back to back read as one wall of buttons.

**G5. The check console's DC input is a drag-dial, not a field.**
Opening a check (see below) shows the DC on a rotary knob widget rather than a number. Correctly-authored checks don't need it touched, but if a GM does need to adjust one live (an ad-hoc check, a circumstance bonus not yet reflected), a skeuomorphic dial is a slower, fussier target under time pressure than a stepper or a typed number — and it's the only numeric input I found anywhere in this UI that works this way, so it's also the one control whose interaction model a GM has had no practice with anywhere else in the app.

**G6. The pacing timer can show nonsense.**
Mid-review, the scene timer read **"29024 min · 9"** — roughly twenty days — for a scene that had in reality been open a few minutes. The timer is computed from a stored "started" timestamp with no apparent sanity cap; once that timestamp is old (left over from a previous test session, a previous day), the display doesn't fall back to something sane, it just shows the real, absurd number. At the table this is either ignored (noise) or briefly alarming ("wait, what?") at exactly the moment a GM's attention is already divided.

**G7. "Scene still drafted" fires on every single cue, with no way to stop asking, and the whole of Episode One is drafted.**
Every scene brief in Episode One carries `authoring.status: "drafted"` (none has been through the Approvals Desk). Cueing **any** of them — clicking its number in the running order — pops a modal: *"This scene's authoring status is 'drafted' — it has not been reviewed on the Approvals Desk. Cue it anyway?"* with Yes/No. There is no "don't ask again," no per-episode override. A GM running Episode One end to end hits this exact modal **twelve times** in one evening, for content Ingram herself wrote and is actively running. I hit it so often, so fast, while navigating for this review, that unresolved instances **queued up three and four deep**, each new one appearing at a slightly offset screen position (classic window-cascade), and I had to clear a backlog of stacked identical dialogs before I could see the panel underneath again — on a server with nobody else connected. I do not want to guess at what this does to a live table's pacing, since I was not running a real scene when it happened to me; I'm reporting that it happened, repeatedly, by just doing the ordinary thing (moving to the next scene).

**G8. Scene Runner panel width is a per-browser setting that silently degrades the whole design once it drifts.**
`localStorage["blank-inheritance.runnerWidth"]` was stored as `0.2424...` — 24.2% of window width — well under the 760px breakpoint at which the panel's own CSS collapses its three-column layout (script / people / kit) into one single stacked scrolling column. I don't know when or how it got set this narrow (a stray drag, most plausibly), but it was the state the live server was actually in when I opened the panel. At that width, the September 2026 rebuild — whose whole point was to stop printing every beat in one long scroll — was fully defeated: `.bi-runner__cols` measured **5547px tall inside a 488px-tall viewport**, script and people/kit all in one column. The only way back is an undocumented gesture: double-click a 10px-wide drag handle at the panel's edge. There is no reset button, no indicator that the panel is in its degraded state, nothing in the UI that says "this is narrower than intended." I found it only because I went looking at the DOM.

**G9. "Show every beat in full" is the same kind of sticky setting, and it was already on.**
`localStorage["blank-inheritance.runnerFolds"]` includes `"detail": true` — the show-all toggle, meant (per the panel's own code comments) for occasional prep reading, not as a running mode. It was on when I arrived, and it persists across scenes and reloads. With it on, **every beat's full body is expanded at once**, which is the exact "nine-thousand-pixel scroll" failure state the panel was rebuilt specifically to stop happening (see Part 6, PAT-1, for the numbers this produces across all twelve scenes).

**G10. The Check Console is a large modal that eclipses the stage and most of the running order.**
Clicking a check pill opens a ~660×480 window centred on screen, covering the stage entirely and all but a sliver of the Scene Runner's left edge. It's well laid out on its own terms (DC dial, Ways list, Roll Open/Blind, DC Shown/Hidden, four degree-of-success outcomes, six player "light" slots, Ask again / Post to chat / Close and record) — but while it's open, a GM can't glance at the party strip, the next beat, or the stage without closing it first. For a single check that's a minor cost; Intake Medicals alone offers eight.

**G11. The console's Blind/Hidden defaults are correct but only signalled by a small icon on an already-small pill.**
`insight`/`secret` checks (four of Intake Medicals' eight) default to Roll **Blind** and DC **Hidden** — correctly, per the challenge file's own authored intent ("a critical failure is a belief, and the player mustn't see that it's wrong"). The only inline signal on the beat list is a small eye-slash glyph on the check pill itself, sitting among several other visually-identical pills, several of which are *not* blind. Nothing stops a fast click from opening the wrong flavour of check; the console will happily run as configured either way, and the GM would only notice the mismatch by reading the small icon first.

**G12. Secrets sit typographically marked, not structurally separated, in the same scroll as read-aloud text.**
A beat's `Secret:` lines render inline in the same expanded body as its read-aloud prose and its ordinary GM notes — darker background, a lock glyph, same list. The module's own code comment names the exact risk: *"reading a note to yourself out loud by mistake is a real error and the typography is what prevents it."* Typography is the only thing preventing it. With show-all on (G9) and several secrets per scene, a GM scanning fast past a long expanded beat is scanning past live landmines with no extra click, no confirmation, no separate panel.

**G13. The episode-wide "STORY" banner is a fixed bright red, for every single scene in Episode One, because none of them set a different value.**
The Scene Runner's top banner bands a scene by where it sits between story and downtime (`story` / `mixed` / `downtime`), and a brief that doesn't set `spectrum` defaults to `story`. None of Episode One's twelve briefs set it. The result: a loud red banner reading **"STORY — Plot beats: run as written"** sits at the top of the panel for the entire episode, scene after scene, never varying. As a signal meant to be read at a glance, it currently carries zero information across the whole of Episode One while costing the same visual alarm-weight throughout.

**G14. Admin and GM-only controls share the exact same visual register as player-facing ones.**
The red **ADMIN** key, the Director Bar, the chalk row, and ordinary table controls (WAITING / Show on stage / Bring on anyone) all sit in the same dark steel-and-brass chrome with the same button shapes. Nothing in the base visual language marks "this is GM-only and powerful" apart from screen position and memorised labels — relevant because a GM glancing down fast is pattern-matching on shape and colour before they're reading words.

---

## Part 2 — Scene Runner mechanics, cross-scene

**M1. "Show every beat in full" turns the panel back into the thing it was rebuilt to stop being.**
See G9, and Part 6 PAT-1 for the full numbers. This is the single biggest lever on how tiring the panel is to run from, and it's currently set to the worst position, silently, per browser.

**M2. Panel width is the second biggest lever, and it was also set to the worst position.**
See G8. I reset it mid-review (double-clicked the grip, width went from 464px/24% back to 825px/43%) specifically so the rest of this read-through would reflect the panel's three-column design as built, not its collapsed-by-accident state. **I'm flagging that I changed this live setting** so it isn't a surprise later.

**M3. Cueing a scene is two operations fused into one click, and only one of them is visible.**
Per the panel's own tooltip text (confirmed live): clicking a running-order number both *loads the script* (immediate, client-side, no confirmation) *and* *cues the actual Scene for the table* (server round-trip, gated by G7's drafted-confirmation). A GM clicking ahead to read the next scene's script — completely reasonable prep behaviour — has, without any separate action, also just queued a change to what's live on every connected screen, pending only a Yes click they may not even see land. I watched this produce a queue of four stacked confirmation dialogs from ordinary, one-at-a-time navigation.

**M4. The compact (non-show-all) default view is still not light.**
Even with show-all off, a beat list collapses every *other* beat to one line but leaves the goal box, the intro, and the current beat's full body expanded. Measured directly: Assembly's script column was still **2092px tall in a 556px window** (3.8×) with only the current beat open; Intake Medicals, **2248/514** (4.4×); Flood Tunnel, **1963/514** (3.8×). Compact mode is a real, large improvement over show-all (see PAT-1's comparison), but "compact" still means multiple screens of scroll per scene before a single optional beat has been opened.

**M5. Outcome text for a check lives one click deeper than the beat that offers it, even in show-all mode.**
The beat list's check pill shows a DC and a skill. The actual per-degree outcome text — what the GM says on a crit success vs a plain success vs a fail — is **not** shown inline anywhere in the Scene Runner, at any fold setting; it only appears inside the Check Console, after the pill is clicked. For prep reading (which show-all mode seems built for) this means a GM who wants to know in advance what every optional check in a scene actually *pays off* has to open each check console separately — eight separate modal opens for Intake Medicals alone — rather than reading it in the flow of the beat list.

**M6. The running-order nav re-widths itself as you navigate, which breaks anything that assumes stable button positions.**
Only the *current* and *next* scene print their full titles in the running-order strip; every other step is a bare number. That means the strip's layout — and every button's horizontal position in it — changes shape every time you move. This is invisible to a human clicking by eye (you just look again), but it is exactly the kind of thing that turns "click the next scene" into an actual small visual search each time, rather than a fixed, memorisable spot.

**M7. ChoicePoints are the one place the design actively works well.**
`School: Second Period`'s room choice and `Flood Tunnel`'s job-split and fight-ending choices all render through the same `choicePoint`/"Ask the players" mechanism — a single shared control instead of three different bespoke prompts, matching the standing rule that group splits always go through this UI. I did not trigger "Ask the players" live (it posts to every connected screen; nobody was connected, but the data it would have written is real), so this is a code-level confirmation, not a live one — included here because it's a genuine bright spot worth naming, not a gap.

**M8. Handout reveal and Fight Setup are real, one-way actions with no "undo" I could find — and so I didn't test them live.**
Revealing a handout permanently files it to the players' Papers journal (per the module's own design doc: "whenever we do that we also make it so that this journal now is public to the players" — there is no transient reveal any more). Fight Setup creates a real Combat encounter and rolls initiative. Both are exactly the kind of thing a tired GM might click to "just see what it does" — I didn't, because on this server either one would have left real residue in Ingram's actual campaign data. I note this as its own small finding: the UI gives a reveal/fight-setup button the same weight and affordance as every reversible button beside it, with nothing that marks it as one-way.

**M9. The "table is looking at X" warning is honest but easy to accumulate past.**
When the GM reads ahead of what's cued, a banner says so and offers "Cut to this scene." Good, calm design — but because of M3/G7, it's trivial to end up several scenes ahead of what's actually live without having consciously decided to be.

**M10. The note-capture bar at the panel's foot is genuinely low-friction.**
One text field, Enter to save, tag buttons (decision/reaction/thread/npc), and it shows which beat the note will attach to before you type. This is the one piece of the whole panel that matches "capture during a scene has to cost nothing" cleanly, and I didn't find friction in it.

**M11. Scene rules, "what the table knows," and the cast list are all folded by default in the kit column — correct instinct, cost is a scroll.**
These three sections are genuinely useful mid-scene lookups (a rule citation, a recap of told facts, an NPC's voice notes) and are sensibly collapsed — but because they live at the *bottom* of a single scrolling kit column that sits below the entire script column (M4), reaching any of them from "currently reading the beat list" is a scroll past everything else first, every time, not a one-tab-away lookup.

---

## Part 3 — Player-facing UI

Scoped lighter, per the brief — most of the surface is shared chrome (dial, skills, deck, chalk, Stagecraft) and is already covered above. What's specifically different:

**P1. The Scene Runner genuinely does not exist on a player's client.** Confirmed from code, not just hidden by CSS: `foundry/scene-runner.mjs` is never instantiated for a non-GM session at all (the module's own stated doctrine — "redaction is removal, not hiding"). Good: there's no risk of a player ever seeing GM notes through a DOM inspector or a mis-set permission.

**P2. The Check Console a player sees is a reduced version** — no check name, no DC, no outcome text, no blind-degree information; only their own roll and the shared light bank, per the module's design doc. I did not verify this live (no second client was available to me without an action I judged too risky — see below), so this is a code/doc-level confirmation.

**P3. I could not get a real player view without risking the thing I was asked to avoid.** Foundry ties one active session to the browser's login state; opening a second tab reused the same GM session rather than offering a "join as" screen. Getting an actual second identity would have meant logging out of the GM session in some form — exactly the family of action that caused the server-restart problem earlier this session. I chose not to, given the instruction to avoid anything restart-adjacent while unsupervised. This is a real gap in this review, not a finding about the product.

**P4. The player's deck is, per the module's own build notes, "90% the same" chrome** — dial, skills, log tabs minus GM-only ones. Whatever cognitive load the dense, terse-labelled rows (G3/G4) impose on a GM glancing fast, a player has the same rows, the same terse one-word labels, minus the parts requiring GM judgement. I can't confirm from here whether players get hover tooltips on the same controls or whether those are GM-only polish.

**P5. Nothing in the player-facing surface appears to carry the scene's actual read-aloud prose anywhere but the GM's spoken voice.** There is no player-facing "recap" or "what was just said" panel I could find reference to in the code I read (the GM-side "What the table knows" accordion is explicitly GM-only, per G column placement). If a player steps away for a minute, loses the thread, or simply mishears, there is no UI surface for them to catch back up — everything mission-relevant that was said arrived once, verbally, through the GM.

---

## Part 4 — Walkthrough log

Four scenes, run cold, first-person, as asked.

> **Scene 0, From Up Here.** I open the brief. It's one long speech — seven paragraphs, no rolls, no cast, "read it straight through." Good, I think, nothing to manage here. Then I look at the panel: it's rendered as seven separate beats, each its own collapsible card, and with show-all on (which it is, because that's how I found it) all seven are open at once, stacked, 5383 pixels of it in a 556-pixel window — almost ten screens. I'm meant to read this *straight through, out loud, without stopping*, and the only way to do that without losing my place is to either pre-scroll the whole thing into view before I start talking (on a 1920px-wide panel that still doesn't fit ten screens vertically) or scroll mid-sentence while reading aloud. There is no "teleprompter" mode, no auto-scroll, nothing that treats this scene's own stated delivery style ("straight through") as different from a scene built entirely out of optional branches.

> **Scene 2, Intake Medicals.** Six private conversations with one NPC, "played in front of the whole table," each one slightly different, plus eight optional checks I can offer whenever a player does the right thing. I open the panel: 17 beats, and only *one* of them has real read-aloud text — the fainting candidate. Everything else is a single line of stage direction ("Shucks sees each of them alone: blood sample, then two or three questions") that I have to turn into six distinct, consistent, in-character conversations on the fly, from four bullet-pointed voice samples and a short "willDiscuss" list. I click one of the optional check pills to see what I'm actually rewarding — a modal opens, covers the whole stage, DC's already dialled to 15, rolled Blind, DC Hidden (correct, it's a "they believe something false on a crit fail" check, I just have to notice the small eye-slash icon says so). I read the four outcome lines, close it, and I've lost my place in the beat list underneath — I have to find "study the form" again by eye among the other seven optional pills before I can keep going. Multiply that by eight checks and six private conversations and this single 30–45 minute scene is, on paper, the busiest thing I'll run all night, and the panel gives me one verbatim safety line out of seventeen to fall back on if my improv runs dry.

> **Scene 3, Assembly.** The opposite problem. Seven of twelve beats are full verbatim speech — the Deputy Director's whole address, paragraph after paragraph, 7136 pixels of script column, the single longest scroll of the whole episode (12.8 screens with show-all on). The scene's own `howToPlay` field has a built-in escape hatch — *"If short on time: read this beat, the bargain and the rules, and drop the beats between"* — but that line is itself just one more sentence inside the wall of text I'm already scrolling past, not a visually distinct "you may cut this" marker. If I'm running behind and need to cut content on the fly, I have to have already read and remembered that permission exists; the UI gives it no more weight than any other note.

> **Scene 11, Flood Tunnel Clearance.** The first fight. Ten beats, a real `choicePoint` splitting the party between panels/jam/ladder, a fight, a second choicePoint for how the fight ends. This is the scene where the "Ask the players" mechanic should earn its keep — put the question on every screen, one button per option, record the split without me having to track six separate verbal answers myself. I don't trigger it for real (it would push live state to the table), but reading the flow: the choicePoint's *label* ("The job is in two places. Where do you work?") is what gets asked — nothing in the beat tells me to also narrate the three actual options out loud, and a player not looking at their own screen at that exact moment has no other way to hear what the choices are. I also notice the fight itself offers a "Set Up Fight" button that would create a real Combat encounter and roll initiative — useful, but a one-way action I can't safely test without leaving a stray encounter in the tracker, so I'm reviewing its presence, not its behaviour.

---

## Part 5 — Scene-by-scene findings

Each entry: beat/readAloud/check counts (live-measured), then what stood out beyond Part 6's patterns.

**S0 — From Up Here** (7 beats, 7 mandatory, 7/7 readAloud, 0 checks, 0 choice). 100% scripted, which is right for a cold open — but see the walkthrough above: the panel renders a single continuous speech as seven independently-scrollable cards, undermining its own "read it straight through" instruction. No cast, no checks, no interaction of any kind for ~9 minutes; the entire scene is one-directional information with zero player-facing signal about what happens next ("Mother's Maiden Name" doesn't appear, no hint the very next scene asks every player to invent their own arrival).

**S1 — The Road In** (4 beats, 4 mandatory, 1/4 readAloud, 2 checks). The one scripted beat (the letter) is short and clear. The next beat asks each player, cold, to answer three things at once — how they arrive, how they look, what went wrong — with no spoken menu of options; the actual list of arrival methods (train/ferry/bus/coast road/tram/bicycle/on foot/teleport) exists only in the scene's `outro.departure.destinations` data, surfaced later as UI buttons, never read aloud up front as inspiration for a player who freezes on "how do you arrive."

**S2 — Intake Medicals** (17 beats, 7 mandatory, 1/17 readAloud, 8 checks). Lowest readAloud ratio of any scene in the episode (6%) against the highest check count (8) and six distinct one-on-one NPC conversations the GM has to invent in the moment. See walkthrough.

**S3 — Assembly** (12 beats, 8 mandatory, 7/12 readAloud, 3 checks). Highest total scroll of the episode (12.8× with show-all). Five walk-on NPCs are listed in cast (Shucks, Hulda, the comms officer, plus the two speaking roles) who say nothing and do nothing but occupy a card each — useful as "who's visible," but one more thing rendered in the kit column during the scene with the heaviest script column to begin with.

**S4 — School: First Period** (3 beats, 2 mandatory, 0/3 readAloud, 2 checks). Shortest, lightest scene in the episode by every measure — the one point in the whole read-through where the panel's compactness was never in question.

**S5 — Kit Issue** (7 beats, 3 mandatory, 1/7 readAloud, 3 checks). Nobu is written to run three conversations at once ("a clipboard and somebody in the back room"); the beat list gives the GM exactly one line of direction for that ("Nobu runs three conversations at once") and no structural help juggling three simultaneous threads — it's pure GM-side performance, same as the Shucks conversations in S2 but compressed into less prep time (15–20 min scene).

**S6 — School: Second Period** (5 beats, 2 mandatory, 0/5 readAloud, 3 checks, 1 choicePoint). The first real `choicePoint` in the episode (which room). See M7/walkthrough on whether the options get spoken aloud anywhere.

**S7 — The Errand** (12 beats, 8 mandatory, 5/12 readAloud, 6 checks, 1 choicePoint). Second-highest scroll in the episode (8.5×). Manako's own scene notes flag "every line of his is a leak risk" — a GM has to simultaneously perform a warm, talkative old man *and* self-censor against one specific topic (the Watcher) in real time, with the only guardrail being a note field, not any UI gate on what the GM can say.

**S8 — The Train Back** (3 beats, 2 mandatory, 2/3 readAloud). The episode's lightest "breather" scene, correctly light in the UI too — lowest scroll ratio of the twelve (2.8×).

**S9 — Canteen** (6 beats, 4 mandatory, 3/6 readAloud, 2 checks). A background detail (the radio phone-in about a father and his held daughter) is explicitly staged to land with *nobody in the hall reacting* — a deliberately subtle, easy-to-miss plant. Nothing in the UI distinguishes "this is a deliberate plant, make sure it's audible" from any other line of description; it's one more line in the beat's text, same weight as everything else.

**S10 — The Walk Down** (4 beats, 3 mandatory, 2/4 readAloud, 0 checks). Explicitly a relax beat before the fight (an authored exception to the "every scene needs a check" rule) — and it reads that way live: short, low scroll, nothing to juggle.

**S11 — Flood Tunnel Clearance** (10 beats, 7 mandatory, 3/10 readAloud, 4 checks, 2 choicePoints, 1 fight). Busiest *mechanically* of the episode: a split-the-party choicePoint, two parallel checks (power the line / clear the jam) the brief says should run simultaneously, a combat, and a second choicePoint for how the fight ends — all while the GM is also supposed to be running six giant centipedes. See walkthrough and M8.

---

## Part 6 — Patterns, not scenes

The question asked specifically for patterns, not one-off scene notes, so this is the section to weigh most.

**PAT-1. Show-all mode, left on (its current persisted state), turns every scene in the episode back into a long single scroll — and the degree varies by scene in a way that tracks almost exactly with how speech-heavy the scene is, not with how complex it is.**
Measured live, script-column height in a ~535px-tall viewport, show-all on:

| Scene | Scroll ratio (show-all) | Scroll ratio (compact, current beat only) |
|---|---|---|
| From Up Here | 9.7× | *not remeasured* |
| The Road In | 3.8× | *not remeasured* |
| Intake Medicals | 8.1× | 4.4× |
| Assembly | **12.8×** (worst) | 3.8× |
| School: First Period | 2.9× (best) | *not remeasured* |
| Kit Issue | 4.9× | *not remeasured* |
| School: Second Period | 3.2× | *not remeasured* |
| The Errand | 8.5× | *not remeasured* |
| The Train Back | 2.8× | *not remeasured* |
| Canteen | 4.5× | *not remeasured* |
| The Walk Down | 3.6× | *not remeasured* |
| Flood Tunnel Clearance | 7.8× | 3.8× |

Total script-column height across all twelve scenes, show-all on: **~39,500px**, against a ~535px window — roughly **74 screens** of scrolling to read Episode One's Scene Runner front to back in the state I found it in. Turning show-all off cut the three scenes I re-measured by **roughly half to two-thirds** each. This single toggle, which is a sticky per-browser setting with no visible indicator of its own state's consequences, is the largest single lever on how tiring this panel is to run from — larger than scene length, scene complexity, or anything authored.

**PAT-2. Mood and menu are architecturally separate, and nothing requires the GM to verbally join them.**
Across the episode, read-aloud prose (`readAloud`) is atmospheric and descriptive — it sets a mood, names what's visible, almost never explicitly enumerates what a player *can do*. The actual menu of options — what to roll, where to stand, which choicePoint applies — lives in separate, GM-only fields (`text`, `note`, `choicePoint.options`) that are never themselves spoken-word content. The bridge between "here is what the room looks like" and "here is what you can do in it" is entirely improvised by the GM, every time, with nothing in the authored material prompting them to say it out loud. Flood Tunnel's intro describes the flooded chamber in real sensory detail and never once says, in anything a player would hear, that the job splits into panels/jam/ladder — that only exists as a UI choicePoint the GM has to remember to voice. This is the direct, structural version of the worry about description length: it isn't that the prose is too short, it's that the prose and the **affordances** are two different documents that only meet in the GM's head, live, under pressure.

**PAT-3. Scripted-speech coverage varies by a factor of 16 across the episode (0% to 100%) with no visible pattern a GM could predict from the UI before opening a scene.**
32 of 90 beats across Episode One (36%) carry any verbatim read-aloud text at all. Four scenes are 0% (School First/Second Period, with zero scripted lines each). One is 100% (From Up Here). A GM who has prepped by skimming the running order's one-line beat summaries has no way to tell, before opening a scene, whether they're about to read prose or invent six separate conversations from bullet points — the cost of being under-prepared is not evenly distributed, and the UI gives no advance signal of which kind of scene is coming.

**PAT-4. Every confirmation, modal, and one-way action looks and behaves like every reversible one.**
The drafted-scene gate (G7), the handout reveal, Fight Setup, the Check Console's "Close and record" vs. its plain close — none of these are visually distinguished from ordinary, harmless buttons by anything other than their words. There's no consistent "this changes shared state" visual language anywhere I found it. Combined with G7's queuing behaviour, this means the actions most worth pausing before taking are exactly the ones a fast GM is likeliest to click through without a second look.

**PAT-5. Persisted, invisible, per-browser state is doing a lot of quiet damage.**
Panel width (G8) and show-all (G9) are both `localStorage` values that silently override sensible defaults, with no UI indicator of their current state's cost and no visible reset beyond an undocumented double-click. I found both only by reading the DOM. Whatever state either of these happens to be in on the machine actually used at the table on the actual night is exactly the state Session 0's GM will get, with zero warning.

**PAT-6. Secrets are marked, not guarded.**
G12, restated as a pattern: every mechanism in this panel for keeping GM-only information GM-only is typographic (colour, a lock glyph, indentation) rather than structural (a separate pane, a deliberate extra click, a blur-until-hover). The one place the code explicitly names this as a known risk ("reading a note to yourself out loud by mistake is a real error") still ships with only typography as the safeguard, and show-all mode (PAT-1) puts more of them on screen at once than any other setting.

**PAT-7. Discoverability relies on exact memorised labels, and several controls don't have one any more.**
G1's Scene Runner toggle is the clearest case — the one button whose accessible name actually matches its own design doc's name is the one button that's turned off by default, and its replacement (**Script**) shares no word with "Scene Runner" at all. The same shape of problem shows up smaller throughout: Foundry's collapsed sidebar (G2), the Director Bar's near-synonym commands (G3), two near-identical visual rows for genuinely different jobs (G4). None of these are hard once learned; all of them cost a real, if small, moment of search exactly when attention is already split.

**PAT-8. Nothing in the player-facing surface persists what was said.**
P5, restated: every piece of read-aloud prose, every NPC line, every plant, arrives once, spoken, through the GM, and there is no player-facing record of it afterward that this review could find. Combined with PAT-3 (most of the episode isn't even scripted prose to begin with, just GM improvisation), a player who steps out, mishears, or simply loses the thread for thirty seconds has no way back into what they missed except asking the table to repeat itself.

---

## Appendix — The numbers

| # | Scene | Beats | Mandatory | ReadAloud | Checks | Choice | Fight | Scroll×(show-all) |
|---|---|---|---|---|---|---|---|---|
| 0 | From Up Here | 7 | 7 | 7 | 0 | 0 | 0 | 9.7× |
| 1 | The Road In | 4 | 4 | 1 | 2 | 0 | 0 | 3.8× |
| 2 | Intake Medicals | 17 | 7 | 1 | 8 | 0 | 0 | 8.1× |
| 3 | Assembly | 12 | 8 | 7 | 3 | 0 | 0 | 12.8× |
| 4 | School: First Period | 3 | 2 | 0 | 2 | 0 | 0 | 2.9× |
| 5 | Kit Issue | 7 | 3 | 1 | 3 | 0 | 0 | 4.9× |
| 6 | School: Second Period | 5 | 2 | 0 | 3 | 1 | 0 | 3.2× |
| 7 | The Errand | 12 | 8 | 5 | 6 | 1 | 0 | 8.5× |
| 8 | The Train Back | 3 | 2 | 2 | 1 | 0 | 0 | 2.8× |
| 9 | Canteen | 6 | 4 | 3 | 2 | 0 | 0 | 4.5× |
| 10 | The Walk Down | 4 | 3 | 2 | 0 | 0 | 0 | 3.6× |
| 11 | Flood Tunnel Clearance | 10 | 7 | 3 | 4 | 2 | 1 | 7.8× |
| | **Total** | **90** | **57** | **32 (36%)** | **~34** | **4** | **1** | **~74 screens** |

*Measured live against the running build; "Scroll×" is script-column `scrollHeight` ÷ viewport `clientHeight` with every beat expanded (the panel's current persisted default — see G9/PAT-1). Three scenes were re-measured in compact mode for comparison (M4/PAT-1 table); the rest were not, for time.*
