# GM Book cold review: Episodes One and Two

Reviewer: a cold read with no earlier context, 2026-10-25. Scope: `canon/book/cast.md`, `canon/book/c1e1/*.md` (11 scenes)
and `canon/book/c1e2/*.md` (10 scenes). Canon was checked with `node tools/story/story.mjs context <id>` (section-officer,
deputy-director, shucks, manako, nozomi, rupiah, the-young-one, comms-officer, cicada, kurose, watcher, shinobu,
transparency-advocate, old-town-drains) and `brief chapter-01`, and against decisions D088 to D090 and D093, the canon
scenes the pages replace, and `canon/encounters/c1e2-first-contact.json`.

Findings are ranked, most serious first: 7 high, 13 medium, 5 low.

---

## High

### 1. The GM is told the cult has nothing to do with the morning, against decided canon
- **Where:** `canon/book/c1e2/09-the-hearing.md:147`; `canon/book/c1e2/_episode.md:19`; `canon/book/c1e2/03-slack-water.md:86-87`
- **Text:** "The Plot Room's "Cicada?" is wrong about the morning: the violet marks have nothing to do with the three things." / "a guess, and a wrong one about the morning."
- **What is wrong:** D090 settled item 1 (`canon/decisions/D090.md:21`, decided) says "one crate tipped off the island's point held the cult's Sap and broke on the rocks below the range". D089 item 8 (`D089.md:22`) says "Sap is required to make them appear". So the Plot Room's guess is early, not wrong. Slack Water's Secrets say where the crate came from and where the three things will rise, but never mention the Sap, so the GM has nothing true to give players who dig (D090 item 2: "probing is rewarded").
- **Fix:** Change the Hearing Secret and the thread's `not:` line to: "The guess is premature, not wrong: one of the dumped crates held the cult's Sap and broke on these rocks. Nobody can know that yet, and nothing here says so." Add the Sap to Slack Water's crate Secret.

### 2. Ota tells the table that the platform elf is the founder Rupiah
- **Where:** `canon/book/c1e1/05-first-period.md:18`; also `04-assembly.md:132` and `:156`; and `05-first-period.md:73`
- **Text:** "if watched-rupiah: When Ota names Rupiah, he adds: "On the platform at every Assembly, right at the end. Nobody ever looks at him." Whoever watched the elf at the end of the platform knows exactly who he means."
- **What is wrong:** This is said aloud, in a teacher's voice, in scene 5. The page contradicts itself and canon in four ways:
  - Assembly's own Secret says "Nobody says so".
  - Ota's `never:` line says he knows only the approved text.
  - The approved picture shows "four tall, handsome humans" (`founders.pictures`), and Ota holds it up in this very scene.
  - `rupiah.at-assembly` is decided but told `later`, and D028 says founders other than Shucks "should be slowly revealed".

  Assembly's Notes (":156") build on the leak.
- **Fix:** Delete this Because line, and change Assembly's Notes so the elf stays unexplained. If a hook is wanted, Ota can say "Rupiah cuts the Founding Day ribbon", which is already told in this scene.

### 3. The overheard Nozomi line explains why the intake came early, and gets her wrong
- **Where:** `canon/book/c1e1/03-intake-medicals.md:56`; `canon/book/c1e1/10-canteen.md:22`
- **Text:** "a pilot called Nozomi, pilot track, a year ahead, hasn't turned up since the weekend, and the intake was moved because of it." / Taka: "Nozomi? Pilot track, my year. Didn't turn up after the weekend."
- **What is wrong:**
  - The crit hands the players the held-back `directorate.why-brought-forward`, against the episode's own thread (`_episode.md:36`, "A careful listener can hear the name of a missing pilot, and no more").
  - It breaks `nozomi.a-fragment-only` ("a fragment, even on a critical success... never a resolvable lead").
  - Canon has her as this intake's presumptive first pilot, who declined weeks before intake (`nozomi.the-show-and-the-refusal`). That makes "a year ahead", "my year" and "since the weekend" wrong.
  - The canon check's crit is only "...the pilot, Nozomi, still hasn't turned up..." (`canon/challenges/c1e1-the-medical.json`, overhear-the-search).
