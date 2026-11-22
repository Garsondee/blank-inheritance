// C46, step 2 (the story): Mayor Okabe and Mr. Ibuki are canon (D130). A new part of How Book One is built, The
// mayor's lifeboat, after The landlord's broom; the tug yard carries the mayor's line and the tally; touches at the fish
// market, the Works Yard, the rally and the record; and a line each at Founding Day, the audit, the city empties and
// Book Two's list. Every change or none. Run: node tools/edition/c46-depth.mjs, then node tools/edition/rewrap.mjs
import { edit } from './edlib.mjs';

const lifeboat = `### The mayor's lifeboat

For you alone, until the day the city empties.

**Two people at City Hall.** Mayor Okabe is a tanuki: a fish auctioneer for twenty years, with a voice like a foghorn
and a belly like a temple drum, who talks in lots and prices. On the night the nineteen bells rang last spring, the
whole city hid. At dawn he opened the fish auction as if nothing had happened, and the city came. The old mayor
resigned within the month, and the porters put up the man who had kept the market open. *Kurose is open for
business* was born that morning. He never reads a speech that he is given, and he pats his belly when he is bluffing:
an auctioneer's tell, which a player can learn.

Mr. Ibuki is a kitsune, with one tail folded neatly into his coat: the youngest clerk in City Hall, who took the
Liaison Office when nobody else would. He keeps the mayor's book of promises. Every promise that Okabe makes from his
box, Ibuki writes down, and sees kept. He cannot lie: when he says anything untrue, foxfire flickers at the tips of
his ears, and all of City Hall knows it. Every week he lunches with Mr. Pell at a corner table on the waterfront: two
secretaries, and Mr. Pell always brings a gift.

They are a double act: the showman and the stickler, *Your Worship* and *Fox*. Okabe talks over every speech that
Ibuki writes him, and Ibuki corrects his grammar from the wings. The papers draw them as a badger and a fox, the two
great tricksters of the old stories, and the joke is that neither of them is tricking anybody. Except that one of
them is.

**What the mayor is doing.** He was at his box on the morning after the nineteen, and he believes that the end may
come. The law will not let him get ready for it. The Bargain says that on the day the city is sealed, and nobody
leaves. And under the Calm Statute, a mayor who told the city to get ready for the end would be raising a panic. So he
is building a way out in secret, from what the city already has: the trams, the ferries, and above all the Salt Dogs'
tugs. Dry Jiro already sells brass tallies, each good for a seat on a Salt Dog tug on the day the city ends. City Hall
quietly pays him to honour every one, and buys tallies for the families who cannot afford them. The price is that City
Hall looks away from the Salt Dogs' smuggling. He knows, too, who lives in Kurose under a glamour, and every household
in Mrs. Sen's book has a place in his plan. He has told nobody, least of all Mr. Ibuki, who cannot lie, and who would
answer anybody who asked him: Mr. Pell included.

(Yours since 22 November (D130): the two of them, as a recurring pair, and the lifeboat, with the deal with the Salt
Dogs. Mine, and new here: the half of the plan that waits on Vetch's desk in Book Four. A decent man is doing a
crooked thing for a good reason, and the person he trusts most is the one he cannot tell.)

**What it does in this Book.** One of Mr. Pell's lunchtime tips sends the six to raid the Salt Dogs' yard. So the
mayor's own lifeboat is sent for, through the mayor's own office, written up by the secretary he cannot tell. He hears
of it too late to stop it without saying why, so he adds one line to the folder in his own big hand: that for this
fortnight only the Salt Dogs' tugs can bring in the catch. The tug yard has the rest.

- **What the six can see.** Two hands in one folder. A small City Hall stamp on the back of a brass tally. A mayor who
  pats his belly when he says that the line was about fish. Mr. Ibuki's ears, whenever anybody asks him something he
  would rather not answer.
- **What they can change.** Whether the lifeboat survives the tug yard. Raided, the tugs are the landlord's by the end
  of the week. Left alone, or saved by the third answer, they are still the city's.
- **What sways him.** A good speech, or a hard Perception check, and he admits that he needs those tugs for something,
  and asks them to leave the yard standing. Earn his trust, and he tells them the rest. Then the secret is theirs to
  keep, or not. Kept, they are part of the plan. Reported, the Directorate must seal the city by the Bargain: the mayor
  is ruined, and the plan dies. Told to Mr. Ibuki, it is the honest thing to do, and Mr. Pell hears it at his next
  lunch.

**What comes of it.** At Founding Day, in Book Two, the penny drops for Mr. Ibuki in front of the whole city, and the
two of them fall out over whether to confess. At the audit, in Book Three, his book of promises is the paper that
proves the broom. And on the day, in Book Four, the city empties by the mayor's plan, or without it.

`;

const to = (name, find, replacement) => ({ name, find, to: replacement });
const after = (name, find, text) => ({ name, find, after: text });

