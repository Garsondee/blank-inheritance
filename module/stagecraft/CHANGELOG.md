# Changelog

Stagecraft's own package version and its interface version (`api.version`) are one number
(`test/api-contract.test.mjs` holds them to it): while the module has no release train of its own, there is no real
reason for them to move independently. The major version stays `0` while the interface may still change outright.

## 0.28.0 — 2026-11-29

**The GM's last word on a Luck Throw.** Her word: "an option for the GM to allow a respin or to move the wheel to modify
the result after a spin and a button to accept and record it into the log". Once the wheel has landed, the GM's screen
has Spin again (the chosen player may throw once more), a wedge back and a wedge on (the wheel turns to the neighbouring
wedge on every screen and lands there instead, `core/luck.mjs#nudgeOf`), and Accept and record. Nothing is recorded until
Accept: **`stagecraft.luckThrow` is now raised when the GM accepts the result, not when the wheel comes to rest**, and the
chat line is written then. Closing the wheel without accepting records nothing. New socket ops `again`, `nudge` and
`accept`, a GM's only (`core/luck.mjs#mayAct`).

## 0.27.0 — 2026-11-29

**The Luck Throw's music, and the hook `stagecraft.luckHush`.** Her word after trying it with its sounds: "fade down the
music playing in the scene during the Fade to black and slowly fade in quietly the music I've downloaded". As the curtain
falls, Foundry's music and ambience channels fade to silence, and `stagecraft.luckHush` (`{ hushed, seconds }`) asks any
module with sound of its own to do the same; once the wheel shows, its own loop (the cue `luck-music` in
`assets/luck/sounds.json`) fades in over four seconds, quiet, under the effects; on close it fades out, and as the curtain
lifts the scene comes back to each player's own volume. The spin also starts the moment the wheel is let go (it waited a
quarter second before), and a screen that hears of it late eases onto it.

## 0.26.0 — 2026-11-29

**Luck Throws.** `api.luck.choose()`, `start(player, ask)` and `close()`, and the hook `stagecraft.luckThrow`. A GM's
macro picks a player who is asking for something outside the rules; every screen drops to black, the UI too, and a big
brass prize wheel comes up on the right, a flapper at the screen's middle pointing into it. Only that player can grab and
fling it (any way: it is forgiving); every screen plays the same spin by the server's clock and lands on the same wedge;
pins tick the flapper, bulbs chase round the rim, and the left of the screen says what they won, with confetti for a
jackpot. Twenty-four outcomes on a scale from jackpot gold to disaster crimson, two of them Ingram's own words. Sounds are
cues played from `assets/luck/` once there are files for them (`sounds.json`); silent until then.

## 0.25.0 — 2026-11-28

**The plan keeps clear of what stands over it.** Foundry's chat input, floated in the lower right beside a folded
sidebar, lay over a plan's top floor; and the adventure's round prompt, in the upper left, hid the cellar a player had to
press. `api.rooms.setObstacles(provider)` lets a calling module say what it keeps over the open middle while a plan is
up; with Foundry's chat box, the plan is laid out in the boxes beside each of them (`core/rooms-draw.mjs#boxesClearOf`,
all four sides, several at once), at the larger scale, and again when they move. Bench (`rooms-check.mjs`) and rig
(`rooms-rig-check.mjs`) both check that no sheet lies under them.

## 0.24.0 — 2026-11-28

**Rooms mode, allowed by its caller.** `api.rooms.allow(on)` lets a calling module turn rooms mode on for its screen, as a
setting of its own says, and withdraw it (a plan that is up comes down); the module's own switch stays off. The GM's key
for the cards moves off the picture into her own panel (Ingram, C146: "A key or button on the GM panel"): a bar at the
panel's top while a plan is up, and a small mark on the Stage key when the panel is put away. A plan's token wears the
badge its caller gives (what that person is doing, such as an exploration activity), a Font Awesome icon or a short
word, and its name in the tooltip. A plan given a player's `targets` (where their token may go this round) lights those
rooms and the ways into the unknown (rooms.md §4.1). A stair's Up or Down says both its way and the landing it stands at
when pressed, so a caller can tell "this flight, from here". `api.rooms.core` adds `indexPlan` and `landingVisible`.

