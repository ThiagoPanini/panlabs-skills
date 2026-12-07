// The proof of the long-note ruler (#287): a presenter note over the words or the
// sentences is a hint on its slide, and the check still exits 0.
//
// Three notes, planted on either side of the two lines the ruler exports: one word over
// the words in one sentence, and one sentence over the sentences in a handful of words,
// both pointed at; then exactly the words in exactly the sentences, which is inside the
// line and must leave the ruler silent.
//
// Then the three ways the author's own markup used to hide words from the count (#321): a <b>
// of theirs was taken for the «NN / NN» label and dropped, a <p> closed the paragraph that
// held the line and spilled it out of the note, and a <br> joined the two words it stood
// between. Each plant is one word over the line, and the count must see all of them.
//
// Then the three notes of two sentences that a stop inside the sentence used to cut into more (#333): an
// abbreviation («p. ex.», «etc.»), a quoted question closed by «?» and a «Bem...» before a lowercase word.
// A sentence ends where the next one starts with a capital or a digit, so those three are two each
// and the ruler leaves them alone; and three sentences that carry an abbreviation are still three.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, quietCase, plantsCase, withNote, slideOf, cards, filler, limit } = require('../hint_driver.cjs');

const WORDS_MAX = limit('long-note', 'WORDS_MAX');
const SENTENCES_MAX = limit('long-note', 'SENTENCES_MAX');

// `words` words cut into `sentences` sentences, each closed by a full stop.
function note(words, sentences) {
  const all = filler(words).split(' ');
  const size = Math.ceil(all.length / sentences);
  return Array.from({ length: sentences }, (_, i) => `${all.slice(i * size, (i + 1) * size).join(' ')}.`).join(' ');
}

conclude('long-note', [
  ...rulerCase(family('long-note')),
  ...rulerCase({
    ruler: 'long-note',
    output: 'hints',
    defect: `the note of slide 3 says ${SENTENCES_MAX + 1} short sentences`,
    plant: (source) => withNote(source, 3, Array.from({ length: SENTENCES_MAX + 1 }, (_, i) => `Frase ${i + 1}.`).join(' ')),
    expect: { slide: 3, measure: new RegExp(`^${SENTENCES_MAX + 1} sentences, over ${SENTENCES_MAX}$`) },
  }),
  ...rulerCase({
    ruler: 'long-note',
    output: 'hints',
    defect: `the note of slide 3 has ${WORDS_MAX} words and a <b> of the author's that makes the ${WORDS_MAX + 1}th`,
    plant: (source) => withNote(source, 3, `${filler(WORDS_MAX)} <b>mais</b>.`),
    expect: { slide: 3, measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}$`) },
  }),
  ...rulerCase({
    ruler: 'long-note',
    output: 'hints',
    defect: `the note of slide 3 says ${WORDS_MAX + 1} words in two <p>`,
    plant: (source) => withNote(source, 3, `<p>${filler(16)}.</p><p>${filler(WORDS_MAX - 15)}.</p>`),
    expect: { slide: 3, measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}$`) },
  }),
  ...rulerCase({
    ruler: 'long-note',
    output: 'hints',
    defect: `the note of slide 3 says ${WORDS_MAX + 1} words in two lines joined by a <br>`,
    plant: (source) => withNote(source, 3, `${filler(16)}.<br>${filler(WORDS_MAX - 15)}.`),
    expect: { slide: 3, measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}$`) },
  }),
  ...quietCase({
    ruler: 'long-note',
    defect: `the note of slide 3 runs ${WORDS_MAX} words in ${SENTENCES_MAX} sentences`,
    plant: (source) => withNote(source, 3, note(WORDS_MAX, SENTENCES_MAX)),
    slide: 3,
  }),
  ...plantsCase({
    ruler: 'long-note',
    defect: 'notes whose full stops, question marks and ellipses sit inside a sentence, and one that is really three',
    plants: [
      { says: 'an abbreviation, «p. ex.» and «etc.», does not end a sentence', quiet: true,
        html: slideOf({ title: 'Fala com abreviaturas.', body: cards('<span class="p-17 mute">duas frases</span>'), note: 'O teste cobre, p. ex. o caso comum, etc. e segue. O resto fica igual.' }) },
      { says: 'a quoted question, «e daí?», does not end a sentence', quiet: true,
        html: slideOf({ title: 'Fala com pergunta citada.', body: cards('<span class="p-17 mute">duas frases</span>'), note: 'A plateia pergunta «e daí?» logo no começo. O slide responde com o número.' }) },
      { says: 'an ellipsis before a lowercase word does not end a sentence', quiet: true,
        html: slideOf({ title: 'Fala com reticências.', body: cards('<span class="p-17 mute">duas frases</span>'), note: 'Bem... o número caiu pela metade. O resto ficou igual.' }) },
      { says: 'an abbreviation does not hide that the note says three sentences', measure: /^3 sentences, over 2$/,
        html: slideOf({ title: 'Fala de três frases.', body: cards('<span class="p-17 mute">três frases</span>'), note: 'O teste cobre, p. ex. o caso comum. Depois segue o resto. Fecha assim.' }) },
    ],
  }),
  ...approvedClean('long-note'),
  ...familyCase('long-note'),
]);
