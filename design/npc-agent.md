# The NPC Agent

*Set up 2026-11-22 at Ingram's request (beads epic `bi-my1`): a session whose one job is to make NPCs, creatures and hazards that
work in Foundry under SF2E, with their tokens and art, and that other agents can ask for work. This is its handbook: how each kind is
made, where the exact answers live, and how the work is proved. `/npc` loads it.*

## What it makes, and where each kind lives

| Kind | Who it is | Its file | How it is made |
| --- | --- | --- | --- |
| **Person** | anyone with a name in the story, a regular, a walk-on | `data/npcs/<id>.json` | a row in `data/campaign/npc-roster.json`, then `npm run npcs` (the NPC Generator, `design/npc-generator.md`). **Paizo's NPC galleries first** (below): a row with `reskin` makes the file's `reskin`; a row with `archetype` and bands only when nothing there suits. Never hand-edit either. |
| **Foe** | a creature or a nameless fighter: dock toughs, a harbour crab, a robot | `data/creatures/<id>.json` | a recipe, then `npm run npc-agent -- make <recipe>` |
| **Hazard** | a trap, an environmental hazard, a haunt; simple or complex | `data/hazards/<id>.json` | a recipe, then `npm run npc-agent -- make <recipe>` |
| **Shipped creature** | something sf2e already has (the giant centipedes) | nothing: the roster's `existing` list names the compendium actor | add it to `existing` in the roster |
| **Reskin** | a Paizo creature or hazard (sf2e, pf2e, a module) with its words changed | `data/creatures/<id>.json` or `data/hazards/<id>.json` | find it with `npm run npc-library -- find`, then a `reskin` recipe |

Before making anything new, look for it: `node tools/story/story.mjs context <name>` for a person, the roster for anyone already
statted, and the compendium library (`npm run npc-library -- find ...`, below) for a creature or hazard Paizo already built. Ingram's rule: recycle
before inventing, and few new people ("60+ is a huge cast").

Everything is written `drafted`. Nothing above it is ever written by this agent (`assertNotPromotedStatus`).

## A recipe

A recipe holds **bands**, never numbers: the number for a band at a level comes from GM Core's tables, extracted from the SRD mirror
(`tools/reference-extract/output/creature-building-math.json`, `hazard-building-math.json`). The recipe is kept inside the file it
makes, and `npm run npc-agent:check` fails if a file no longer matches its recipe.

```json
{ "kind": "creature", "id": "dock-tough", "name": "Dock Tough", "authoring": { "status": "drafted" },
  "build": { "archetype": "roadmap-soldier", "level": 1, "traits": ["human", "humanoid"],
             "skills": [{ "skill": "athletics", "band": "high" }],
             "strike": { "name": "Boathook", "attack": "high", "damage": "high", "damageType": "piercing", "traits": ["reach-10"] } },
  "add": { "abilities": [{ "name": "Reactive Strike", "actionCost": "reaction", "trigger": "...", "effectText": "..." }],
           "lore": [{ "name": "Dock Lore", "band": "high" }], "languages": ["common"], "alliance": "opposition" } }
```

- `build` goes to `core/npc-generator/statblock.mjs#buildStatblock`. Archetypes are in `data/campaign/npc-archetypes.json`: nine for
  people, and **GM Core's five Base Road Maps for foes** (`roadmap-brute`, `-skirmisher`, `-sniper`, `-soldier`, `-skill-paragon`),
  worded to the book. `bands` overrides any of an archetype's.
- `add` is what GM Core leaves to the designer: abilities, resistances, weaknesses, immunities, senses, speeds, languages, a ranged
  strike, Lore (a band or a number), alliance. Write abilities with Foundry's inline syntax so the sheet rolls them:
  `@Check[reflex|dc:18|basic]`, `@Damage[2d6+4[bludgeoning]]`.