- The Stage key, standing on the stage when nothing gives the controls a home, now keeps clear of the interface from the
  first measure of its margins (regression: margins already known at the first watch left it over Foundry's controls,
  and the GM read "tage").
- A panel key that is on stays filled under the pointer (regression: the hover's faint wash outranked it, leaving dark
  words on dark).

## 0.23.0 — 2026-11-28

**Rooms mode, behind its switch (off).** Ingram, 2026-11-26: "we have a mode that slightly darkens this graphic and
displays the polygon building floor plan ABOVE where the Stagecraft cards are normally. Then we allow players to click on
rooms and move a small circular version of their token/character into rooms to say where they are." A building's floor
plan in plain polygons over the darkened stage: every floor a labelled sheet, side by side, drawn only once somebody has
reached it, unfolding from its stair's landing; the cards and the party's deck hidden, and the stage not drawn at all
while the plan covers it (once, to settle); the people as round tokens in their rooms. Nothing leaves its own sheet.
Labels are fitted inside their rooms, never under 14 px, on one line, two, or with tighter spacing, and give way to a
numbered key read in a legend just below the sheets. A stair's Up and Down stand inside its landing, or just past it or
beside it, or as the arrow alone, never on another chip, a label or a key, and step outside a landing with people on it
when that shows them better. Tokens keep clear of labels, keys and chips, shrink in a small room, and on open ground
outside stand round their place, off every room, the sheets growing a strip at their foot if need be; whoever still
cannot be seen is counted, "+n". A room picked is marked where its picker will stand. Nothing a player has not found is
drawn for them, and a way into the unknown is known only by its number. Design: design/stagecraft/rooms.md; rules:
design/stagecraft/rooms-rules.md.

- core/rooms.mjs (the plan's rules: landings, ways hidden from both sides or one, bars, what a pick may target in an
  exploration round and a danger round, a round's moves all at once, floors unfolding, the views), core/rooms-draw.mjs
  (the drawing, its fitting and its report) and foundry/rooms.mjs (the layer on the page).
- `api.rooms` and the `stagecraft.roomClicked` hook. The switch is `ROOMS_SWITCH` in foundry/rooms.mjs: off until the
  adventure turns rooms mode on behind a world setting of its own.

## 0.22.0 — 2026-11-24

**The party's deck.** Ingram, 2026-11-23: "I feel like we need a 'deck' for the players to be in so they are held
together, only a player pulling a card from the deck removes their card allowing them to place it into the scene. That
means we can have a dedicated area for them which is out of the way." A party card waiting in the rack is no longer drawn
on the picture: it is a tile in the party's deck, in the plain strip a lifted painting leaves below it (beside it, or a
strip of its own, when there is none). Its own player drags it onto the stage (the GM may drag anyone's), lets go over the
deck to put it back, or picks "Back to the deck" from its menu. The rack itself, its slots and every published place are
unchanged, so a reload and saved stages behave as before. Named `partyDeck` in code and "the party's deck" on screen.

- core/party-deck.mjs (where the tiles stand, who may pull, what the stage draws) and foundry/party-deck.mjs (the tiles);
  the host takes a card out (`pullFromDeck`) and puts it back (`backToDeck`, a release over the deck).
- **Fixed:** a release dropped its rack slot, on the holder's screen and over the wire, so a card put back in the rack was
  racked on no screen until a reload recognised it by where it stood. The slot now travels with the release.
- The wings' faded cards are not drawn where a card on the stage now covers more than a quarter of them (core/wings.mjs
  `ghostClear`).
- `marginsNow({ except })`: what everyone else covers, for a provider working out its own.
- Behind `PARTY_DECK` (core/party-deck.mjs) until it has been seen in a real Foundry; the host bench turns it on with
  `?partydeck=1`, and tools/stagecraft/bench/party-deck-check.mjs drags cards in and out on two screens.