- **Fix:** Put the canon fragment back: "the pilot, Nozomi, still hasn't turned up", then the staff see the candidates and stop. Change Taka's line to "Nozomi? Don't know her. Nobody's saying anything", with no year and no date.

### 4. The pages connect the city's lucky cicadas to the cult, which is an open question
- **Where:** `canon/book/c1e2/09-the-hearing.md:20`; `canon/book/c1e1/02-the-road-in.md:37`; `canon/book/c1e1/_episode.md:41`
- **Text:** "Someone has chalked "Cicada?" beside the chip. The tram arrivals know the city thinks cicada marks are lucky." / "he tells them never to scrape one, the city thinks them lucky." / "heard the conductor say the violet marks are lucky."
- **What is wrong:**
  - `kurose.cicada-link` is **open** ("never settle these in passing"; "let the two sit side by side before anyone links them"; decide by "before the first scene that shows both"). The Hearing's Because links them for the table.
  - Canon's Tanabe (`hideo-tanabe.the-marks-were-here`) says the marks "were on his tram line before he started working it" and warns passengers off scraping a **cicada emblem**. The Book merges the two, so the violet marks themselves become lucky cicada marks, which canon never says.
- **Fix:** On the tram, keep the two things apart: "the marks were here before me", and separately "don't scrape the cicada, it's lucky", about a cicada emblem. Delete the Hearing's `came-by-tram` Because.

### 5. "Article nine" is an invented right to disobey, and the hearing cannot answer it
- **Where:** `canon/book/c1e2/02-the-lesson.md:79`; `canon/book/c1e2/09-the-hearing.md:28` and `:116`
- **Text:** "It may not require you to stand by while somebody is hurt who you could help. That is article nine." / "+2 for whoever learned article nine, and they can cite it".
- **What is wrong:**
  - Nothing in canon has this clause; `grep` finds it only in these two pages.
  - It gives disobeying Vetch a legal basis. That undercuts `directorate.orders-serious` (decided: "the most serious thing a candidate can do") and D089's settled reward ("standing up to authority when it is clearly in the wrong").
  - It makes the Deputy Director's ruling, "You were wrong" (`deputy-director.the-ruling`), contradict the charter in front of him.
  - The Hearing gives Takamine no reply to a player who cites it.
- **Fix:** Cut article nine. Satoru teaches what an order may and may not require in general terms (canon `transparency-advocate.satoru`), and the +2 stays as "knows the procedure". If Ingram wants it kept, write Takamine's answer, which still rules them wrong, and ask her first.

### 6. First Contact has no ending when tracks get through, or when the party withdraws
- **Where:** `canon/book/c1e2/07-first-contact.md:110`, `:114`, `:123`, `:128` (and `:133`, `:138`)
- **Text:** "The duty lance under Lieutenant Mizuno is twelve minutes out. It arrives when the work is done." / "all withdraw: ... The ferry and the waterfront take the other two" / told: "Section Nine stopped them, but not before one reached..."
- **What is wrong:**
  - The page drops its own encounter's safety net (`canon/encounters/c1e2-first-contact.json:29`: "Help in steps, only if it goes badly: the harbour battery... then the duty lance... arrives early"). When tracks two and three reach their targets, nothing ever stops them.
  - Every hurt landing's `told` says "Section Nine stopped them", which is false for a party that withdrew.
  - "Nobody hurt" says they "went against Vetch's order", which is false when some obeyed.
  - The landings are single stamps, but two or three targets can be hit in one fight.
- **Fix:** Add a Do card, "Help in steps", from the encounter file. Add a landing for "They withdrew", with an honest `told` line. Write the hurt landings so they can be combined (each sets its flag), and use `told` text that doesn't credit Section Nine unless they fought.

### 7. If they came back empty-handed, the Rand trail contradicts itself across three scenes and canon
- **Where:** `canon/book/c1e1/11-flood-tunnel.md:27`, `:152`, `:157`; `canon/book/c1e1/09-the-train-back.md:47`; `canon/book/c1e2/01-as-discussed.md:81`, `:110`, `:140`
- **Text:**
  - Flood Tunnel: "No vial, no green ink. Vetch has the empty docket and his laugh".
  - Flood Tunnel, all three landings: "At the top of the ladder Vetch was waiting with a question: which one of you is Rand?"
  - Train Back: "It goes back to Vetch tonight."
  - As Discussed: "The empty docket is on his desk, stamped RECEIVED, ONE (1) in green ink. He is in a good mood".
