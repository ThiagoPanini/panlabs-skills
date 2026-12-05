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
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, quietCase, withNote, filler, limit } = require('../hint_driver.cjs');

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
  ...approvedClean('long-note'),
  ...familyCase('long-note'),
]);
