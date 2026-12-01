# Stagecraft: the public interface

Everything here is reached through `game.modules.get("stagecraft").api`, or is a hook. Anything else may change
without notice. `api.schema.json` lists exactly this, and a test fails if the code and that file disagree.

**Version 0.25.0.** Early: the interface will grow, and while the major version is 0 it may also change. 0.25.0 added `api.rooms.setObstacles` (what a calling module keeps over the open middle while a plan is up, its round prompt and desk: the plan is laid out clear of them, as of Foundry's chat box, which it now also keeps clear of). 0.24.0 added `api.rooms.allow` (a calling module’s own switch for rooms mode on its screen), moved the GM’s key for the cards into her panel, and gave a plan’s tokens a badge. 0.23.0 added rooms mode (`api.rooms`, design/stagecraft/rooms.md): a building's floor plan drawn over the darkened stage in plain polygons, every floor a labelled sheet that unfolds when somebody reaches it, the cards hidden, the people as round tokens in the rooms they are in; `api.rooms.core`, its rules, pure; and the `stagecraft.roomClicked` hook. Behind its switch `ROOMS_SWITCH` in foundry/rooms.mjs, off. 0.22.0 added the party's deck (no new members: the party's waiting cards are drawn as tiles in a strip off the picture instead of half-size cards in its bottom corners, a player drags their own onto the stage and back, and a card's menu has "Back to the deck"; design/stagecraft/stage.md §4.2), behind its switch `PARTY_DECK` in core/party-deck.mjs. 0.21.0 added `api.cards.visibleText` (every word this screen draws on its cards, for a leak scan that reads page text). 0.20.0 added the dice (`api.dice`, design/stagecraft/dice.md): Foundry's own rolls thrown as dice on the stage on every screen, off the cards and onto the floor, then risen and turned to show their numbers; nothing is thrown until a module sets a chooser, and the numbers are always Foundry's; and the `stagecraft.diceRest` hook. 0.19.0 gave the
GM's controls a home of their own (`api.controls`: another module says where the panel stands, as the adventure's GM Book
does with a Stage key on its top row; with no home given, a small Stage key on the stage opens it) and the
`stagecraft.controls` hook; and `api.view.setMargins` now asks for every edge in earnest: a screen's home fits the WHOLE
stage inside what is left, with a little breathing room, Foundry's own sidebar, scene controls and hotbar are counted without
being asked, and the view glides home by itself whenever any of it moves (Ingram, 2026-11-21: "If things are covered by the
UI they become harder to use"). **0.18.0 was a breaking change**, found while reviewing the whole module with an eye to releasing it: `api.blocking` had become six
different things in one noun (vocabulary, movement, whole-stage switches, per-card state, staging tools and three
extension points). Split it in two: the whole-stage switches (`setLife`, `setBoard`) joined `api.scenes`; the
per-card state and the card menu's own extension point (`setSpeaker`, `setTurn`, `setBadges`, `setDown`, `setEmote`,
`setCardActions`) became the new `api.cards`. `api.blocking` keeps movement, its own vocabulary and the staging
tools — theatre's own word for where people stand and how they get there. Checked first against the only real
consumer: the adventure's own bridge had exactly six calls into the moved members, in one file, so a clean break
beat carrying the old names forward as aliases. 0.17.0 gave the party's own cards a rack (stage.md §4.2): two small
holding areas either side of the deck where a party card rests at half size until its player picks it up — built
entirely on the existing engine (a real card, a real grab, a real drop), so no new call was needed; the only
visible change to the interface is that `stagecraft.drop`'s own event may now carry `rack` (a slot id, or null).
0.2.0 added
`api.blocking` and the `stagecraft.walk` and `stagecraft.arrive` hooks; 0.3.0 added the `stagecraft.visit` hook, and a
published card whose `home` changes now goes about its routine round the new one; 0.4.0 added `api.blocking.setCover`;
0.5.0 paints chalk instead of drawing lines: the `stagecraft.chalk` hook now says which tool and colour and where, and
`api.chalkTools` lists the tools; 0.6.0 gave a card a line of text under its name (`title`, and a line break in a name does the same), and a skin a `helpers.titleBlock` to lay it out with; 0.7.0 added `api.blocking.setBadges` (short labels on a card's face, such as conditions) and `api.blocking.setTurn` (whose turn it is: lit, nobody turns); 0.8.0 added `api.blocking.keepPlaces` (where the cards stand becomes where the scene puts them; the `stagecraft.keep` hook says so); 0.9.0 added `api.blocking.setChalkBox` (the box of chalk somewhere else); 0.10.0 added `api.blocking.editStage` (move marks and the corners of zones) and the strip's "Edit stage"; 0.11.0 added `api.blocking.setEmote` and `api.emotes` (an emote on a card, shown once or kept, chosen at the table from the card's menu: a right-click on a card) and a card's `emote` and `actor`; 0.12.0 freed the view (every screen pans and zooms its own: drag the bare stage, right- or middle-drag, the wheel; a double-click or the Home key goes home) and added `api.view.setMargins` and `api.view.home`; 0.13.0 added the wings (`api.wings`: the people a scene could still bring on, shown to the GM as a tray and as faded cards where they would stand, and the `stagecraft.bring` hook when one is brought on) and `api.blocking.setCardActions` (your own things on the GM's card menu); 0.14.0 gave every card a real token on its scene (`api.tokens`: a click on a card controls its token, T aims at one, through Foundry's own `Token#control` and `Token#setTarget`); 0.15.0 let an actor provider say `link: false` (each token its own copy of the actor, so each of a pack of the same creature has its own hit points); 0.16.0 added the lighting desk (`api.lights`: a look is a named lighting state, played with a crossfade over the shared clock — eleven built-ins, a scene's own under `lighting.looks`, and `record` to keep whatever is showing under a name of its own) and `api.desk.addStrip` for another module's own strip on the desk's panel.

## api

| | |
|---|---|
| `api.version` | The interface's version, a string |
| `api.skins.register(skin)` | Add a skin: everything that makes the cards and sticks look like something. A skin is `{ id, size: { w, h }, face(person, helpers), back(person, helpers), ... }`; see `scripts/skins/paper.mjs` for the default and the fields. `helpers` is `{ loadImage(src), titleBlock }`; `titleBlock.fit(person, style)` lays a card's name, and its line of text under it, out to fit a plate of a given width and says how tall the plate must be, and `titleBlock.draw(ctx, block, rect, look)` draws it (a skin written before 0.6.0 is simply not asked to use it) |
| `api.skins.use(id)` | Choose the skin used when a scene does not name one |
| `api.skins.list()` | The ids of the registered skins |
| `api.scenes.isStage(scene)` | Does this Foundry scene carry a stage description? |
| `api.scenes.describe(scene)` | The scene's description, understood: `{ ok, usable, scene, problems }` |
| `api.scenes.validate(raw)` | The same for a description that is not in a scene yet |
| `api.scenes.setLife(scene, on)` | GM only. Routines run (on, the default) or everyone stands where they are |
| `api.scenes.setBoard(scene, on)` | GM only. The fight board: positions (zones of kind `area`) drawn plainly, with who is in each and the range bands. While it is up, a card put down inside a position docks in a free place in it |
| `api.blocking.formations` | The formations: `line`, `huddle`, `talk`, `gangup`, `panel`, `standoff`, `circle`, `queue`, `scatter`, `audience`, `position`. Each is loosened, after it is arranged, just enough that no card hides more than 15% of another |
| `api.blocking.gaits` | The ways a card can walk: `walk`, `stroll`, `hurry`, `march`, `sneak`, `scurry`, `hop`, `glide` |
| `api.blocking.routines` | What a card can do on its own: `still`, `wander`, `visit`, `patrol`, `pace`, `swarm` (see "Life" below) |
| `api.blocking.move(scene, moves)` | GM only. Send cards somewhere: `[{ id, at: [fx, fy] \| mark, yaw?, lean?, pitch?, gait?, still?, packed? }]`. Every screen walks them there together |
| `api.blocking.arrange(scene, kind, opts)` | GM only. A formation: `{ ids?, focus?: [fx, fy] \| cardId, target?, speakers?, party?, gait?, dir?, away?, size? }` (`dir`: which way a queue runs, `back`, `left`, `right` or `front`; `away`: everyone turns their back to the table to look where the formation looks; `size`: how wide the thing they gather round is, as a share of the painting's width there). Without `ids` it moves every card that is not one of the party's |
| `api.blocking.backToPlaces(scene)` | GM only. Everyone moved walks back to their `home` and takes up their routine again |
| `api.blocking.keepPlaces(scene, ids?)` | GM only. Where the cards stand now (or just `ids`) becomes where the scene puts them: their `home`, which `backToPlaces` returns them to. Resolves to how many cards' homes changed |
| `api.blocking.setChalkBox(scene, [fx, fy])` | GM only. Put the box of chalk at a point of the painting: written into the scene's description (`chalk.box`) and the stage drawn again. The `stagecraft.keepBox` hook says so. Resolves to whether it was written |
| `api.blocking.editStage(scene, edit)` | GM only. Stage by hand: `{ mark: { id, at } }`, `{ vertex: { id, index, at } }` (a corner of a zone), `{ zone: { id, dx, dy } }` (the whole zone, kept inside the painting), `{ addVertex: { id, after, at? } }` or `{ removeVertex: { id, index } }` (a zone keeps three). Points are fractions of the painting. Written into the scene's description and the stage drawn again; the `stagecraft.keepStage` hook says what the marks and zones are now. Resolves to whether anything was written. The GM's hands for it are **Edit stage**, on the wing rail's More panel |
| `api.blocking.tidy(scene)` | GM only. Every loose card walks to its nearest free mark |
| `api.blocking.registerMoments(provider)` | Offer a scene's authored blocking as buttons at the top of the GM's Scene panel (the wing rail): `provider(scene)` returns `[{ id, label, tip?, run(scene) }]`. Returns a function that takes it away |
| `api.blocking.setCover(provider)` | Say what your own interface covers over the stage (a deck of controls along the bottom, a dial rising out of it): `provider()` returns shapes in window pixels as they are now, `{ rect: [x0, y0, x1, y1] }` or `{ circle: [cx, cy, r] }`. Formations then keep everyone clear of it: no more than the bottom 15% of a card under it, a card moved back up the stage if need be. Returns a function that takes it away |
| `api.cards.setSpeaker(scene, id)` | GM only. Give someone the floor (a card's id, or `null` to take it back): a pool of light at their feet, and everyone else on the stage turns to look at them. The GM can also Alt-click a card |
| `api.cards.setTurn(scene, id)` | GM only. Light a card as the one whose turn it is (a card's id, or `null` to put the light out): the pool of light of the speaker, but nobody else turns to look |
| `api.cards.setBadges(scene, id, badges)` | GM only. Put badges on a card: up to four short labels (16 characters each, text only) drawn down the top-left of its face on every screen and kept in its published card, so a reload finds them. An empty list takes them off. Nothing is written when nothing changed |
| `api.cards.setEmote(scene, id, emote, { keep })` | GM only. Put an emote on a card (an id from `api.emotes`): shown once, as a reaction, or with `keep: true` brought round every few seconds until it is cleared. `null` clears what the card has, a habit the scene gave it included. Written on its published card (`emote`), stamped to start a moment from now, so every screen shows it together and a reload finds a kept one; the same emote again shows it again. Resolves to whether it was written |
| `api.cards.setDown(scene, id, down)` | GM only. Knock a card down (a defeated foe, a character at 0 HP: it tips over backwards and lies on the floor, dimmed, going nowhere) or stand it back up. The GM can also Ctrl-click a card |
| `api.cards.setCardActions(provider)` | Add your own things to the GM's menu on a card (a right-click): `provider(scene, cardId, card)` returns `[{ id, label, run() }]` for that card, asked each time a GM opens its menu, so it must answer at once. They come after the stage's own, and `run()` is called when one is picked. A player's menu never shows them. Returns a function that takes it away |
| `api.cards.visibleText()` | Every word this screen has drawn on its cards now, as a list of strings: each card's name (a person held back reaches this screen under the caption the table calls them, so that is what is listed), the line of text under it, and its badges, each once. The canvas draws them as pixels, so a search of the page's text cannot see them; a leak check reads this instead. An empty list with no stage on screen |
| `api.wings.setProvider(provider)` | Say who waits in the wings of a scene: `provider(scene)` returns (or resolves to) `{ people: [{ id, name, title?, portrait?, at?, size?, way?, note? }], ways?: [{ id, label }] }`. The GM's screen shows each person's face in a tray along the top of the stage and, for one with `at` (a point of the painting), a faded card standing there at the size they would be (`size` as a card's). `ways` are how someone can come on (`way` is a person's own); `note` is a line for the GM. Someone with a card on the stage already is not shown. Asked when a stage starts, whenever its scene changes, and on `api.wings.refresh()`. Nothing is written to the scene or sent to another screen. Returns a function that takes it away |
| `api.wings.setFinder(finder)` | Let the GM find anyone else to bring on, from a box on the tray: `finder(scene, query)` returns (or resolves to) `[{ id, name, portrait?, note? }]`, eight at most shown. Returns a function that takes it away |
| `api.tokens.setActorProvider(provider)` | Say who a card's token stands for: `provider(scene, card)` returns (or resolves to) an Actor, an actor id, `{ id, link: false }` (the token is its own copy of that actor, with its own hit points: a pack of the same creature), or `null`. Asked of the acting GM's screen when a card needs a token (a card that has its own `actor` is never asked) and again when its name changes; the first provider whose answer is an actor of the world wins; a card nobody answers for gets a token that stands for no actor. Returns a function that takes it away |
| `api.tokens.refresh()` | Make the tokens of the stage on screen agree with its cards, now (your own actors changed while the cards did not). Resolves when done |
| `api.wings.refresh()` | Ask the providers again, now (your own story changed while the scene did not). Resolves when the tray has been drawn again |
| `api.view.setMargins(provider)` | Say what your own interface takes along the window's edges (a drawer down the left, a bar across the top, a deck along the bottom): `provider()` returns `{ left?, right?, top?, bottom? }` in window pixels as things are now. A screen's home view fits the whole stage into what is left, with a little breathing room, centred there; Foundry's own scene controls, sidebar and hotbar are counted without being asked. The view glides home by itself when any margin moves by more than a few pixels. Returns a function that takes it away |
| `api.view.home({ animate })` | Glide this screen's view home: the whole stage in sight, clear of the margins. Call it when your interface opened, shut or changed size (`animate: false` jumps). Each screen's view is its own and is never sent: everyone pans (a drag on the bare stage, a right- or middle-drag) and zooms (the wheel, about the pointer) as they like, and goes home with a double-click on the bare stage or the Home key. Returns whether a stage was there |
| `api.controls.setHome(provider)` | Give the GM's controls a home of your own: `provider()` returns an element (the panel stands in it, in a wrapper of its own, `#stagecraft-dock`, with a section always showing), `null` (your home is shut: the panel is put away and no key of Stagecraft's own stands on the stage, because you have the way in) or `undefined` (no home now: the small Stage key on the stage opens it). Returns a function that takes it away |
| `api.controls.refresh()` | Ask the home again, now: call it when your home opened, shut or was drawn afresh |
| `api.controls.open(key)` | Show one section of the controls: `"scene"`, `"cast"`, `"light"`, `"chalk"`, `"table"` or `"more"`. Returns whether it showed |
| `api.controls.state()` | What the controls' keys show now: `{ attention, mode, open, keys }` (`attention` is the most urgent mark of any key, `"bad"`, `"warn"` or `"on"`, or null; `mode` is `"docked"`, `"parked"` or `"floating"`), or null with no stage on this GM's screen |
| `api.lights.builtIn` | The looks every stage starts with, by id (eleven: `as-painted`, `dusk`, `night`, `moonlight`, `lamplight`, `noir`, `emergency`, `memory`, `storm`, `neon`, `blackout`) |
| `api.lights.of(scene)` | A scene's own looks, over the built-in library: `[{ id, label, look }]` |
| `api.lights.current(scene)` | The live cue now (`{ from, to, t0, fade, rev }`), or `null` if nothing has ever been played: the stage is simply "as painted" |
| `api.lights.play(scene, id, { fade })` | Play a look: a crossfade from exactly what is showing now (never from wherever an interrupted fade started), over `fade` seconds (0 is a snap; 30 to 120s is a sneak nobody notices happening). Resolves to whether it was written. (GM only) |
| `api.lights.blackout(scene, { fade })` | Every light out, instantly unless told otherwise |
| `api.lights.restore(scene, { fade })` | Back to the painting as painted |
| `api.lights.record(scene, id, label, look)` | Keep a look under a name of its own, written into the scene's description (where a scene's author would have put it), so it comes home the same way a kept place does (`stagecraft.keepLook`). The same id again overwrites it in place. Resolves to whether it was written. (GM only) |
| `api.dice.setChooser(fn)` | Turn the dice on: `fn(message)` is asked about each new chat message that has rolls, on every screen, and returns `null` (do not throw it) or `{ from?, mood? }`: `from` is the card that threw it (its band takes that card's colour, and it reacts), `mood` one of `api.dice.moods` (`delight`, `pleased`, `annoyed`, `upset`). The first chooser that answers decides; with none set, nothing is thrown. Returns a function that takes it away. Who sees what is Foundry's: a roll this screen may not read is thrown as pale glass with no number, a roll it may not see at all is not thrown |
| `api.dice.throw(scene, spec)` | Throw dice of your own on the stage on this screen: `{ id, dice: [{ faces, result, kept? }], total?, from?, mood?, look?: "solid" | "ethereal" }`. The numbers are yours; the same `id` throws the same way on every screen. Resolves to whether they were thrown |
| `api.dice.kinds`, `api.dice.moods` | The kinds of die that can be thrown (`d4` … `d20`, `d100` as two d10s) and the moods a card can show |
| `api.desk.addStrip(provider)` | Add your own strip to the lighting desk's panel (the music desk's own, say): `provider()` returns an HTMLElement, or a promise of one, mounted every time the desk opens. Returns a function that takes it away |
| `api.rooms.on()` | Whether rooms mode may be shown: off until the module’s switch, a calling module’s allowance on this screen (`allow`), or a bench page’s own (`globalThis.STAGECRAFT_ROOMS`) turns it on |
| `api.rooms.allow(on)` | A calling module allows rooms mode on this screen (`true`), as its own setting says, or withdraws it (`false`), which takes down a plan that is up. Returns whether rooms mode may be shown now. The GM’s key for the cards is then in the GM’s own panel, never on the picture |
| `api.rooms.show(payload)` | Show a building's floor plan over the stage on this screen: `{ plan, state, seat?, tokens?, picks?, targets?, mine?, words? }`. The picture darkens, the cards and the party's deck are hidden, and the stage stops drawing until the plan goes. `seat` is `"gm"` or `"player"` (this screen's user by default): a player is drawn only what the table has found, and knows a way into the unknown only by its number. `tokens` maps a token id to `{ name, colour, img, badge, badgeTitle }` (`badge`: a Font Awesome icon's class, or a short word, drawn in a disc at the token's lower right, with `badgeTitle` in its tooltip); `picks` is `[{ token, target }]`; `targets` are where this screen's player may go this round (their token's, from `core.targetsFor`), which light up; `mine` is their own token, whose pick is drawn stronger. Nothing leaves its own sheet: a label that does not fit gives way to a numbered key, read in a legend just below the sheets; whoever cannot be seen in a crowd is counted, "+n". Returns whether it is shown |
| `api.rooms.update(payload)` | The same plan with a new state, tokens or picks: a floor newly reached unfolds from its landing, a new find glows, a token that moved glides |
| `api.rooms.hide()` | Take the plan away: the stage and its cards come back as they were |
| `api.rooms.peekCards(on)` | The GM's key: the cards for a moment under the plan (`true`), and hidden again (`false`). Returns whether they are showing |
| `api.rooms.showing()` | Whether a plan is up on this screen |
| `api.rooms.drawn()` | The drawing as it stands on this screen, for checks: `{ svg, tokens, picks, report }`, the report saying where every sheet, label, key, chip and token went, and any crowd counted as "+n"; `null` when no plan is up |
| `api.rooms.core` | The plan's rules, pure (core/rooms.mjs): `checkPlan`, `startState`, `targetsFor`, `publicTarget`, `resolveMoves`, `reveal`, `setWayState`, `setCondition`, `placeToken`, `setTokenHidden`, `setFocus`, `viewFor`, `landingOf`, `parseLanding`. A plan is floors (lowest first), rooms (on one floor, or a stair or a climb through several, each with a shape on each), and ways (a door, an exit, a window, a hatch, a stair, a climb), hidden from both sides or one, and barred on one side or none; distances are metres, and a position is a landing, `room@floor` |
| `api.luck.choose()` | A Luck Throw (`design/stagecraft/luck.md`): a GM picks a player who is asking for something outside the rules, and what they ask, and the prize wheel comes out on every screen. The macro "Luck Throw", made once on the acting GM's screen, calls this. Resolves to whether it came out |
| `api.luck.start(player, ask)` | The same without the dialog: the wheel for the user `player` (an id), with `ask` (optional) shown beside it. A GM's only; returns whether it came out |
| `api.luck.close()` | A GM puts the wheel away on every screen (Escape does too, on a GM's screen) |
| `api.stage()` | The stage on screen now as `{ stage, backend, dice }`, or `null` (`dice` is its dice, for checks: `dice.layer.rolls` holds what is out) |
| `api.zoneKinds` | The zone kinds the module knows. Any other kind is treated as a trigger |
| `api.chalkModes` | `off`, `zones`, `anywhere` |
| `api.chalkTools` | The tools in the chalk kit: `chalk`, `magic`, `pencil`, `brush`, `spray`, `smudge`, `eraser`, `fill` |
| `api.emotes` | The emotes a card can show, in the order its menu offers them: the faces (`laugh`, `pleased`, `smug`, `blush`, `determined`, `deadpan`, `wince`, `tear`, `shiver`, `dizzy`, `ko`), the balloons (`ellipsis`, `whisper`, `think`) and the marks (`surprise`, `question`, `shock`, `sweat`, `anger`, `sparkle`, `heart`, `music`, `sleep`, `gloom`, `idea`, `fume`, `soul`, `star`, `hand`, `bowl`) |

## Hooks

Raised with `Hooks.callAll`. The first argument is the event; the second is the running stage host.

| Hook | When |
|---|---|
| `stagecraft.init` | Foundry is initialising, before any scene is drawn. The argument is `{ registerSkin(skin) }`: a skin registered here is there for the very first scene (the api itself only exists at `ready`) |
| `stagecraft.ready` | The module is up; the argument is the api |
| `stagecraft.stageReady` | A stage scene has been taken over and is drawing; the argument is the host |
| `stagecraft.grab` | A hand took hold of a card: `{ card, by, t }` |
| `stagecraft.drop` | A card was let go: `{ card, by, mark, rack, X, Z, t }`. `rack` is a slot id when a party card was dropped back into its rack (below), or `null` |
| `stagecraft.bonk` | A card in a hand met another: `{ a, b, x, speed, Z, t }` |
| `stagecraft.mark` | A card settled on a mark: `{ card, mark, t }` |
| `stagecraft.zone` | A card entered or left a zone: `{ card, zone, entered, t }` |
| `stagecraft.visit` | A card was put down at a door or a thing to look at (a zone of kind `door` or `spot`): `{ card, by, zone, name, hint, t }`. The stage shows who went where for a few seconds on every screen |
| `stagecraft.walk` | A card set off somewhere without a hand (a formation, a move): `{ card, to: { X, Z }, mark, t }` |
| `stagecraft.arrive` | A card that was sent somewhere got there: `{ card, mark, t }` |
| `stagecraft.fall` | A card was knocked down or stood back up: `{ card, down, t }` |
| `stagecraft.keep` | The GM kept the cards' places (`api.blocking.keepPlaces`) and some changed: `{ scene, changed, homes: [{ id, home, homeYaw }] }`, every card that now has a home. Raised once, on the GM's screen |
| `stagecraft.keepBox` | The GM moved the box of chalk (`api.blocking.setChalkBox`): `{ scene, at }`, `at` in fractions of the painting. Raised once, on the GM's screen |
| `stagecraft.keepStage` | The GM moved a mark or a zone (`api.blocking.editStage`): `{ scene, marks: [{ id, at }], zones: [{ id, shape, floor? }] }`, all of them as they are now. Raised once, on the GM's screen |
| `stagecraft.chalk` | Someone on this screen painted on the wall, and it is kept: `{ type: "chalk", scene, by, tool, colour, bounds }`. `tool` is one of `api.chalkTools`, `colour` is `"#rrggbb"`, and `bounds` is where the stroke lay, `{ x0, y0, x1, y1 }` in fractions of the painting. Raised once per stroke, on the painter's own screen |
| `stagecraft.bring` | The GM brought someone on from the wings: `{ scene, id, way, at, found }`. `id` is the provider's (or the finder's, with `found: true`); `way` is one of the provider's ways, or `null` for the person's own; `at` is the point of the painting `[fx, fy]` they were dropped on, or `null` for their own place. Since 0.29.0 an actor dragged from Foundry's Actors list and dropped on the stage raises it too, with `found: true` and the actor's `uuid`. The stage puts nobody on itself: answer it by publishing their card. Raised once, on the GM's screen |
| `stagecraft.sendOff` | (0.30.0) The GM pressed Delete (or Backspace) over a card, or with one card chosen: `{ scene, id }`. The stage takes nobody off itself: answer it by taking their card off (or by leaving it, with a word why). Raised once, on the GM's screen; with no such card the key is Foundry's own |
| `stagecraft.settingsChanged` | A player changed one of their Stagecraft settings; the argument is its name |
| `stagecraft.light` | The GM played a look (`api.lights.play`, `blackout`, `restore`): `{ scene, to, fade, rev }`. Raised once, on the GM's screen |
| `stagecraft.keepLook` | The GM recorded a look (`api.lights.record`): `{ scene, looks }`, the scene's whole list of its own looks as it is now. Raised once, on the GM's screen |
| `stagecraft.diceRest` | A roll's dice have come up and turned to the table: `{ id, results, t }` (`id` the chat message's, `results` the numbers on this screen, or null where it may not read them, `t` the shared clock). Raised on every screen that threw it |
| `stagecraft.controls` | What the GM's controls call for has changed (`api.controls.state()`): a screen at the table began to struggle, or recovered; a mode such as Edit stage went on or off. Raised on the GM's screen, for a home's own key to show |
| `stagecraft.luckThrow` | A GM accepted a Luck Throw's result: `{ id, player, name, ask, outcome: { id, rating, text } }`. Since 0.28.0 the wheel coming to rest records nothing: the GM may spin it again or turn it a wedge either way, and Accept records it. Raised on every screen; the chat line that keeps it is written by the acting GM alone |
| `stagecraft.luckHush` | A Luck Throw's curtain is falling (`hushed: true`) or has lifted (`hushed: false`): `{ hushed, seconds }`. Stagecraft fades Foundry's music and ambience channels itself; a module that plays sound its own way, past those channels, fades its own over `seconds` and brings it back. Raised on every screen, as its own curtain moves |
| `stagecraft.roomClicked` | A room, a way or a token on a floor plan was pressed (`api.rooms`): `{ scene, user, landing, way, token }`, whichever was pressed set and the rest null (`way` as this screen knows it: a player's is a way's number). A stair's Up or Down gives both its `way` and the `landing` it stands at: "this flight, from here". Raised on the screen that pressed it; what it means (a pick in a round) is the caller's to decide |

## A stage scene

A Foundry scene is a stage scene when `flags.stagecraft.stage` holds a description, and the cast is in
`flags.stagecraft.published.cards`. The description's fields are documented in `scripts/core/scene.mjs`.

## A card

A published card is `{ id, name, title?, portrait?, colour?, size?, demeanour?, owners?, pc?, at | mark, yaw?, lean?, pitch? }`
plus, for blocking:

| Field | Means |
|---|---|
| `home` | Where the scene put them, `[fx, fy]`: where **Places** sends them back to |
| `life` | A routine: `{ kind, every?, restless?, gait?, radius?, width?, spots?, marks?, path?, loop?, faces?, gestures?, gestureChance? }` (below) |
| `still` | The routine is set aside: the card stays where it was put (a GM's drop, a formation) |
| `packed` | It stands close on purpose (a huddle, a gang-up): the magnets that part overlapping cards leave it be |
| `move` | `{ t0, gait }`: a move the GM made, starting at `t0` on the shared clock (seconds). A screen walks a card when it sees a `t0` it has not walked yet |
| `enter` | `{ from: "left" \| "right" \| "back" \| "rise", t0, gait }`: the card walks on from that side, or rises out of the floor, when it first appears |
| `down` | It is down: lying on the floor, dimmed, until the GM stands it up |
| `emote` | `{ id, t0, once?, chosen? }`: an emote over its head (`api.emotes`), from `t0` on the shared clock. Without `once` it is a habit, shown for five seconds in every six; with `once` it is shown once and gone. `chosen` says a person put it there from the card's menu (a module laying a scene out again should keep it); `{ id: null, chosen: true }` is one cleared |
| `actor` | A Foundry Actor's id: the card's menu offers that actor's sheet to anyone who may see it |

**The words on a card.** A card's face has a title block: its `name` in a bold face and, under it, a line of `title` text (a
role, a description). Both are laid out to fit the plate whatever they hold. A long name is kept on as few lines as it can be
and still be large, broken between words (after a hyphen, between Japanese words, never leaving a closing mark at the start of
a line) and made smaller before it is cut; the text under it is made smaller and then shorter and ends in an ellipsis; the
plate grows to hold them, and the portrait gives way. The author's own line breaks are kept (a line break, a typed `\n` or a
`<br>` in a name or a title); with no `title`, the first line of a name is the name and the rest is the line of text, which is
how a second line has always been given to a card. Changing a published card's `name` or `title` draws its face again.

**Life.** A routine is worked out from the time every screen shares, so the whole table sees the same people do the same
things with no messages: `wander` (drifts about near home, `radius` a share of the painting's width), `visit` (goes between
`spots` and `marks`), `patrol` (walks `path` there and back, or round if `loop`), `pace` (back and forth, `width` wide) and
`swarm` (short quick scurries: vermin, a crowd). `every` is the beat in seconds, `restless` how often a beat moves at all,
`faces` a point to look at when standing still, or another card's id to talk to (turned to them), and `gestures` the small
things it does now and then while standing (`hop`, `nod`, `bow`, `shake`; `gestureChance` is how many beats bring one).

A scene may also say `focus: [fx, fy]` (where formations gather by default) and `board: true` (the fight board is up when it
opens). A zone may say `tags` (its rules as SF2E has them, shown on the board), `near` (the zones one Stride away) and
`colour` (`[r, g, b]`, its wash on the board).

## A card's menu

A right-click on a card opens its menu. Anyone who may put an emote on it (a GM any card; a player one whose `owners`
name them, or one that names no one, hands off or not) gets the emotes: one picked is shown once, or, with **Keep it up**
on, kept until **Clear**. A player's pick goes to the acting GM's screen over the module's socket and is written there, so
it needs a GM on. The GM also gets **Give them the floor** (`setSpeaker`), **Knock down** / **Stand up** (`setDown`) and
**Choose for a formation** (a Shift-click), and, for a card with an `actor`, **Open their sheet**.

## Tokens: a click selects, T aims

Foundry's own systems think in tokens: the one you control is the one your rolls and sheet speak for, and the ones you target
are what an attack is aimed at. So every card on a stage has a real token on its scene, never drawn (the stage is the
picture), made and kept by the acting GM's screen when the card is made (`flags.stagecraft.card` says whose it is; tokens
without it are never touched) and named and pictured as the card is. A **click on a card** controls its token (Shift adds one
for a player; a GM's Shift-click still chooses cards for a formation), and a click on the bare stage lets go. **T** aims at the
card under the pointer (Shift adds another, as in Foundry); with the pointer on nothing, or on the card already chosen, T starts
aiming (a line at the top of the stage says so) and a click on a card then aims at it, a click on the bare stage clears every aim,
and T or Escape stops. A controlled card stands in a gold ring; an aimed-at one wears Foundry's four arrows in the aimer's colour,
with a pip for each aimer. Both are read back from Foundry at every frame, so a choice made anywhere else shows too. With no
token to reach (no GM has opened the scene) the stage still answers, on that screen alone.

## The wings

On the GM's screen only, while a stage scene is up, a tray (the wing rail's Cast panel, whose key counts who is waiting) has a face
for everyone `api.wings.setProvider` says is still waiting, and a box to find anyone else (`api.wings.setFinder`). For
someone with a place, a faded card stands there too, at the size their card would be. On a face, a faded card or something
found: a **click** brings them on their own way, a **right-click** asks how (the provider's `ways`), and a **drag** onto the
stage brings them on where they are dropped. Each raises `stagecraft.bring`; the provider's module answers it by putting
their card on the stage, and they leave the wings because the provider stops naming them. The tray's **Show on stage** key
hides the faded cards (remembered on that machine); they also step aside while chalk is in hand, a formation waits for the floor or
the stage is being edited.

## The party's rack

Every party card (`pc: true`) that nobody has placed yet starts in the rack (stage.md §4.2): six fixed points of the
reference page, three either side of the deck, at half the card's own scale with its handle already out. Nothing
authors this and nothing need call for it — a scene never places the party, so a brand-new party card simply has no
`at` at all and the stage puts it in the first free slot in seat order, left rack first. It is a real card the whole
time: the same `stagecraft.grab` picks it up (growing to full size, coming off the bump exemption), the same
`stagecraft.drop` lets it go, and letting go near a free slot puts it away again (shrinking back down, handle still
out) — `rack` on that event names which one. A racked card takes no part in bumps, magnets, Tidy or a formation's
own sweep; the GM can still send it somewhere directly (`api.blocking.move`), which brings it out of the rack the
same way picking it up does. Nothing here is drawn differently: a racked card is simply a card standing at a fixed
point, same as any other, so every skin, every backend and every existing hit-test already knows how to show it.

## The box of chalk

A stage scene's `chalk` field says who may draw on it: `{ mode: "off" | "zones" | "anywhere", lock, box }`. `zones` means
only inside zones of kind `chalk`; `lock` keeps the wall and takes the chalk away; `box` is where the box of chalk stands
(fractions of the painting). A GM can override the mode and the lock from the wing rail's Chalk panel, which
writes `flags.stagecraft.live.chalk = { mode, locked }`; `flags.stagecraft.live.chalkHidden` hides the wall.

Chalk is painted in pixels. Paint is kept in one world journal entry, `Stagecraft chalk`, which every player owns, with a
page for each scene and painter: that painter's layer of the wall, as square tiles of pixels (small WebP pictures; the wall
is 1440 pixels high and as wide as the painting's shape makes it, in tiles of 240) and the last eight strokes' history, so
each can be taken back. A painter writes only their own page (a GM may write any), so two people painting at once never
overwrite each other. Strokes being painted travel between screens on the module's socket and are never kept until they
end. Nothing else is stored, so deleting the journal entry clears every wall.