- A hazard's `build` goes to `core/npc-generator/hazard.mjs#buildHazard`: `level`, `complex`, `stealth` and each way to `disable` it
  as a band (extreme, high, low) or a DC checked against the table, `physical` (AC and saves as bands; Hardness, HP and Broken
  Threshold from the table) or `false`, `saveDc`, `strikes`, `abilities`, a `routine` for a complex hazard, `reset`. In any text,
  `{{saveDc}}` and `{{damage}}` become the table's numbers.
- `token` (optional, any kind) overrides the token policy below: `disposition`, `actorLink`, `displayName`, `displayBars`.

Read any recipe or file as a stat block with `npm run npc-agent -- show <file>`. The four test recipes in
`test/fixtures/npc-agent/` are worked examples of every field.

## The compendium library, and reskins

Ingram, 2026-11-22: the NPC galleries and adventure compendiums are "an absolutely massive wealth of useful information", and "Some
NPCs can be 'reskinned' (ie, the same or similar statblocks but changed wording to make them fit the requirements)". So, before
building a foe from bands, look for one Paizo already built.

**The library** (`npm run npc-library -- <command>`, `tools/npc-agent/compendium.mjs`) indexes every creature and hazard in every
pf2e-family compendium on this machine: sf2e's own packs, the **pf2e system installed in the local Foundry** (8.7.1, installed through
Foundry's Setup with Ingram's permission on 2026-11-22: Monster Core 1 and 2, **NPC Core**'s 271 people, every Adventure Path and
Society bestiary, Kingmaker's included), and the Data folders in `tools/npc-agent/sources.json` (her server backup's paid modules,
Mercenary Marketplace's 373 NPCs among them). 8,767 on 2026-11-22. Packs are read as bytes, never opened, so a running Foundry is
never disturbed; the index is Paizo's licensed content, gitignored like the packs. Rebuild it with `index` after installing anything.

- `find [words] --type npc|hazard --level 2|1..3 --trait t --source pf2e --has "Reactive Strike" --like roadmap-brute --limit n`.
  Every creature's AC, HP, Perception, saves, Strength, Dexterity, best attack and its damage are graded against GM Core's bands for
  its level, so `--like` ranks by how close it is to an archetype (1.00 = every band the same).
- `show <uuid | name>` prints its stat block with its bands and every ability's text; `--json` the whole stored Actor. A name in both
  systems (Giant Centipede) means sf2e's.

**A reskin** is a recipe of kind `reskin`: `from` (a uuid from `find`), and only what changes: `adjustment` (elite or weak: sf2e's
own field, whose +2/−2, hit points and level shift sf2e applies itself; GM Core's numbers for this are in `sf2e.mjs`'s
`getHpAdjustment`, not missing as an older note said), `rename` (items), `replace` (words throughout its texts: pirate → bosun),
`drop`, `traits`, `size`, `notes`, and `add` (abilities, strikes, Lore, as for a made creature). The whole base Actor is copied into
the file, so it builds anywhere and keeps everything Paizo wrote: rule elements, spells, auras, inventory. Links into pf2e's packs are
re-pointed at sf2e's item of the same name (conditions, spells, actions, the ability glossary), or become their own label as plain
text; `make` and `show` list anything still foreign or any word sf2e does not know, and that list must be empty before it ships.
`test/fixtures/npc-agent/smugglers-bosun.recipe.json` is the worked example (NPC Core's Pirate, made weak: level 1, AC 15, HP 22 in
Foundry, its Boathook at +8).