- **What is wrong:**
  - `shucks.rand-signs-whatever` is provisional and listed under Ink: Rand countersigns whatever paper goes in that night, including the handed-back docket, which only works if the paper goes up to Medical.
  - Flood Tunnel says there is no green ink, but the next morning there is.
  - The journal files a Rand question that was never asked.
  - Vetch is "frightened" of Rand everywhere else, but here he is in a good mood about green ink.
  - Push back and "Who signed above him" are gated `not came-back-empty`, so the green ink can't be looked at.
- **Fix:** Have Nobu send the docket "up" the same as a requisition. At the top of the ladder, let Vetch have the docket stamped RECEIVED, ONE (1) in green and ask the same Rand question. Give the Flood Tunnel landings a `told` line without Rand for this path. Remove the `came-back-empty` gate on "Who signed above him".

---

## Medium

### 8. Refusing the docket (or walking out of Assembly) leads to a hearing nobody can run
- **Where:** `canon/book/c1e1/06-kit-issue.md:98`; `08-the-errand.md:131`; `09-the-train-back.md:66`; `04-assembly.md:136`
- **Text:** "play it as a cut-away in The Train Back" / "cut to them in The Train Back" / "The refuser comes off the Deputy Director's office stairs... Ask what they told him."
- **What is wrong:** No card, check or results exist for this hearing, and no `refused-docket` flag is declared, so no later scene can react. The canon Errand scene has a `the-hearing` beat for exactly this case (the docket, or walking out of Assembly), with its own lines. The Book's Assembly walk-out gets only a name in the book.
- **Fix:** Add a `refused-docket` flag, set by an If-they or a choice in Kit Issue. Add a Talk card in The Errand that reuses Flood Tunnel's hearing card, with `only if: refused-docket`.

### 9. The players are expected to know they get their machines tomorrow, but nobody has told them
- **Where:** `canon/book/c1e2/04-the-night-off.md:29`, `:40`; `canon/book/c1e2/05-hangar-two.md:28`
- **Text:** "where your machines are waiting for tomorrow" / "Sleep. Tomorrow you get a machine." / "the machines you were promised".
- **What is wrong:** Nothing in Episode Two before this puts a machine day on the schedule. Vetch's fortnight (`01-as-discussed.md:134-137`) is the sea wall, inventory, drains and audits. Canon's pencil has an order from above Vetch for familiarisation (`shucks.rand-the-override`), and the plan has Taka told by somebody. "You were promised" also reverses the plan's "not what anyone was promised".
- **Fix:** Put the familiarisation order into the muster read-aloud: a second paper Vetch did not write, "Section Nine, Hangar Two, 0700: machine familiarisation". Change "you were promised" to what the plan says.

### 10. The Apron's read-aloud and `told` line assume the ferry and range are unhurt
- **Where:** `canon/book/c1e2/08-the-apron.md:30`, `:143`
- **Text:** "Out on the ferry, every passenger seems to be at the rail at once, and they are cheering. Up on the range, the crews are already running towards you" / told: "the ferry cheered, the crews came running".
- **What is wrong:** The page's own Because lines for `ferry-hurt` ("Soma is still pulling the last passengers out") and `range-hurt` (Tomoe strapped up, stretchers) contradict a read-aloud the GM has just spoken, and the journal records a cheer that didn't happen.
- **Fix:** Split the Open by flags (`if not ferry-hurt` / `if ferry-hurt`), or make the Open neutral ("the water off the point is flat again") and let the Because lines carry the cheer or the cost. Do the same for the `told` line.

### 11. Slack Water's `told` lines record finds the players may have missed
- **Where:** `canon/book/c1e2/03-slack-water.md:99`, `:104`
- **Text:** "Under the weed was an old violet stencil; in the rocks below, a split crate; on the water, a patch the gulls would not land on."
- **What is wrong:** Each find is behind a check whose failure is "Driftwood", "Gulls, being gulls" or "They paint straight over it". The Story So Far would still tell every player they found all three.
- **Fix:** Make the `told` lines conditional on the flags (add `found-the-stave` and `saw-the-slick` if they are needed), or limit them to "the sea wall was scraped and painted before the tide".

