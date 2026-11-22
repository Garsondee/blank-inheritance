// The eleventh edition, step 1: her words of 21 November (C23) and the four decisions in them (D118 to D121).
// All or nothing, by edlib. Run from anywhere: node tools/edition/eleventh-ledger-notes.mjs
import { edit } from './edlib.mjs';

const C23 = `## C23 · A part of each day is theirs: the haunts, and three nights in ten that turn
when: 21 Nov 2026
where: the conversation, a new brief for DEPTH.md
summary: She asked for love and attention to the haunts, in Book One only. Each day has a part in which the players choose where to go, so as to split the party and give each of them little bits on their own, and make it feel less like a typical D&D adventure and more like people who are really trying to live in the city. An encounter can bring a mechanical benefit, be a chance for a little role-play, or let a player come up with a problem, work out how their character solves it, and roll to see how well it works. She has always liked haunts giving advantages to dice rolls, or improving somebody's attitude so that scenes are easier. I may look at the old ones, but the brief is a blank slate for 2.0. About seven in ten should matter little to the plot and be fun, interesting, or say something about the city; about three in ten are the plot in disguise, in which the players expect one kind of encounter and it turns dangerous or uncovers real plot. Her example: Manako needs to show people the Watcher, and Minkai has a thing for slightly frowned-upon illusion shows, so at some point the players are offered one, and instead of a benefit the next day they see one of Cicada's people, and see the Watcher. Write without knowing how many will come, perhaps a single player, and say what to do with more or fewer.
words: 2026-11-21 · Plot 2.0: the haunts in Book One, reimagined
did: In progress.
status: open

`;

const DECISIONS = `

# Decided on 21 November (C23)

## D118 · A part of each day is the players' own
says: Each day in Book One has a part in which the players are allowed to choose where to go. The idea is to split the party up and give them little bits on their own, so that it feels less like a typical D&D adventure and more like people who are really trying to live in the city. It is written without knowing how many of the group will be at an event, perhaps a single player, with a note of what to do if there are more or fewer than expected.
topic: table
from: C23
in: pending
status: fixed

## D119 · What a night out can give
says: An encounter at a haunt can bring the players a mechanical benefit, be a fun chance for a little role-play, or be a fun chance for the players to come up with a problem, work out how their character solves it, and roll to find out how well it works. Mechanically a haunt can give an advantage to dice rolls, or improve the attitude of someone, which makes scenes easier.
topic: table
from: C23
in: pending
status: fixed

## D120 · Seven in ten, and three in ten
says: About seven in ten of the haunts' encounters have no great importance to the plot, and should be fun, or interesting, or say something about the city. About three in ten are the plot in disguise: the players think they are going to one kind of encounter, and instead it becomes dangerous or they uncover real plot.
topic: table
from: C23
in: pending
status: fixed

## D121 · The magic show that turns
says: Manako needs to show people the Watcher, and the city and Minkai have a thing for the slightly frowned-upon illusion magic shows. So at some point the players are offered one of those shows, and instead of a mechanical benefit the next day they see one of Cicada's people, and see the Watcher, through it.
topic: manako
from: C23
in: pending
status: fixed`;

edit('ledger/notes.md', [
  { name: 'C23, before the long read', find: '# Written into the long read, first edition · 15 November 2026', before: C23 },
]);
edit('ledger/decisions.md', [
  { name: 'D118 to D121, after D117', find: 'from: C22 in: doc:ART.md status: fixed', after: DECISIONS },
]);