**Ingram's standing rule (2026-11-23): Paizo first, for everyone.** "If it's a monster look for a monster that is close first and
reskin it. If it's an NPC start in the NPC gallery and only create something from scratch if nothing is there that would be
suitable. Reword things to make it more Kurose sounding." So a person starts in NPC Core (`npm run npc-library -- find <role words>
--source pf2e --type npc --level <n-1..n+1>`, then `show`), and their roster row carries `reskin`: the recipe above without its id
and name (`from`, `adjustment` to land on the scene's level, `rename` and `replace` into Kurose's own words, `traits` for their
people, `notes`), and `level` equal to what it comes out at. `npm run npcs` writes the whole Paizo Actor into the person's file
(`reskin`, in place of `statblock`); the sync builds them from it with a person's rules on top (their name, neutral, a person's
linked token, their art). An ability whose automation points at a pf2e effect sf2e has no copy of keeps its aura and words and
loses only the effect: `unautomate: ["Air of Authority"]` (the GM applies it by hand). Sergeant Banba is the worked example:
NPC Core's Watch Officer, made weak, his warhammer a long truncheon, his crossbow a service carbine, a lizardfolk.
A person's recipe can also fit the borrowed NPC to who they are: `skills` (a modifier, or null to remove), `perception`,
`languages`, `speeds` (`{ land, swim, ... }`) and `senses`, the last three from their people (looked up in PF2E's own ancestry
data); an elite or weak base starts at full HP, as sf2e's own switch leaves it. Spend effort by importance, but build for how they
are met (Ingram, 2026-11-23): Manako is NPC Core's Exiled Revolutionary at level 10 with every weapon and Sneak Attack dropped, a
chemist's skills and Kurose Lore, because he is met in talk. All thirteen of The Road In's and the Mind's Eye's people are built
this way. A person whose people are not the base's own can also take `immunities` (a resistance to the same thing goes) and
`allSaves`, the note under the saves, rewritten or cleared with "" where it no longer holds: Doctor Mordant (2026-11-24) is NPC
Core's Peerless Healer at level 15 made a skeleton, with Monster Core's skeleton immunities, darkvision and Necril, and the
"+2 status vs. poison and disease" cleared. A person with a held-back true name ships under their public one: the file id, the
Actor, the token and every path name only that.

Choosing between the two: reskin when a Paizo creature already does the job (the closer `--like` is to 1, the less there is to
change), because its abilities were designed and tested; build from bands when nothing fits, or when the creature is simple.

## A person's whole story first, and everybody can lie

**Read the whole story before the statblock.** Before building, ruling on or describing a person, read their whole brief
(`node reviews/plot-2.0/tools/plot.mjs brief <card id>`: card, decisions, secrets, voices, events) and every section of
DEPTH.md it lists. Never build from one scene's gallery entry alone. On 25 November Evangeline Bright was built from her
Assembly entry as "a mitflit, very perceptive, with no Deception skill, since she never lies", and Ingram called it "a big red
flag", proof of not having read "the characters actual story at all": her own record makes her Baldwin's eyes on the island for
thirty-six years, with a face that tells nobody anything.

**Build for the use, from the whole story.** Ingram: "If you had read Evangelines actual history before doing the stat block
you'd know she was a spy. That's clearly an obvious failure of research and a big one." Her own rule of 23 November stands: "If
it's an NPC start in the NPC gallery and only create something from scratch if nothing is there that would be suitable", and
"the current use case is more important than the overall importance to the plot". But "the more important a character is the
more effort should go into it": "Manako needs a rich statblock and very high level, but a social orientated one". So:

- the shape follows how the person is actually met (talk, a look, a fight), from the gallery first;
- the level and the numbers follow who they are in their whole story, never one scene's picture of them. Evangeline was built
  as talk, which was right, but as a stock level 6 with no Deception, which her story contradicts;
- a major person waits for the Plot Agent's short "who they are"; the working file says what was read (the brief and the
  sections it lists), and the Plot Agent reads the finished sheet against the person's story before it goes to Ingram
  (`reviews/plot-2.0/TEAM.md`).

**Everybody can lie, and nobody is a template.** Ingram, 25 November: "Can we not just assume that characters have internal
motivations, things they don't want to speak about or things that they are covering up?" That is a default, not a quota: nobody
is denied an inner life, and nobody is handed a secret to fill a box (she called "every speaker wants something, hides something
and has a tell" the opposite error). Her "she never lies" was only ever about what a person tells the players (Evangeline tells
them the truth: that the few mitflits in the city are treated like vermin), never a missing skill. So:

- every person has a Deception fitted to their life, from their Paizo base or set to a GM Core band: high for a keeper of
  secrets (Takamine's Advisor Deception), ordinary for an ordinary person, never dropped because someone is honest;
- no text of ours on a person says they never lie as a trait of character; say what they are, plainly.

The one exception is Mr. Ibuki, who cannot lie because of a Fey's curse, literally and by her design (C83, S-ibuki-curse). He is
on the allowlist in `tools/npc-agent/honesty.mjs`. That file reads our words on every person, and a roster row that sets
`skills.deception` to `null`, and `npm run check:npc-agent` prints what it finds as warnings, before it opens Foundry: a phrase
is caught, but only the person's story says whether it is wrong (Ingram approved the warning on 25 November).

**Mitflits** (the Rules Agent's ruling, 25 November, from the Plot Agent's reading of Evangeline's sheet). In this story mitflits
are the makers' own people, and "gremlin" is a slur that people in the story use. So a mitflit's sheet is Small and humanoid,
with darkvision. It carries no fey, gremlin or tech trait, and no weakness or resistance: sf2e's fey and gremlins have cold iron
weakness 1 to 3, and some have fire weakness or cold or electricity resistance. Never start one from sf2e's own gremlins (botnib,
gubbin, clangit, gnackle, grabzit, jixjem); start from an NPC Core gallery entry and make it Small, as Evangeline Bright is (the
Gadgeteer, rebased to 12). No public text on a mitflit's sheet says gremlin or goblin. A tongue sf2e has no language for goes in
the languages' free text (`languageDetails`): Evangeline's Minkaian. sf2e 1.4.1's lang/en.json does have a "Minkaian" label (and
an "Iruxi"), but only because it carries pf2e's lists: its own language list (`Zr` in sf2e.mjs, which is
`CONFIG.PF2E.languages`) is built from the sf2e sets alone, and the NPC sheet drops any key not on it. A `minkaian` in
`languages` was tried on 25 November and the sheet showed only Common. So look a tongue up in that list, not the labels,
and look at the sheet. Only two feats in sf2e's packs key on the fey trait, so
nothing needs replacing. A test now holds three of these, by her yes of 25 November ("Yes, add it"): no mitflit's sheet carries
the fey trait, the gremlin trait or a cold-iron weakness (`test/npc-mitflit.test.mjs`, which reads the Actor the sync makes). A
mitflit is marked by `ancestry: "Mitflit"` in its data/npcs file, as Evangeline's is; the test fails if she is not marked. The
ancestry catalogue is left without a Mitflit on purpose, because the Induction terminal offers its entries to players. The rest
of this paragraph is how to build one, not a check: a check needs her yes (D78 as changed).

## How it becomes a Foundry Actor

Pure generators in `module/blank-inheritance/scripts/core/generators/` (no Foundry globals) turn a file into Actor data:
`npc.mjs` and `creature.mjs` (sf2e `npc` type, sharing `combat-statblock.mjs`), `hazard.mjs` (sf2e `hazard` type).
`npm run npc-agent -- actor <file> [--out x.json]` prints it: Foundry's Actor > Import Data, or `Actor.create(data, { keepId: true })`.
The Actor's id is `deriveFoundryId(<id>)`, so a re-made Actor replaces the old one.

**People are neutral** (Ingram, 2026-11-22: "Yes, make them neutral"): `npc.mjs` writes `system.details.alliance: null`, sf2e's
neutral, unless the file or the roster row says `alliance` (only the lender's men and the tug-hands are `opposition`). Left unset,
sf2e counts a non-player actor as opposition, so every talk-only person used to inflate its encounter XP window. A person already in
the world is put right in place at the next sync (`npc.mjs#sideUpdate`: alliance and token disposition only, never a rebuild).

