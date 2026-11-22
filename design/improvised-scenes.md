# Improvised scenes: a new scene at a new place, mid-session

D119 step h, D120. The table goes somewhere nobody planned: down a side street, into a shop, after someone who ran. The
GM needs a page to run it from in under a minute, without leaving the Book, and the evening must remember it afterwards.

## 1. What the GM does

In the GM Book, the key **＋ Scene here** (beside Edit page) opens a short sheet in place of the page:

| Field | What she gives | If she leaves it |
|---|---|---|
| **Title** | "The noodle cart", "Following Shucks" | required |
| **Where** | a place the story has (type to search), **a new place near here** with what it is (food and drink, a shop, a home, a workshop or warehouse, a shrine, a clinic, an office, a bathhouse), or **decide later** | decide later |
| **Who** | people from the cast (type to search), and new people by name and a word ("Old Lin, cart owner") | nobody |
| **They see** | a read-aloud, a line or two | none |
| **Checks** | up to three: a skill, a DC (the party level's standard DC is filled in) and what success gives | none |
| **Notes** | anything else for her eyes | none |

**Make it** files the page; **Make it and go live** also puts the table on it. With "a new place near here", the Book
picks the nearest free building of that kind round the place the table is at now (the same finder Claude uses,
`core/place-finder.mjs`, on the buildings index and the building uses) and says which: *"A restaurant, 120 m
up the street from the Paper Lantern."* **Another** offers the next one.

## 2. What it becomes

- **A Book page in the Book's own grammar** (`core/book/improvise.mjs` writes the Markdown), so it runs exactly like an
  authored page: the read-aloud on Open, each check a lever with **Ask for the roll** (the Check Console), the people
  with their stage buttons, and Land with two landings ("It went well", "It went badly") she can stamp, or Something
  else.
- **In its own part of the Book, "Made at the table"**, one page per improvised scene, newest last. It reaches the
  Story So Far like any page.
- **One record in storage/**, `book-improv-<id>-<time>-<rand>.json`, written the moment she presses Make it (the same
  doctrine as her edits: storage/ is never overwritten by a deploy). The page's text can be changed afterwards with
  Edit page like any other.
- **One line in the session log:** "Improvised: The noodle cart, at a restaurant 120 m from the Paper Lantern."

## 3. After the session

The harvest brings the records home (`harvest/book-improv-*.json`). The debrief's digest lists every improvised page
with its place, people and checks, and how it landed, so the first round of questions starts from it. Then, by the
debrief's own steps:

- the page is filed as the record of what happened: `canon/book/improvised/<id>.md` (`npm run book:improvised`);
- a new place picked by the Book is made official with the Map Finder (`places adopt <building>`), or found with it if
  she said "decide later";
- new people get their world files, and what happened becomes Finished facts from her words.

## 4. What it does not do yet

- **Moving the tokens on the map to a new building.** Going live on an improvised page changes the Book and the record;
  the table's Foundry scene stays where it is (she can borrow a look: any existing backdrop by name).
- ~~A Stagecraft stage of its own~~: a backdrop from the library makes one (design/improv-kit.md, 2026-11-01).
- **Ready-made names.** A list of names in the campaign's style to pick from for a new person would save her the
  invention at the table; it needs her taste first.

## 5. Tests

`test/book/improvise.test.mjs` (the page it writes parses and validates; the record; the episode it makes),
`test/map-finder.test.mjs` (the nearest free building of a kind). The Foundry half is checked live with
`node tools/book/improvise-check.mjs` in the playtest rig.