## 0.18.0 — 2026-10-24

**Breaking.** `api.blocking` had become six different things in one noun (vocabulary, movement, whole-stage
switches, per-card state, staging tools and three extension points). Split, checked first against the only real
consumer (the adventure's own bridge has six calls into the moved members, in one file — cheap enough for a clean
break instead of carrying the old names forward as aliases):

- `setLife` and `setBoard` moved to `api.scenes` (facts and switches about the scene as a whole).
- `setSpeaker`, `setTurn`, `setBadges`, `setDown`, `setEmote` and `setCardActions` moved to the new `api.cards`
  (things about one specific card).
- `api.blocking` keeps movement, its own vocabulary (`formations`, `gaits`, `routines`) and the staging tools
  (`setChalkBox`, `editStage`) — theatre's own word for where people stand and how they get there.

## 0.17.0 — 2026-10-24

- A party card nobody has placed yet starts in a rack instead of standing on the stage: two small holding areas
  either side of the deck, three slots each, at half size with the handle already out (`stage.md` §4.2). Built
  entirely on the existing engine — a real card, a real grab, a real drop — so no new call was needed.
- `stagecraft.drop`'s own event may now carry `rack` (a slot id, or `null`) when a party card was let go back into
  the rack.

## 0.16.0

- The lighting desk: a look is a named lighting state, played with a crossfade over the shared clock. Eleven
  built-in looks, a scene's own under `lighting.looks`, and `record` to keep whatever is showing under a name of
  its own (`api.lights`).
- `api.desk.addStrip`, for another module's own strip on the lighting desk's panel.

## 0.15.0

- An actor provider may answer `{ id, link: false }`: each token gets its own copy of the actor, so each of a pack
  of the same creature keeps its own hit points.

## 0.14.0

- Every card gets a real token on its scene (`api.tokens`): a click on a card controls its token, `T` aims at one,
  through Foundry's own `Token#control` and `Token#setTarget`.

## 0.13.0

- The wings: the people a scene could still bring on, shown to the GM as a tray and as faded cards where they would
  stand (`api.wings`); the `stagecraft.bring` hook when one is brought on.
- `api.blocking.setCardActions`: your own things on the GM's card menu.

## 0.12.0

- Every screen pans and zooms its own view (drag the bare stage, right- or middle-drag, the wheel; a double-click
  or the Home key goes home). `api.view.setMargins` and `api.view.home`.

## 0.11.0

- `api.blocking.setEmote` and `api.emotes`: an emote on a card, shown once or kept, chosen at the table from the
  card's menu (a right-click on a card). A card's `emote` and `actor` fields.

## 0.10.0

- `api.blocking.editStage`: move marks and the corners of zones from the GM's own strip ("Edit stage").

## 0.9.0

- `api.blocking.setChalkBox`: put the box of chalk somewhere else.

## 0.8.0

- `api.blocking.keepPlaces`: where the cards stand becomes where the scene puts them. The `stagecraft.keep` hook
  says so.

## 0.7.0

- `api.blocking.setBadges`: short labels on a card's face, such as conditions.
- `api.blocking.setTurn`: whose turn it is (lit; nobody turns, unlike the speaker).

## 0.6.0

- A card gets a line of text under its name (`title`, and a line break in a name does the same), and a skin gets
  `helpers.titleBlock` to lay it out with.

## 0.5.0

- Chalk is painted in pixels instead of drawn as vector lines. `stagecraft.chalk` now says which tool and colour
  and where; `api.chalkTools` lists the tools.

## 0.4.0

- `api.blocking.setCover`: say what your own interface covers over the stage, so formations keep clear of it.

## 0.3.0

- The `stagecraft.visit` hook. A published card whose `home` changes goes about its routine round the new one.

## 0.2.0

- `api.blocking`, and the `stagecraft.walk` and `stagecraft.arrive` hooks.

## 0.1.0

- First slice: a stage scene, cards, puppets (grab, lean, bump), marks, zones, the box of chalk, the flat fallback.