### 12. In Intake Medicals the needle comes after the result, and a refuser is still told "irregular"
- **Where:** `canon/book/c1e1/03-intake-medicals.md:70`, `:72-77`, `:140`
- **Text:** "Last, to each of them alone... "Your screen came back irregular."" and then "Choice · The needle".
- **What is wrong:** The page runs the result before the test. A player who picks "Refuse" has already been told the screen came back irregular. The `told` line also says "All six of you were told... irregular", even when one of them refused.
- **Fix:** Put the needle choice before the "irregular" line. Say what Shucks tells a refuser: canon only says "Their card still says Section Nine". Change the `told` line to "each of you who gave blood".

### 13. Lying on Form 12-B gets a consequence that D093 rejected
- **Where:** `canon/book/c1e2/01-as-discussed.md:84`; `canon/book/c1e1/03-intake-medicals.md:39`
- **Text:** "He has a Records slip clipped to his board: "Form 12-B, box 19: discrepancy." He asks whoever wrote it to explain, in front of the others".
- **What is wrong:**
  - D093 rejected the false-maiden-name idea because "a lie about their parents changes nothing, and doesn't need to" (`canon/ideas/book-i.md:26`).
  - "Discrepancy" implies Records knows the true name.
  - It forces a player who is hiding their family to explain it in public, when hiding or revealing is that player's own choice.
- **Fix:** Drop the consequence: the lie stands and nothing happens (the `lied-on-form` flag stays as `log`). Or make it a private, harmless note that never asks them to explain.

### 14. Nothing covers players trying to buy a vial or spirit level from the instrument maker
- **Where:** `canon/book/c1e1/08-the-errand.md:41`
- **Text:** ""Love, we make the vials. There's nothing in the bubble.""
- **What is wrong:** Telling players she makes vials all but invites "then sell us one", and no If-they line covers it. The plan has her sell a real spirit level for forty credits, and canon `shucks.rand-signs-whatever` expects "the receipt for a vial they bought" as one of the papers Rand can sign. The Train Back's filing choice has no "hand in what we bought" option.
- **Fix:** Add "If they buy one: forty credits for a level, more for a sealed vial, with a receipt". Add a fourth option at the hatch, "Hand in what you bought", which comes back stamped in green.

### 15. The crates in the drains have no contents
- **Where:** `canon/book/c1e1/11-flood-tunnel.md:76-79`, `:144`
- **Text:** "it is a stack of wooden crates, stamped OLD LANDING" / "carry a crate out: ... Vetch confiscates it at the top without looking inside."
- **What is wrong:** Players at the jam will open a crate, and the page never says what is inside. Canon's pencil does (`old-town-drains.what-is-in-the-crates`: rice wine, untaxed cigarettes, lamp oil, blank stamped customs forms, packed in straw, nothing violet).
- **Fix:** Add one line under Clear the jam: "If they open one: rice wine, cigarettes with no tax stamp, tins of lamp oil, a bundle of blank customs forms already stamped, all in straw. It says someone is smuggling, and nothing more."

### 16. Second Period: the GM can't tell whether a lesson's payoff needs a successful check
- **Where:** `canon/book/c1e1/07-second-period.md:34-35` against `:55-56` and `:66-67`
- **Text:** Option "The workshop | ... | Pays off tonight: +2 on the drain chamber's panels." against check "success: ... +2 circumstance on panel work tonight. fail: ... They sweep while the others work." Range option "+1 on their first ranged Strike" against "fail: Not today."
- **What is wrong:** The Notes say "the payoffs come from being in the room", but the check text gives the bonus only on a success. So it is unclear whether a failed roll loses the +2, the +1 or the Recall Knowledge, and Flood Tunnel's Because ("for whoever qualified at the range") follows the check, not the room.
- **Fix:** Pick one rule. Either the option grants the payoff and the check only adds the crit extra, or the payoff needs a success and the option line says "on a success".

