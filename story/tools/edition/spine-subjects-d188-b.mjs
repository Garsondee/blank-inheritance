// The spine's events name who does them (D188), second pass, 25 November 2026. Reading the profiles whole found five
// more that only the spine's order explains: three say "his" or "him" of Baldwin and never name him (so his life
// lacked them, and the four's read "the Council keeps his guns"), one says "the house" in the keeper's life, where no
// house has been named, and one "six hundred" in Evangeline's, of nobody. Each now names its subject, in the words
// DEPTH.md uses ("They left about six hundred outside": the High mitflits who walked); no fact changes.
import { edit } from './edlib.mjs';

edit('ledger/spine.md', [
  { name: 'the six hundred', find: 'what: About six hundred are left outside, to keep the door', to: 'what: About six hundred High mitflits are left outside, to keep the door' },
  { name: 'the six hundred, its line', find: 'line: Six hundred are left outside to keep the door and the pumps.', to: 'line: Six hundred High mitflits are left outside to keep the door and the pumps.' },
  { name: 'the house, title', find: '## E-house-puppet · The house does the keeper\'s bidding', to: '## E-house-puppet · The house of Baldwin does the keeper\'s bidding' },
  { name: 'the house', find: 'what: The house does the creature\'s bidding for generations,', to: 'what: The house of Baldwin does the creature\'s bidding for generations,' },
  { name: 'the first five Gifts', find: 'Two of the five have his work under the donor\'s crest', to: 'Two of the five have Baldwin\'s work under the donor\'s crest' },
  { name: 'his guns, title', find: '## E-guns-kept · The Council keeps his guns', to: '## E-guns-kept · The Council keeps Baldwin\'s guns' },
  { name: 'his guns', find: 'what: **The Council votes to keep his guns.**', to: 'what: **The Council votes to keep Baldwin\'s guns.**' },
  { name: 'his guns, its line', find: 'line: The Council keeps his guns, and the four obey.', to: 'line: The Council keeps Baldwin\'s guns, and the four obey.' },
  { name: 'reported dead, title', find: '## E-reported-dead · He is reported dead', to: '## E-reported-dead · Baldwin is reported dead' },
  { name: 'reported dead', find: 'what: A notice from Egorian reports him dead in exile,', to: 'what: A notice from Egorian reports Baldwin dead in exile,' },
]);
