# Changelog

Stagecraft's own package version and its interface version (`api.version`) are one number
(`test/api-contract.test.mjs` holds them to it): while the module has no release train of its own, there is no real
reason for them to move independently. The major version stays `0` while the interface may still change outright.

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