**Tokens** (`prototype-token.mjs`): a person is linked and neutral (friendly if `alliance: "party"`, hostile if `"opposition"`); a foe
is unlinked and hostile (a `unique` foe is linked); a hazard is unlinked and hostile with no bars. Name and bars show to the GM only:
a name the table has not learned must never show, and foes' hit points are not the players' to read. Every token gets the Dynamic
Ring, coloured by faction (`token-ring.mjs`). **Size is never set by us**: sf2e sizes the token from the actor's size when the Actor
is created (a Large crab is 2 by 2) and keeps it in step.

**Art**, for any kind:

1. The picture goes in `artwork/` (gitignored), Ingram's art first (1990s OVA cel; see her art notes).
2. An entry in `data/campaign/asset-registry.json`: `category: "character-portraits"`, `assignedTo: { kind: "npc" | "creature" |
   "hazard", ref: <id> }`, and the asset's own `id` equal to the ref.
3. `python tools/token-ring/crop_ring_subject.py` (the circle-cropped token subject, in `assets/tokens/`) and
   `python tools/token-ring/stage_npc_portraits.py` (the sheet's picture, in `assets/stage/`). Give both `--registry` a file of
   only the entries you are staging, so nothing old is re-staged into the module.
4. The sync and `npc-agent actor` pick both up. Put the art on `prototypeToken.texture.src`, never `ring.subject.texture`
   (`token-ring.mjs` says why).

**A person's art is never staged under their name** (the Boss Agent's standing rule, 2026-11-23). A token's texture path and a
sheet's picture reach every player's browser, a hidden token's included, and `assets/tokens/manako.webp` is a name in all but
spelling. So every PERSON (not only the held-back ones: nobody judges who is held back on which page, and a name that becomes
secret later cannot leak through an old file) is staged as `portrait-<hash>.webp`, the hash of their npc id
(`core/staged-art.mjs#stagedArtId`, the same in `crop_ring_subject.py#staged_art_id`). Their registry entry carries it as
`stagedAs`; the crop tools write it, and the sync and `npc-agent actor` point the token and the sheet at it. A Book page names a
person's card art by the same neutral id (`portrait: portrait-…`). Foes and hazards keep their ids. `test/staged-art.test.mjs`
fails if any staged file name, or any Book page's art id, holds any person's npc id or any of their names in
`reviews/plot-2.0/ledger/cards.md`. Since bi-a8g (2026-11-24) the deploy refuses the same files before anything is sent
(`tools/module-sync/person-art.mjs`, one list shared with that test), because a stager run by hand put held-back names back
under assets/stage. `tools/token-ring/stage_npc_portraits.py` is the one stager of stage pictures; the old
`tools/assets/derive-stage-portraits.py` only runs it. A faceless card the Book asks for by its own id (the cold open's four
shapes, the generic coats) is registered as kind `generic`.

