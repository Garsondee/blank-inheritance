// The team named in the GM's text (the second sweep's D7 kind), found by the Boss on 25 November: every capitalised
// "Quartermaster" in DEPTH.md is the team's pricing or design work, so each now says what the GM needs instead:
// where the price or the item will be (the scene's mechanics card), or that a figure is not set yet. The island's
// own quartermaster, Nobu, who makes what nobody stocks (D149), keeps his lower case and is not touched. The card
// number goes from the level figures: these are not work lists. Every change or none.
import { edit } from './edlib.mjs';

const PRICE = "Each scene says what it holds, and its price comes with the scene's mechanics card.";
const OLD = 'Each scene says what it holds, and the Quartermaster prices it.';
const NOT_SET = 'The figures above level 6 are not set yet.';
const WAIT = 'The figures above level 6 wait for the Rules Agent and the Quartermaster (card bi-a67.71).';

edit('DEPTH.md', [
  { name: 'Rule · Found and taken: the price',
    find: 'Each scene says what it holds and why; the Quartermaster prices it.',
    to: "Each scene says what it holds and why, and its price comes with the scene's mechanics card." },
  { name: 'Rule · Found and taken: the gifts',
    find: 'are finds, made by the Quartermaster as small items worth having.',
    to: "are finds: small items worth having, whose items come with the scene's mechanics card." },
  { name: 'The drain: the waders',
    find: "What they do in water is the Quartermaster's to make.",
    to: "What they do in water comes with the scene's mechanics card." },
  { name: 'Chapter 2: the price',
    find: `across the fortnight (Rule · Found and taken). ${OLD}`,
    to: `across the fortnight (Rule · Found and taken). ${PRICE}` },
  { name: 'Chapter 3: the price',
    find: `across the chapter (Rule · Found and taken). ${OLD}`,
    to: `across the chapter (Rule · Found and taken). ${PRICE}` },
  { name: 'Chapter 4: the price',
    find: `and the mill's gift at the mark was the first of them. ${OLD}`,
    to: `and the mill's gift at the mark was the first of them. ${PRICE}` },
  { name: 'The haunts: the price',
    find: 'and counts with the level it was found in (Rule · Found and taken). The Quartermaster prices it.',
    to: "and counts with the level it was found in (Rule · Found and taken). Its price comes with each haunt's mechanics card." },
  { name: 'The mark to level 4: the memento',
    find: 'the guild has put something for each of them, which the Quartermaster makes: a memento of the market,',
    to: 'the guild has put something for each of them: a memento of the market,' },
  { name: 'The mark to level 5: the memento',
    find: "made from the yard's own steel, which the Quartermaster makes: a memento of the Works Yard,",
    to: "made from the yard's own steel: a memento of the Works Yard," },
  { name: 'The mark to level 6: the memento',
    find: 'The next morning there is something for each of them, which the Quartermaster makes: a memento of Bell Street,',
    to: 'The next morning there is something for each of them: a memento of Bell Street,' },
  { name: 'Book Two: what each level brings',
    find: "(Rule · Promotion; the Quartermaster sets Book Two's figures from GM Core's table, as Book One's were set), fitted overnight. The allowance stays at a hundred a day unless the Quartermaster rules a rise.",
    to: "(Rule · Promotion; Book Two's figures are not set yet, and come from GM Core's table, as Book One's did), fitted overnight. The allowance stays at a hundred a day unless a rise is set." },
  { name: 'Book Three: the figures',
    find: `As Book Two's: promotion's core step first, the allowance, the refit, and the level's finds, unpriced. ${WAIT}`,
    to: `As Book Two's: promotion's core step first, the allowance, the refit, and the level's finds, unpriced. ${NOT_SET}` },
  { name: 'Book Four: the figures',
    find: `As the earlier Books': promotion's core step first, the allowance, the refit, and the level's finds, unpriced. ${WAIT}`,
    to: `As the earlier Books': promotion's core step first, the allowance, the refit, and the level's finds, unpriced. ${NOT_SET}` },
  { name: 'Book Five: the figures',
    find: "**What each level brings.** As the earlier Books': the figures above level 6 wait for the Rules Agent and the Quartermaster (card bi-a67.71).",
    to: "**What each level brings.** As the earlier Books': the figures above level 6 are not set yet." },
]);