### 17. "Nobody here will think less of you" is a promise the episode breaks
- **Where:** `canon/book/c1e2/07-first-contact.md:40`
- **Text:** "Disobeying a direct order means a hearing. Nobody here will think less of you for either choice."
- **What is wrong:** These are the GM's spoken words. The same page says of fleeing, "The names on the board may not stay up" (`:116`). Withdrawing leaves the ferry and the waterfront hurt, and D089/D090 build the scene so that acting is "the only sensible or heroic choice".
- **Fix:** Delete the second sentence, or replace it with the plain stakes: "Whatever you don't stop reaches the people it's heading for."

### 18. Manako messages them first, without their number, and asks about the attack
- **Where:** `canon/book/c1e2/01-as-discussed.md:85`; `canon/book/c1e2/04-the-night-off.md:17`; `canon/book/c1e2/10-the-names.md:22`; `canon/book/cast.md:140`
- **Text:** ""How did it go? M."" / ""I hear there was excitement on the island this morning. Were you in it? M.""
- **What is wrong:**
  - The player holds his number. He has no way to reach them unless they wrote to him first.
  - His own cast entry says he "hopes they will message".
  - D044 asks that every Manako scene be "carefully managed for secret leaking and premature exposition". The founder of Cicada showing interest in the first contact the same day draws exactly the line the players must find themselves (`manako.cicada`).
- **Fix:** Make every message a reply that follows a player's own message. Cut the Names message, or make it a reply to whatever they told him.

### 19. Vetch's fortnight: who wrote it, and its dates
- **Where:** `canon/book/c1e2/01-as-discussed.md:160`, `:135-136` (against `:76` and `canon/book/c1e2/_episode.md:9`)
- **Text:** "The roster for the fortnight was filled in overnight by someone above him" / "Quarter four inventory, Monday through Thursday. Drain inspection Friday" / "Following week, stores audit support".
- **What is wrong:**
  - The episode's point is that Vetch "gives Section Nine a fortnight of drudgery" (canon pencil `section-officer.takes-the-credit`), and the Secret moves that to an unnamed superior. It also includes "Drain inspection: you've done drains", which only Vetch would write.
  - Day 1 was Monday, so Day 2 is Tuesday. "Monday through Thursday" plus "following week" makes three weeks, and the rest of this week goes unaccounted for.
- **Fix:** The roster is Vetch's own work, written up overnight out of spite, and that is the joke. Keep "someone above him" for the civil-assistance order. Dates: "Rest of this week: inventory. Next week: drains and the stores audit."

### 20. Wren and Shucks remember the wrong day
- **Where:** `canon/book/c1e1/04-assembly.md:131`; `canon/book/c1e2/09-the-hearing.md:56`, `:22`
- **Text:** Assembly (Day 1): "read every name on the board this morning" / Hearing (Day 3): "she read their names off the board yesterday morning" / Hearing: "winks at whoever he winked at yesterday".
- **What is wrong:**
  - The two pages give two different days for when Wren read the names, and neither matches accepted `comms-officer.attitude` ("she read their names off the board that morning", sourced to the sortie scenes). The Hearing line also tells a fact that canon marks `told: later`.
  - The wink was at Assembly on Day 1, which is two days before the hearing on Day 3, not "yesterday".
- **Fix:** Wren read the names off the Hangar Two board on Day 3 morning, so "this morning". The Assembly Secret becomes "she is watching who this year's intake are". Change "yesterday" to "at Assembly".

---

## Low

### 21. A crew chief greets everyone who went in early as the person who set off the work light
- **Where:** `canon/book/c1e2/05-hangar-two.md:18`, against `canon/book/c1e2/04-the-night-off.md:38`, `:63`
- **Text:** "greeted by their crew chief like an old friend: "You! The one who set off my work light.""
- **What is wrong:** The Because fires for everyone with `saw-machines-early`. The Night Off success has the crew chief "surprised and pleased", and its critfail says "Nobody sees who".
- **Fix:** "You! Couldn't wait, could you?" for everyone; keep the work-light joke for the critfail only, if the Book records that result.

