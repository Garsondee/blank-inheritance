// The treasure ruling's small edition (25 November): her two notes on a stipend and on loot in normal play (C114),
// the Quartermaster's three roads (QUARTERMASTER.md sections 3.1 to 3.3, 15224434), and the Rules Agent's ruling on
// them (GM-CORE.md step 3, "13, as ruled", 25d0ea70). Rule · Promotion takes the ruled figures, and loses the line
// that it replaces found treasure. Rule · The allowance and Rule · Found and taken go beside it. Who pays the
// allowance, and what it is, are the Plot Agent's to judge (QUARTERMASTER.md 3.3): Nobu, at the stores hatch, and kit
// money in lieu of issue, never a wage. The storm drain, where level 1's finds are, gains the ward association's purse,
// a reward, so that its finds can reach their share for six. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Rule · Promotion: the ruled figures',
    find: `- **At every level mark from 2.** Each recruit's share of GM Core's treasure for the new level, as credits to
  spend at the island's stores on common items up to their level plus one: 750 at level 2, 1,250 at 3, 2,125 at 4,
  3,375 at 5 and 5,000 at 6 (4,500, 7,500, 12,750, 20,250 and 30,000 for the six). These are GM Core's totals for
  four players, divided by four, so that each of the six gets one player's share, as its rule for a bigger party
  does.`,
    to: `- **At every level mark from 2.** Each recruit gets credits to spend at the island's stores, on common items up to
  their level plus one: 350 at level 2, 600 at 3, 800 at 4, 1,600 at 5 and 1,900 at 6. Each is GM Core's core item
  at its price, and the stores offer that core step first, at the mark: a tactical weapon at 2, a +1 skill item at 3,
  an advanced weapon at 4, tactical armour at 5, and at 6 a start towards advanced armour at 8. The machine shop fits
  it overnight. A player who wants something else may take it, and the GM can see that their kit is behind.
- **A dearer core step.** A recruit whose core step costs more (two weapons, a tactical shield) takes the difference
  from that level's finds, with items aimed at them, never from a bigger promotion.
- **Last in the queue costs looks, never numbers.** Section Nine gets a scratched stock and somebody else's name on
  the strap, never a worse item.
- **The machine keeps pace** at the Directorate's cost, never out of promotion.` },
  { name: 'Rule · Promotion: it no longer replaces found treasure',
    find: `- **What it replaces.** Promotion takes the place of treasure found in play. The gifts that a level mark already
  carries (six pairs of waders, a box of the first catch) stay, as small things on top.`,
    to: `- **Three roads.** A level's treasure reaches the six three ways: promotion at the mark, the allowance every day
  (Rule · The allowance), and what they find and take in scenes (Rule · Found and taken). A level is judged by the
  three together, by their value, never by counting items.

**Rule · The allowance.** Kit money, paid every day.

- **What it is.** The island's kit money, in lieu of the issue that the stores have not got round to. Every section
  draws it at its grade, and Section Nine draws it from the first day because it is last in every queue. It is not a
  wage: Player Core puts comfortable living at 10 credits a week, so as a wage it would make them rich. As kit money,
  it is about the price of a medpatch a day, and the city sells medpatches.
- **How much.** 25 credits a day as recruits. 60 a day from level 4, when their callsigns go up in paint. 100 a day
  from level 5, with the Duty Section's brassard. A rise is never taken back.
- **Who, and when.** Nobu pays it at the stores hatch, at the end of each day's duties, before liberty, so that the
  six have money for the city that night, and signs it out on a slip. A day with no visit to the hatch (the third
  day, a night in the city) is paid with the next. If Nobu is ever gone from the hatch, whoever has it pays.
- **Nothing stops it.** A charge, defaulters' parade or a missed evening never costs a recruit their allowance. A
  recruit whose player is away is paid like the rest.
- **On the page.** One line on the liberty page, never a scene.

**Rule · Found and taken.** What the six find, are given, win or take in scenes.

- **What it is.** The permanent items a level above them, every consumable, and every winning and reward: a wager,
  a purse, a group's thanks. Each scene says what it holds and why; the Quartermaster prices it.
- **How much, across a level.** Placed finds run from the level's share up to about 1.4 times it, because some
  will be missed. Level 1's finds come to about 50 credits a recruit, all in the storm drain. Level 2's come to
  about 285 a recruit, across the level.
- **The gifts at a level mark** (six pairs of waders, a box of the first catch) are finds, made by the Quartermaster
  as small items worth having.` },

  { name: 'the storm drain: the ward association\'s purse, a reward',
    find: `- *Nothing from the ledge.* The small tools on it are the little ones'.`,
    before: `- *The ward association's purse,* which the freelances were paid to earn: their captain hands it to the six if
  the six brought every one of them out, because the uniforms did the work. It is a reward, and counts with the
  finds.
` },
]);