edit('DEPTH.md', [
  to('How Book One is built: one more part', 'Eleven short parts follow.', 'Twelve short parts follow.'),
  { name: 'the new part', find: '### The people of Book One', before: lifeboat },
  after('the engine: the requests', 'The part called The landlord\'s broom says whose.)', ' (And one of them is aimed, without anybody meaning it, at the mayor\'s own lifeboat: the part after the broom says how.)'),
  to('tug yard: the second hand', 'But half the harbour\'s lighters were smashed on the third day, when something walked through the waterfront. For this fortnight only the Salt Dogs\' tugs can bring the fishing fleet\'s catch in to the market.', 'Under the request, in a big, untidy hand that is not Mr. Ibuki\'s, somebody has added a line: half the harbour\'s lighters were smashed on the third day, and for this fortnight only the Salt Dogs\' tugs can bring the fishing fleet\'s catch in to the market.'),
  after('tug yard: whose hand', 'Now the city has six heroes, and a mayor who will lend them.)', '\n\n(Yours since 22 November (D130): the second hand is the mayor\'s. The Salt Dogs\' tugs are his secret lifeboat, and he cannot stop this raid without saying why. The part called The mayor\'s lifeboat, in How Book One is built, has it. Turn one of Dry Jiro\'s brass tallies over, and there is a small City Hall stamp on the back.)'),
  after('tug yard: levers', 'Go and look at the yard before deciding. Ask Mr. Ibuki where the tip came from.', ' Ask whose is the second hand in the folder, and ask the mayor why he wrote it. Turn a tally over.'),
  to('tug yard: broken', 'Broken, the harbour\'s standing falls a step, and the landlord has the tugs.', 'Broken, the harbour\'s standing falls a step, and the landlord has the tugs, and with them the mayor\'s lifeboat.'),
  to('tug yard: third', 'Third, Dry Jiro owes them, and says so with six brass tallies.', 'Third, Dry Jiro owes them, and says so with six brass tallies: six seats in the mayor\'s lifeboat, though nobody tells them so.'),
  after('tug yard: the mayor asked', 'Asked, they have the words *a gentleman from the steelworks* a chapter early.', ' *The mayor:* **asked about his line**, or not. Asked well, he says that he needs those tugs for something, and asks them to leave the yard standing.'),
  after('tug yard: cannot happen', 'Nobody learns who was calling the captain.', ' Nothing in the folder says what the tugs are for, and the mayor tells nobody about his plan who has not earned it.'),
  after('fish market: the porter', 'and has a voice that still carries to the back of it.', ' For one breath, when he hears who the first porter was, he stops being a showman: they worked this hall together for twenty years.'),
  to('Works Yard: the secretary in the photograph', 'and the mayor\'s secretary beaming at the end.', 'and the mayor\'s secretary, Mr. Ibuki, beaming at the end.'),
  after('rally: he will not thank them', 'present of the truth about his own crowd, quietly, for which he will not thank them.', ' (He will not thank them because he knew. Every household in Mrs. Sen\'s book has a place in his lifeboat, and now they know that he knew.)'),
  after('rally: the stewards', 'A public-spirited steelworks pays for them.', ' Mr. Ibuki arranges it with Mr. Pell over lunch, and is prouder of it than of anything he has done.'),
  {
    name: 'record: the mayor',
    find: '| What each machine leans on, and what was signed at night | The refit | The Works Yard; Book Two |',
    before: '| The mayor\'s line in the folder; a tally turned over; what he admitted | The tug yard | Founding Day; the city empties, in Book Four |\n| The mayor\'s secret: kept, reported, or told to Mr. Ibuki | Wherever the six learn it | Founding Day; the audit, in Book Three; the city empties |\n',
  },
  after('Founding Day: Ibuki\'s penny', 'under his agent\'s brass plate. Book One, The landlord\'s broom, has the count.)', '\n\n(Yours since 22 November (D130). The penny drops for Mr. Ibuki too, and in front of everybody. Mr. Croglang greets him like an old friend, and the foxfire at his ears tells the whole square that something is wrong. Afterwards he wants to confess. The mayor stops him: Croglang\'s money keeps the city open, and the lifeboat afloat. The six are the people who can bring the two of them back together, or who can choose not to.)'),
  after('Book Two: the mayor\'s auction', '- **The new machines never change.** One new thing they can do in each Book.', '\n- **The mayor\'s auction.** The city must sell the licences of every gang the six broke, and the auctioneer runs the sale to flush out the agent\'s bids: a scene with no fight in it, in which the six can bid, bluff, or wreck the sale (D130: an idea, and not yet a scene).'),
  after('audit: the book of promises', 'It will hurt him more than anything else they could tell him.)', '\n\n(Yours since 22 November (D130). The paper that proves the broom is Mr. Ibuki\'s book of promises: every tip in it, with its date and the lunch it came from. If the two at City Hall made it up after Founding Day, he brings it to the six himself. If not, they must ask him for it, and he cannot lie about having it. Either way, the mayor chooses here between the city\'s paymaster and the truth.)'),
  after('the city empties: the lifeboat', 'and a plan that Vetch has kept ready on a desk for a year.)', '\n\n(Yours since 22 November (D130): the mayor\'s plan is the lifeboat of Book One, The mayor\'s lifeboat. The plan on Vetch\'s desk is the half that the mayor could file: the trams and the roads, if the garrison ever lets them be used. The boats he never filed. Whether the Salt Dogs\' tugs are at the quay on the day depends on what the six did at the tug yard. Mr. Ibuki and Vetch, who between them know every form, run the paper, and the mayor calls the city to the boats as he once called lots. On the day Mr. Ibuki does something wise, he grows his second tail.)'),
]);