### 22. A gang collector reports his own extortion to the police, and the pages assume all six went
- **Where:** `canon/book/c1e2/09-the-hearing.md:25`; `canon/book/c1e2/04-the-night-off.md:52`
- **Text:** "A Salt Dogs collector came in this morning with a story about six Directorate candidates at the Paper Lantern." / "Shige weighs six Directorate candidates".
- **What is wrong:** A protection collector walking into a police station to tell that story is out of character. "Six" is wrong whenever only some of the six went over the wire.
- **Fix:** "Word on the waterfront this morning is that some Directorate candidates faced down a Salt Dogs man at the Paper Lantern." Change "six" to "these Directorate candidates".

### 23. Shucks's lines in Episode One are a little off
- **Where:** `canon/book/c1e1/03-intake-medicals.md:87`, `:84`, `:116`; `canon/book/c1e1/06-kit-issue.md:19`
- **Text:**
  - "pats their shoulder with the hand that wandered off"
  - "Ask me again in a month." He means the month.
  - "Shucks. Yes, that one."
  - Nobu: "Shucks said you were sharp this morning."
- **What is wrong:**
  - The hand that wandered off is Rand, and he wears a prosthetic in its place (`shucks.rand`, decided).
  - "He means the month" promises an answer he is forbidden to give.
  - "Yes, that one" comes before the founders' names are told (First Period), which the plan flags for rebuilding (`canon/plan/chapter-01.md:156-157`).
  - Shucks gossiping about the six to Nobu breaks `shucks.not-a-guardian-angel` ("entirely unremarkable"). Its condition, `know-all-six`, is also something Nobu cannot know.
- **Fix:**
  - "pats their shoulder with his gloved hand".
  - Change the month line to "Ask me again when I'm allowed to answer."
  - Rephrase "Yes, that one" for a table that hasn't heard the names.
  - Cut Nobu's line.

### 24. Small mechanical slips
- **Where:** `canon/book/c1e1/04-assembly.md:53` and `:148`; `canon/book/c1e1/09-the-train-back.md:45`; `canon/book/c1e2/04-the-night-off.md:68` and `05-hangar-two.md:17`; `05-hangar-two.md:66`
- **Text:**
  - Assembly: staying seated gives `[vetch -1]`, and the landing gives `[vetch -1]` again.
  - Train Back: "takes it without reading it: "A vial?""
  - A Hero Point for an early night appears on both pages.
  - Brack's crit: "their machine's simple ability works one step better".
- **What is wrong:**
  - Staying seated for the anthem moves Vetch two steps, from indifferent to hostile, in scene 4.
  - Nobu reads the paper in the same sentence that says he doesn't.
  - The early-night Hero Point could be awarded twice.
  - "One step better" has no rule a GM can apply.
- **Fix:**
  - Drop the landing's `[vetch -1]`.
  - "takes it without looking up: "Requisition? Medical countersigns those.""
  - Give the Hero Point on one page only.
  - "+1 circumstance on its first use this morning".

### 25. Sentences that sound like something and say nothing, or say something false
- **Where:** `canon/book/c1e2/05-hangar-two.md:40`; `canon/book/c1e1/11-flood-tunnel.md:104`; `canon/book/c1e1/02-the-road-in.md:56`; `canon/book/c1e2/09-the-hearing.md:35`
- **Text:**
  - "He goes quiet for a moment at "hydraulic compensation" and doesn't explain why."
  - "Their next refused order goes over his head."
  - "the same as nothing else they own."
  - "Every voice you heard on the radio this morning came from somewhere in this room."
- **What is wrong:**
  - Nobody says "hydraulic compensation", and the quiet points at nothing.
  - "Over his head": he is the one who hears refusals, so there is nothing above him to go to.
  - "The same as nothing else they own" gives no detail.
  - The read-aloud is false: Vetch spoke from the range tower, Mizuno from his Frame, and the range officer from Range Control.
- **Fix:**
  - Cut the "hydraulic compensation" sentence.
  - "Their next refused order is heard with this one on the table beside it."
  - "deep violet, a shade they'd know again".
  - "Wren's voice, and every track she called, came from this room."

---

## Summary

The GM Book's grammar works: an Open, a Board and Landings make every scene runnable from one page, and the Because carry-forward is consistently good. The weak points are a handful of real canon leaks (Rupiah, Nozomi, the cicada link), one decided fact contradicted outright (the cult's Sap behind the morning), an invented rule (article nine), and branches that stop where players would obviously go: withdrawing, refusing the docket, coming back empty-handed, and opening a crate.
