// C57, step 2: the approved fixes into DEPTH.md. D138 (the outside reader's four questions, as proposed in
// FOUNDERS.md section 8), and her two red marks on The offer, N051 and N052 (section 9). Every change or none.
// Run once: node tools/edition/c57-depth.mjs, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  // ------------------------------------------------------------------ P1.1 The offer (N051, N052)
  {
    name: 'P1.1: anathema, and what he planned (N051, N052)',
    find: 'To want it at all was a kind of fall for a god like him. On the ninth night he chose something worse, and he chose it alone. He told no other god.',
    to: 'To want it at all was anathema to him. On the ninth night he chose to steal technology that he did not yet know was far beyond his powers. He told no other god.',
  },
  {
    name: 'P1.1: what it costs a god',
    find: 'makers know is kept, and by which it is taught.',
    after: '\n\n(Yours since 22 November (N051, N052): that it was anathema, and that it was a god, and not a follower, who was tempted to bend his own rules. Mine ◇: what it costs a god. A follower who breaks an anathema loses the favour of their god. A god has nobody above him whose favour he could lose, so what he loses is part of what he is made of. That is why he told no other god.)',
  },
  {
    name: 'P1.1: why a god could not stand against the ship',
    find: 'the way you might shut a troublesome guest in a side room until tempers cool.',
    after: '\n\n(Mine ◇, for N051: why a god could not stand against it. It was not a contest of power, and he did not lose one. A god\'s power grips and binds, as it would any great working of magic, and the makers\' work is not magic. Nothing in him could take hold of what moved him, as nothing in Sarenrae could hold the first rift. It puts the makers\' work outside the gods, rather than above them, and that is why they are afraid of it.)',
  },
  // ------------------------------------------------------------------ P1.8 First Impact
  {
    name: 'P1.8: outside the gods, not stronger than them (N051)',
    find: 'The makers\' work is older and stronger than the gods, and it does not know what a goddess is.',
    to: 'The makers\' work is older than the gods, outside anything a god\'s power can take hold of, and it does not know what a goddess is.',
  },
  // ------------------------------------------------------------------ P1.9 What the world did next (D138)
  {
    name: 'P1.9: the approved picture, four courtesies',
    find: 'Your four old players will laugh when they hear it. They know that it was a vial, and two natural ones.)',
    after: '\n\n(Yours since 22 November (D138): the approved picture. It was painted in Absalom in 4726, to fit this account: four tall, handsome humans in old coats. It is four courtesies, agreed in one room. Anabala asked not to be painted as she is. The churches would not raise an undead to a hero, and Pharasma\'s least of all, so the skeleton became a man. In the law of 4726 a gnoll was an animal, as the trial had just shown, and the Council would not hang its legend on one, so the gnoll became a man. And Rupiah\'s house asked that their son\'s face be kept out of a story they knew had been sealed, so the elf became a man. All four agreed. It was the first dangerous truth they filed together. History kept their names and changed their faces. The schoolbooks print it as an engraving, Founding Day carries it as a painting, and the island hangs it as four tall portraits down a corridor.)',
  },
  {
    name: 'P1.9: the four are the Directors',
    find: 'In 4726 the four signed a charter, and the Directorate existed. It had two jobs: be there next time, and make the answer faster.',
    to: 'In 4726 the four signed a charter, and the Directorate existed. It had two jobs: be there next time, and make the answer faster. The charter made the four its Directors.\n\n(Yours since 22 November (D138): that is where the Directorate has its name, and why the man who runs it today is the Deputy Director. He deputises for four people who have not sat as Directors since 4808. Section 12, The Ban, says why.)',
  },
  // ------------------------------------------------------------------ P1.12 Whale Night, and the Ban (D138)
  {
    name: 'P1.12: the Harbour Gnoll',
    find: 'that place assumes a man made it. So it looks for the man.)',
    after: '\n\nAnd the town raised a statue. It was paid for by subscription, to the pilot it had seen hold the quay that night: a gnoll in bronze, twice the size of life, in a long coat, shading his eyes and looking out to sea. The Directorate gave no name, because the pilot asked it not to. The city calls him the Harbour Gnoll, and children rub the toe of his boot for luck before an examination.\n\n(Yours since 22 November (D138). Nobody connects a gnoll with four humans in a picture, so to Kurose he is an unknown pilot of Whale Night. He is Hyuck, in the body he wore that night. The gnoll clans know better: to them he is the elder who has never lost, and in Book Two a young gnoll crosses the world looking for the gnoll of the harbour statue.)',
  },
  {
    name: 'P1.12: the Commander, the draped chairs, the other names',
    find: 'In Book Four he walks up that hill and asks every one of them to open.)',
    after: '\n\n(Yours since 22 November (D138): what the Council did with the four afterwards. It did not trust four people who might want the world told, so it put the fortress and its weapons under a Commander of its own appointing, and it has done so ever since. The four stayed the Charter\'s Directors on paper, and have not sat as Directors since. Their four chairs stand draped at the back of the platform in the drill hall where every intake is welcomed, and the island takes them for a memorial. Four humans of 4721 would be dead by now, and the city can count, so Kurose mourns four people who walk past their own chairs every day. On the island they use other names: a badge that says MORDANT, a test pilot who never gives his name, an elf who does not say who he is, and a mitflit who is never on the books. And the old families who saw them from 4771 on never said so, being the same families who leave a saucer out for the little ones and do not see them.)',
  },
  // ------------------------------------------------------------------ P1.13 The chemist (D138)
  {
    name: 'P1.13: the second standing order now carries the doctor\'s silence',
    find: 'Manako does not know who buys. Strike it, and the two are kept by magic, and by the last of the wreck\'s jars.)',
    to: 'Manako does not know who buys.)\n\n(Yours since 22 November (D138): what the doctor knows of the grey. Nobody shows him the grey paste in Book One: it goes to the police under its stores slip. In Chapter Four the quartermaster keeps a promise and comes to him, and tells him whose crates they are. From that night the doctor knows that the gentle old chemist he signed out is behind the cult the city fears, and he says nothing. Two friends of two hundred years live on that supply, and he believes that the old man means no harm, which is true.)',
  },
  // ------------------------------------------------------------------ P1.14 the night of nineteen
  {
    name: 'P1.14: the Commander',
    find: 'Its budget was cut, and its commander was put on notice.',
    to: 'Its budget was cut, and its Commander was put on notice.',
  },
  // ------------------------------------------------------------------ The people of Book One (D138)
  {
    name: 'people: Commander Sorn',
    find: '| Takamine, the Deputy Director | A fair and careful man, in charge of an institution that is afraid of being wrong again | An answer he can file without lying |',
    after: '\n| Commander Sorn | A dwarf of Absalom: the Council\'s Commander of the fortress and its weapons since 4911, on notice since the night of nineteen. The island knows her mostly by her signature | The island kept open, and not to be the Commander who closed it |',
  },
  // ------------------------------------------------------------------ Episode One, Scene 2 · The Road In (D138)
  {
    name: 'Road In: nothing in the crate came from the stores',
    find: 'one of those crates is Cicada\'s chemical, moving under a slip from the Directorate\'s own stores, because the quartermaster who issued it has been paying for a secret for forty-two years.',
    to: 'one of those crates is Cicada\'s chemical, moving under a Directorate stores slip, because the quartermaster who signs it has been paying for a secret for forty-two years. Nothing in it came from the stores. Once a month he signs a slip that lets sealed crates from the town cross the checkpoints as island stores, and his runner pays the Salt Dogs to carry them. What is in them is made in the town, at the still, and he has never opened one.',
  },
  // ------------------------------------------------------------------ Episode One, Scene 4 · Assembly (D138)
  {
    name: 'Assembly: the elf beside four draped chairs',
    find: 'An elf at the far end, who is there to watch and not to speak.',
    to: 'An elf at the far end, who is there to watch and not to speak, standing beside four draped chairs that nobody sits in.',
  },
  {
    name: 'Assembly: whose chairs',
    find: '(The nine crests are the Nine Gifts. Three of the plates under them have Baldwin\'s stamp behind the brass.)',
    after: '\n\n(Yours since 22 November (D138): the four draped chairs. They are the Directors\' chairs, kept for the four founders, and the island takes them for a memorial. Nobody has sat in them since 4808. One of the people on the platform is standing beside his own.)',
  },
  // ------------------------------------------------------------------ Episode One, Scene 5 · First Period (D138)
  {
    name: 'First Period: the Absalom picture',
    find: 'He has the room name the four founders, and shows the approved picture: four tall, handsome humans in old coats.',
    to: 'He has the room name the four founders, and shows the approved picture: four tall, handsome humans in old coats. An earlier class has drawn a tail on one of them. If anybody asks why all four are human, Ota says that it is the Absalom picture, and that nobody painted them from life.',
  },
  {
    name: 'First Period: why four humans',
    find: 'It is mostly a hundred and fifty years of politeness. The one part that is not is the mitflit, who asked not to be painted as she is: Part One, section 13, The machines nobody could wake, says why.',
    to: 'It is four courtesies agreed in 4726, and Part One, section 9, says what each was. The mitflit\'s was her own wish, and Part One, section 13, The machines nobody could wake, says why. Kurose has kept the picture out of politeness, and on the island the four use other names.',
  },
  // ------------------------------------------------------------------ Episode Three, Scene 4 · The stores audit (D138)
  {
    name: 'stores audit: what the slip is',
    find: 'kindnesses to recruits, and a monthly slip for crates that he has never opened.',
    to: 'kindnesses to recruits, and a monthly slip for crates that he has never opened. Nothing in those crates came from the stores: the slip lets sealed crates from the town cross the checkpoints as island stores, and his runner pays the Salt Dogs to carry them.',
  },
  // ------------------------------------------------------------------ Chapter 4 (D138)
  {
    name: 'discredited papers: what it does to the doctor',
    find: 'and the doctor has a name: a slip a month, for crates that he never opened, for a man whom he once wronged.',
    to: 'and the doctor has a name: a slip a month, for crates that he never opened, for a man whom he once wronged. (From that night the doctor knows whose crates they are, and says nothing. Part One, section 13, The chemist, says why.)',
  },
  {
    name: 'the cells: Doctor Hirata\'s rule',
    find: 'On the nights when something did, it rose hours after her people had gone home.',
    to: 'On the nights when something did, it rose hours after her people had gone home, once the street had filled.',
  },
  {
    name: 'Bell Street: her rule, kept',
    find: 'To him, at his window, it looks like proof. Nobody at your table is told which.)',
    after: '\n\n(Why they rise at once, when Doctor Hirata\'s rose hours later. It is her rule, and not a breach of it. A thing needs the grey and the thing\'s attention together, and the thing goes where the noise is. A pinch at an empty shrine at dawn waits until the street fills. Tonight the street is the loudest place in the city, the lamp oil is the grey itself, and a man at a window has his whole mind on one stone. If a sharp player asks, that is the answer.)',
  },
  // ------------------------------------------------------------------ Books Three and Four (D138)
  {
    name: 'the nine doors: Commander Sorn',
    find: 'The Commander asks for the nine great weapons to be made ready',
    to: 'Commander Sorn asks for the nine great weapons to be made ready',
  },
  {
    name: 'Command: Sorn resigns first',
    find: 'The people whose judgement failed resign, and take the blame.',
    to: 'The people whose judgement failed resign, and take the blame, Commander Sorn first.',
  },
]);