**What reaches the live world by itself:** everything in `data/npcs`, `data/creatures` and `data/hazards`, as GM-only Actors, at a
GM's login and within a couple of minutes of a deploy (Ingram, 2026-11-22: "Yes, sync them"). Both new folders ship with the
campaign data (`tools/module-sync/stage-campaign-data.mjs`), and the content sync makes each with `foundry/sync.mjs#runRealFoeCase`:
no approval gate, as for people, because a GM-only sheet finalizes nothing a player sees; a reskin's pf2e links are mended against
the world's own sf2e packs (`sf2eRelinker`). **So a file made here is in her world within minutes: make test files only under
`test/fixtures/`, never in `data/`.** Making this work found an older fault, fixed the same day: the world sync's clean-up counted
only episodes as still managed, so it deleted every synced person (and would have deleted every foe) straight after syncing them;
it now keeps everything the run handled (`core/world-sync.mjs#processedSourceIds`).

## Attitudes: one ledger, changed from both sides

Ingram, 2026-11-22: attitudes must be "a system ... that allows two way communication, ie that you could change the attitudes from
your place and that during a session I can use the [GM Book] to update an attitude as I'm running the scene"; she chose this design
the same day ("Yes, build it"). sf2e itself has no attitude tracking for NPCs.

- **The ledger is the GM Book's run state** (the `bookState` world setting; `core/book/state.mjs`): `attitudes` (each person's step,
  hostile to helpful), `attitudeLog` (every change: when, who, from, to, why, `by` gm | outcome | haunt | card | claude | migration,
  and where) and `attitudeRequests` (the repo's requests already applied). Pure rules: `core/attitudes.mjs`; Foundry side:
  `foundry/attitude-ledger.mjs`, which writes only through `book.mjs#updateBook`, the Book's one write queue.
- **One attitude per person.** A person is keyed by their Book cast id (`vetch`); their data file (`section-officer`) works anywhere.
  The haunts' regulars and the Character Card read and write the ledger now: a place keeps its own history, upgrades and setbacks,
  and a faction its own standing (a group's grudge), but no longer a regular's step. The old copies (the haunts' per-place
  attitudes, the Card's Actor flag) are folded in at each world sync, without overwriting anything the ledger already holds.
- **In a session (her side):** the Book's dial on each person (a page's Play part), a page outcome's ▲▼, a haunt's shift, the
  Character Card. Each is logged with its reason.
- **From here (my side):** `npm run attitudes -- set <person> <step> --why "..."` or `-- shift <person> <+n|-n> --why "..."` adds a
  request to `data/campaign/attitude-requests.json`. Auto-sync ships it, and the world sync applies it once (a GM's login, or a
  couple of minutes after a deploy if a GM is in), saying "Attitudes changed by Claude: ..." on its update card. A request it cannot
  apply (a person it doesn't know, a step that isn't one) is refused once and reported on the card; fix it under a new request.
  Always give the in-world reason: she reads it on the card.
- **Reading it:** `npm run attitudes` (everyone's step, who has moved), `-- log [person]` (the history), `-- pending` (requests not
  applied yet). It reads the newest copy the Book files in the server's `storage/` (a moment after each change), read-only, and
  keeps it in `harvest/attitudes/book-state.json`. Read it before writing anyone's scene.
- **Proof:** `test/attitudes.test.mjs`; `npm run check:attitudes` in the playtest rig (after `node tools/playtest/pt.mjs build
  --no-art --no-video --no-audio`; the local test world's module copy has no Book data): a real click on the Book's dial, a haunt
  shift, a real click on the Character Card, a request applied once and a bad one refused, and the way home, 9 checks, all passing
  on 2026-11-22. It saves the world's attitude settings first and puts them back.

## Where the exact answers are

The rule: when a question is about what sf2e or Foundry does, read the source, do not remember pf2e.

| Question | Where |
| --- | --- |
| An npc Actor's stored fields | a shipped one: `tools/pack-extractor/read-pack.mjs#readPackDocuments` on `gamesystems/sf2e/packs/*bestiar*` (embedded items are `actors.items` entries), and `gamesystems/sf2e/template.json` |
| A hazard's fields | `gamesystems/sf2e/sf2e.mjs`, `HazardSystemData = class` (about line 115256); and the shipped hazards |
| Is a word real (trait, immunity, sense, language, frequency) | `test/fixtures/npc-agent/sf2e-vocabulary.json`, exported from the running system's `CONFIG.PF2E` by the live check. **Not** "seen in the packs": "drowning" passed that and the sheet showed "undefined" |
| Token size, default image, sight | `sf2e.mjs`, `ActorPF2e.createDocuments` (about 31429) and `TokenDocumentPF2e#prepareBaseData` (about 27700) |
| Alliance | `sf2e.mjs` about 23507: unset means party if a player owns it, else opposition; `null` is neutral |
| Speeds | stored `attributes.speed.otherSpeeds`; sf2e derives `system.movement.speeds` (about 33057) |
| Token dispositions, display modes, document schemas | `foundryvtt/.../common/constants.mjs`, `common/documents/token.mjs` |
| Inline rolls | `design/foundry-technical-reference.md` (@Check, @Damage, @Template, with examples from the packs) |
| GM Core's numbers | the extracted tables above; the SRD mirror `reference/srd/gm-core/` (Building Creatures 989-1014, Building Hazards 979); the PDF in `third-party/pdfs/` |
| Encounter budget for six | `reviews/plot-2.0/GM-CORE.md` (120 / 180 / 240 XP) and `reference/tables/encounter-and-rewards-math.json` |

## How the work is proved

- `node --test test/npc-agent.test.mjs` (in `npm test`): GM Core's rows, the builders, every field the Actors carry, the token
  policy, the command, and against sf2e's own shipped bestiaries: every system path and Item shape we write is one Paizo's data has,
  and every word is in sf2e's CONFIG. Also `test/tier1-generators.test.mjs`, `test/tier3-contract.test.mjs`,
  `test/tier1-npc-generator.test.mjs`, and `python -m unittest discover -s test/token-ring -t test/token-ring` for the art.
- The library and reskins are in the same test file; the reskin test skips loudly on a machine without the library.
- `npm run check:npc-agent` (`tools/npc-agent/foundry-check.mjs`), in the local Foundry (`foundry-local`, port 30000; `--port 30100`
  for the playtest rig): makes every test recipe into an Actor, checks what sf2e makes of it (level, AC, HP, Strikes at their bonus,
  Lore, defences, Stealth DC, complexity, inline rolls enriched), places tokens (sizes, disposition, two unlinked copies with two sets
  of hit points, staged art loading, the reskin's level, AC, HP, items and words as sf2e computes them), opens every sheet, refreshes
  the vocabulary file, and deletes only what it made (the flag `blank-inheritance.npcAgentCheck`). `--shots <folder>` photographs
  each sheet; and it runs the world sync's own foe case on every test file (from the module's `storage/`, which is never
  pushed): built, flagged, GM-only, skipped when unchanged, a reskin's links mended. and that sf2e reads a person as neutral, an old person put right in place. 57 checks, all passing on 2026-11-22.
- **Look at the sheet.** Every check passed while the crab's sheet said "Immunities: undefined". Photograph new work with `--shots`
  (or open it) and read it before calling it done.

## Working with the other agents

- **Stagecraft and Scene Agent** owns scenes, who stands on a stage, and the cards. It asks this agent for anyone or anything a scene
  needs that has no stat block, token or art. When this agent makes or renames someone who appears in a staged scene, it tells that
  agent (the id, which scenes). How a card finds its actor is `foundry/stage-figures.mjs#actorForCard`: tell that agent before
  changing it; `tools/stagecraft/foundry-npc-check.mjs` sits between the two.
- **Map Agent** owns places. A person's home, shop or haunt that needs a place on the map goes to it (the person, the place in their
  own words, anything that fixes where it is); it does not get sited here. `reviews/plot-2.0/ledger/places.md` already names who is
  found where: if a change to a person makes a place's line wrong, tell the Map Agent.
- **Paizo Rules and Mechanics Agent** decides SF2E (and, for the flashbacks, PF2E) rules for Plot 2.0. Ingram has ruled that a scene
  is not complete while anyone or anything in it has no stat block. As it takes a scene through its process, it sends each missing
  one with the section id, who or what it is, its level and job (a fight, a talk, a hazard) and what it must be able to do; this agent
  makes it and answers with the id and the `show` stat block. Rules questions about a stat block (a building table, a routine, elite
  and weak) can go to it, and it answers with the source.
- Plot 2.0's scene mechanics (`reviews/plot-2.0/SCENE-MECHANICS.md`) name a **Foe** in a gallery entry with "its level and where its
  numbers come from: SF2E's compendium, or a stat block written here". This agent is what writes that stat block.

## Not done yet

- Spells: `spellcasting` is in the schema but no generator carries it (a caster needs a spellcasting entry plus spells copied from
  the compendium, which only the Foundry side can do).
- Machines (Frames and vehicles) are PC-grade sheets in this campaign, not sf2e vehicles: out of scope here until that design settles.
